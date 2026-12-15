import type { AutoChannel, ChannelId, PortWatchData, PortWatchScore } from '../shared/types';
import { errorText, isRecord } from './fsutil';

/** Verejné dáta PortWatch VI – skóre z hlásení testerov (PortWatch Lab). */
export const PORTWATCH_URL = 'https://portwatch-vi.xyz/';
const DATA_URL = 'https://portwatch-vi.xyz/data/community.json';

/** GitHub repozitár -> kanál launchera (malými písmenami). */
const REPO_CHANNEL: Readonly<Record<string, ChannelId>> = {
  'skuza-oss/vodka': 'vodka',
  'vglalala/vodka-rdna': 'vodka-rdna',
  'iceboerg00/larp-amd': 'larp-amd-ice',
  'larpcity/larp': 'larp-amd',
  'bybogdy/victory-bogdy': 'victory-bogdy',
};

const HIDDEN_STATUSES: ReadonlySet<string> = new Set(['retired', 'held']);

function num(v: unknown): number | null {
  return typeof v === 'number' && Number.isFinite(v) ? v : null;
}

function str(v: unknown): string {
  return typeof v === 'string' ? v : '';
}

function keys(v: unknown): string[] {
  return isRecord(v) ? Object.keys(v) : [];
}

function parseBuild(key: string, v: unknown): PortWatchScore | null {
  if (!isRecord(v)) return null;
  const lab = isRecord(v['lab']) ? v['lab'] : {};
  const gta = isRecord(v['gta']) ? v['gta'] : {};
  const score = num(lab['score']);
  if (score === null) return null;
  // ukončené (retired) a pozastavené (held) porty – väčšinou zmazané z GitHubu – v launcheri nezobrazujeme
  const status = str(v['status']).toLowerCase();
  if (HIDDEN_STATUSES.has(status)) return null;
  const repo = str(v['repo']);
  const range = Array.isArray(v['fpsRange']) ? v['fpsRange'] : [];
  return {
    key,
    name: str(v['name']) || key,
    repo,
    channel: REPO_CHANNEL[repo.toLowerCase()] ?? null,
    status: str(v['status']),
    score,
    reached: str(lab['reached']),
    playable: lab['playable'] === true,
    fps: num(gta['fps']),
    fpsMin: num(range[0]),
    fpsMax: num(range[1]),
    testers: num(v['testers']) ?? 0,
    reports: num(v['reports']) ?? 0,
    crashesPerHour: num(v['crashesPerHour']),
    rt: str(v['rt']),
    vendors: keys(v['byVendor']),
    oses: keys(v['byOs']),
    vramGb: num(gta['vramGb']),
    ramGb: num(gta['ramGb']),
    render: num(gta['render']),
  };
}

/**
 * Automatické pridávanie portov: aktívny port s verejným GitHub repozitárom, ktorý sa v rebríčku
 * dostane na AUTO_MIN_SCORE % a viac, dostane kanál `auto:<owner>/<repo>` (najviac AUTO_MAX portov).
 * Či sa dá naozaj nainštalovať, rozhodne až zoznam vydaní (potrebuje ZIP pre Windows so SHA-256).
 */
export const AUTO_MIN_SCORE = 80;
const AUTO_MAX = 8;
const REPO_RE = /^[\w.-]+\/[\w.-]+$/;

export function autoChannelOf(repo: string): AutoChannel {
  return `auto:${repo.toLowerCase()}`;
}

/** owner/repo z kanála `auto:owner/repo` (null pre známe kanály). */
export function repoOfAuto(channel: ChannelId): string | null {
  return channel.startsWith('auto:') ? channel.slice(5) : null;
}

export function parsePortWatch(data: unknown): PortWatchData {
  if (!isRecord(data) || !isRecord(data['builds'])) return { updated: '', scores: [], error: 'neočakávaný formát dát' };
  const scores: PortWatchScore[] = [];
  for (const [key, v] of Object.entries(data['builds'])) {
    const s = parseBuild(key, v);
    if (s) scores.push(s);
  }
  scores.sort((a, b) => b.score - a.score || b.testers - a.testers);
  let auto = 0;
  for (const s of scores) {
    if (auto >= AUTO_MAX || s.score < AUTO_MIN_SCORE) break;
    if (s.channel !== null || !REPO_RE.test(s.repo)) continue;
    s.channel = autoChannelOf(s.repo);
    auto++;
  }
  return { updated: str(data['updated']), scores, error: '' };
}

let cache: { at: number; data: PortWatchData } | null = null;

export async function fetchPortWatch(force = false): Promise<PortWatchData> {
  if (!force && cache && Date.now() - cache.at < 10 * 60_000) return cache.data;
  try {
    const res = await fetch(DATA_URL, {
      headers: { 'User-Agent': 'VIce-CZ-SK-Launcher', Accept: 'application/json' },
      signal: AbortSignal.timeout(20000),
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = parsePortWatch((await res.json()) as unknown);
    if (data.scores.length > 0) cache = { at: Date.now(), data };
    return data;
  } catch (e) {
    // pri výpadku radšej staré skóre než žiadne
    if (cache) return { ...cache.data, error: `PortWatch nedostupný (${errorText(e)}), zobrazujem staršie dáta.` };
    return { updated: '', scores: [], error: `PortWatch nedostupný: ${errorText(e)}` };
  }
}
