import { app } from 'electron';
import { promises as fs } from 'node:fs';
import path from 'node:path';
import type { AutoChannel, ChannelId, GpuVendor, LarpVariant, ReleaseAsset, ReleaseList, RemoteRelease } from '../shared/types';
import { errorText, isRecord } from './fsutil';
import { githubAuthHeaders, githubTokenRejected } from './github';
import { fetchPortWatch, repoOfAuto } from './portwatch';
import { systemInfo } from './system';

/**
 * Zdroj vydaní. GitHub API má bez prihlásenia limit 60 požiadaviek za hodinu (zdieľaný na IP),
 * preto: podmienené požiadavky s ETag (odpoveď 304 sa do limitu nepočíta), pri 403/429 verejné
 * stránky GitHubu (releases.atom + expanded_assets, bez limitu API) a nakoniec uložený zoznam z disku.
 */
type Source = { kind: 'github'; repo: string } | { kind: 'gitea'; url: string };

/** Oficiálne zdroje vydaní (prvý je hlavný, ďalšie záložné). Obsahujú len runtime, nie herné súbory. */
const VODKA_SOURCES: readonly Source[] = [
  { kind: 'github', repo: 'skuza-oss/vodka' },
  { kind: 'gitea', url: 'https://git.gtahub.st/api/v1/repos/skuza/vodka/releases?limit=15' },
];
/** GitHub repozitár larpcity/larp zmazal DMCA (12/2026) – ostal len ich vlastný server. */
const LARP_SOURCES: readonly Source[] = [{ kind: 'gitea', url: 'https://git.larpcity.xyz/api/v1/repos/larpcity/larp/releases?limit=30' }];
/** Buildy s najvyšším skóre na PortWatch. */
const VODKA_RDNA_SOURCES: readonly Source[] = [{ kind: 'github', repo: 'VGLALALA/vodka-rdna' }];
const LARP_AMD_ICE_SOURCES: readonly Source[] = [{ kind: 'github', repo: 'iceboerg00/larp-amd' }];
const VICTORY_SOURCES: readonly Source[] = [{ kind: 'github', repo: 'ByBogdy/victory-bogdy' }];

const UA = 'VIce-CZ-SK-Launcher';
const TIMEOUT = 20000;

interface RawAsset {
  name: string;
  url: string;
  size: number;
  digest: string | null;
}

interface RawRelease {
  tag: string;
  title: string;
  prerelease: boolean;
  draft: boolean;
  publishedAt: string;
  pageUrl: string;
  notes: string;
  assets: RawAsset[];
}

function s(v: unknown): string {
  return typeof v === 'string' ? v : '';
}

function parseRelease(v: unknown): RawRelease | null {
  if (!isRecord(v) || typeof v['tag_name'] !== 'string') return null;
  const assets: RawAsset[] = [];
  if (Array.isArray(v['assets'])) {
    for (const a of v['assets']) {
      if (!isRecord(a) || typeof a['name'] !== 'string' || typeof a['browser_download_url'] !== 'string') continue;
      const digest = s(a['digest']);
      assets.push({
        name: a['name'],
        url: a['browser_download_url'],
        size: typeof a['size'] === 'number' ? a['size'] : 0,
        digest: digest.startsWith('sha256:') ? digest.slice(7).toLowerCase() : null,
      });
    }
  }
  return {
    tag: v['tag_name'],
    title: s(v['name']) || v['tag_name'],
    prerelease: v['prerelease'] === true,
    draft: v['draft'] === true,
    publishedAt: s(v['published_at']) || s(v['created_at']),
    pageUrl: s(v['html_url']),
    notes: s(v['body']),
    assets,
  };
}

function parseReleaseArray(data: unknown): RawRelease[] {
  if (!Array.isArray(data)) throw new Error('neočakávaná odpoveď');
  return data.map(parseRelease).filter((r): r is RawRelease => r !== null && !r.draft);
}

// ---------- uložený zoznam vydaní (disk) ----------

interface CacheEntry {
  etag: string;
  at: number;
  releases: RawRelease[];
}

let diskCache: Map<string, CacheEntry> | null = null;

function cacheFile(): string {
  return path.join(app.getPath('userData'), 'releases-cache.json');
}

function parseCachedAsset(v: unknown): RawAsset | null {
  if (!isRecord(v) || typeof v['name'] !== 'string' || typeof v['url'] !== 'string') return null;
  return {
    name: v['name'],
    url: v['url'],
    size: typeof v['size'] === 'number' ? v['size'] : 0,
    digest: typeof v['digest'] === 'string' ? v['digest'] : null,
  };
}

