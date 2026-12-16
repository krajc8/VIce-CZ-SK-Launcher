/**
 * Univerzálny prevod nastavení launchera na súbory ľubovoľného portu.
 *
 * Launcher nepozná súbory každého portu vopred. Namiesto pevného zoznamu „súbor + kľúč“ hľadá nastavenia
 * podľa NÁZVU kľúča (frame_rate, fps_limit, max_fps … = limit FPS) vo všetkých nastaveniach, ktoré port má
 * (VODKA panel, settings.ini, options.ini aj INI nového portu). Hodnotu potom prispôsobí tomu, čo port
 * prijíma: výber z ponuky (s náhradou, napr. XeSS → FSR), zapnuté/vypnuté (true/1/on), číslo, percentá,
 * rozlíšenie „1920x1080“ alebo dvojica šírka + výška.
 *
 * Čisté funkcie bez DOM a Node – rovnaký kód beží v okne launchera aj v testoch.
 */

export interface MapChoice {
  value: string;
  label: string;
}

/** Nastavenia launchera, ktoré sa zapisujú do portov (`console` = režim spustenia, rieši ho launcher sám). */
export type GameSettingName =
  | 'fps'
  | 'resolution'
  | 'window'
  | 'upscaler'
  | 'upscaler_mode'
  | 'motion_blur'
  | 'draw'
  | 'crowd'
  | 'traffic'
  | 'texture'
  | 'quality_preset'
  | 'dof'
  | 'framegen'
  | 'prompts';

/** Jedno nastavenie v porte (riadok INI alebo položka VODKA). */
export interface Slot {
  /** identifikátor pre uloženie (napr. `picture:frame_rate` alebo `súbor\nsekcia\nkľúč`) */
  id: string;
  key: string;
  section: string;
  value: string;
  /** povolené hodnoty (prázdne = voľný text) */
  choices: readonly MapChoice[];
}

export interface MapResult {
  /** id slotu -> nová hodnota (len skutočné zmeny) */
  changes: Record<string, string>;
  /** nastavenia, ktoré port má (a hodnota sa dala zapísať) */
  applied: GameSettingName[];
  /** nastavenia, ktoré port nemá alebo ich hodnotu neprijme */
  unsupported: GameSettingName[];
}

const norm = (k: string): string => k.toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, '');

/** Ako sa nastavenie volá v rôznych portoch (porovnáva sa normalizovaný kľúč: malé písmená, `_`). */
const KEYS: ReadonlyArray<readonly [GameSettingName, RegExp]> = [
  ['fps', /^(frame_?rate(_limit|_cap)?|fps(_limit|_cap|_max|_target)?|max_?fps|target_?fps|frame_?limit|framerate_?(limit|cap)?)$/],
  ['resolution', /^(resolution|screen_?resolution|display_?resolution|window_?resolution|output_?resolution)$/],
  ['window', /^(display_?mode|window_?mode|screen_?mode|fullscreen_?mode|full_?screen|fullscreen|borderless(_?fullscreen)?)$/],
  ['upscaler', /^(upscaler|upscaler_?type|upscaling|upscaling_?method|upscale_?method|super_?resolution|sr_?method)$/],
  ['upscaler_mode', /^(upscaler_?(mode|quality|preset)|upscaling_?(mode|quality)|(fsr|xess|dlss)_?(mode|quality)|sr_?(mode|quality))$/],
  ['framegen', /^(frame_?generation|frame_?gen|framegen|fg|fg_?mode|frame_?interpolation)$/],
  ['motion_blur', /^(motion_?blur|motionblur)$/],
  ['texture', /^(texture_?(quality|detail|resolution|level)|textures)$/],
  ['draw', /^(draw_?(scale|distance)|view_?distance)$/],
  ['crowd', /^(crowd_?density|ped_?density|pedestrian_?density)$/],
  ['traffic', /^(traffic_?density|vehicle_?density|car_?density)$/],
  ['quality_preset', /^(graphics_?quality_?preset|graphics_?preset|quality_?preset|graphics_?quality)$/],
  ['dof', /^(depth_?of_?field|dof)$/],
  ['prompts', /^(prompts|button_?prompts|controller_?(prompts|icons|glyphs)|button_?(icons|glyphs)|glyphs)$/],
];

