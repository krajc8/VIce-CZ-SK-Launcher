/**
 * Priame spustenie VODKA / vodka-rdna bez ich launchera (vodka-launcher.exe).
 *
 * Ich launcher (Tauri, GPL-3.0, launcher/src-tauri/src/process/environment.rs) len:
 *  1. prečíta launcher-config.json (paths + launch),
 *  2. nastaví premenné LARP_* a spustí `vodka.exe run <hra> --execute --console … -- [-skipToIIS]`.
 * Grafiku (upscaler, limit FPS, …) číta vodka.exe sám z <data>/7952987A/settings.ini (to isté robí menu F10).
 * Rovnaké súbory používame aj my, takže nastavenia ostanú zhodné s ich launcherom.
 */
import { execFile } from 'node:child_process';
import { promises as fs } from 'node:fs';
import path from 'node:path';
import type { GpuVendor, InstalledBuild, Settings, VodkaChoice, VodkaRuntime, VodkaSettingDef, VodkaSetup } from '../shared/types';
import { exists, isDir, isRecord, readText } from './fsutil';
import type { RunStep } from './runner';
import { writePrepareMark, type PrepareMode } from './prepmark';

export const GAME_EXE = 'game_scarlett_master.exe';
const TITLE_ID = '7952987A';
const CONFIG = 'launcher-config.json';

// ---------- definície nastavení ----------

type LaunchKind = 'bool' | 'str' | 'int' | 'optInt';

interface LaunchDef extends VodkaSettingDef {
  kind: LaunchKind;
  /** predvolená hodnota z LaunchOptions::default (ako text pre UI) */
  def: string;
}

const ch = (value: string, label: string): VodkaChoice => ({ value, label });
const ONOFF: VodkaChoice[] = [ch('on', 'Zapnuté'), ch('off', 'Vypnuté')];
const DEF = ch('default', 'Predvolené');
const SW: VodkaChoice[] = [DEF, ch('on', 'Zapnuté'), ch('off', 'Vypnuté')];
const pct = (xs: string[]): VodkaChoice[] => [DEF, ...xs.map((x) => ch(x, x))];
const DENSITY = ['0%', '10%', '25%', '40%', '50%', '65%', '75%', '85%', '100%', '125%', '150%'];

function launch(key: string, group: VodkaSettingDef['group'], label: string, help: string, kind: LaunchKind, def: string, choices: VodkaChoice[]): LaunchDef {
  return { key, source: 'launch', group, label, help, kind, def, choices };
}

function picture(key: string, group: VodkaSettingDef['group'], label: string, help: string, choices: VodkaChoice[]): VodkaSettingDef {
  return { key, source: 'picture', group, label, help, choices };
}

const LAUNCH_DEFS: readonly LaunchDef[] = [
  launch('resolution', 'display', 'Rozlíšenie', 'Výstupné rozlíšenie hry (okno a obraz).', 'str', 'default', [
    ch('default', 'Predvolené (hry)'),
    ...['3840x2160', '3440x1440', '2560x1600', '2560x1440', '1920x1200', '1920x1080', '1680x1050', '1664x936', '1280x800', '1280x720'].map((r) => ch(r, r.replace('x', ' × '))),
  ]),
  launch('skipIntro', 'display', 'Preskočiť úvodné videá', 'Hra začne rovno úvodnou obrazovkou.', 'bool', 'on', ONOFF),
  launch('ultrawide', 'display', 'Ultrawide (21:9, 32:9)', 'Rozlíšenie a rozhranie podľa monitora (VI-Ultrawide).', 'bool', 'off', ONOFF),
  launch('allowTearing', 'display', 'Povoliť trhanie obrazu', 'Nižšia odozva bez V-Sync; vypni, ak obraz trhá.', 'bool', 'on', ONOFF),
  launch('vsync', 'display', 'V-Sync', 'Synchronizácia s obnovovacou frekvenciou monitora.', 'bool', 'off', ONOFF),
  launch('perfOverlay', 'performance', 'Prehľad výkonu pri štarte', 'Panel FPS a pamäte hneď po spustení (inak klávesa F9).', 'bool', 'off', ONOFF),
  launch('prepareMode', 'performance', 'Príprava shaderov', 'Ako dôkladne sa pripravia shadery (Plná = najplynulejšia hra).', 'str', 'full', [
    ch('full', 'Plná'),
    ch('balanced', 'Vyvážená'),
    ch('fast', 'Rýchla'),
  ]),
  launch('lazyPipelines', 'performance', 'Lenivá kompilácia pipeline', 'Rýchlejší štart, ale možné trhnutia pri prvej návšteve miesta.', 'bool', 'off', ONOFF),
  launch('hidePipelineBanner', 'performance', 'Skryť ukazovateľ kompilácie', 'Skryje pás s priebehom kompilácie pipeline.', 'bool', 'off', ONOFF),
  launch('subrenderWorkers', 'performance', 'Vlákna vykresľovania', 'Počet pomocných vlákien vykresľovania.', 'int', '0', [ch('0', 'Automaticky'), ch('5', '5'), ch('6', '6'), ch('7', '7'), ch('8', '8')]),
  launch('asyncCompute', 'performance', 'Asynchrónny výpočet', 'Vypni, ak hra padá alebo bliká obraz.', 'bool', 'on', ONOFF),
  launch('cardBudget', 'performance', 'Limit pamäte grafiky', 'Koľko VRAM môže hra použiť (menej = menej pádov na slabších kartách).', 'optInt', '', [
    ch('', 'Automaticky'),
    ...[6144, 8192, 10240, 12288, 14336, 16384].map((mb) => ch(String(mb), `${mb / 1024} GB`)),
  ]),
  launch('weatherFix', 'image', 'Oprava počasia', 'Opravuje chyby počasia (Weather Fix).', 'bool', 'off', ONOFF),
  launch('rainFix', 'image', 'Oprava dažďa', 'Opravuje vykresľovanie dažďa (Rain Fix).', 'bool', 'off', ONOFF),
  launch('dsInput', 'controller', 'PlayStation ovládač', 'SDL pomáha pri ovládačoch, ktoré nereagujú (potrebuje runtime SDL3).', 'str', 'auto', [
    ch('auto', 'Automaticky'),
    ch('native', 'Natívne (HID)'),
    ch('sdl', 'SDL'),
  ]),
  launch('dsTriggers', 'controller', 'Adaptívne spúšťače', 'Odpor spúšťačov DualSense.', 'bool', 'on', ONOFF),
  launch('dsTriggerStrength', 'controller', 'Sila spúšťačov', 'Ako silno spúšťače kladú odpor.', 'str', 'strong', [
    ch('strong', 'Silná'),
    ch('medium', 'Stredná'),
    ch('weak', 'Slabá'),
    ch('off', 'Vypnutá'),
  ]),
  launch('dsHaptics', 'controller', 'Haptika', 'Jemné vibrácie DualSense.', 'bool', 'on', ONOFF),
  launch('ultimateEdition', 'advanced', 'Ultimate Edition', 'Zapni, ak vlastníš Ultimate Edition (obsah navyše).', 'bool', 'off', ONOFF),
  launch('viceCityPack', 'advanced', 'Vice City balík', 'Zapni, ak vlastníš balík Vice City.', 'bool', 'off', ONOFF),
  launch('disableNativeMods', 'advanced', 'Vypnúť natívne mody', 'Pozor: vypne aj češtinu.', 'bool', 'off', ONOFF),
  launch('gpuCrashDiagnostics', 'advanced', 'Diagnostika pádov GPU', 'Podrobnosti o páde grafiky do logu (spomaľuje).', 'bool', 'off', ONOFF),
];

