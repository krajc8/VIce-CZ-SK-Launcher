import { app } from 'electron';
import { promises as fs } from 'node:fs';
import path from 'node:path';
import type { PortArt } from '../shared/types';
import { githubAuthHeaders, githubTokenRejected } from './github';

/**
 * Oficiálne obrázky portov (ako v American Launcheri): logo alebo ikona z repozitára portu,
 * inak avatar autora na GitHube. Sťahujú sa raz a ukladajú do userData/port-art (platnosť 7 dní),
 * renderer dostane data: URL (CSP dovoľuje len 'self' a data:).
 */

const UA = 'VIce-CZ-SK-Launcher';
const TIMEOUT = 12_000;
const TTL = 7 * 24 * 3600 * 1000;
/** keď sa nepodarí nič stiahnuť (offline), skúsi sa znova o hodinu */
const FAIL_TTL = 3600 * 1000;
const MAX_BYTES = 1_500_000;

const MIME: Readonly<Record<string, string>> = {
  png: 'image/png',
  jpg: 'image/jpeg',
  jpeg: 'image/jpeg',
  webp: 'image/webp',
  svg: 'image/svg+xml',
  ico: 'image/x-icon',
  gif: 'image/gif',
};

/** Ručne overené logá známych portov (cesta v repozitári). */
const KNOWN: Readonly<Record<string, string>> = {
  'skuza-oss/vodka': 'launcher/src-tauri/icons/icon.png',
  'vglalala/vodka-rdna':'launcher/src-tauri/icons/icon.ico',
  'bybogdy/victory-bogdy': 'site/icon.svg',
};

type PortArtSource = PortArt['source'];

interface CacheMeta {
  at: number;
  mime: string | null;
  source: PortArtSource | null;
}

interface RepoInfo {
  branch: string;
  avatar: string | null;
}

interface TreeEntry {
  path: string;
  type: string;
  size: number;
}

function isRecord(v: unknown): v is Record<string, unknown> {
  return typeof v === 'object' && v !== null;
}

function artDir(): string {
  return path.join(app.getPath('userData'), 'port-art');
}

function key(repo: string): string {
  return repo.toLowerCase().replace(/[^a-z0-9._-]+/g, '_');
}

async function apiJson(url: string): Promise<unknown> {
  const headers: Record<string, string> = { 'User-Agent': UA, Accept: 'application/vnd.github+json', ...(await githubAuthHeaders()) };
  let res = await fetch(url, { headers, signal: AbortSignal.timeout(TIMEOUT) });
  if (res.status === 401 || res.status === 403) {
    if (res.status === 401) await githubTokenRejected();
    delete headers['Authorization'];
    res = await fetch(url, { headers, signal: AbortSignal.timeout(TIMEOUT) });
  }
  if (!res.ok) throw new Error(`GitHub ${res.status}`);
  return res.json() as Promise<unknown>;
}

async function repoInfo(repo: string): Promise<RepoInfo> {
  const d = await apiJson(`https://api.github.com/repos/${repo}`);
  if (!isRecord(d)) throw new Error('neplatná odpoveď');
  const owner = d['owner'];
  const avatar = isRecord(owner) && typeof owner['avatar_url'] === 'string' ? owner['avatar_url'] : null;
  return { branch: typeof d['default_branch'] === 'string' ? d['default_branch'] : 'main', avatar };
}

async function repoTree(repo: string, branch: string): Promise<TreeEntry[]> {
  const d = await apiJson(`https://api.github.com/repos/${repo}/git/trees/${encodeURIComponent(branch)}?recursive=1`);
  const tree = isRecord(d) ? d['tree'] : null;
  if (!Array.isArray(tree)) return [];
  const out: TreeEntry[] = [];
  for (const t of tree) {
    if (isRecord(t) && typeof t['path'] === 'string' && typeof t['type'] === 'string') {
      out.push({ path: t['path'], type: t['type'], size: typeof t['size'] === 'number' ? t['size'] : 0 });
    }
  }
  return out;
}

function extOf(p: string): string {
  return (p.split('.').pop() ?? '').toLowerCase();
}

