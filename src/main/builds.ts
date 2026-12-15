import { createHash } from 'node:crypto';
import { promises as fs } from 'node:fs';
import path from 'node:path';
import type { AutoChannel, BuildKind, ChannelId, InstalledBuild, KnownChannel, LarpVariant, LaunchMode, Settings } from '../shared/types';
import { czechState } from './czech';
import { exists, isRecord, listDirs, readJson, readText } from './fsutil';
import { hasIni } from './ini';
import { registerGameProcess } from './system';

export const MARKER = '.sk-launcher.json';

export interface Marker {
  channel: ChannelId;
  version: string;
  tag: string;
  installedAt: string;
}

export const ALL_CHANNELS: readonly KnownChannel[] = ['vodka', 'vodka-rdna', 'larp-amd', 'larp-nvidia', 'larp-arc', 'larp-amd-ice', 'victory-bogdy'];

export function isAutoChannel(v: string): v is AutoChannel {
  return /^auto:[\w.-]+\/[\w.-]+$/.test(v);
}

export function isChannel(v: string): v is ChannelId {
  return (ALL_CHANNELS as readonly string[]).includes(v) || isAutoChannel(v);
}

/** Kanály, medzi ktorými sa dajú prenášať uloženia a nastavenia (rovnaká štruktúra priečinka). */
export function channelFamily(c: ChannelId): string {
  return c === 'larp-amd' || c === 'larp-nvidia' || c === 'larp-arc' ? 'larpcity' : c;
}

export async function readMarker(dir: string): Promise<Marker | null> {
  const raw = await readJson(path.join(dir, MARKER));
  if (!isRecord(raw)) return null;
  const { channel, version, tag, installedAt } = raw;
  if (
    typeof channel === 'string' &&
    isChannel(channel) &&
    typeof version === 'string' &&
    typeof tag === 'string'
  ) {
    return { channel, version, tag, installedAt: typeof installedAt === 'string' ? installedAt : '' };
  }
  return null;
}

export async function writeMarker(dir: string, m: Marker): Promise<void> {
  await fs.writeFile(path.join(dir, MARKER), JSON.stringify(m, null, 2), 'utf8');
}

export function buildId(dir: string): string {
  return createHash('sha1').update(path.resolve(dir).toLowerCase()).digest('hex').slice(0, 12);
}

interface Detected {
  kind: BuildKind;
  channel: ChannelId;
  version: string;
}

/** „LarpCity v1.4-amd-rc.1 - Windows AMD (FULL) [Test]“ -> verzia a variant */
export function parseLarpBuildTxt(text: string): { version: string; variant: LarpVariant } | null {
  const first = text.split(/\r?\n/)[0] ?? '';
  const m = /LarpCity\s+(v\S+)\s+-\s+Windows\s*(AMD|Arc)?/i.exec(first);
  if (!m || !m[1]) return null;
  const v = (m[2] ?? '').toLowerCase();
  const variant: LarpVariant = v === 'amd' ? 'amd' : v === 'arc' ? 'arc' : 'nvidia';
  return { version: m[1], variant };
}

// ---------- automaticky pridané porty ----------

/** Pomocné skripty portov, ktoré nespúšťajú hru (benchmark, diagnostika, logy, príprava…). */
const NOT_START = /bench|doctor|diag|debug|^logs?\b|clean|uninst|setup|install|update|config|prepare|vorbereiten|repair|heap|vr\b|-vr|ohne|no-?rt/i;

async function rootFiles(dir: string): Promise<string[]> {
  try {
    return (await fs.readdir(dir, { withFileTypes: true })).filter((d) => d.isFile()).map((d) => d.name);
  } catch {
    return [];
  }
}

/** Štartovací súbor a režimy Series X / S automaticky pridaného portu. */
async function autoLaunch(dir: string): Promise<{ file: string; modeFiles: Partial<Record<LaunchMode, string>> }> {
  const files = await rootFiles(dir);
  const scripts = files.filter((f) => /\.(cmd|bat)$/i.test(f));
  const modeFiles: Partial<Record<LaunchMode, string>> = {};
  const seriesS = scripts.find((f) => /series[-_ ]?s\b/i.test(f));
  const seriesX = scripts.find((f) => /series[-_ ]?x\b/i.test(f));
  if (seriesS) modeFiles['series-s'] = path.join(dir, seriesS);
  if (seriesX) modeFiles['series-x'] = path.join(dir, seriesX);
  const usable = scripts.filter((f) => !NOT_START.test(f) && f !== seriesS);
  const byLength = (a: string, b: string): number => a.length - b.length;
  const start =
    usable.filter((f) => /^(start|play|run|launch|spustit)/i.test(f)).sort(byLength)[0] ??
    usable.filter((f) => !/launcher/i.test(f)).sort(byLength)[0] ??
    usable.sort(byLength)[0];
  if (start) return { file: path.join(dir, start), modeFiles };
  // bez skriptu: exe v koreni (najprv runtime, potom ich launcher)
  const exes = files.filter((f) => /\.exe$/i.test(f) && !/uninst|setup|crash|update|runtime|helper/i.test(f));
  const exe = exes.filter((f) => !/launcher/i.test(f)).sort(byLength)[0] ?? exes.sort(byLength)[0];
  return { file: exe ? path.join(dir, exe) : path.join(dir, 'start.cmd'), modeFiles };
}