const PICTURE_DEFS: readonly VodkaSettingDef[] = [
  picture('display_mode', 'display', 'Režim okna', 'Okno bez okrajov alebo okno.', [DEF, ch('borderless', 'Bez okrajov'), ch('windowed', 'V okne')]),
  picture('hdr', 'display', 'HDR10', 'Len pre HDR monitory.', SW),
  picture('frame_rate', 'performance', 'Limit FPS', 'Horná hranica snímok za sekundu.', [DEF, ...['20', '30', '40', '60'].map((x) => ch(x, `${x} fps`))]),
  picture('upscaler', 'performance', 'Upscaler', 'DLSS len NVIDIA RTX; na AMD použi FSR alebo XeSS.', [DEF, ch('off', 'Vypnutý'), ch('fsr', 'AMD FSR'), ch('xess', 'Intel XeSS'), ch('dlss', 'NVIDIA DLSS')]),
  picture('upscaler_mode', 'performance', 'Kvalita upscalera', 'Nižšia kvalita = viac FPS.', [
    DEF,
    ch('native', 'Natívne (AA)'),
    ch('ultra quality', 'Ultra kvalita'),
    ch('quality', 'Kvalita'),
    ch('balanced', 'Vyvážený'),
    ch('performance', 'Výkon'),
    ch('ultra performance', 'Ultra výkon'),
  ]),
  picture('frame_generation', 'performance', 'Generovanie snímok', 'Viac FPS za cenu odozvy.', [DEF, ch('off', 'Vypnuté'), ch('2x', '2×'), ch('3x', '3×'), ch('4x', '4×')]),
  picture('frame_generator', 'performance', 'Generátor snímok', 'Ktorá technológia generuje snímky.', [DEF, ch('fsr', 'AMD FSR'), ch('xess', 'Intel XeSS'), ch('dlss', 'NVIDIA DLSS')]),
  picture('reflex', 'performance', 'NVIDIA Reflex', 'Nižšia odozva (len NVIDIA).', [DEF, ch('off', 'Vypnutý'), ch('on', 'Zapnutý'), ch('boost', 'Boost')]),
  picture('panel_scale', 'performance', 'Veľkosť prehľadu výkonu', 'Veľkosť panelu F9.', pct(['75%', '100%', '125%', '150%', '200%'])),
  picture('upscaler_sharpening', 'image', 'Doostrenie', 'Ostrosť obrazu po upscalingu.', [DEF, ch('off', 'Vypnuté'), ...['0.1', '0.2', '0.3', '0.4', '0.5', '0.6', '0.7', '0.8', '0.9', '1'].map((x) => ch(x, x))]),
  picture('texture_detail', 'image', 'Detail textúr', 'Nižší detail šetrí pamäť grafiky.', [DEF, ch('full', 'Plný'), ch('1 level down', 'O úroveň nižší'), ch('2 levels down', 'O dve úrovne nižší')]),
  picture('draw_scale', 'image', 'Dohľadnosť', 'Vzdialenosť vykresľovania.', pct(['20%', '30%', '40%', '50%', '60%', '70%', '80%', '90%', '100%', '125%', '150%'])),
  picture('crowd_density', 'image', 'Hustota chodcov', 'Menej chodcov = viac FPS.', pct(DENSITY)),
  picture('traffic_density', 'image', 'Hustota premávky', 'Menej áut = viac FPS.', pct(DENSITY)),
  picture('motion_blur', 'image', 'Rozmazanie pohybom', 'Motion blur.', SW),
  picture('depth_of_field', 'image', 'Hĺbka ostrosti', 'Rozmazané pozadie v scénach.', SW),
  picture('vignette', 'image', 'Vinetácia', 'Tmavšie rohy obrazu.', SW),
  picture('aim_vignette', 'image', 'Vinetácia pri mierení', 'Stmavenie okrajov pri mierení a rýchlej jazde.', SW),
  picture('dark_edges', 'image', 'Tmavé okraje obrazovky', 'Stmavenie okrajov obrazovky.', SW),
  picture('heat_haze', 'image', 'Tepelný opar', 'Chvenie vzduchu nad horúcim povrchom.', SW),
  picture('first_person', 'image', 'Pohľad z prvej osoby', 'Kamera z očí postavy.', SW),
];