const WIDTH = /^(width|screen_?width|resolution_?(width|x)|res_?(x|w)|window_?width)$/;
const HEIGHT = /^(height|screen_?height|resolution_?(height|y)|res_?(y|h)|window_?height)$/;

/** Ako sa hodnota launchera volá v rôznych portoch (v poradí priority). */
const VALUE_ALIASES: Readonly<Record<string, readonly string[]>> = {
  on: ['on', 'true', '1', 'enabled', 'enable', 'yes'],
  off: ['off', 'false', '0', 'disabled', 'disable', 'no', 'none'],
  default: ['default', 'unlimited', 'uncapped', 'off', '0', 'none'],
  full: ['full', 'ultra', 'high', 'max'],
  '1 level down': ['1 level down', 'medium', 'high'],
  '2 levels down': ['2 levels down', 'low', 'medium'],
  '2x': ['2x', 'on', 'true', '1', 'enabled'],
  'ultra quality': ['ultra quality', 'ultra_quality', 'ultraquality', 'quality'],
  'ultra performance': ['ultra performance', 'ultra_performance', 'performance'],
  native: ['native', 'native aa', 'nativeaa', 'dlaa', 'aa', 'ultra quality'],
  ultra: ['ultra', 'very high', 'high'],
  playstation: ['playstation', 'ps', 'ps5', 'ps4', 'dualsense', 'dualshock'],
  xbox: ['xbox', 'xinput'],
  borderless: ['borderless', 'borderless windowed', 'borderless_windowed', 'fullscreen windowed', 'windowed fullscreen', 'fullscreen'],
  windowed: ['windowed', 'window'],
  fullscreen: ['fullscreen', 'exclusive', 'exclusive fullscreen', 'borderless'],
  // port bez XeSS / DLSS dostane FSR
  xess: ['xess', 'fsr', 'fsr3', 'fsr2'],
  dlss: ['dlss', 'fsr', 'fsr3', 'fsr2'],
  fsr: ['fsr', 'fsr3', 'fsr2', 'fsr1'],
};

const BOOL_PAIRS: ReadonlyArray<readonly [string, string]> = [
  ['true', 'false'],
  ['on', 'off'],
  ['yes', 'no'],
  ['enabled', 'disabled'],
  ['1', '0'],
];

/** Zapnuté/vypnuté pre nastavenia, kde port drží len bool hodnotu. */
function wantBool(name: GameSettingName, want: string, key: string): boolean | null {
  const w = want.toLowerCase();
  if (name === 'window' && /borderless/.test(key)) return w === 'borderless' ? true : w === 'windowed' || w === 'fullscreen' ? false : null;
  if (name === 'window' && /full_?screen/.test(key)) return w === 'windowed' ? false : w === 'borderless' || w === 'fullscreen' ? true : null;
  if (name === 'upscaler') return w === 'off' ? false : true;
  if (VALUE_ALIASES['on']?.includes(w) || w === '2x') return true;
  if (VALUE_ALIASES['off']?.includes(w)) return false;
  return null;
}

function boolOf(value: string): readonly [string, string] | null {
  const low = value.trim().toLowerCase();
  const pair = BOOL_PAIRS.find(([a, b]) => low === a || low === b);
  if (!pair) return null;
  const upper = value === value.toUpperCase() && /[a-z]/i.test(value);
  const cap = !upper && value[0] !== undefined && value[0] === value[0].toUpperCase() && /[a-z]/i.test(value[0]);
  const fmt = (s: string): string => (upper ? s.toUpperCase() : cap ? `${s[0]?.toUpperCase() ?? ''}${s.slice(1)}` : s);
  return [fmt(pair[0]), fmt(pair[1])];
}

function pick(choices: readonly MapChoice[], want: string): string | null {
  const w = want.toLowerCase();
  const alts = [w, ...(VALUE_ALIASES[w] ?? [])];
  const loose = (s: string): string => s.toLowerCase().replace(/[\s_-]+/g, '');
  for (const a of alts) {
    const c = choices.find((x) => x.value.toLowerCase() === a) ?? choices.find((x) => loose(x.value) === loose(a));
    if (c) return c.value;
  }
  // percentá: „70%“ ↔ „70“ ↔ „0.7“
  const pct = /^(\d+)%$/.exec(w);
  if (pct?.[1]) {
    const n = Number(pct[1]);
    for (const x of choices) {
      const v = x.value.trim().replace('%', '');
      const num = Number(v);
      if (Number.isFinite(num) && (num === n || Math.abs(num - n / 100) < 1e-6)) return x.value;
    }
  }
  return null;
}