/** Runtime portu podľa názvu repozitára (revive.exe, bin/kestrel-next.exe …) – pre Zastaviť a čas hrania. */
async function registerAutoProcesses(dir: string, channel: AutoChannel): Promise<void> {
  const repo = (channel.split('/').pop() ?? '').toLowerCase().replace(/[^a-z0-9]/g, '');
  if (repo.length < 3) return;
  for (const sub of ['', 'bin']) {
    for (const f of await rootFiles(path.join(dir, sub))) {
      const base = f.toLowerCase().replace(/\.exe$/, '').replace(/[^a-z0-9]/g, '');
      if (/\.exe$/i.test(f) && !/launcher|setup|uninst/i.test(f) && (base.includes(repo.slice(0, 5)) || repo.includes(base))) {
        registerGameProcess(f);
      }
    }
  }
}

async function detect(dir: string): Promise<Detected | null> {
  const marker = await readMarker(dir);
  if (marker && isAutoChannel(marker.channel)) {
    // fork VODKA s vodka.exe dostane plný panel nastavení VODKA; ostatné INI nastavenia
    const kind: BuildKind = exists(path.join(dir, 'vodka.exe')) ? 'vodka' : 'generic';
    return { kind, channel: marker.channel, version: marker.version };
  }
  // Verziu určuje súbor buildu (CHANGELOG.md / BUILD.txt); značka launchera je len záloha.
  if (exists(path.join(dir, 'vodka.exe'))) {
    const readme = (await readText(path.join(dir, 'README.md'))) ?? '';
    const channel: ChannelId =
      marker?.channel === 'vodka-rdna' || /^#\s*vodka-rdna/m.test(readme) ? 'vodka-rdna' : 'vodka';
    const log = (await readText(path.join(dir, 'CHANGELOG.md'))) ?? '';
    const m = /^##\s+v?(\d+\.\d+\.\d+[\w.-]*)/m.exec(log);
    const fallback = marker && marker.channel === channel ? marker.version : '?';
    return { kind: 'vodka', channel, version: m && m[1] ? `v${m[1]}` : fallback };
  }
  if (exists(path.join(dir, 'victory-amd.exe'))) {
    // VIctory Bogdy: verziu nesie len značka launchera (ZIP má build-info.json bez čísla verzie)
    return { kind: 'victory', channel: 'victory-bogdy', version: marker?.channel === 'victory-bogdy' ? marker.version : '?' };
  }
  if (exists(path.join(dir, 'bin', 'larp.exe'))) {
    // larp-amd (iceboerg00): „larp.exe built from github.com/iceboerg00/larp-amd, tag amd-4.7.4, …“
    const buildTxt = (await readText(path.join(dir, 'BUILD.txt'))) ?? '';
    const ice = /iceboerg00\/larp-amd,\s*tag\s+(\S+?),/i.exec(buildTxt);
    if (ice?.[1] || marker?.channel === 'larp-amd-ice') {
      return { kind: 'larp', channel: 'larp-amd-ice', version: ice?.[1] ?? marker?.version ?? '?' };
    }
    const parsed = parseLarpBuildTxt(buildTxt);
    const variant: LarpVariant = parsed?.variant ?? (marker?.channel === 'larp-amd' ? 'amd' : marker?.channel === 'larp-arc' ? 'arc' : 'nvidia');
    const channel: ChannelId = `larp-${variant}`;
    return { kind: 'larp', channel, version: parsed?.version ?? marker?.version ?? '?' };
  }
  return null;
}

function launchFileFor(kind: BuildKind, channel: ChannelId, dir: string, s: Settings): string {
  // VIctory Bogdy: PLAY.cmd (game-folder.txt zapíše launcher, PowerShell 7 je podmienka portu)
  if (kind === 'victory') return path.join(dir, 'PLAY.cmd');
  if (kind === 'vodka') {
    const gui = path.join(dir, 'vodka-launcher.exe');
    return exists(gui) ? gui : path.join(dir, 'vodka.exe');
  }
  // larp-amd má vlastný grafický launcher (nastavenia, F10, odporúčané nastavenia pre PC)
  if (channel === 'larp-amd-ice') return path.join(dir, 'launcher.cmd');
  return path.join(dir, `${s.larpPreset}.cmd`);
}

