import { promises as fs } from 'node:fs';
import path from 'node:path';
import { app, screen } from 'electron';
import type { IniEntry, IniSetup, InstalledBuild, VodkaChoice, VodkaGroup } from '../shared/types';
import { exists, listDirs } from './fsutil';
import { systemInfo } from './system';

/**
 * Nastavenia hry pre porty bez panela VODKA (LarpCity, larp-amd, VIctory Bogdy, automaticky pridané porty).
 *
 * Všetky tieto porty stoja na tej istej vrstve: grafiku drží `data/7952987A/settings.ini` (to isté, čo menu
 * F10 v hre) a spúšťač `options.ini` / `controls.ini`. Launcher ich hodnoty zobrazí v rovnakých skupinách
 * ako pri VODKA (Výkon, Zobrazenie, Obraz, Ovládač, Pokročilé) so slovenskými názvami a výberom z hodnôt,
 * ktoré port v komentári uvádza („Values: …“). Ukladá sa len zmenená hodnota v riadku – komentáre, poradie,
 * kódovanie aj konce riadkov ostanú ako v pôvodnom súbore.
 *
 * Ak port ešte nebežal, settings.ini neexistuje: launcher ho pri prvom uložení vytvorí zo vzoru
 * (všetko „default“ = hodnota hry), takže sa dá nastaviť aj pred prvým spustením.
 */

const TITLE = '7952987A';
const MAX_FILES = 8;
const MAX_SIZE = 256 * 1024;
const MAX_ENTRIES = 900;
/** vzory a záložné kópie nie sú nastavenia, ktoré hra číta */
const SKIP = /example|sample|template|default|\.bak|backup|launcher-window|\.old|\.orig/i;

type FileKind = 'settings' | 'options' | 'controls' | 'other';

interface Source {
  /** identifikátor v paneli (relatívna cesta v builde, alebo cesta mimo neho) */
  id: string;
  abs: string;
  kind: FileKind;
  /** súbor neexistuje – pri uložení sa vytvorí z tohto vzoru */
  template: { file: string; victory: boolean } | null;
}

type BuildRef = Pick<InstalledBuild, 'dir' | 'kind' | 'channel'>;

function fileKind(file: string): FileKind {
  const n = path.basename(file).toLowerCase();
  return n === 'settings.ini' ? 'settings' : n === 'options.ini' ? 'options' : n === 'controls.ini' ? 'controls' : 'other';
}

async function iniIn(dir: string): Promise<string[]> {
  try {
    const items = await fs.readdir(dir, { withFileTypes: true });
    return items.filter((d) => d.isFile() && /\.ini$/i.test(d.name) && !SKIP.test(d.name)).map((d) => path.join(dir, d.name));
  } catch {
    return [];
  }
}

function larpTemplate(): string {
  return app.isPackaged
    ? path.join(process.resourcesPath, 'templates', 'larp-settings.ini')
    : path.join(app.getAppPath(), 'resources', 'templates', 'larp-settings.ini');
}

function victoryDataSettings(): string | null {
  const local = process.env['LOCALAPPDATA'];
  return local ? path.join(local, 'VIctoryBogdy', 'data', TITLE, 'settings.ini') : null;
}

async function sources(b: BuildRef): Promise<Source[]> {
  const settings: Source[] = [];
  const victory = b.kind === 'victory' || b.channel === 'victory-bogdy';
  if (victory) {
    // VIctory Bogdy drží nastavenia mimo buildu, spoločné pre všetky verzie
    const ext = victoryDataSettings();
    const tpl = path.join(b.dir, 'scripts', 'default-settings.ini');
    if (ext && exists(ext)) settings.push({ id: ext, abs: ext, kind: 'settings', template: null });
    else if (ext && exists(tpl)) settings.push({ id: ext, abs: ext, kind: 'settings', template: { file: tpl, victory: true } });
  } else {
    for (const title of await listDirs(path.join(b.dir, 'data'))) {
      const s = path.join(title, 'settings.ini');
      if (exists(s)) settings.push({ id: path.relative(b.dir, s), abs: s, kind: 'settings', template: null });
    }
    // Larp vrstva (LarpCity, larp-amd): súbor vznikne až pri prvom spustení – dovtedy vzor
    if (settings.length === 0 && b.kind === 'larp' && exists(larpTemplate())) {
      const s = path.join(b.dir, 'data', TITLE, 'settings.ini');
      settings.push({ id: path.relative(b.dir, s), abs: s, kind: 'settings', template: { file: larpTemplate(), victory: false } });
    }
  }
  const rest: Source[] = [];
  for (const f of [...(await iniIn(b.dir)), ...(await iniIn(path.join(b.dir, 'bin')))]) {
    rest.push({ id: path.relative(b.dir, f), abs: f, kind: fileKind(f), template: null });
  }
  const order: Record<FileKind, number> = { settings: 0, options: 1, controls: 2, other: 3 };
  rest.sort((a, c) => order[a.kind] - order[c.kind]);
  const out: Source[] = [];
  for (const s of [...settings, ...rest]) {
    if (!s.template) {
      const st = await fs.stat(s.abs).catch(() => null);
      if (!st || st.size === 0 || st.size > MAX_SIZE) continue;
    }
    out.push(s);
    if (out.length >= MAX_FILES) break;
  }
  return out;
}