/** Voľná hodnota (port neuvádza ponuku) – v tvare, aký port práve používa. */
function freeValue(name: GameSettingName, want: string, cur: string): string | null {
  const w = want.toLowerCase();
  const c = cur.trim();
  if (name === 'fps') {
    if (/^\d+$/.test(w)) return w;
    if (w === 'default') return /^\d+$/.test(c) ? '0' : /^[a-z]+$/i.test(c) ? 'default' : null;
    return null;
  }
  if (name === 'resolution') {
    const m = /^(\d+)x(\d+)$/.exec(w);
    if (!m) return w === 'default' && /^[a-z]+$/i.test(c) ? 'default' : null;
    const sep = /^\d+\s*([x×*,])\s*\d+$/i.exec(c)?.[1] ?? 'x';
    return `${m[1]}${sep}${m[2]}`;
  }
  if (name === 'draw' || name === 'crowd' || name === 'traffic') {
    const p = /^(\d+)%$/.exec(w);
    if (!p?.[1]) return null;
    const n = Number(p[1]);
    if (c.endsWith('%')) return `${n}%`;
    const num = Number(c);
    if (!Number.isFinite(num) || c === '') return null;
    return num <= 2 ? String(n / 100) : String(n);
  }
  // textové hodnoty (upscaler, režim okna, ikony…) sa bez ponuky portu nehádajú – zlé slovo by port mohol odmietnuť
  return null;
}

/** Hodnota pre jeden slot (null = port túto hodnotu neprijme). */
export function valueFor(name: GameSettingName, want: string, slot: Slot): string | null {
  const key = norm(slot.key);
  if (slot.choices.length > 0) {
    const direct = pick(slot.choices, want);
    if (direct !== null) return direct;
    // ponuka je zapnuté/vypnuté
    const b = wantBool(name, want, key);
    if (b !== null) {
      for (const x of slot.choices) {
        const pair = boolOf(x.value);
        if (pair) return b ? pair[0] : pair[1];
      }
    }
    return null;
  }
  const pair = boolOf(slot.value);
  if (pair) {
    const b = wantBool(name, want, key);
    return b === null ? null : b ? pair[0] : pair[1];
  }
  return freeValue(name, want, slot.value);
}

/** Ktoré nastavenie launchera zodpovedá kľúču portu (null = žiadne). */
export function settingOf(key: string): GameSettingName | null {
  const k = norm(key);
  for (const [name, re] of KEYS) if (re.test(k)) return name;
  return null;
}

/**
 * Zmeny, ktoré treba v porte zapísať, aby zodpovedal nastaveniam launchera.
 * Nastavenie sa zapíše do VŠETKÝCH miest, kde ho port má (napr. limit FPS v spúšťači aj v menu hry).
 */
export function mapSettings(slots: readonly Slot[], values: Readonly<Record<string, string>>): MapResult {
  const changes: Record<string, string> = {};
  const applied = new Set<GameSettingName>();
  const wanted = new Set<GameSettingName>();
  for (const [name] of KEYS) if (values[name]) wanted.add(name);

  for (const slot of slots) {
    const name = settingOf(slot.key);
    if (!name) continue;
    const want = values[name];
    if (!want) continue;
    const val = valueFor(name, want, slot);
    if (val === null) continue;
    applied.add(name);
    if (val !== slot.value) changes[slot.id] = val;
  }

  // rozlíšenie ako dvojica šírka + výška
  const res = /^(\d+)x(\d+)$/.exec(values['resolution'] ?? '');
  if (res?.[1] && res[2]) {
    const w = slots.find((s) => WIDTH.test(norm(s.key)) && /^\d+$/.test(s.value.trim()));
    const hgt = slots.find((s) => HEIGHT.test(norm(s.key)) && /^\d+$/.test(s.value.trim()) && (!w || s.section === w.section));
    if (w && hgt) {
      applied.add('resolution');
      if (w.value.trim() !== res[1]) changes[w.id] = res[1];
      if (hgt.value.trim() !== res[2]) changes[hgt.id] = res[2];
    }
  }

  const order = KEYS.map(([n]) => n);
  return {
    changes,
    applied: order.filter((n) => applied.has(n)),
    unsupported: order.filter((n) => wanted.has(n) && !applied.has(n)),
  };
}