export const VODKA_DEFS: readonly VodkaSettingDef[] = [...LAUNCH_DEFS, ...PICTURE_DEFS].map(({ key, source, group, label, help, choices }) => ({
  key,
  source,
  group,
  label,
  help,
  choices,
}));

// ---------- launcher-config.json ----------

type Json = Record<string, unknown>;

/** Priečinok s launcher-config.json: prenosná inštalácia = vedľa vodka.exe, inak AppData ich launchera. */
export function configBase(b: InstalledBuild): string {
  if (exists(path.join(b.dir, 'vodka-portable.txt')) || exists(path.join(b.dir, CONFIG))) return b.dir;
  const roaming = process.env['APPDATA'] ?? b.dir;
  return path.join(roaming, b.channel === 'vodka-rdna' ? 'app.vglalala.vodka-rdna' : 'app.skuza.vodka');
}

async function readConfig(file: string): Promise<Json> {
  const raw = await readText(file);
  if (raw === null) return {};
  try {
    const v = JSON.parse(raw) as unknown;
    return isRecord(v) ? v : {};
  } catch {
    return {};
  }
}

function section(cfg: Json, name: string): Json {
  const v = cfg[name];
  if (isRecord(v)) return v;
  const created: Json = {};
  cfg[name] = created;
  return created;
}

function str(v: unknown): string {
  return typeof v === 'string' ? v : '';
}

/** Priečinok je použiteľný, ak existuje alebo existuje jeho nadradený priečinok. */
function usable(dir: string): boolean {
  return dir !== '' && path.isAbsolute(dir) && (exists(dir) || exists(path.dirname(dir)));
}

interface Resolved {
  base: string;
  file: string;
  cfg: Json;
  gameDir: string;
  dataDir: string;
  cacheDir: string;
  bindings: string;
}

/** Načíta konfiguráciu a doplní cesty rovnako ako ich launcher (platform/windows/paths.rs::initial). */
async function resolve(b: InstalledBuild, s: Settings): Promise<Resolved> {
  const base = configBase(b);
  const file = path.join(base, CONFIG);
  const cfg = await readConfig(file);
  const paths = section(cfg, 'paths');
  const fromCfg = str(paths['gameDir']);
  const gameDir = [s.gameDir, fromCfg].find((d) => d !== '' && exists(path.join(d, GAME_EXE))) ?? (s.gameDir || fromCfg);
  const existing = (dir: string, sub: string): string | null => (dir !== '' && exists(path.join(dir, sub)) ? path.join(dir, sub) : null);
  const cfgData = str(paths['dataDir']);
  const dataDir = usable(cfgData) ? cfgData : (existing(gameDir, 'data') ?? existing(b.dir, 'data') ?? path.join(base, 'data'));
  const cfgCache = str(paths['cacheDir']);
  const cacheDir = usable(cfgCache) ? cfgCache : (existing(b.dir, 'cache') ?? path.join(base, 'cache'));
  const cfgBind = str(paths['bindings']);
  const gameBind = gameDir !== '' ? path.join(gameDir, 'bindings.ini') : '';
  const bindings = cfgBind !== '' && exists(cfgBind) ? cfgBind : gameBind !== '' && exists(gameBind) ? gameBind : '';
  return { base, file, cfg, gameDir, dataDir, cacheDir, bindings };
}

/** Dátový priečinok hry (uloženia, settings.ini) – rovnako ako pri spustení. */
export async function vodkaCacheDir(b: InstalledBuild, s: Settings): Promise<string> {
  return (await resolve(b, s)).cacheDir;
}

export async function vodkaDataDir(b: InstalledBuild, s: Settings): Promise<string> {
  return (await resolve(b, s)).dataDir;
}

/** Doplní cesty do konfigurácie, aby ich launcher aj náš launcher používali tie isté priečinky. */
function fillPaths(r: Resolved, b: InstalledBuild): void {
  const paths = section(r.cfg, 'paths');
  r.cfg['paths'] = {
    ...paths,
    gameDir: r.gameDir,
    larpExe: path.join(b.dir, 'vodka.exe'),
    dataDir: r.dataDir,
    cacheDir: r.cacheDir,
    bindings: r.bindings,
  };
}

async function writeConfig(r: Resolved): Promise<void> {
  await fs.mkdir(r.base, { recursive: true });
  await fs.writeFile(r.file, JSON.stringify(r.cfg, null, 2), 'utf8');
}

function launchValue(d: LaunchDef, launchCfg: Json): string {
  const v = launchCfg[d.key];
  switch (d.kind) {
    case 'bool':
      return typeof v === 'boolean' ? (v ? 'on' : 'off') : d.def;
    case 'int':
    case 'optInt':
      return typeof v === 'number' && Number.isFinite(v) ? String(Math.round(v)) : d.def;
    case 'str':
      return typeof v === 'string' && v !== '' ? v : d.def;
  }
}

function toLaunchJson(d: LaunchDef, value: string): unknown {
  switch (d.kind) {
    case 'bool':
      return value === 'on';
    case 'int':
      return Number.parseInt(value, 10) || 0;
    case 'optInt': {
      const n = Number.parseInt(value, 10);
      return Number.isFinite(n) && n > 0 ? n : null;
    }
    case 'str':
      return value;
  }
}