/** INI súbory buildu (identifikátory), najviac MAX_FILES. */
export async function iniFiles(b: BuildRef): Promise<string[]> {
  return (await sources(b)).map((s) => s.id);
}

export async function hasIni(b: BuildRef): Promise<boolean> {
  return (await sources(b)).length > 0;
}

// ---------- popis nastavení (slovenské názvy, skupiny, hodnoty) ----------

const ch = (value: string, label: string): VodkaChoice => ({ value, label });

const VALUE_SK: Readonly<Record<string, string>> = {
  default: 'Predvolené (hra)',
  off: 'Vypnuté',
  on: 'Zapnuté',
  low: 'Nízka',
  medium: 'Stredná',
  high: 'Vysoká',
  ultra: 'Ultra',
  'ultra quality': 'Ultra kvalita',
  quality: 'Kvalita',
  balanced: 'Vyvážený',
  performance: 'Výkon',
  'ultra performance': 'Ultra výkon',
  windowed: 'V okne',
  borderless: 'Bez okraja',
  fullscreen: 'Celá obrazovka',
  auto: 'Automaticky',
  full: 'Plná',
  '1 level down': 'O stupeň nižšie',
  '2 levels down': 'O dva stupne nižšie',
  boost: 'Zapnuté + boost',
  'series-s': 'Xbox Series S',
  'series-x': 'Xbox Series X',
  unlimited: 'Bez limitu',
  playstation: 'PlayStation',
  xbox: 'Xbox',
  keys: 'Klávesnica',
  dlss: 'NVIDIA DLSS',
  fsr: 'AMD FSR',
  xess: 'Intel XeSS',
  en: 'English',
  de: 'Deutsch',
  fr: 'Français',
  pl: 'Polski',
  tr: 'Türkçe',
  es: 'Español',
  'pt-BR': 'Português (BR)',
  'zh-CN': '中文 (简体)',
  'zh-TW': '中文 (繁體)',
};

const valueLabel = (v: string): string => VALUE_SK[v] ?? v;

interface Known {
  label: string;
  group: VodkaGroup;
  hint?: string;
  choices?: VodkaChoice[];
  /** prípona pri číselných hodnotách (napr. „FPS“) */
  unit?: string;
}

const ONOFF01 = [ch('1', 'Zapnuté'), ch('0', 'Vypnuté')];

