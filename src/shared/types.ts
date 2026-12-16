/**
 * Typy zdieľané medzi hlavným procesom, preload skriptom a UI.
 * Len typy (žiadny kód za behu) – UI ich importuje cez `import type`.
 */

/** generic = port pridaný automaticky z PortWatch, ktorý nevychádza zo známeho runtime */
export type BuildKind = 'vodka' | 'larp' | 'victory' | 'generic';
export type LarpVariant = 'amd' | 'nvidia' | 'arc';
/**
 * vodka = skuza VODKA, vodka-rdna = VODKA pre AMD (VGLALALA), larp-* = LarpCity (larpcity/larp),
 * larp-amd-ice = larp-amd (iceboerg00) – samostatný fork, nie variant LarpCity,
 * victory-bogdy = VIctory Bogdy (ByBogdy) – runtime VIctory pre AMD/NVIDIA.
 */
export type KnownChannel = 'vodka' | 'vodka-rdna' | 'larp-amd' | 'larp-nvidia' | 'larp-arc' | 'larp-amd-ice' | 'victory-bogdy';
/** Port pridaný automaticky z rebríčka PortWatch: `auto:<owner>/<repo>` (malými písmenami). */
export type AutoChannel = `auto:${string}`;
export type ChannelId = KnownChannel | AutoChannel;

/** none = bez češtiny, current = aktuálna, outdated = staršia verzia, disabled = vypnutá, foreign = iný hook */
export type CzechState = 'none' | 'current' | 'outdated' | 'disabled' | 'foreign';

export interface UpdateInfo {
  version: string;
  publishedAt: string;
  prerelease: boolean;
}

export interface InstalledBuild {
  id: string;
  kind: BuildKind;
  channel: ChannelId;
  name: string;
  version: string;
  dir: string;
  /** súbor, ktorý launcher otvorí pri „Hrať“ */
  launchFile: string;
  /** build je v priečinku buildov launchera (dá sa odstrániť) */
  managed: boolean;
  czech: CzechState;
  update: UpdateInfo | null;
  /** najnovšia verzia tohto portu je už nainštalovaná v inom priečinku (názov) – tento je staršia kópia */
  newerCopy?: string | null;
  /** spôsoby spustenia, ktoré build ponúka (prázdne = len predvolený) */
  modes: LaunchMode[];
  /** súbor pre režim, ak sa nevolá <režim>.cmd (automaticky pridané porty) */
  modeFiles: Partial<Record<LaunchMode, string>>;
  /** build má INI súbory nastavení, ktoré launcher vie upraviť */
  hasIni: boolean;
  /** skript portu na prípravu shaderov bez hry ('' = port ho nemá; VODKA má vlastný príkaz) */
  prepareFile: string;
}

/** default = launchFile buildu; series-x / series-s = series-x.cmd / series-s.cmd v priečinku buildu */
export type LaunchMode = 'default' | 'series-x' | 'series-s';

/** Stav procesu spusteného z launchera (výstup konzoly sa drží v pamäti). */
/** Čo build práve robí: hra, príprava shaderov alebo sťahovanie runtime. */
export type RunTask = 'play' | 'shaders' | 'setup';

export interface RunState {
  buildId: string;
  running: boolean;
  task: RunTask;
  startedAt: string;
  log: string[];
}

/** Udalosť z bežiaceho procesu: nový riadok výstupu a/alebo zmena stavu. */
/** Stav cache shaderov buildu (zistený zo súborov cache a logov prípravy). */
export type ShaderState = 'ready' | 'stale' | 'partial' | 'none' | 'unknown';
export interface ShaderStatus {
  state: ShaderState;
  /** krátky text na čip (napr. „Shadery pripravené“) */
  label: string;
  /** podrobnosti do tooltipu */
  detail: string;
  /** kedy bola cache naposledy dokončená (ms), null = nevie sa */
  at: number | null;
}

export interface RunEvent {
  buildId: string;
  line: string | null;
  running: boolean;
  task: RunTask;
  /** priebežný stav prepisovaný na mieste (riadok ukončený len znakom CR, napr. percentá) – neukladá sa do logu */
  progress?: string;
}

export interface CzechPackInfo {
  available: boolean;
  version: string;
  date: string;
  fixedTexts: number;
  totalTexts: number;
  checkedKeys: number;
  source: string;
}