function parseCachedRelease(v: unknown): RawRelease | null {
  if (!isRecord(v) || typeof v['tag'] !== 'string') return null;
  const assets = Array.isArray(v['assets']) ? v['assets'].map(parseCachedAsset).filter((a): a is RawAsset => a !== null) : [];
  return {
    tag: v['tag'],
    title: s(v['title']) || v['tag'],
    prerelease: v['prerelease'] === true,
    draft: false,
    publishedAt: s(v['publishedAt']),
    pageUrl: s(v['pageUrl']),
    notes: s(v['notes']),
    assets,
  };
}

async function loadCache(): Promise<Map<string, CacheEntry>> {
  if (diskCache) return diskCache;
  diskCache = new Map();
  try {
    const raw: unknown = JSON.parse(await fs.readFile(cacheFile(), 'utf8'));
    if (isRecord(raw)) {
      for (const [key, v] of Object.entries(raw)) {
        if (!isRecord(v) || !Array.isArray(v['releases'])) continue;
        diskCache.set(key, {
          etag: s(v['etag']),
          at: typeof v['at'] === 'number' ? v['at'] : 0,
          releases: v['releases'].map(parseCachedRelease).filter((r): r is RawRelease => r !== null),
        });
      }
    }
  } catch {
    /* prvé spustenie alebo poškodený súbor – začneme odznova */
  }
  return diskCache;
}

async function storeCache(key: string, entry: CacheEntry): Promise<void> {
  const cache = await loadCache();
  cache.set(key, entry);
  try {
    await fs.mkdir(path.dirname(cacheFile()), { recursive: true });
    await fs.writeFile(cacheFile(), JSON.stringify(Object.fromEntries(cache)), 'utf8');
  } catch {
    /* uloženie je len pomôcka */
  }
}

// ---------- GitHub: API s ETag, záložne verejné stránky ----------

const PRERELEASE_TAG = /(?:^|[-_.])(?:pre|rc|beta|alpha|test|preview)(?:[-_.\d]|$)/i;