/** settings.ini (menu F10) – rovnaké kľúče majú všetky porty na vrstve Larp/VIctory */
const KNOWN_SETTINGS: Readonly<Record<string, Known>> = {
  frame_rate: { label: 'Limit FPS', group: 'performance', unit: 'FPS', hint: 'Koľko snímok za sekundu hra cieli.' },
  upscaler: { label: 'Upscaler', group: 'performance', hint: 'Čím sa obraz zväčšuje: DLSS, FSR alebo vlastný upscaler hry (vypnuté).' },
  upscaler_mode: { label: 'Režim upscalera', group: 'performance', hint: 'Kvalita = ostrejší obraz, Výkon = viac FPS.' },
  fsr_version: { label: 'Verzia FSR', group: 'performance', hint: '3.1 je rýchlejšia, 4 ostrejšia (len karty, ktoré ju podporujú).' },
  upscaler_sharpening: { label: 'Ostrenie', group: 'performance', hint: 'Doostrenie obrazu po upscalingu.' },
  frame_generation: { label: 'Generovanie snímok', group: 'performance', hint: 'Dopočítané snímky medzi skutočnými. Potrebuje DLSS alebo FSR.' },
  frame_generator: { label: 'Generátor snímok', group: 'performance', hint: 'Ktorá technológia snímky dopočítava.' },
  reflex: { label: 'NVIDIA Reflex', group: 'performance', hint: 'Nižšie oneskorenie vstupu (karty NVIDIA).' },
  antilag2: { label: 'AMD Anti-Lag 2', group: 'performance', hint: 'Nižšie oneskorenie vstupu (karty AMD).' },
  sync_interval: { label: 'V-Sync', group: 'performance', hint: 'Synchronizácia s obnovovacou frekvenciou monitora (1 = každý obnovovací cyklus).' },
  ray_tracing: { label: 'Ray tracing', group: 'performance', hint: 'Sledovanie lúčov – výrazne zaťaží kartu.' },
  texture_streaming_quality: { label: 'Načítavanie textúr', group: 'performance', hint: 'Kvalita priebežného načítavania textúr.' },
  resolution: { label: 'Rozlíšenie', group: 'display', hint: 'Veľkosť obrazu a okna hry.' },
  display_mode: { label: 'Režim okna', group: 'display', hint: 'V okne, bez okraja alebo cez celú obrazovku. Alt+Enter prepína aj počas hry.' },
  borderless: { label: 'Okno bez okraja', group: 'display', hint: 'Okno cez celú obrazovku bez rámu.' },
  ultrawide: { label: 'Ultrawide', group: 'display', hint: 'Obraz, HUD a menu na širokouhlom monitore.' },
  picture_mode: { label: 'Profil konzoly', group: 'display', hint: 'Series S je ľahšia pre kartu, Series X má plný obraz.' },
  language: { label: 'Jazyk menu portu', group: 'display', hint: 'Jazyk výkonového panela a menu F10 (nie titulkov hry – tie sú v češtine).' },
  skip_intro: { label: 'Preskočiť úvodné videá', group: 'display' },
  first_person: { label: 'Pohľad z prvej osoby', group: 'display', choices: [ch('default', 'Predvolené (hra)'), ch('off', 'Vypnuté'), ch('on', 'Zapnuté')] },
  discord_presence: { label: 'Stav na Discorde', group: 'display', hint: 'Zobrazí na Discorde, že hráš.' },
  motion_blur: { label: 'Rozmazanie pohybu', group: 'image', hint: 'Motion blur.' },
  exposure: { label: 'Expozícia (jas)', group: 'image', hint: 'Posun jasu obrazu v EV, platí hneď.' },
  gamma: { label: 'Gama', group: 'image' },
  texture_detail: { label: 'Detail textúr', group: 'image', hint: 'Nižší detail šetrí pamäť grafiky.' },
  anisotropy: { label: 'Anizotropné filtrovanie', group: 'image', hint: 'Ostrosť textúr pod uhlom (cesty, chodníky).' },
  taa: { label: 'Vyhladzovanie (TAA)', group: 'image' },
  graphics_quality_preset: { label: 'Predvoľba kvality', group: 'image', hint: 'Celková predvoľba grafiky hry.' },
  texture_quality: { label: 'Kvalita textúr', group: 'image' },
  directional_shadow_quality: { label: 'Tiene od slnka', group: 'image' },
  local_shadow_quality: { label: 'Tiene od svetiel', group: 'image' },
  reflection_quality: { label: 'Odrazy', group: 'image' },
  global_illumination_quality: { label: 'Globálne osvetlenie', group: 'image' },
  lighting_quality: { label: 'Osvetlenie', group: 'image' },
  volumetrics_quality: { label: 'Hmla a objemové efekty', group: 'image' },
  water_quality: { label: 'Voda', group: 'image' },
  particle_quality: { label: 'Častice (dym, iskry)', group: 'image' },
  tree_quality: { label: 'Stromy', group: 'image' },
  grass_lod: { label: 'Dohľad trávy', group: 'image', hint: 'Násobok vzdialenosti, do ktorej sa kreslí tráva.' },
  object_detail_distance: { label: 'Dohľad objektov', group: 'image', hint: 'Násobok vzdialenosti detailných objektov.' },
  lod_scale: { label: 'Dohľad objektov', group: 'image', hint: 'Násobok vzdialenosti detailných objektov.' },
};