// ---------- settings.ini (grafika, ktorú číta vodka.exe a menu F10) ----------

function iniPath(dataDir: string): string {
  return path.join(dataDir, TITLE_ID, 'settings.ini');
}

function iniEntry(line: string): { key: string; value: string } | null {
  const t = line.trim();
  if (t === '' || t.startsWith(';') || t.startsWith('#') || t.startsWith('[')) return null;
  const i = t.indexOf('=');
  if (i < 0) return null;
  const value = (t.slice(i + 1).split(/[;#]/)[0] ?? '').trim();
  return { key: t.slice(0, i).trim(), value };
}

export function parseIni(text: string): Map<string, string> {
  const out = new Map<string, string>();
  for (const line of text.replace(/^﻿/, '').split(/\r?\n/)) {
    const e = iniEntry(line);
    if (!e) continue;
    if (e.value.toLowerCase() === 'default') out.delete(e.key);
    else out.set(e.key, e.value);
  }
  return out;
}

/** Prepíše hodnoty v settings.ini; ostatné riadky a komentáre ostanú. „default“ riadok odstráni. */
export function rewriteIni(text: string, changes: ReadonlyMap<string, string>): string {
  const bom = text.startsWith('﻿') ? '﻿' : '';
  const src = text.replace(/^﻿/, '');
  const nl = src.includes('\r\n') || src === '' ? '\r\n' : '\n';
  const lines = src === '' ? [] : src.replace(/(\r?\n)+$/, '').split(/\r?\n/);
  const lastIdx = new Map<string, number>();
  lines.forEach((l, i) => {
    const e = iniEntry(l);
    if (e) lastIdx.set(e.key, i);
  });
  const written = new Set<string>();
  const out: string[] = [];
  lines.forEach((l, i) => {
    const e = iniEntry(l);
    const next = e ? changes.get(e.key) : undefined;
    if (!e || next === undefined) {
      out.push(l);
      return;
    }
    if (next === 'default' || lastIdx.get(e.key) !== i) return;
    const after = l.slice(l.indexOf('=') + 1);
    const c = after.search(/[;#]/);
    out.push(`${e.key} = ${next}${c >= 0 ? ` ${after.slice(c)}` : ''}`);
    written.add(e.key);
  });
  const additions = [...changes].filter(([k, v]) => v !== 'default' && !written.has(k)).map(([k, v]) => `${k} = ${v}`);
  if (additions.length > 0) {
    const head = out.findIndex((l) => l.trim().toLowerCase() === '[picture]');
    if (head < 0) {
      if (out.length > 0 && out[out.length - 1]?.trim() !== '') out.push('');
      out.push('[picture]', ...additions);
    } else {
      let end = head + 1;
      while (end < out.length && !(out[end] ?? '').trim().startsWith('[')) end += 1;
      let after = end - 1;
      while (after > head && (out[after] ?? '').trim() === '') after -= 1;
      out.splice(after + 1, 0, ...additions);
    }
  }
  return out.length === 0 ? bom : `${bom}${out.join(nl)}${nl}`;
}

// ---------- runtime (D3D12, FSR, XeSS, …) ----------

interface RuntimeDef {
  component: string;
  label: string;
  /** súbor, podľa ktorého spoznáme inštaláciu (relatívne k priečinku buildu) */
  marker: string;
  vendors: readonly GpuVendor[];
}

const RUNTIMES: readonly RuntimeDef[] = [
  { component: 'Shaders', label: 'Náhradné shadery (OG VODKA)', marker: 'shader-replace', vendors: ['AMD', 'NVIDIA', 'Intel', ''] },
  { component: 'D3D12', label: 'Direct3D 12 Agility SDK', marker: path.join('D3D12', 'D3D12Core.dll'), vendors: ['AMD', 'NVIDIA', 'Intel', ''] },
  { component: 'FSR', label: 'AMD FidelityFX (FSR)', marker: path.join('fsr', 'amd_fidelityfx_loader_dx12.dll'), vendors: ['AMD', 'NVIDIA', 'Intel', ''] },
  { component: 'XeSS', label: 'Intel XeSS', marker: path.join('xess', 'libxess.dll'), vendors: ['AMD', 'Intel'] },
  { component: 'SDL3', label: 'SDL3 (PlayStation ovládače)', marker: 'SDL3.dll', vendors: ['AMD', 'NVIDIA', 'Intel', ''] },
  { component: 'DLSS', label: 'NVIDIA DLSS', marker: path.join('dlss', 'nvngx_dlss.dll'), vendors: ['NVIDIA'] },
  { component: 'Streamline', label: 'NVIDIA Streamline', marker: path.join('streamline', 'sl.interposer.dll'), vendors: ['NVIDIA'] },
];

async function scriptComponents(dir: string): Promise<string[]> {
  const text = (await readText(path.join(dir, 'scripts', 'get-runtimes.ps1'))) ?? '';
  return RUNTIMES.map((r) => r.component).filter((c) => text.includes(`'${c}'`));
}

async function hasShaders(dir: string): Promise<boolean> {
  const d = path.join(dir, 'shader-replace');
  if (!(await isDir(d))) return false;
  const files = await fs.readdir(d).catch((): string[] => []);
  return files.some((f) => /\.dxil$/i.test(f));
}

export async function runtimeStatus(b: InstalledBuild, gameDir: string, vendor: GpuVendor): Promise<VodkaRuntime[]> {
  const supported = await scriptComponents(b.dir);
  const out: VodkaRuntime[] = [];
  for (const r of RUNTIMES) {
    if (!supported.includes(r.component)) continue;
    const installed =
      r.component === 'Shaders'
        ? await hasShaders(b.dir)
        : exists(path.join(b.dir, r.marker)) || (gameDir !== '' && exists(path.join(gameDir, 'bin', r.marker)));
    out.push({ component: r.component, label: r.label, installed, recommended: r.vendors.includes(vendor) });
  }
  // VODKA má shader-replace priamo v ZIPe (komponent Shaders nemá) – chýbajúci priečinok hlásime aj tak
  if (!supported.includes('Shaders') && !(await hasShaders(b.dir))) {
    out.unshift({ component: '', label: 'Náhradné shadery – chýba priečinok shader-replace, preinštaluj build', installed: false, recommended: true });
  }
  return out;
}

/** Krok, ktorý stiahne runtime skriptom buildu (ten sám overuje SHA-256). */
export function runtimeStep(b: InstalledBuild, components: string[]): RunStep {
  const script = path.join(b.dir, 'scripts', 'get-runtimes.ps1').replace(/'/g, "''");
  const dest = b.dir.replace(/'/g, "''");
  const list = components.filter((c) => /^[A-Za-z0-9]+$/.test(c));
  // PSModulePath z PowerShell 7 (launcher spustený z pwsh) pokazí moduly Windows PowerShellu – skript potom nenájde Get-FileHash
  const env: NodeJS.ProcessEnv = {};
  for (const [k, v] of Object.entries(process.env)) if (k.toUpperCase() !== 'PSMODULEPATH') env[k] = v;
  return {
    env,
    file: 'powershell.exe',
    args: ['-NoProfile', '-ExecutionPolicy', 'Bypass', '-Command', `& '${script}' -Destination '${dest}' -Components ${list.join(',')}`],
    cwd: b.dir,
    hide: true,
    continueOnError: true,
    label: `Sťahujem runtime: ${list.join(', ')}…`,
  };
}

// ---------- verejné API ----------

export async function vodkaSetup(b: InstalledBuild, s: Settings, vendor: GpuVendor): Promise<VodkaSetup> {
  const r = await resolve(b, s);
  const launchCfg = section(r.cfg, 'launch');
  const values: Record<string, string> = {};
  for (const d of LAUNCH_DEFS) values[`launch:${d.key}`] = launchValue(d, launchCfg);
  const ini = parseIni((await readText(iniPath(r.dataDir))) ?? '');
  for (const d of PICTURE_DEFS) values[`picture:${d.key}`] = ini.get(d.key) ?? 'default';
  let problem = '';
  if (!exists(path.join(b.dir, 'vodka.exe'))) problem = 'V priečinku buildu chýba vodka.exe.';
  else if (!r.gameDir || !exists(path.join(r.gameDir, GAME_EXE))) problem = `Nenašiel som hru (${GAME_EXE}). Nastav priečinok hry v Nastaveniach launchera.`;
  return {
    buildId: b.id,
    configFile: r.file,
    gameDir: r.gameDir,
    dataDir: r.dataDir,
    cacheDir: r.cacheDir,
    defs: [...VODKA_DEFS],
    values,
    runtimes: await runtimeStatus(b, r.gameDir, vendor),
    problem,
  };
}

/** Uloží hodnoty: launch:* do launcher-config.json, picture:* do settings.ini. Vráti počet uložených. */
export async function vodkaSave(b: InstalledBuild, s: Settings, values: Record<string, string>): Promise<number> {
  const r = await resolve(b, s);
  const launchCfg = section(r.cfg, 'launch');
  const iniChanges = new Map<string, string>();
  let changed = 0;
  for (const [k, v] of Object.entries(values)) {
    const [src, key] = k.split(':');
    if (src === 'launch') {
      const d = LAUNCH_DEFS.find((x) => x.key === key);
      if (!d || !d.choices.some((c) => c.value === v)) continue;
      launchCfg[d.key] = toLaunchJson(d, v);
      changed += 1;
    } else if (src === 'picture') {
      const d = PICTURE_DEFS.find((x) => x.key === key);
      if (!d || !d.choices.some((c) => c.value === v)) continue;
      iniChanges.set(d.key, v);
      changed += 1;
    }
  }
  fillPaths(r, b);
  await writeConfig(r);
  if (iniChanges.size > 0) {
    const file = iniPath(r.dataDir);
    await fs.mkdir(path.dirname(file), { recursive: true });
    const before = (await readText(file)) ?? '';
    await fs.writeFile(file, rewriteIni(before, iniChanges), 'utf8');
  }
  return changed;
}

function themeEnv(cfg: Json): string {
  const theme = cfg['theme'];
  if (!isRecord(theme)) return 'ember';
  const parts = [str(theme['preset']) || 'ember'];
  const colors = theme['colors'];
  if (isRecord(colors)) for (const [k, v] of Object.entries(colors)) if (typeof v === 'string') parts.push(`${k}=${v}`);
  return parts.join(';');
}

/** Premenné LARP_*, ktoré používateľ nastavil ručne na diagnostiku – tie ich launcher tiež prepúšťa. */
const PASS_THROUGH = /^LARP_(HITCH_MS|HOST_RAM_FLOOR_MB|THIN_PRIORITY|BG_ECORES|ADAPTIVE_MIP_LIMITS|IN_WORLD_PIPELINE_WORKERS|KEEP_GRAPHICS_PIPELINES|PIPELINE_BANNER|AMD_GLASS_PREPASS|D3D12_DRED|RR_PREWARM_SR|DLSS_KEEP_SR)$/i;

const flagCache = new Map<string, string>();

/** Pomocník `vodka.exe prepare-shaders --help` (zapamätaný podľa súboru a času zmeny) – zistí, ktoré voľby build pozná. */
async function prepareFlags(exe: string): Promise<string> {
  const stat = await fs.stat(exe).catch(() => null);
  const key = `${exe}|${stat?.mtimeMs ?? 0}`;
  const known = flagCache.get(key);
  if (known !== undefined) return known;
  const text = await new Promise<string>((done) => {
    execFile(exe, ['prepare-shaders', '--help'], { windowsHide: true, timeout: 15000, cwd: path.dirname(exe) }, (_err, out, err) => done(`${String(out)}
${String(err)}`));
  });
  flagCache.set(key, text);
  return text;
}

const norm = (p: string): string => p.replace(/[\\/]+/g, '\\').replace(/^\\|\\$/g, '').toLowerCase();

/**
 * Obsah hry podľa layout_*.xml z balíka Xbox: relatívne cesty súborov (malými písmenami, oddeľovač „\“)
 * a priečinky, ktoré patria hre celé (FileGroup so zástupnými znakmi). null = layout chýba alebo je nečitateľný.
 */
async function gameLayout(gameDir: string): Promise<{ files: Set<string>; wholeDirs: Set<string> } | null> {
  const names = (await fs.readdir(gameDir).catch((): string[] => [])).filter((n) => /^layout_.*\.xml$/i.test(n));
  const files = new Set<string>();
  const wholeDirs = new Set<string>();
  for (const name of names) {
    const xml = (await readText(path.join(gameDir, name))) ?? '';
    for (const m of xml.matchAll(/<FileGroup\b[^>]*>/g)) {
      const tag = m[0];
      const dest = /DestinationPath="([^"]*)"/.exec(tag)?.[1];
      const inc = /Include="([^"]*)"/.exec(tag)?.[1];
      if (dest === undefined || inc === undefined || inc === '') continue;
      const dir = norm(dest);
      if (/[*?]/.test(inc)) {
        if (dir === '') return null; // celý koreň zo zástupných znakov – nevieme oddeliť hru od ostatného
        wholeDirs.add(dir);
      } else {
        files.add(norm(dir === '' ? inc : `${dir}\\${inc}`));
      }
    }
  }
  return files.size > 0 ? { files, wholeDirs } : null;
}

/** Priečinky, ktoré do hry určite nepatria (porty, launchery, zálohy, cache, vývojárske nástroje). */
const NOT_GAME_DIR = /^(\.git|\.venv|node_modules|cache|logs?|save-?backups?|backups?|tools|launcher|src|larp.*|vodka.*|victory.*|mods|packs?-?backup)$/i;

/**
 * Obsah hry bez jediného shadera (overené: samy dajú `PROGRESS 0/0`, bez nich je počet shaderov rovnaký).
 * Spolu ~173 GB – vodka ich pred prvým `PROGRESS` celé prečíta, takže príprava by za studena
 * mlčky čítala aj desiatky minút a vyzerala by, že sa nespustila.
 */
const NO_SHADERS = /^((levels|audio|movies|navmeshes|anim)\.rpf|data\\ttdb)$/i;

/**
 * Cesty pre `vodka.exe prepare-shaders`. Ten prehľadáva zadané priečinky rekurzívne – keď dostane celý
 * priečinok hry a v ňom sú aj iné porty, ich cache, zálohy uložených pozícií alebo node_modules
 * (stovky tisíc súborov), číta desiatky GB a príprava sa nikdy nerozbehne. Preto mu dáme len obsah hry:
 * podľa layout_*.xml (presný zoznam súborov balíka), inak súbory v koreni + priečinky, ktoré nevyzerajú cudzie.
 */
export async function gameScanPaths(gameDir: string, exclude: readonly string[]): Promise<string[]> {
  const layout = await gameLayout(gameDir);

  if (layout) {
    const dirs = new Set<string>(layout.wholeDirs);
    for (const f of layout.files) {
      const parts = f.split('\\');
      for (let i = 1; i < parts.length; i++) dirs.add(parts.slice(0, i).join('\\'));
    }
    const out: string[] = [];
    // priečinok obsahuje len súbory hry → pošle sa celý; inak sa prejde po položkách
    const walk = async (rel: string): Promise<boolean> => {
      const abs = rel === '' ? gameDir : path.join(gameDir, rel);
      const items = await fs.readdir(abs, { withFileTypes: true }).catch(() => null);
      if (items === null) return false;
      const picked: string[] = [];
      let pure = true;
      for (const it of items) {
        const r = rel === '' ? it.name.toLowerCase() : `${rel}\\${it.name.toLowerCase()}`;
        const full = path.join(abs, it.name);
        if (NO_SHADERS.test(r)) pure = false;
        else if (it.isDirectory()) {
          if (layout.wholeDirs.has(r) || [...layout.wholeDirs].some((w) => r.startsWith(`${w}\\`))) picked.push(full);
          else if (dirs.has(r) && (await walk(r))) picked.push(full);
          else pure = false;
        } else if (layout.files.has(r)) picked.push(full);
        else pure = false;
      }
      if (pure) return true;
      out.push(...picked);
      return false;
    };
    if (await walk('')) return [gameDir];
    if (out.length > 0) return out;
  }

  // bez layoutu: súbory v koreni + priečinky, ktoré nie sú známe cudzie ani nastavené dáta/cache
  const items = await fs.readdir(gameDir, { withFileTypes: true }).catch(() => null);
  if (items === null) return [gameDir];
  const skip = new Set(exclude.filter((x) => x !== '').map((x) => path.resolve(x).toLowerCase()));
  const out: string[] = [];
  for (const it of items) {
    const full = path.join(gameDir, it.name);
    if (NO_SHADERS.test(it.name)) continue;
    if (!it.isDirectory()) out.push(full);
    else if (!NOT_GAME_DIR.test(it.name) && !skip.has(full.toLowerCase()) && !exists(path.join(full, '.sk-launcher.json'))) {
      // „data“ obsahuje ttdb (~57 GB bez shaderov) – ostatné jeho položky áno, ttdb nie
      const sub = /^data$/i.test(it.name) ? await fs.readdir(full).catch((): string[] => []) : [];
      if (sub.some((n) => NO_SHADERS.test(`data\\${n}`))) out.push(...sub.filter((n) => !NO_SHADERS.test(`data\\${n}`)).map((n) => path.join(full, n)));
      else out.push(full);
    }
  }
  return out.length > 0 ? out : [gameDir];
}

/** Kroky na spustenie hry alebo prípravu shaderov – rovnaké prostredie ako ich launcher (environment.rs::build). */
export async function vodkaSteps(
  b: InstalledBuild,
  s: Settings,
  vendor: GpuVendor,
  kind: 'play' | 'shaders',
  consoleModel: 'series-x' | 'series-s' | null,
): Promise<{ steps: RunStep[]; error: string }> {
  const r = await resolve(b, s);
  const exe = path.join(b.dir, 'vodka.exe');
  if (!exists(exe)) return { steps: [], error: 'V priečinku buildu chýba vodka.exe.' };
  if (!r.gameDir || !exists(path.join(r.gameDir, GAME_EXE))) {
    return { steps: [], error: `Nenašiel som hru (${GAME_EXE}). Nastav priečinok hry v Nastaveniach.` };
  }
  const launchCfg = section(r.cfg, 'launch');
  if (consoleModel) launchCfg['console'] = consoleModel;
  fillPaths(r, b);
  await writeConfig(r);
  await fs.mkdir(path.join(r.cacheDir, 'shaders'), { recursive: true });
  await fs.mkdir(path.join(r.dataDir, TITLE_ID), { recursive: true });

  const steps: RunStep[] = [];
  // chýbajúce odporúčané runtime sa stiahnu pred hrou (len raz, potom ostanú v priečinku buildu)
  const missing = (await runtimeStatus(b, r.gameDir, vendor)).filter((x) => x.recommended && !x.installed && x.component !== '');
  if (missing.length > 0) steps.push(runtimeStep(b, missing.map((x) => x.component)));

  const bool = (key: string, def: boolean): boolean => {
    const v = launchCfg[key];
    return typeof v === 'boolean' ? v : def;
  };
  const text = (key: string, def: string): string => {
    const v = launchCfg[key];
    return typeof v === 'string' && v !== '' ? v : def;
  };
  const num = (key: string): number | null => {
    const v = launchCfg[key];
    return typeof v === 'number' && Number.isFinite(v) ? v : null;
  };

  // zdedené prostredie bez premenných, ktoré riadi launcher (LARP_* z iného behu nesmú presiaknuť)
  const env: NodeJS.ProcessEnv = {};
  for (const [k, v] of Object.entries(process.env)) {
    if (!/^LARP_/i.test(k) || PASS_THROUGH.test(k)) env[k] = v;
  }
  env['LARP_LOG'] = 'info';
  env['NO_COLOR'] = '1';
  env['LARP_GAME_DIR'] = r.gameDir;
  env['LARP_CACHE_DIR'] = r.cacheDir;
  const paths = section(r.cfg, 'paths');
  const custom = str(paths['shaderReplace']);
  env['LARP_SHADER_REPLACE'] = custom !== '' && exists(custom) ? custom : path.join(b.dir, 'shader-replace');
  env['LARP_DATA_DIR'] = r.dataDir;
  const prepare = text('prepareMode', 'full');

  const runtimeDir = (sub: string, marker: string): string | null =>
    [path.join(b.dir, sub), path.join(r.gameDir, 'bin', sub)].find((d) => exists(path.join(d, marker))) ?? null;

  // príprava shaderov v režime Plná/Rýchla potrebuje len cesty (ich launcher sa tu tiež vracia)
  if (kind === 'play' || prepare === 'balanced') {
    if (kind === 'play') {
      if (r.bindings) env['LARP_MNK_BINDINGS'] = r.bindings;
      env['LARP_OVERLAY_THEME'] = themeEnv(r.cfg);
    }
    env['LARP_DLSS_PATH'] = runtimeDir('dlss', 'nvngx_dlss.dll') ?? path.join(b.dir, 'dlss');
    env['LARP_FSR_PATH'] = runtimeDir('fsr', 'amd_fidelityfx_loader_dx12.dll') ?? path.join(b.dir, 'fsr');
    env['LARP_XESS_PATH'] = runtimeDir('xess', 'libxess.dll') ?? runtimeDir('xess', 'libxess_fg.dll') ?? path.join(b.dir, 'xess');
    const streamline = runtimeDir('streamline', 'sl.interposer.dll');
    if (streamline) env['LARP_STREAMLINE_DIR'] = streamline;
    const ini = parseIni((await readText(iniPath(r.dataDir))) ?? '');
    const mult: Readonly<Record<string, string>> = { '2x': '2', '3x': '3', '4x': '4' };
    const xessFg = ini.get('frame_generator') === 'xess' ? mult[ini.get('frame_generation') ?? ''] : undefined;
    if (xessFg) {
      if (kind === 'play') env['LARP_XESS_FG'] = xessFg;
    } else if (vendor === 'NVIDIA' && streamline && bool('useMfgUnlocker', true)) {
      const mfg = path.join(b.dir, 'mfg', 'MFGUnlocker.dll');
      if (exists(mfg)) env['LARP_MFG_UNLOCKER'] = mfg;
    }
    const res = text('resolution', 'default');
    if (res !== 'default') env['LARP_RESOLUTION'] = res;
    if (vendor === 'NVIDIA') {
      const int8 = text('dlssInt8', 'off');
      if (int8 !== 'off') {
        env['LARP_DLSS_INT8'] = int8;
        env['LARP_DLSS_INT8_DIR'] = runtimeDir('dlss-int8', 'dlssg_sm86.dll') ?? path.join(b.dir, 'dlss-int8');
      }
    }
    env['LARP_RT'] = 'hardware';
    env['LARP_ULTRAWIDE'] = bool('ultrawide', false) ? '1' : '0';
    if (bool('disableNativeMods', false)) env['LARP_NO_MODS'] = '1';
    else {
      const mods = str(paths['modsDir']);
      if (mods !== '' && exists(mods)) env['LARP_MODS_DIR'] = mods;
    }
    const bias = num('mipBias');
    if (bias !== null) env['LARP_MIP_BIAS'] = String(bias);
    if (bool('gpuCrashDiagnostics', false)) env['LARP_D3D12_DRED'] = '1';
    const ds = text('dsInput', 'auto');
    if (ds === 'native') {
      env['LARP_DUALSENSE'] = 'native';
      env['LARP_DS_SDL'] = '0';
    } else if (ds === 'sdl') {
      env['LARP_DUALSENSE'] = 'auto';
      env['LARP_DS_SDL'] = '1';
    }
  }

  if (kind === 'shaders') {
    // Vyvážená: novšie vodka.exe majú --prepare-mode balanced; staršie (napr. vodka-rdna) ho nepoznajú a skončili by chybou
    const balanced = (await prepareFlags(exe)).includes('--prepare-mode') ? ['--prepare-mode', 'balanced'] : ['--pipelines'];
    const mode = prepare === 'fast' ? [] : prepare === 'balanced' ? balanced : ['--pipelines'];
    const scan = await gameScanPaths(r.gameDir, [r.dataDir, r.cacheDir, b.dir, s.buildsDir]);
    const done: PrepareMode = prepare === 'fast' ? 'fast' : prepare === 'balanced' ? 'balanced' : 'full';
    steps.push({
      file: exe,
      args: ['prepare-shaders', ...scan, ...mode],
      cwd: b.dir,
      env,
      hide: true,
      label: 'Pripravujem shadery (prvýkrát to trvá 10 – 60 minút)…',
      onSuccess: () => writePrepareMark(r.cacheDir, done),
    });
    return { steps, error: '' };
  }

  if (vendor === 'NVIDIA') {
    const preset = text('dlssPreset', 'default');
    if (preset !== 'default') env['LARP_DLSS_PRESET'] = preset;
  }
  const owned = [bool('ultimateEdition', false) ? '9PN4LLBR8RCH' : '', bool('viceCityPack', false) ? '9PLVSSH8849X' : ''].filter((x) => x !== '');
  if (owned.length > 0) env['LARP_OWNED'] = owned.join(',');
  const workers = num('subrenderWorkers') ?? 0;
  if (workers > 0) env['LARP_SUBRENDER_WORKERS'] = String(Math.min(8, Math.max(5, Math.round(workers))));
  env['LARP_LAZY_PIPELINES'] = bool('lazyPipelines', false) ? '1' : '0';
  env['LARP_PERF_OVERLAY'] = bool('perfOverlay', false) ? '1' : '0';
  if (bool('hidePipelineBanner', false)) env['LARP_HIDE_PIPELINE_BANNER'] = '1';
  const lang = text('gameLanguage', 'auto');
  if (lang !== 'auto') env['LARP_GAME_LANGUAGE'] = lang;
  if (!bool('allowTearing', true)) env['LARP_NO_TEARING'] = '1';
  if (bool('vsync', false)) env['LARP_VSYNC'] = '1';
  if (!bool('asyncCompute', true)) env['LARP_ASYNC_COMPUTE'] = '0';
  if (bool('weatherFix', false)) env['LARP_WEATHER_FIX'] = '1';
  if (bool('rainFix', false)) env['LARP_RAIN_FIX'] = '1';
  if (!bool('dsTriggers', true)) env['LARP_DS_TRIGGERS'] = '0';
  if (!bool('dsHaptics', true)) env['LARP_DS_HAPTICS'] = '0';
  const strength = text('dsTriggerStrength', 'strong');
  if (['strong', 'medium', 'weak', 'off'].includes(strength)) env['LARP_DS_TRIGGER_STRENGTH'] = strength;
  const lightbar = text('dsLightbar', 'dynamic');
  if (lightbar !== 'dynamic') env['LARP_DS_LIGHTBAR'] = lightbar;
  const kept = num('keptMipsMb');
  if (kept !== null) env['LARP_KEPT_MIPS_MB'] = String(kept);
  const dsCache = num('dstorageCacheGb');
  if (dsCache !== null) env['LARP_DSTORAGE_CACHE_GB'] = String(dsCache);

  const args = ['run', path.join(r.gameDir, GAME_EXE), '--execute', '--console', consoleModel ?? text('console', 'series-x')];
  const stream = num('streamBudget');
  if (stream !== null) args.push('--stream-budget', String(stream));
  const card = num('cardBudget');
  if (card !== null) args.push('--card-budget', String(card));
  args.push('--');
  if (bool('skipIntro', true)) args.push('-skipToIIS');
  steps.push({ file: exe, args, cwd: b.dir, env, hide: true, label: 'Spúšťam hru priamo cez vodka.exe (bez launchera VODKA)…' });
  return { steps, error: '' };
}