export interface ReleaseAsset {
  name: string;
  url: string;
  size: number;
  sha256: string | null;
}

export interface RemoteRelease {
  channel: ChannelId;
  tag: string;
  version: string;
  title: string;
  prerelease: boolean;
  publishedAt: string;
  pageUrl: string;
  notes: string;
  full: ReleaseAsset;
  update: ReleaseAsset | null;
  sumsUrl: string | null;
}

export interface ReleaseList {
  releases: RemoteRelease[];
  errors: string[];
  /** automaticky pridané porty, ktoré launcher nainštalovať nevie: kanál -> dôvod */
  unsupported: Record<string, string>;
  /** automaticky pridané porty, ktorých repozitár na GitHube už neexistuje (zmazaný) – nezobrazujú sa */
  removed: string[];
}

/** Jedna hodnota z INI súboru nastavení portu. */
export interface IniEntry {
  /** súbor relatívne k priečinku buildu */
  file: string;
  section: string;
  key: string;
  value: string;
  /** komentár nad riadkom v súbore (nápoveda) */
  help: string;
  /** názov nastavenia pre panel (po slovensky, ak ho launcher pozná) */
  label: string;
  /** krátky popis po slovensky ('' = len pôvodná nápoveda) */
  hint: string;
  /** skupina v hlavnom paneli ('' = len v zozname všetkých hodnôt) */
  group: VodkaGroup | '';
  /** povolené hodnoty (prázdne = voľný text) */
  choices: VodkaChoice[];
  /** zmena platí až od ďalšieho spustenia hry */
  restart: boolean;
}

/** Nastavenia portu z jeho INI súborov (pre porty bez panela VODKA). */
export interface IniSetup {
  buildId: string;
  files: string[];
  entries: IniEntry[];
  /** súbory, ktoré zatiaľ neexistujú – launcher ich pri uložení vytvorí zo vzoru */
  created: string[];
  /** upozornenie pre panel ('' = žiadne) */
  note: string;
}

export interface Settings {
  gameDir: string;
  buildsDir: string;
  extraBuildDirs: string[];
  includeTest: boolean;
  autoCzech: boolean;
  /** prázdne = čeština pribalená v launcheri */
  czechSourceDir: string;
  larpPreset: 'series-x' | 'series-s';
  lastBuildId: string;
  /** pred každým spustením hry skontrolovať aktualizáciu buildu */
  checkBeforeLaunch: boolean;
  /** jedny nastavenia pre všetky porty: pred každým spustením sa zapíšu do buildu */
  useCommon: boolean;
  /** spoločné nastavenia (názov -> hodnota, napr. fps -> 40) */
  common: Record<string, string>;
  /** zvolený stupeň kvality ('' = žiadny) */
  commonTier: string;
  /** povoliť aj stupne kvality nad odporúčanie pre hardvér */
  tierOverride: boolean;
  /** jazyk rozhrania launchera */
  language: 'sk' | 'cs';
  /** značka posledného jazyka prevzatého z inštalačky (LCID + čas zápisu) */
  installLangStamp: string;
  /** kým hra beží, schovať launcher k hodinám (ikona v oblasti oznámení) */
  trayWhilePlaying: boolean;
}

export type PcStatus = 'ok' | 'warn' | 'bad' | 'info';

/** Oprava, ktorú launcher vie urobiť jedným klikom (admin = Windows sa spýta na povolenie). */
export interface PcFix {
  id: string;
  label: string;
  admin: boolean;
  /** zmena platí po reštarte Windows */
  restart: boolean;
  /** súčasť „Opraviť všetko odporúčané“ */
  recommended: boolean;
  /** namiesto opravy otvoriť stránku (napr. ovládač grafiky) */
  url: string;
}

export interface PcCheck {
  id: string;
  title: string;
  status: PcStatus;
  text: string;
  fix: PcFix | null;
}

export interface PcInfo {
  gpuName: string;
  gpuVendor: GpuVendor;
  vramGb: number | null;
  ramGb: number;
  driver: string;
  screenW: number;
  screenH: number;
  screenHz: number;
  checks: PcCheck[];
}

export type ProgressPhase = 'download' | 'verify' | 'extract' | 'copy' | 'done' | 'error';

export interface Progress {
  taskId: string;
  phase: ProgressPhase;
  received: number;
  total: number;
  message: string;
}