/** options.ini (spúšťač Larp portov) – komentáre bez zoznamu hodnôt, preto sú tu vypísané */
const KNOWN_OPTIONS: Readonly<Record<string, Known>> = {
  frame_rate: {
    label: 'Limit FPS pri štarte',
    group: 'performance',
    hint: 'Nastavuje spúšťač, má prednosť pred limitom FPS v menu F10.',
    choices: [ch('default', 'Predvolené (hra)'), ch('30', '30 FPS'), ch('40', '40 FPS'), ch('60', '60 FPS')],
  },
  stream_budget: {
    label: 'Limit pamäte grafiky (MB)',
    group: 'performance',
    hint: 'Menej MB = hra zníži detail textúr, aby sa zmestila do pamäte karty (Series X má 6236).',
    choices: [ch('default', 'Predvolené (hra)'), ch('5000', '5000 MB'), ch('4000', '4000 MB'), ch('3000', '3000 MB'), ch('2000', '2000 MB')],
  },
  fsr_fg_version: {
    label: 'Verzia FSR generovania snímok',
    group: 'performance',
    hint: 'Ak generovanie snímok na karte AMD robí problémy, skús 3.1.',
    choices: [ch('default', 'Najnovšia od ovládača'), ch('3.1', '3.1')],
  },
  antilag2: {
    label: 'AMD Anti-Lag 2',
    group: 'performance',
    hint: 'Nižšie oneskorenie vstupu. „Podľa menu“ = rozhoduje voľba v F10.',
    choices: [ch('menu', 'Podľa menu F10'), ch('on', 'Zapnuté'), ch('off', 'Vypnuté')],
  },
  xess_fg: {
    label: 'Intel XeSS generovanie snímok',
    group: 'performance',
    hint: 'Namiesto generovania z F10. Najlepšie na kartách s 12 GB a viac, raz stiahne SDK (77 MB).',
    choices: [ch('off', 'Vypnuté'), ch('2', '2×'), ch('3', '3× (Intel Arc)'), ch('4', '4× (Intel Arc)')],
  },
  prompts: {
    label: 'Ikony tlačidiel',
    group: 'controller',
    hint: 'Aké ikony tlačidiel hra ukazuje. Automaticky = podľa pripojeného ovládača.',
    choices: [ch('auto', 'Automaticky'), ch('playstation', 'PlayStation'), ch('xbox', 'Xbox'), ch('keys', 'Klávesnica')],
  },
  pipeline_hold: {
    label: 'Čakanie na shadery pri štarte',
    group: 'advanced',
    hint: 'Všetky = dlhší štart, ale bez sekania počas hry.',
    choices: [ch('all', 'Všetky shadery'), ch('drawn', 'Len predtým použité (rýchlejší štart)')],
  },
  compile_threads: {
    label: 'Vlákna na prípravu shaderov',
    group: 'advanced',
    hint: 'Ak hra padá pri príprave shaderov, skús „Predvolené“.',
    choices: [ch('max', 'Všetky'), ch('default', 'Predvolené (3/4)'), ch('8', '8'), ch('4', '4')],
  },
  cpu_cores: {
    label: 'Jadrá procesora',
    group: 'advanced',
    hint: 'Rozmiestnenie Windowsom pomáha proti sekaniu na Intel procesoroch s E-jadrami.',
    choices: [ch('fast', 'Rýchle jadrá'), ch('free', 'Rozmiestni Windows'), ch('title', 'Podľa hry')],
  },
  game_taa: {
    label: 'TAA hry pri upscaleri',
    group: 'advanced',
    hint: 'Automaticky = ostrejší obraz, Ponechať = menej blikania tenkých čiar.',
    choices: [ch('auto', 'Automaticky'), ch('keep', 'Ponechať')],
  },
};

const KNOWN_CONTROLS: Readonly<Record<string, Known>> = {
  enabled: { label: 'Klávesnica a myš', group: 'controller', hint: 'Hranie na klávesnici a myši (klávesy upravíš v F10 → Controls).', choices: ONOFF01 },
  profile: { label: 'Profil ovládania', group: 'controller' },
  keyboard_driving: { label: 'Riadenie auta klávesnicou', group: 'controller', choices: ONOFF01 },
};