/** Skóre kandidáta na logo; null = nehodí sa. */
function logoScore(e: TreeEntry): number | null {
  if (e.type !== 'blob' || e.size <= 0 || e.size > MAX_BYTES) return null;
  const p = e.path.toLowerCase();
  if (/(^|\/)(node_modules|third_party|vendor|external|deps|test|tests|docs?\/screenshots)\//.test(p)) return null;
  const ext = extOf(p);
  if (!['png', 'svg', 'webp', 'jpg', 'jpeg', 'ico'].includes(ext)) return null;
  const base = p.split('/').pop() ?? p;
  const stem = base.slice(0, base.length - ext.length - 1);
  // logo / icon / app-icon / favicon, nie napr. "icon-close" alebo malé varianty 32x32
  let s: number;
  if (/^logo([-_.]?(main|full|color|512|256|square))?$/.test(stem)) s = 100;
  else if (/^(app[-_]?)?icon([-_.]?(512|256|512x512|256x256|128x128@2x|main))?$/.test(stem)) s = 90;
  else if (/^(favicon|brand|emblem)$/.test(stem)) s = 60;
  else if (/^(logo|icon)[-_]?\w*$/.test(stem) && !/(16|24|32|48|close|min|max|arrow|tray)/.test(stem)) s = 40;
  else return null;
  if (/(^|\/)(\.github|assets?|site|icons?|branding|images?|img|public|static|res|resources|media)\//.test(p)) s += 10;
  if (/src-tauri\/icons\//.test(p)) s += 15;
  s += ext === 'svg' ? 8 : ext === 'png' ? 6 : ext === 'webp' ? 5 : ext === 'ico' ? 0 : 2;
  s -= p.split('/').length; // plytšie cesty sú pravdepodobnejšie hlavné logo
  return s;
}

function pickLogo(tree: readonly TreeEntry[]): string | null {
  let best: { path: string; score: number } | null = null;
  for (const e of tree) {
    const s = logoScore(e);
    if (s !== null && (!best || s > best.score)) best = { path: e.path, score: s };
  }
  return best?.path ?? null;
}

async function download(url: string): Promise<{ data: Buffer; mime: string } | null> {
  const res = await fetch(url, { headers: { 'User-Agent': UA }, signal: AbortSignal.timeout(TIMEOUT) });
  if (!res.ok) return null;
  const buf = Buffer.from(await res.arrayBuffer());
  if (buf.length === 0 || buf.length > MAX_BYTES) return null;
  const ct = (res.headers.get('content-type') ?? '').split(';')[0]?.trim().toLowerCase() ?? '';
  const mime = sniff(buf) ?? (ct.startsWith('image/') ? ct : null);
  return mime ? { data: buf, mime } : null;
}

/** Typ obrázka podľa obsahu (raw.githubusercontent.com vracia text/plain). */
function sniff(b: Buffer): string | null {
  if (b.length > 8 && b[0] === 0x89 && b[1] === 0x50 && b[2] === 0x4e && b[3] === 0x47) return MIME['png'] ?? null;
  if (b.length > 3 && b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return MIME['jpg'] ?? null;
  if (b.length > 12 && b.toString('ascii', 0, 4) === 'RIFF' && b.toString('ascii', 8, 12) === 'WEBP') return MIME['webp'] ?? null;
  if (b.length > 4 && b[0] === 0 && b[1] === 0 && b[2] === 1 && b[3] === 0) return MIME['ico'] ?? null;
  if (b.length > 6 && b.toString('ascii', 0, 6).startsWith('GIF8')) return MIME['gif'] ?? null;
  const head = b.toString('utf8', 0, Math.min(b.length, 512)).trimStart().toLowerCase();
  if (head.startsWith('<svg') || (head.startsWith('<?xml') && head.includes('<svg'))) return MIME['svg'] ?? null;
  return null;
}

async function resolve(repo: string): Promise<{ data: Buffer; mime: string; source: PortArtSource } | null> {
  const info = await repoInfo(repo);
  const known = KNOWN[repo.toLowerCase()];
  const logoPath = known ?? pickLogo(await repoTree(repo, info.branch).catch(() => []));
  if (logoPath) {
    const raw = `https://raw.githubusercontent.com/${repo}/${encodeURIComponent(info.branch)}/${logoPath.split('/').map(encodeURIComponent).join('/')}`;
    const got = await download(raw).catch(() => null);
    if (got) return { ...got, source: 'logo' };
  }
  if (info.avatar) {
    const got = await download(`${info.avatar}${info.avatar.includes('?') ? '&' : '?'}s=160`).catch(() => null);
    if (got) return { ...got, source: 'avatar' };
  }
  return null;
}

async function readMeta(file: string): Promise<CacheMeta | null> {
  try {
    const d: unknown = JSON.parse(await fs.readFile(file, 'utf8'));
    if (!isRecord(d) || typeof d['at'] !== 'number') return null;
    const source = d['source'] === 'logo' || d['source'] === 'avatar' ? d['source'] : null;
    return { at: d['at'], mime: typeof d['mime'] === 'string' ? d['mime'] : null, source };
  } catch {
    return null;
  }
}

async function fromCache(k: string, meta: CacheMeta): Promise<PortArt | null> {
  if (!meta.mime || !meta.source) return null;
  try {
    const data = await fs.readFile(path.join(artDir(), `${k}.img`));
    return { url: `data:${meta.mime};base64,${data.toString('base64')}`, source: meta.source };
  } catch {
    return null;
  }
}

const pending = new Map<string, Promise<PortArt | null>>();

/** Oficiálny obrázok portu z GitHub repozitára `owner/repo` (null = nič nenašlo, použije sa dlaždica). */
export function portArt(repo: string): Promise<PortArt | null> {
  if (!/^[\w.-]+\/[\w.-]+$/.test(repo)) return Promise.resolve(null);
  const k = key(repo);
  const running = pending.get(k);
  if (running) return running;
  const job = (async (): Promise<PortArt | null> => {
    const metaFile = path.join(artDir(), `${k}.json`);
    const meta = await readMeta(metaFile);
    const fresh = meta !== null && Date.now() - meta.at < (meta.mime ? TTL : FAIL_TTL);
    if (meta && fresh) return fromCache(k, meta);
    let got: Awaited<ReturnType<typeof resolve>> = null;
    try {
      got = await resolve(repo);
    } catch {
      got = null;
    }
    if (!got) {
      // offline alebo chyba: radšej staršia kópia než nič
      const old = meta ? await fromCache(k, meta) : null;
      if (!old) {
        await fs.mkdir(artDir(), { recursive: true });
        await fs.writeFile(metaFile, JSON.stringify({ at: Date.now(), mime: null, source: null }), 'utf8');
      }
      return old;
    }
    await fs.mkdir(artDir(), { recursive: true });
    await fs.writeFile(path.join(artDir(), `${k}.img`), got.data);
    await fs.writeFile(metaFile, JSON.stringify({ at: Date.now(), mime: got.mime, source: got.source }), 'utf8');
    return { url: `data:${got.mime};base64,${got.data.toString('base64')}`, source: got.source };
  })().finally(() => pending.delete(k));
  pending.set(k, job);
  return job;
}