export interface ActionResult {
  ok: boolean;
  message: string;
}

/** Skóre buildu z PortWatch VI (portwatch-vi.xyz, hodnotenia testerov). */
export interface PortWatchScore {
  key: string;
  name: string;
  /** owner/repo na GitHube alebo prázdne (súkromný build) */
  repo: string;
  /** kanál launchera, ak build vie launcher nainštalovať */
  channel: ChannelId | null;
  status: string;
  score: number;
  reached: string;
  playable: boolean;
  fps: number | null;
  fpsMin: number | null;
  fpsMax: number | null;
  testers: number;
  reports: number;
  crashesPerHour: number | null;
  rt: string;
  vendors: string[];
  oses: string[];
  vramGb: number | null;
  ramGb: number | null;
  render: number | null;
}

export interface PortWatchData {
  updated: string;
  /** zoradené od najlepšieho */
  scores: PortWatchScore[];
  error: string;
}

export interface AppInfo {
  version: string;
  name: string;
}

/** Stav aktualizácie samotného launchera (GitHub Releases). */
export type LauncherUpdatePhase = 'idle' | 'checking' | 'current' | 'available' | 'downloading' | 'ready' | 'unpublished' | 'error';

export interface LauncherUpdate {
  phase: LauncherUpdatePhase;
  /** nainštalovaná verzia launchera, napr. 1.13.1 */
  current: string;
  /** najnovšia zverejnená verzia (bez „v“), prázdne keď nie je známa */
  latest: string;
  publishedAt: string;
  /** popis vydania z GitHubu */
  notes: string;
  /** stránka vydania */
  url: string;
  assetName: string;
  size: number;
  /** priebeh sťahovania 0–100 */
  percent: number;
  message: string;
  checkedAt: string;
  repo: string;
}

export type GpuVendor = 'AMD' | 'NVIDIA' | 'Intel' | '';

export interface SystemInfo {
  gpuVendor: GpuVendor;
  gpuName: string;
}

/** Čas hrania jedného buildu (merané launcherom podľa bežiaceho procesu hry). */
export interface PlaytimeEntry {
  buildId: string;
  name: string;
  channel: ChannelId | null;
  seconds: number;
  lastPlayed: string;
  running: boolean;
}

/** Aktuálne uloženia buildu. */
export interface SaveInfo {
  buildId: string;
  savesDir: string;
  files: number;
  size: number;
  modified: string;
}

/** Priečinok uložení na disku – môže ho zdieľať viac buildov (napr. všetky verzie VIctory). */
export interface SaveFolder {
  dir: string;
  /** Buildy, ktoré do priečinka ukladajú. */
  buildIds: string[];
  buildNames: string[];
  /** false = hra ho ešte nevytvorila (port zatiaľ nebežal alebo neuložil). */
  exists: boolean;
  files: number;
  modified: string;
}

/** Hotové uloženie (ZIP s priečinkom saves) zo zoznamu na GitHube. */
export interface SavePack {
  name: string;
  size: number;
}

export interface SavePackList {
  packs: SavePack[];
  /** Odkiaľ sú uloženia (zobrazí sa v launcheri ako zdroj). */
  source: string;
  sourceUrl: string;
  error: string;
}

export interface SaveBackup {
  id: string;
  buildName: string;
  createdAt: string;
  note: string;
  files: number;
  size: number;
  dir: string;
}

/** Skupina nastavení VODKA na stránke portu. */
export type VodkaGroup = 'display' | 'image' | 'performance' | 'controller' | 'advanced';

export interface VodkaChoice {
  value: string;
  label: string;
}

/** Jedno nastavenie VODKA: launch = launcher-config.json, picture = data/7952987A/settings.ini. */
export interface VodkaSettingDef {
  key: string;
  source: 'launch' | 'picture';
  group: VodkaGroup;
  label: string;
  help: string;
  choices: VodkaChoice[];
}

export interface VodkaRuntime {
  /** názov komponentu pre scripts/get-runtimes.ps1 */
  component: string;
  label: string;
  installed: boolean;
  /** odporúčaný pre túto grafickú kartu */
  recommended: boolean;
}