/** Hodnoty z komentára „Values: a, b, c. Takes effect …“ (rozsah „0 to 30“ = voľný text). */
function valuesFromHelp(help: string): string[] | null {
  const i = help.indexOf('Values:');
  if (i < 0) return null;
  const rest = help.slice(i + 7);
  const end = rest.search(/\.(\s|$)/);
  const list = (end >= 0 ? rest.slice(0, end) : rest)
    .split(',')
    .map((v) => v.replace(/\(.*?\)/g, '').trim())
    .filter((v) => v !== '');
  if (list.length < 2 || list.some((v) => / to /.test(v))) return null;
  return list;
}

/** prvá veta nápovedy („Resolution. Output size…“ → „Resolution“) */
function englishLabel(help: string): string {
  const m = /^([^.;:]{2,48})\.\s/.exec(help);
  return m?.[1]?.trim() ?? '';
}

function describe(kind: FileKind, key: string, help: string): Pick<IniEntry, 'label' | 'hint' | 'group' | 'choices' | 'restart'> {
  const known =
    kind === 'settings' ? KNOWN_SETTINGS[key] : kind === 'options' ? KNOWN_OPTIONS[key] : kind === 'controls' ? KNOWN_CONTROLS[key] : undefined;
  const values = valuesFromHelp(help);
  let choices: VodkaChoice[] = known?.choices ?? (values ? values.map((v) => ch(v, valueLabel(v))) : []);
  if (known?.unit && !known.choices) choices = choices.map((c) => (/^\d+$/.test(c.value) ? ch(c.value, `${c.value} ${known.unit}`) : c));
  return {
    label: known?.label ?? (englishLabel(help) || key),
    hint: known?.hint ?? '',
    group: known?.group ?? '',
    choices,
    restart: /next start/i.test(help),
  };
}

// ---------- čítanie a zápis ----------

interface Line {
  section: string;
  key: string;
  /** index začiatku hodnoty a jej koniec (bez komentára na konci riadku) */
  start: number;
  end: number;
}