function decodeEntities(t: string): string {
  return t
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&#x27;/g, "'")
    .replace(/&#(\d+);/g, (_m, n: string) => String.fromCodePoint(Number(n)))
    .replace(/&amp;/g, '&');
}

/** HTML zoznamu zmien z atom feedu -> čitateľný text. */
function htmlToText(html: string): string {
  return decodeEntities(
    decodeEntities(html)
      .replace(/<br\s*\/?>/gi, '\n')
      .replace(/<li[^>]*>/gi, '- ')
      .replace(/<\/(p|li|h\d|ul|ol|pre|div)>/gi, '\n')
      .replace(/<[^>]+>/g, ''),
  )
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

function tagOf(entry: string, repo: string): string | null {
  const m = /href="https:\/\/github\.com\/([^"]+)\/releases\/tag\/([^"]+)"/.exec(entry);
  if (!m || !m[1] || !m[2] || m[1].toLowerCase() !== repo.toLowerCase()) return null;
  return decodeURIComponent(m[2]);
}

/** Súbory vydania zo stránky expanded_assets (názov, odkaz, digest sha256). */
async function githubHtmlAssets(repo: string, tag: string): Promise<RawAsset[]> {
  const url = `https://github.com/${repo}/releases/expanded_assets/${encodeURIComponent(tag)}`;
  const res = await fetch(url, { headers: { 'User-Agent': UA }, signal: AbortSignal.timeout(TIMEOUT) });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const html = await res.text();
  const assets: RawAsset[] = [];
  const re = /href="(\/[^"]+\/releases\/download\/[^"]+)"/g;
  const hits: { href: string; at: number }[] = [];
  for (let m = re.exec(html); m; m = re.exec(html)) if (m[1]) hits.push({ href: m[1], at: m.index });
  for (let i = 0; i < hits.length; i++) {
    const hit = hits[i];
    if (!hit) continue;
    const name = decodeURIComponent(hit.href.split('/').pop() ?? '');
    if (!name || assets.some((a) => a.name === name)) continue;
    const block = html.slice(hit.at, hits[i + 1]?.at ?? html.length);
    const digest = /sha256:([0-9a-f]{64})/i.exec(block)?.[1] ?? null;
    assets.push({ name, url: `https://github.com${decodeEntities(hit.href)}`, size: 0, digest: digest ? digest.toLowerCase() : null });
  }
  return assets;
}

/** Záloha bez API: releases.atom (posledných 10 vydaní) + súbory každého vydania. */
async function githubHtmlReleases(repo: string): Promise<RawRelease[]> {
  const res = await fetch(`https://github.com/${repo}/releases.atom`, { headers: { 'User-Agent': UA }, signal: AbortSignal.timeout(TIMEOUT) });
  if (!res.ok) throw new Error(`releases.atom HTTP ${res.status}`);
  const xml = await res.text();
  const entries = xml.match(/<entry>[\s\S]*?<\/entry>/g) ?? [];
  const out = await Promise.all(
    entries.slice(0, 10).map(async (entry): Promise<RawRelease | null> => {
      const tag = tagOf(entry, repo);
      if (!tag) return null;
      const title = decodeEntities(/<title>([\s\S]*?)<\/title>/.exec(entry)?.[1] ?? tag).trim();
      const assets = await githubHtmlAssets(repo, tag);
      return {
        tag,
        title: title || tag,
        // atom feed neuvádza „pre-release“ – odhad podľa názvu značky
        prerelease: PRERELEASE_TAG.test(tag),
        draft: false,
        publishedAt: /<updated>([^<]+)<\/updated>/.exec(entry)?.[1] ?? '',
        pageUrl: `https://github.com/${repo}/releases/tag/${encodeURIComponent(tag)}`,
        notes: htmlToText(/<content[^>]*>([\s\S]*?)<\/content>/.exec(entry)?.[1] ?? ''),
        assets,
      };
    }),
  );
  const list = out.filter((r): r is RawRelease => r !== null);
  if (list.length === 0) throw new Error('releases.atom bez vydaní');
  // <updated> je čas poslednej úpravy; feed je však zoradený podľa vydania – poradie zachováme
  let prev = Number.POSITIVE_INFINITY;
  for (const r of list) {
    const t = Date.parse(r.publishedAt);
    const fixed = Number.isFinite(t) ? Math.min(t, prev - 1000) : prev - 1000;
    if (Number.isFinite(fixed)) r.publishedAt = new Date(fixed).toISOString();
    prev = fixed;
  }
  return list;
}

async function fetchGithub(repo: string): Promise<RawRelease[]> {
  const key = `gh:${repo.toLowerCase()}`;
  const cached = (await loadCache()).get(key);
  const headers: Record<string, string> = { 'User-Agent': UA, Accept: 'application/vnd.github+json', ...(await githubAuthHeaders()) };
  if (cached?.etag) headers['If-None-Match'] = cached.etag;
  let apiError = '';
  try {
    let res = await fetch(`https://api.github.com/repos/${repo}/releases?per_page=15`, { headers, signal: AbortSignal.timeout(TIMEOUT) });
    if ((res.status === 401 || res.status === 403 || res.status === 429) && headers['Authorization']) {
      // 401: spoločný token zrušený – vypne sa; 403/429: jeho spoločný limit je minutý –
      // skúsi sa to bez tokenu (vlastný limit 60/h na IP hráča)
      if (res.status === 401) await githubTokenRejected();
      delete headers['Authorization'];
      res = await fetch(`https://api.github.com/repos/${repo}/releases?per_page=15`, { headers, signal: AbortSignal.timeout(TIMEOUT) });
    }
    if (res.status === 304 && cached) {
      await storeCache(key, { ...cached, at: Date.now() });
      return cached.releases;
    }
    if (res.ok) {
      const releases = parseReleaseArray((await res.json()) as unknown);
      await storeCache(key, { etag: res.headers.get('etag') ?? '', at: Date.now(), releases });
      return releases;
    }
    apiError = res.status === 403 || res.status === 429 ? `limit GitHub API (HTTP ${res.status})` : `HTTP ${res.status}`;
  } catch (e) {
    apiError = errorText(e);
  }
  try {
    const releases = await githubHtmlReleases(repo);
    // etag ostáva z API, aby ďalšia požiadavka mohla dostať lacnú odpoveď 304
    await storeCache(key, { etag: cached?.etag ?? '', at: Date.now(), releases });
    return releases;
  } catch (e) {
    if (cached && cached.releases.length > 0) return cached.releases;
    throw new Error(`${apiError}; ${errorText(e)}`);
  }
}

async function fetchGitea(url: string): Promise<RawRelease[]> {
  const key = `gitea:${url}`;
  try {
    const res = await fetch(url, { headers: { 'User-Agent': UA, Accept: 'application/json' }, signal: AbortSignal.timeout(TIMEOUT) });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const releases = parseReleaseArray((await res.json()) as unknown);
    await storeCache(key, { etag: '', at: Date.now(), releases });
    return releases;
  } catch (e) {
    const cached = (await loadCache()).get(key);
    if (cached && cached.releases.length > 0) return cached.releases;
    throw e;
  }
}

function sourceName(src: Source): string {
  return src.kind === 'github' ? `github.com/${src.repo}` : new URL(src.url).host;
}

async function fetchFirst(sources: readonly Source[], errors: string[]): Promise<RawRelease[]> {
  const failed: string[] = [];
  for (const src of sources) {
    try {
      const list = src.kind === 'github' ? await fetchGithub(src.repo) : await fetchGitea(src.url);
      if (list.length > 0) return list;
      failed.push(`${sourceName(src)}: žiadne vydania`);
    } catch (e) {
      failed.push(`${sourceName(src)}: ${errorText(e)}`);
    }
  }
  // chybu hlásime len vtedy, keď nevyšiel žiadny zdroj (záložný zdroj stačí)
  errors.push(...failed);
  return [];
}

// ---------- prevod na vydania launchera ----------

function toAsset(a: RawAsset): ReleaseAsset {
  return { name: a.name, url: a.url, size: a.size, sha256: a.digest };
}

function sumsUrl(r: RawRelease): string | null {
  return r.assets.find((a) => a.name === 'SHA256SUMS.txt')?.url ?? null;
}

function single(r: RawRelease, channel: ChannelId, zip: RawAsset, version: string): RemoteRelease {
  return {
    channel,
    tag: r.tag,
    version,
    title: r.title,
    prerelease: r.prerelease,
    publishedAt: r.publishedAt,
    pageUrl: r.pageUrl,
    notes: r.notes,
    full: toAsset(zip),
    update: null,
    sumsUrl: sumsUrl(r),
  };
}

function vodkaReleases(raw: RawRelease[], channel: 'vodka' | 'vodka-rdna', assetName: string): RemoteRelease[] {
  const out: RemoteRelease[] = [];
  for (const r of raw) {
    const zip = r.assets.find((a) => a.name === assetName);
    if (zip) out.push(single(r, channel, zip, r.tag.startsWith('v') ? r.tag : `v${r.tag}`));
  }
  return out;
}

/** larp-v1.4-amd-rc.1-windows-amd-FULL.zip -> { version: v1.4-amd-rc.1, variant: amd, kind: FULL } */
const LARP_ASSET = /^larp-(.+)-windows(?:-(amd|arc))?-(FULL|UPDATE)\.zip$/i;

function larpReleases(raw: RawRelease[]): RemoteRelease[] {
  const out: RemoteRelease[] = [];
  for (const r of raw) {
    const byVariant = new Map<LarpVariant, { version: string; full?: RawAsset; update?: RawAsset }>();
    for (const a of r.assets) {
      const m = LARP_ASSET.exec(a.name);
      if (!m || !m[1] || !m[3]) continue;
      const v = (m[2] ?? '').toLowerCase();
      const variant: LarpVariant = v === 'amd' ? 'amd' : v === 'arc' ? 'arc' : 'nvidia';
      const entry = byVariant.get(variant) ?? { version: m[1] };
      if (m[3].toUpperCase() === 'FULL') entry.full = a;
      else entry.update = a;
      byVariant.set(variant, entry);
    }
    for (const [variant, e] of byVariant) {
      if (!e.full) continue;
      out.push({ ...single(r, `larp-${variant}`, e.full, e.version), update: e.update ? toAsset(e.update) : null });
    }
  }
  return out;
}

/** larp-amd (iceboerg00): jeden zip „larp-amd-4.7.4.zip“, tag „amd-4.7.4“; kontrolný súčet z digestu GitHubu. */
function larpAmdIceReleases(raw: RawRelease[]): RemoteRelease[] {
  const out: RemoteRelease[] = [];
  for (const r of raw) {
    const zip = r.assets.find((a) => /^larp-amd-.+\.zip$/i.test(a.name));
    if (zip) out.push(single(r, 'larp-amd-ice', zip, r.tag));
  }
  return out;
}

/** VIctory Bogdy: „victory-bogdy-v2.4.0-windows-x64-x86-64-v3.zip“; vydania „launcher-v*“ (ich launcher) preskočíme. */
function victoryReleases(raw: RawRelease[]): RemoteRelease[] {
  const out: RemoteRelease[] = [];
  for (const r of raw) {
    const zip = r.assets.find((a) => /^victory-bogdy-v.+-windows-x64.*\.zip$/i.test(a.name));
    if (zip) out.push(single(r, 'victory-bogdy', zip, r.tag.startsWith('v') ? r.tag : `v${r.tag}`));
  }
  return out;
}

// ---------- automaticky pridané porty (z rebríčka PortWatch) ----------

/** Súbory, ktoré nie sú build pre Windows (Linux, zdrojáky, diagnostika, samostatné aktualizácie…). */
const NOT_WINDOWS = /linux|macos|darwin|osx|flatpak|appimage|source|\bsrc\b|symbols|pdb|debug|diagnostic|update|patch|steamdeck|proton/i;
const VENDOR_WORDS: Readonly<Record<Exclude<GpuVendor, ''>, RegExp>> = {
  AMD: /amd|radeon|rdna|rx\d/i,
  NVIDIA: /nvidia|geforce|rtx|cuda/i,
  Intel: /intel|\barc\b|xe\b/i,
};

/** Najvhodnejší ZIP vydania pre Windows a túto grafickú kartu (null = vydanie nemá ZIP pre Windows). */
function pickAutoZip(r: RawRelease, vendor: GpuVendor): RawAsset | null {
  let best: { a: RawAsset; score: number } | null = null;
  for (const a of r.assets) {
    if (!/\.zip$/i.test(a.name) || NOT_WINDOWS.test(a.name)) continue;
    let score = 0;
    if (/win|windows|x64|amd64|win64/i.test(a.name)) score += 2;
    if (/full/i.test(a.name)) score += 1;
    for (const [v, re] of Object.entries(VENDOR_WORDS)) {
      // „amd64“ nie je značka karty
      if (re.test(a.name.replace(/amd64/gi, ''))) score += v === vendor ? 4 : -6;
    }
    if (!best || score > best.score) best = { a, score };
  }
  return best ? best.a : null;
}

function autoReleases(raw: RawRelease[], channel: AutoChannel, vendor: GpuVendor): { list: RemoteRelease[]; reason: string } {
  const out: RemoteRelease[] = [];
  let installers = false;
  for (const r of raw) {
    const zip = pickAutoZip(r, vendor);
    if (zip) out.push(single(r, channel, zip, r.tag));
    else if (r.assets.some((a) => /\.(msi|exe)$/i.test(a.name))) installers = true;
  }
  if (out.length > 0) return { list: out, reason: '' };
  if (raw.length === 0) return { list: out, reason: 'Port zatiaľ nemá verejné vydania na GitHube.' };
  return {
    list: out,
    reason: installers
      ? 'Port vydáva len vlastnú inštalačku (.msi / .exe) – launcher ju z bezpečnosti nespúšťa. Stiahni ju zo stránky vydania.'
      : 'Vydania portu nemajú ZIP pre Windows (napr. len Linux).',
  };
}

let cache: { at: number; key: string; list: ReleaseList } | null = null;

/**
 * Vydania všetkých portov. `extraAuto` = automaticky pridané porty, ktoré máš nainštalované, aj keď už
 * vypadli z vrchu rebríčka (aby sa dali ďalej aktualizovať).
 */
export async function listReleases(includeTest: boolean, force = false, extraAuto: readonly AutoChannel[] = []): Promise<ReleaseList> {
  const pw = await fetchPortWatch();
  const autos = [
    ...new Set([...pw.scores.map((x) => x.channel).filter((c): c is AutoChannel => c !== null && c.startsWith('auto:')), ...extraAuto]),
  ];
  const key = `${includeTest}|${autos.join(',')}`;
  if (!force && cache && cache.key === key && Date.now() - cache.at < 5 * 60_000) return cache.list;
  const errors: string[] = [];
  const vendor = (await systemInfo()).gpuVendor;
  const [v, l, vr, li, vb, ...auto] = await Promise.all([
    fetchFirst(VODKA_SOURCES, errors),
    fetchFirst(LARP_SOURCES, errors),
    fetchFirst(VODKA_RDNA_SOURCES, errors),
    fetchFirst(LARP_AMD_ICE_SOURCES, errors),
    fetchFirst(VICTORY_SOURCES, errors),
    // chyba jedného automatického portu sa ukáže pri ňom, nie ako chyba celého zoznamu
    ...autos.map(async (c) => {
      try {
        return { c, raw: await fetchGithub(repoOfAuto(c) ?? ''), error: '', removed: false };
      } catch (e) {
        return { c, raw: [] as RawRelease[], error: `Vydania sa nepodarilo načítať (${errorText(e)}).`, removed: await repoGone(repoOfAuto(c) ?? '') };
      }
    }),
  ]);
  const unsupported: Record<string, string> = {};
  const removed: string[] = [];
  const autoList: RemoteRelease[] = [];
  for (const a of auto) {
    if (a.removed) {
      removed.push(a.c);
      continue;
    }
    const r = autoReleases(a.raw, a.c, vendor);
    autoList.push(...r.list);
    const reason = a.error || r.reason;
    if (reason) unsupported[a.c] = reason;
  }
  const releases = [
    ...vodkaReleases(v, 'vodka', 'vodka-win64.zip'),
    ...vodkaReleases(vr, 'vodka-rdna', 'vodka-rdna-win64.zip'),
    ...larpReleases(l),
    ...larpAmdIceReleases(li),
    ...victoryReleases(vb),
    ...autoList,
  ]
    .filter((r) => includeTest || !r.prerelease)
    .sort((a, b) => b.publishedAt.localeCompare(a.publishedAt));
  const list: ReleaseList = { releases, errors, unsupported, removed };
  cache = { at: Date.now(), key, list };
  return list;
}

/** Repozitár už na GitHube nie je (zmazaný, DMCA, súkromný) – overené cez verejnú stránku, nie API. */
async function repoGone(repo: string): Promise<boolean> {
  if (!repo) return true;
  try {
    const res = await fetch(`https://github.com/${repo}`, { method: 'HEAD', headers: { 'User-Agent': UA }, signal: AbortSignal.timeout(TIMEOUT) });
    return res.status === 404 || res.status === 451;
  } catch {
    return false;
  }
}

export function latestFor(list: ReleaseList, channel: ChannelId): RemoteRelease | null {
  return list.releases.find((r) => r.channel === channel) ?? null;
}

/** Čísla z verzie: „v1.4-amd-rc.1“ -> [1, 4, 1]; „amd-4.7.4“ -> [4, 7, 4]. */
function versionNumbers(v: string): number[] {
  return (v.match(/\d+/g) ?? []).map(Number);
}

function compareVersions(a: string, b: string): number {
  const x = versionNumbers(a);
  const y = versionNumbers(b);
  for (let i = 0; i < Math.max(x.length, y.length); i++) {
    const d = (x[i] ?? -1) - (y[i] ?? -1);
    if (d !== 0) return d;
  }
  return 0;
}

/**
 * Najnovšie vydanie kanála, ak je naozaj novšie než nainštalovaná verzia. Nikdy neponúkne
 * staršiu verziu (napr. keď záložný server zaostáva za GitHubom).
 */
export function updateFor(list: ReleaseList, channel: ChannelId, installed: string): RemoteRelease | null {
  const latest = latestFor(list, channel);
  if (!latest || latest.version.toLowerCase() === installed.toLowerCase()) return null;
  if (installed === '?') return latest;
  const current = list.releases.find((r) => r.channel === channel && r.version.toLowerCase() === installed.toLowerCase());
  if (current) return latest.publishedAt > current.publishedAt ? latest : null;
  return compareVersions(latest.version, installed) > 0 ? latest : null;
}

/** Hash zo SHA256SUMS.txt („<hash>  <súbor>“), ak ho vydanie má; inak digest z GitHubu. */
export async function expectedSha256(rel: RemoteRelease, asset: ReleaseAsset): Promise<string | null> {
  if (rel.sumsUrl) {
    try {
      const res = await fetch(rel.sumsUrl, { headers: { 'User-Agent': UA }, signal: AbortSignal.timeout(TIMEOUT) });
      if (res.ok) {
        for (const line of (await res.text()).split(/\r?\n/)) {
          const m = /^([0-9a-fA-F]{64})\s+\*?(.+)$/.exec(line.trim());
          if (m && m[1] && m[2] && fileName(m[2]) === asset.name) return m[1].toLowerCase();
        }
      }
    } catch {
      /* skúsime digest */
    }
  }
  return asset.sha256;
}

function fileName(p: string): string {
  const parts = p.trim().split(/[\\/]/);
  return parts[parts.length - 1] ?? p;
}
