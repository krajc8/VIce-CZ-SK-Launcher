import { app } from 'electron';
import { spawn } from 'node:child_process';
import { createHash } from 'node:crypto';
import { createWriteStream, promises as fs, readFileSync } from 'node:fs';
import path from 'node:path';
import type { ActionResult, LauncherUpdate } from '../shared/types';
import { errorText } from './fsutil';
import { githubAuthHeaders, githubTokenRejected } from './github';

/**
 * Aktualizácie samotného launchera z GitHub Releases.
 *
 * Vydanie = GitHub release s tagom `vX.Y.Z` (napr. v1.14.0) a priloženou inštalačkou
 * `VIce-CZ-SK-Launcher-Setup-X.Y.Z.exe` (výstup `npm run dist`). Prerelease a koncepty sa ignorujú.
 * Repozitár sa berie z poľa `repository` v package.json (nastaví ho `npm run publish`).
 */
const DEFAULT_REPO = 'krajc8/VIce-CZ-SK-Launcher';

function repoFromPackage(): string {
  try {
    const raw: unknown = JSON.parse(readFileSync(path.join(app.getAppPath(), 'package.json'), 'utf8'));
    if (typeof raw !== 'object' || raw === null) return DEFAULT_REPO;
    const repo: unknown = (raw as Record<string, unknown>)['repository'];
    const url =
      typeof repo === 'string'
        ? repo
        : typeof repo === 'object' && repo !== null && typeof (repo as Record<string, unknown>)['url'] === 'string'
          ? ((repo as Record<string, unknown>)['url'] as string)
          : '';
    const m = /github\.com[/:]([\w.-]+\/[\w.-]+?)(?:\.git)?\/?$/i.exec(url) ?? /^([\w.-]+\/[\w.-]+)$/.exec(url);
    return m?.[1] ?? DEFAULT_REPO;
  } catch {
    return DEFAULT_REPO;
  }
}

export const LAUNCHER_REPO =
  (process.env['SK_SMOKE'] ? process.env['SK_SMOKE_LAUNCHER_REPO'] : undefined) ?? repoFromPackage();

const UA = 'VIce-CZ-SK-Launcher';
const TIMEOUT = 15_000;
const CHECK_EVERY = 4 * 60 * 60 * 1000;

interface GhAsset {
  name: string;
  size: number;
  browser_download_url: string;
  digest?: string | null;
}

interface GhRelease {
  tag_name: string;
  name: string | null;
  body: string | null;
  html_url: string;
  published_at: string | null;
  draft: boolean;
  prerelease: boolean;
  assets: GhAsset[];
}

let state: LauncherUpdate = {
  phase: 'idle',
  current: (process.env['SK_SMOKE'] ? process.env['SK_SMOKE_LAUNCHER_VER'] : undefined) ?? app.getVersion(),
  latest: '',
  publishedAt: '',
  notes: '',
  url: `https://github.com/${LAUNCHER_REPO}/releases`,
  assetName: '',
  size: 0,
  percent: 0,
  message: '',
  checkedAt: '',
  repo: LAUNCHER_REPO,
};
let asset: GhAsset | null = null;
let installer = '';
let listener: ((u: LauncherUpdate) => void) | null = null;
let checking: Promise<LauncherUpdate> | null = null;

function set(patch: Partial<LauncherUpdate>): LauncherUpdate {
  state = { ...state, ...patch };
  listener?.(state);
  return state;
}

export function launcherUpdateState(): LauncherUpdate {
  return state;
}

export function onLauncherUpdate(cb: (u: LauncherUpdate) => void): void {
  listener = cb;
}

/** "v1.14.0-beta.2" → [1, 14, 0] + prerelease; null pri neplatnom tagu */
function parseVersion(v: string): { nums: number[]; pre: string } | null {
  const m = /^v?(\d+)\.(\d+)(?:\.(\d+))?(?:-([0-9A-Za-z.-]+))?/.exec(v.trim());
  if (!m) return null;
  return { nums: [Number(m[1]), Number(m[2]), Number(m[3] ?? 0)], pre: m[4] ?? '' };
}

/** kladné, keď je `a` novšia ako `b` */
export function compareVersions(a: string, b: string): number {
  const pa = parseVersion(a);
  const pb = parseVersion(b);
  if (!pa || !pb) return 0;
  for (let i = 0; i < 3; i++) {
    const d = (pa.nums[i] ?? 0) - (pb.nums[i] ?? 0);
    if (d !== 0) return d;
  }
  if (pa.pre === pb.pre) return 0;
  if (!pa.pre) return 1;
  if (!pb.pre) return -1;
  return pa.pre.localeCompare(pb.pre, 'en', { numeric: true });
}