const KEY_LINE = /^(\s*)([^=;#[\s][^=]*?)(\s*=\s*)(.*?)(\s*(?:[;#].*)?)$/;

function parseLine(text: string, section: string): Line | null {
  const m = KEY_LINE.exec(text);
  if (!m || m[2] === undefined || m[4] === undefined) return null;
  const start = (m[1] ?? '').length + m[2].length + (m[3] ?? '').length;
  // hodnota v úvodzovkách môže obsahovať ; aj #
  return { section, key: m[2].trim(), start, end: start + m[4].length };
}

function splitText(raw: string): { bom: boolean; eol: string; lines: string[] } {
  const bom = raw.charCodeAt(0) === 0xfeff;
  const text = bom ? raw.slice(1) : raw;
  return { bom, eol: text.includes('\r\n') ? '\r\n' : '\n', lines: text.split(/\r?\n/) };
}

function parseIni(raw: string, file: string, kind: FileKind): IniEntry[] {
  const { lines } = splitText(raw);
  const out: IniEntry[] = [];
  let section = '';
  let help: string[] = [];
  for (const text of lines) {
    const t = text.trim();
    if (t === '') {
      help = [];
      continue;
    }
    if (t.startsWith(';') || t.startsWith('#')) {
      help.push(t.replace(/^[;#]+\s*/, ''));
      continue;
    }
    const sec = /^\[([^\]]+)\]/.exec(t);
    if (sec?.[1]) {
      section = sec[1].trim();
      help = [];
      continue;
    }
    const l = parseLine(text, section);
    if (l) {
      const h = help.join(' ');
      const value = text.slice(l.start, l.end);
      const d = describe(kind, l.key, h);
      // hodnota zo súboru, ktorú zoznam nepozná (napr. unlimited), ostane na výber
      if (d.choices.length > 0 && !d.choices.some((c) => c.value === value)) d.choices.push(ch(value, valueLabel(value)));
      out.push({ file, section, key: l.key, value, help: h.slice(0, 400), ...d });
    }
    help = [];
  }
  return out;
}

/** Text nového settings.ini zo vzoru (pri VIctory Bogdy rovnaké úpravy ako ich skript pri prvom štarte). */
async function templateText(t: { file: string; victory: boolean }): Promise<string> {
  let text = await fs.readFile(t.file, 'utf8');
  if (t.victory) {
    const d = screen.getPrimaryDisplay();
    const height = Math.round(d.size.height * d.scaleFactor);
    if (height > 0 && height <= 1080) text = text.replace(/^resolution = 2560x1440/m, 'resolution = 1920x1080');
    if ((await systemInfo()).gpuVendor !== 'AMD') {
      text = text.replace(
        /^(upscaler|upscaler_sharpening|fsr_version|frame_generator|ray_tracing|antilag2|reflex|directional_shadow_quality|local_shadow_quality|reflection_quality|tex_lod_scale_global) = [^\r\n]+/gm,
        '$1 = default',
      );
    }
  }
  return text;
}

export async function iniSetup(b: InstalledBuild): Promise<IniSetup> {
  const list = await sources(b);
  const entries: IniEntry[] = [];
  const created: string[] = [];
  for (const s of list) {
    const raw = s.template ? await templateText(s.template).catch(() => '') : await fs.readFile(s.abs, 'utf8').catch(() => '');
    if (s.template) created.push(s.id);
    entries.push(...parseIni(raw, s.id, s.kind));
    if (entries.length >= MAX_ENTRIES) break;
  }
  const note =
    created.length > 0
      ? 'Port ešte nebežal, preto nastavenia grafiky zatiaľ nemá uložené. Hodnoty nižšie sú predvolené – launcher súbor vytvorí pri prvom uložení a hra ho prevezme pri štarte.'
      : list.length === 0
        ? 'Tento port nemá nastavenia v súboroch, ktoré launcher pozná. Nastavíš ho v hre cez F10 alebo v jeho vlastnom okne.'
        : '';
  return { buildId: b.id, files: list.map((s) => s.id), entries: entries.slice(0, MAX_ENTRIES), created, note };
}

/** Zapíše zmenené hodnoty (kľúč `<súbor>\n<sekcia>\n<kľúč>`). Vráti počet zmenených riadkov. */
export async function iniSave(b: InstalledBuild, values: Readonly<Record<string, string>>): Promise<number> {
  const allowed = new Map((await sources(b)).map((s) => [s.id, s] as const));
  const byFile = new Map<string, Map<string, string>>();
  for (const [k, v] of Object.entries(values)) {
    const [file, section, key] = k.split('\n');
    if (file === undefined || section === undefined || key === undefined) continue;
    // len súbory, ktoré launcher sám našiel (žiadne iné cesty)
    if (!allowed.has(file)) throw new Error(`Súbor ${file} nie je medzi nastaveniami portu.`);
    if (/[\r\n]/.test(v)) throw new Error(`Hodnota ${key} nesmie obsahovať koniec riadku.`);
    const m = byFile.get(file) ?? new Map<string, string>();
    m.set(`${section}\n${key}`, v);
    byFile.set(file, m);
  }
  let changed = 0;
  for (const [file, changes] of byFile) {
    const src = allowed.get(file);
    if (!src) continue;
    let raw: string;
    if (src.template && !exists(src.abs)) {
      raw = await templateText(src.template);
      await fs.mkdir(path.dirname(src.abs), { recursive: true });
      // VIctory Bogdy: značka, že súbor dostal ich otestované hodnoty (ako po ich prvom štarte)
      if (src.template.victory) await fs.writeFile(path.join(path.dirname(src.abs), 'victory-tested-settings-v23'), '');
    } else raw = await fs.readFile(src.abs, 'utf8');
    const { bom, eol, lines } = splitText(raw);
    let section = '';
    for (let i = 0; i < lines.length; i++) {
      const text = lines[i] ?? '';
      const t = text.trim();
      const sec = /^\[([^\]]+)\]/.exec(t);
      if (sec?.[1]) {
        section = sec[1].trim();
        continue;
      }
      if (t.startsWith(';') || t.startsWith('#')) continue;
      const l = parseLine(text, section);
      if (!l) continue;
      const v = changes.get(`${section}\n${l.key}`);
      if (v === undefined) continue;
      lines[i] = text.slice(0, l.start) + v + text.slice(l.end);
      changed++;
    }
    await fs.writeFile(src.abs, (bom ? '﻿' : '') + lines.join(eol), 'utf8');
  }
  return changed;
}