/** Larp buildy majú series-x.cmd / series-s.cmd; larp-amd navyše vlastný launcher.cmd (predvolený). */
function modesFor(kind: BuildKind, channel: ChannelId, dir: string): LaunchMode[] {
  // VODKA: Series X / S = priame spustenie launcherom (bez ich launchera), default = ich vodka-launcher.exe
  if (kind === 'vodka') return exists(path.join(dir, 'vodka-launcher.exe')) ? ['series-x', 'series-s', 'default'] : ['series-x', 'series-s'];
  if (kind !== 'larp') return [];
  const series: LaunchMode[] = (['series-s', 'series-x'] as const).filter((m) => exists(path.join(dir, `${m}.cmd`)));
  if (series.length === 0) return [];
  return channel === 'larp-amd-ice' ? ['default', ...series] : series;
}

/** Súbor pre zvolený spôsob spustenia (neexistujúci režim = predvolený súbor). */
export function launchFileForMode(b: InstalledBuild, mode: LaunchMode): string {
  const own = b.modeFiles[mode];
  if (own) return own;
  if (mode !== 'default' && b.modes.includes(mode)) return path.join(b.dir, `${mode}.cmd`);
  return b.launchFile;
}

/** Spustenie automaticky pridaného portu (nie fork VODKA): štartovací skript + prípadné Series S / X. */
async function autoBuildLaunch(
  dir: string,
  channel: AutoChannel,
): Promise<{ launchFile: string; modes: LaunchMode[]; modeFiles: Partial<Record<LaunchMode, string>> }> {
  await registerAutoProcesses(dir, channel);
  const l = await autoLaunch(dir);
  const modeFiles: Partial<Record<LaunchMode, string>> = { ...l.modeFiles };
  const modes: LaunchMode[] = [];
  if (modeFiles['series-x'] || modeFiles['series-s']) {
    // štartovací skript je Series X, ak port nemá samostatný series-x skript
    if (!modeFiles['series-x']) modeFiles['series-x'] = l.file;
    modes.push('series-x', 'series-s');
  }
  return { launchFile: modeFiles['series-x'] ?? l.file, modes, modeFiles };
}

function isInside(child: string, parent: string): boolean {
  const rel = path.relative(path.resolve(parent), path.resolve(child));
  return rel !== '' && !rel.startsWith('..') && !path.isAbsolute(rel);
}

/** Priečinky, kde hľadáme buildy: priečinok launchera, priečinok hry, ručne pridané a AmericasLauncher. */
async function candidateDirs(s: Settings): Promise<string[]> {
  const dirs: string[] = [];
  if (s.buildsDir) dirs.push(...(await listDirs(s.buildsDir)));
  if (s.gameDir) dirs.push(...(await listDirs(s.gameDir)));
  dirs.push(...s.extraBuildDirs);
  const local = process.env['LOCALAPPDATA'];
  if (local) dirs.push(path.join(local, 'AmericasLauncher', 'sources', 'vodka', 'target', 'release'));
  const seen = new Set<string>();
  return dirs.filter((d) => {
    const k = path.resolve(d).toLowerCase();
    if (seen.has(k)) return false;
    seen.add(k);
    return true;
  });
}

/** Skripty portov na prípravu shaderov bez spustenia hry (VIctory: PREPARAR.cmd). */
const PREPARE_FILES: readonly string[] = ['PREPARE.cmd', 'PREPARAR.cmd', 'prepare-shaders.cmd', 'prepare.cmd'];

function prepareFileIn(dir: string): string {
  const f = PREPARE_FILES.map((n) => path.join(dir, n)).find((p) => exists(p));
  return f ?? '';
}

export async function scanBuilds(s: Settings): Promise<InstalledBuild[]> {
  const out: InstalledBuild[] = [];
  for (const dir of await candidateDirs(s)) {
    const d = await detect(dir);
    if (!d) continue;
    const auto = isAutoChannel(d.channel) && d.kind === 'generic' ? await autoBuildLaunch(dir, d.channel) : null;
    out.push({
      id: buildId(dir),
      kind: d.kind,
      channel: d.channel,
      name: path.basename(dir),
      version: d.version,
      dir,
      launchFile: auto ? auto.launchFile : launchFileFor(d.kind, d.channel, dir, s),
      managed: s.buildsDir !== '' && isInside(dir, s.buildsDir),
      czech: await czechState(dir, s),
      update: null,
      modes: auto ? auto.modes : modesFor(d.kind, d.channel, dir),
      modeFiles: auto ? auto.modeFiles : {},
      // VODKA má vlastný panel nastavení, ostatné porty upravujú svoje INI súbory
      hasIni: d.kind !== 'vodka' && (await hasIni({ dir, kind: d.kind, channel: d.channel })),
      prepareFile: d.kind === 'vodka' ? '' : prepareFileIn(dir),
    });
  }
  return out.sort((a, b) => a.name.localeCompare(b.name));
}

export async function findBuild(s: Settings, id: string): Promise<InstalledBuild | null> {
  return (await scanBuilds(s)).find((b) => b.id === id) ?? null;
}