function pickAsset(r: GhRelease): GhAsset | null {
  const exes = r.assets.filter((a) => /\.exe$/i.test(a.name));
  return exes.find((a) => /setup/i.test(a.name)) ?? exes[0] ?? null;
}

async function fetchLatest(): Promise<{ status: number; release: GhRelease | null }> {
  const url = `https://api.github.com/repos/${LAUNCHER_REPO}/releases/latest`;
  const base = { 'User-Agent': UA, Accept: 'application/vnd.github+json' };
  let res = await fetch(url, { headers: { ...base, ...(await githubAuthHeaders()) }, signal: AbortSignal.timeout(TIMEOUT) });
  if (res.status === 401 || res.status === 403) {
    if (res.status === 401) await githubTokenRejected();
    res = await fetch(url, { headers: base, signal: AbortSignal.timeout(TIMEOUT) });
  }
  if (res.ok) return { status: res.status, release: (await res.json()) as GhRelease };
  if (res.status === 404) return { status: 404, release: null };
  // API je obmedzené (limit 60/h na IP bez tokenu) alebo nedostupné → verejné stránky GitHubu (bez limitu)
  return fetchLatestWeb();
}

function decodeXml(s: string): string {
  return s
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&amp;/g, '&');
}

/** Najnovšie vydanie bez API: presmerovanie /releases/latest → /releases/tag/<tag>, dátum a popis z releases.atom. */
async function fetchLatestWeb(): Promise<{ status: number; release: GhRelease | null }> {
  const headers = { 'User-Agent': UA };
  const res = await fetch(`https://github.com/${LAUNCHER_REPO}/releases/latest`, { method: 'HEAD', headers, signal: AbortSignal.timeout(TIMEOUT) });
  if (res.status === 404) return { status: 404, release: null };
  if (!res.ok) return { status: res.status, release: null };
  const m = /\/releases\/tag\/([^/?#]+)/.exec(res.url);
  if (!m) return { status: 404, release: null }; // repozitár existuje, ale nemá vydanie
  const tag = decodeURIComponent(m[1] ?? '');
  const release: GhRelease = {
    tag_name: tag,
    name: tag,
    body: '',
    html_url: res.url,
    published_at: null,
    draft: false,
    prerelease: false,
    assets: [],
  };
  try {
    const atom = await (await fetch(`https://github.com/${LAUNCHER_REPO}/releases.atom`, { headers, signal: AbortSignal.timeout(TIMEOUT) })).text();
    for (const entry of atom.split('<entry>').slice(1)) {
      if (!entry.includes(`/releases/tag/${tag}"`)) continue;
      release.published_at = /<updated>([^<]+)<\/updated>/.exec(entry)?.[1] ?? null;
      const html = decodeXml(/<content[^>]*>([\s\S]*?)<\/content>/.exec(entry)?.[1] ?? '');
      release.body = decodeXml(html.replace(/<\/(p|li|h\d)>/g, '\n').replace(/<li>/g, '• ').replace(/<[^>]+>/g, '')).replace(/\n{3,}/g, '\n\n');
      break;
    }
  } catch {
    // dátum a popis sú len doplnok
  }
  // inštalačka má pevný názov z electron-buildera (nsis.artifactName)
  const ver = tag.replace(/^v/i, '');
  const name = `VIce-CZ-SK-Launcher-Setup-${ver}.exe`;
  const url = `https://github.com/${LAUNCHER_REPO}/releases/download/${encodeURIComponent(tag)}/${name}`;
  try {
    const head = await fetch(url, { method: 'HEAD', headers, signal: AbortSignal.timeout(TIMEOUT) });
    if (head.ok) release.assets.push({ name, size: Number(head.headers.get('content-length')) || 0, browser_download_url: url });
  } catch {
    // bez inštalačky sa ponúkne len stránka vydania
  }
  return { status: 200, release };
}

async function doCheck(): Promise<LauncherUpdate> {
  if (state.phase === 'downloading' || state.phase === 'ready') return state;
  set({ phase: 'checking', message: '' });
  const checkedAt = new Date().toISOString();
  try {
    const { status, release } = await fetchLatest();
    if (status === 404 || (release && release.draft)) {
      asset = null;
      return set({ phase: 'unpublished', latest: '', checkedAt, message: 'Launcher zatiaľ nie je zverejnený na GitHube.' });
    }
    if (!release) return set({ phase: 'error', checkedAt, message: `GitHub odpovedal chybou ${status}.` });
    const latest = release.tag_name.replace(/^v/i, '');
    const found = pickAsset(release);
    const base = {
      latest,
      publishedAt: release.published_at ?? '',
      notes: (release.body ?? '').trim(),
      url: release.html_url,
      checkedAt,
    };
    if (compareVersions(latest, state.current) <= 0) {
      asset = null;
      return set({ ...base, phase: 'current', message: '' });
    }
    asset = found;
    return set({
      ...base,
      phase: 'available',
      assetName: found?.name ?? '',
      size: found?.size ?? 0,
      percent: 0,
      message: found ? '' : 'Vydanie nemá priloženú inštalačku (.exe) – stiahni ho zo stránky vydania.',
    });
  } catch (e) {
    return set({ phase: 'error', checkedAt, message: `Kontrola aktualizácie launchera zlyhala: ${errorText(e)}` });
  }
}

export function checkLauncherUpdate(): Promise<LauncherUpdate> {
  checking ??= doCheck().finally(() => {
    checking = null;
  });
  return checking;
}

export function startLauncherUpdateTimer(): void {
  setTimeout(() => void checkLauncherUpdate(), 3000);
  setInterval(() => void checkLauncherUpdate(), CHECK_EVERY);
}

async function download(a: GhAsset): Promise<string> {
  const dir = path.join(app.getPath('temp'), 'vice-launcher-update');
  await fs.rm(dir, { recursive: true, force: true });
  await fs.mkdir(dir, { recursive: true });
  const file = path.join(dir, a.name.replace(/[\\/:*?"<>|]/g, '_'));
  const res = await fetch(a.browser_download_url, { headers: { 'User-Agent': UA }, signal: AbortSignal.timeout(10 * 60_000) });
  if (!res.ok || !res.body) throw new Error(`sťahovanie zlyhalo (HTTP ${res.status})`);
  const total = Number(res.headers.get('content-length')) || a.size;
  const hash = createHash('sha256');
  const out = createWriteStream(file);
  let got = 0;
  let lastPct = -1;
  const reader = res.body.getReader();
  try {
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      hash.update(value);
      got += value.length;
      if (!out.write(value)) await new Promise<void>((r) => out.once('drain', () => r()));
      const pct = total > 0 ? Math.floor((got / total) * 100) : 0;
      if (pct !== lastPct) {
        lastPct = pct;
        set({ percent: pct });
      }
    }
  } finally {
    await new Promise<void>((r, j) => out.end((err?: Error | null) => (err ? j(err) : r())));
  }
  if (a.size > 0 && got !== a.size) throw new Error(`stiahnutý súbor má ${got} B namiesto ${a.size} B`);
  const digest = a.digest ?? '';
  if (digest.startsWith('sha256:') && digest.slice(7).toLowerCase() !== hash.digest('hex')) {
    throw new Error('kontrolný súčet SHA-256 nesedí – súbor je poškodený');
  }
  return file;
}

/** Stiahne inštalačku novej verzie (ak ešte nie je) a spustí ju; launcher sa potom zavrie. */
export async function installLauncherUpdate(gameRunning: boolean): Promise<ActionResult> {
  if (gameRunning) return { ok: false, message: 'Najprv ukonči hru – launcher sa pri aktualizácii reštartuje.' };
  if (state.phase !== 'available' && state.phase !== 'ready') return { ok: false, message: 'Žiadna aktualizácia launchera nie je dostupná.' };
  if (!asset) return { ok: false, message: state.message || 'Vydanie nemá inštalačku.' };
  try {
    if (state.phase !== 'ready' || !installer) {
      set({ phase: 'downloading', percent: 0, message: '' });
      installer = await download(asset);
      set({ phase: 'ready', percent: 100 });
    }
    if (!app.isPackaged) return { ok: true, message: `Inštalačka stiahnutá (vývojový režim – nespúšťam): ${installer}` };
    // NSIS od electron-buildera: /S = tichá inštalácia do toho istého priečinka, --force-run = po nej spustí launcher
    const child = spawn(installer, ['/S', '--updated', '--force-run'], { detached: true, stdio: 'ignore', windowsHide: false });
    child.unref();
    setTimeout(() => app.quit(), 400);
    return { ok: true, message: `Inštalujem launcher v${state.latest}… Po dokončení sa sám znova otvorí.` };
  } catch (e) {
    installer = '';
    set({ phase: 'available', percent: 0, message: `Aktualizácia zlyhala: ${errorText(e)}` });
    return { ok: false, message: `Aktualizácia launchera zlyhala: ${errorText(e)}` };
  }
}