/** Nastavenia a stav VODKA buildu pre priame spustenie z launchera (bez ich launchera). */
export interface VodkaSetup {
  buildId: string;
  configFile: string;
  gameDir: string;
  dataDir: string;
  cacheDir: string;
  defs: VodkaSettingDef[];
  /** kľúč `launch:<key>` alebo `picture:<key>` -> hodnota */
  values: Record<string, string>;
  runtimes: VodkaRuntime[];
  /** chyba, pre ktorú sa hra nedá spustiť (napr. chýba priečinok hry) */
  problem: string;
}

/** Oficiálny obrázok portu: logo z repozitára alebo avatar autora (data: URL). */
export interface PortArt {
  url: string;
  source: 'logo' | 'avatar';
}

export interface LauncherApi {
  appInfo(): Promise<AppInfo>;
  launcherUpdate(): Promise<LauncherUpdate>;
  checkLauncherUpdate(): Promise<LauncherUpdate>;
  installLauncherUpdate(): Promise<ActionResult>;
  onLauncherUpdate(cb: (u: LauncherUpdate) => void): () => void;
  getSettings(): Promise<Settings>;
  saveSettings(s: Settings): Promise<Settings>;
  pickFolder(title: string, current: string): Promise<string | null>;
  listBuilds(): Promise<InstalledBuild[]>;
  checkUpdates(): Promise<InstalledBuild[]>;
  listReleases(): Promise<ReleaseList>;
  portWatch(force: boolean): Promise<PortWatchData>;
  installRelease(channel: ChannelId, tag: string, taskId: string): Promise<ActionResult>;
  updateBuild(buildId: string, taskId: string): Promise<ActionResult>;
  removeBuild(buildId: string): Promise<ActionResult>;
  czechInfo(): Promise<CzechPackInfo>;
  installCzech(buildId: string): Promise<ActionResult>;
  installCzechAll(): Promise<ActionResult>;
  disableCzech(buildId: string): Promise<ActionResult>;
  launch(buildId: string, mode: LaunchMode): Promise<ActionResult>;
  stopGame(buildId: string): Promise<ActionResult>;
  sendInput(buildId: string, text: string): Promise<ActionResult>;
  runStates(): Promise<RunState[]>;
  onRun(cb: (e: RunEvent) => void): () => void;
  openFolder(dir: string): Promise<void>;
  openUrl(url: string): Promise<void>;
  /** skopíruje text do schránky */
  copyText(text: string): Promise<void>;
  systemInfo(): Promise<SystemInfo>;
  playtime(): Promise<PlaytimeEntry[]>;
  saveInfo(buildId: string): Promise<SaveInfo | null>;
  listBackups(buildId: string): Promise<SaveBackup[]>;
  backupSaves(buildId: string): Promise<ActionResult>;
  restoreBackup(buildId: string, backupId: string): Promise<ActionResult>;
  deleteBackup(buildId: string, backupId: string): Promise<ActionResult>;
  transferSaves(fromBuildId: string, toBuildId: string): Promise<ActionResult>;
  saveFolders(): Promise<SaveFolder[]>;
  savePacks(refresh: boolean): Promise<SavePackList>;
  installSavePack(name: string, buildIds: string[]): Promise<ActionResult>;
  vodkaSetup(buildId: string): Promise<VodkaSetup | null>;
  vodkaSave(buildId: string, values: Record<string, string>): Promise<ActionResult>;
  vodkaRuntimes(buildId: string, components: string[]): Promise<ActionResult>;
  vodkaShaders(buildId: string): Promise<ActionResult>;
  /** príprava shaderov pre ľubovoľný port (VODKA príkazom, ostatné skriptom portu) */
  prepareShaders(buildId: string): Promise<ActionResult>;
  /** či sú shadery buildu pripravené */
  shaderStatus(buildId: string): Promise<ShaderStatus | null>;
  pcCheck(): Promise<PcInfo>;
  pcFix(ids: string[]): Promise<ActionResult>;
  iniSetup(buildId: string): Promise<IniSetup | null>;
  /** kľúč hodnoty = `<súbor>\n<sekcia>\n<kľúč>` */
  iniSave(buildId: string, values: Record<string, string>): Promise<ActionResult>;
  /** oficiálne logo portu (alebo avatar autora) z GitHub repozitára owner/repo */
  portArt(repo: string): Promise<PortArt | null>;
  onProgress(cb: (p: Progress) => void): () => void;
  onPlaytime(cb: (list: PlaytimeEntry[]) => void): () => void;
}
