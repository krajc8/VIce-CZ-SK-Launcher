import type {
  ActionResult,
  AutoChannel,
  ChannelId,
  CzechPackInfo,
  CzechState,
  GpuVendor,
  IniEntry,
  IniSetup,
  InstalledBuild,
  KnownChannel,
  LauncherApi,
  LauncherUpdate,
  LaunchMode,
  PcCheck,
  PcInfo,
  PlaytimeEntry,
  PortArt,
  PortWatchData,
  PortWatchScore,
  Progress,
  ReleaseList,
  RunEvent,
  RunTask,
  RemoteRelease,
  SaveBackup,
  SaveFolder,
  SavePackList,
  Settings,
  SystemInfo,
  UpdateInfo,
  VodkaChoice,
  VodkaGroup,
  VodkaSetup,
} from '../shared/types';

declare global {
  interface Window {
    api: LauncherApi;
  }
}

const api = window.api;

// ---------- porty ----------

/** známe porty majú pevné id, automaticky pridané porty id = kanál `auto:owner/repo` */
type PortId = string;
type Vendor = Exclude<GpuVendor, ''>;
type FamilyId = 'vodka' | 'larp' | 'auto';

const FAMILIES: readonly { id: FamilyId; name: string; label: string; sub: string }[] = [
  { id: 'vodka', name: 'VODKA', label: 'VODKA based', sub: 'Vetva larp s vlastným D3D12 rendererom – VODKA a porty postavené na ňom (vodka-rdna, VIctory)' },
  { id: 'larp', name: 'Larp', label: 'Larp based', sub: 'Pôvodný larp (LarpCity) a jeho priame forky, napr. larp-amd' },
  { id: 'auto', name: 'Nové porty', label: 'Nové z PortWatch', sub: 'Pridané automaticky – porty, ktoré sa v rebríčku PortWatch dostali vysoko' },
];

interface PortDef {
  id: PortId;
  family: FamilyId;
  /** skratka na dlaždici v zozname portov */
  short: string;
  /** upozornenie pri prvom spustení a tip k ovládaniu (zobrazené nad konzolou) */
  warn: string;
  tip: string;
  name: string;
  author: string;
  repo: string;
  channels: readonly ChannelId[];
  vendors: readonly Vendor[];
  about: string;
  launch: string;
}

const STATIC_PORTS: readonly PortDef[] = [
  {
    id: 'vodka-rdna',
    family: 'vodka',
    short: 'VR',
    warn: 'Prvé spustenie: zostavuje sa shader cache (desiatky minút, okolo 800 MB). Hra môže pri tom raz spadnúť – spusti ju znova, hotová časť cache sa zachová.',
    tip: 'Grafiku (rozlíšenie, upscaler XeSS/FSR, limit FPS), ovládač aj runtime nastavíš tu v launcheri cez ⚙ Nastavenia hry – launcher VODKA netreba. F9 zobrazí výkonový panel, F10 menu nastavení v hre.',
    name: 'vodka-rdna',
    author: 'VGLALALA',
    repo: 'VGLALALA/vodka-rdna',
    channels: ['vodka-rdna'],
    vendors: ['AMD'],
    about:
      'VODKA upravená pre karty AMD Radeon (RDNA 2/3). Podľa PortWatch najrýchlejší port pre Radeony. Prvé spustenie zostavuje shadery a môže raz spadnúť – stačí spustiť znova.',
    launch: 'Spúšťa sa priamo (Series X / S) bez launchera VODKA; ich launcher ostáva ako voľba „Launcher VODKA“.',
  },
  {
    id: 'vodka',
    family: 'vodka',
    short: 'V',
    warn: 'Prvé spustenie: zostavuje sa shader cache (desiatky minút, okolo 800 MB). Hra môže pri tom raz spadnúť – spusti ju znova, hotová časť cache sa zachová.',
    tip: 'Grafiku (rozlíšenie, upscaler XeSS/FSR, limit FPS), ovládač aj runtime nastavíš tu v launcheri cez ⚙ Nastavenia hry – launcher VODKA netreba. F9 zobrazí výkonový panel, F10 menu nastavení v hre.',
    name: 'VODKA',
    author: 'skuza',
    repo: 'skuza-oss/vodka',
    channels: ['vodka'],
    vendors: ['NVIDIA', 'AMD', 'Intel'],
    about: 'Pôvodný port VODKA – D3D12, XeSS/FSR, vlastný launcher s nastaveniami grafiky. Funguje na NVIDIA, AMD aj Intel Arc.',
    launch: 'Spúšťa sa priamo (Series X / S) bez launchera VODKA; ich launcher ostáva ako voľba „Launcher VODKA“.',
  },
  {
    id: 'victory-bogdy',
    family: 'vodka',
    short: 'VB',
    warn: 'Prvé spustenie: príprava shaderov trvá približne hodinu aj viac (aj po každej aktualizácii). Nechaj ju dobehnúť, ďalšie štarty sú rýchle. Potrebuje PowerShell 7 (winget install --id Microsoft.PowerShell) a Radeon RX 6000 alebo novší.',
    tip: 'F10 otvorí menu enginu (obraz, ray tracing, textúry, ovládanie), F9 výkonový panel, F2 Bogdy Menu. Uloženia sú v %LOCALAPPDATA%\\VIctoryBogdy\\data.',
    name: 'victory-bogdy',
    author: 'ByBogdy',
    repo: 'ByBogdy/victory-bogdy',
    channels: ['victory-bogdy'],
    vendors: ['AMD', 'NVIDIA'],
    about:
      'VIctory Bogdy – runtime VIctory vyladený pre AMD Radeon (RDNA 2 a novšie), s menej zásekmi a AMD FSR vrátane generovania snímok. Cesta pre NVIDIA je experimentálna.',
    launch: 'Spúšťa sa cez PLAY.cmd (priečinok hry doplní launcher).',
  },
  {
    id: 'larp-amd',
    family: 'larp',
    short: 'LA',
    warn: 'Prvé spustenie: hra kompiluje shadery – môže to trvať desiatky minút (30–40 min na 16 GB karte). Načítanie je pomalé, nezatváraj ju. Ak obrazovka po kompilácii ostane sivá, stlač raz Enter v okne hry (alebo Odoslať v konzole nižšie).',
    tip: 'F9 zobrazí výkonový panel (FPS, čas snímky, pamäť), F10 menu nastavení: upscaler (FSR/DLSS) a ostrosť, generovanie snímok a Reflex – ostane uložené na ďalšie spustenie.',
    name: 'larp-amd',
    author: 'iceboerg00',
    repo: 'iceboerg00/larp-amd',
    channels: ['larp-amd-ice'],
    vendors: ['AMD'],
    about:
      'Fork LarpCity vyladený pre AMD. Má vlastné okno s nastaveniami – pri prvom spustení stlač „Use the recommended settings for this PC“.',
    launch: 'Spúšťa sa cez launcher.cmd (vlastné okno larp-amd).',
  },
  {
    id: 'larpcity',
    family: 'larp',
    short: 'LC',
    warn: 'Prvé spustenie: hra kompiluje shadery – môže to trvať desiatky minút (30–40 min na 16 GB karte). Načítanie je pomalé, nezatváraj ju. Ak obrazovka po kompilácii ostane sivá, stlač raz Enter v okne hry (alebo Odoslať v konzole nižšie).',
    tip: 'Series X = plná kvalita, Series S = pre karty so 6–12 GB VRAM. F9 zobrazí výkonový panel, F10 menu nastavení.',
    name: 'LarpCity',
    author: 'larpcity',
    repo: 'larpcity/larp',
    channels: ['larp-amd', 'larp-nvidia', 'larp-arc'],
    vendors: ['NVIDIA', 'AMD', 'Intel'],
    about:
      'Port LarpCity vo variantoch pre AMD, NVIDIA a Intel Arc. GitHub repozitár zmazali (DMCA), launcher sťahuje z ich vlastného servera git.larpcity.xyz.',
    launch: 'Spúšťa sa ako Xbox Series X alebo Series S – vyber prepínačom vedľa tlačidla Hrať.',
  },
];

const CHANNEL_LABELS: Readonly<Record<KnownChannel, string>> = {
  'victory-bogdy': 'victory-bogdy',
  vodka: 'VODKA',
  'vodka-rdna': 'vodka-rdna',
  'larp-amd-ice': 'larp-amd',
  'larp-amd': 'LarpCity AMD',
  'larp-nvidia': 'LarpCity NVIDIA',
  'larp-arc': 'LarpCity Intel Arc',
};

const VARIANT_LABELS: Readonly<Record<KnownChannel, string>> = {
  'victory-bogdy': 'victory-bogdy',
  vodka: 'VODKA',
  'vodka-rdna': 'vodka-rdna',
  'larp-amd-ice': 'larp-amd',
  'larp-amd': 'AMD Radeon',
  'larp-nvidia': 'NVIDIA GeForce',
  'larp-arc': 'Intel Arc',
};

const ALL_CHANNELS: readonly KnownChannel[] = ['vodka', 'vodka-rdna', 'larp-amd', 'larp-nvidia', 'larp-arc', 'larp-amd-ice', 'victory-bogdy'];

function isAuto(c: ChannelId): c is AutoChannel {
  return c.startsWith('auto:');
}

function isChannelId(v: string): v is ChannelId {
  return (ALL_CHANNELS as readonly string[]).includes(v) || /^auto:[\w.-]+\/[\w.-]+$/.test(v);
}

/** owner/repo automaticky pridaného portu */
function autoRepo(c: AutoChannel): string {
  return c.slice(5);
}

function channelLabel(c: ChannelId): string {
  return isAuto(c) ? portOf(c).name : CHANNEL_LABELS[c];
}

function variantLabel(c: ChannelId): string {
  return isAuto(c) ? portOf(c).name : VARIANT_LABELS[c];
}

function initials(name: string): string {
  const parts = name.split(/[^A-Za-z0-9]+/).filter(Boolean);
  const two = parts.length > 1 ? `${parts[0]?.[0] ?? ''}${parts[1]?.[0] ?? ''}` : name.replace(/[^A-Za-z0-9]/g, '').slice(0, 2);
  return two.toUpperCase() || '?';
}

const AUTO_WARN =
  'Port bol pridaný automaticky z rebríčka PortWatch, launcher ho podrobne nepozná. Prvé spustenie väčšinou kompiluje shadery (desiatky minút) – nezatváraj hru. Ak sa nespustí, otvor priečinok buildu a pozri jeho README.';
const AUTO_TIP_INI =
  'Ak port ukladá nastavenia do INI súborov, upravíš ich tu cez ⚙ Nastavenia hry. Ak ich má len vo vlastnom okne, spustí sa jeho okno. V hre zvyčajne F9 = výkonový panel, F10 = menu nastavení.';

/** Port z PortWatch alebo z nainštalovaného buildu, ktorý launcher pridal automaticky. */
function autoPortDef(channel: AutoChannel, x: PortWatchScore | null): PortDef {
  const repo = x?.repo || autoRepo(channel);
  const name = x?.name || (repo.split('/').pop() ?? repo);
  const vendors = (x?.vendors ?? []).filter((v): v is Vendor => (VENDORS as readonly string[]).includes(v));
  return {
    id: channel,
    family: 'auto',
    short: initials(name),
    warn: AUTO_WARN,
    tip: AUTO_TIP_INI,
    name,
    author: repo.split('/')[0] ?? '',
    repo,
    channels: [channel],
    vendors: vendors.length > 0 ? vendors : [...VENDORS],
    about: x
      ? `Pridaný automaticky – v rebríčku PortWatch má ${fmtScore(x.score)} %${x.fps !== null ? ` a ${fmtScore(x.fps)} fps` : ''}. Launcher ho inštaluje a aktualizuje z GitHub vydaní (s kontrolou SHA-256), pridá češtinu a prenesie uloženia.`
      : 'Pridaný automaticky z PortWatch. Launcher ho inštaluje a aktualizuje z GitHub vydaní (s kontrolou SHA-256).',
    launch: 'Spúšťa sa jeho štartovacím súborom (skript alebo vlastné okno portu); ak má Series S / X, vyberieš prepínačom.',
  };
}

let portsCache: { key: string; list: PortDef[] } | null = null;

/** Známe porty + automaticky pridané (z PortWatch a z nainštalovaných buildov). */
function allPorts(): readonly PortDef[] {
  // zmazané repozitáre (404) sa nezobrazujú, ak port nemáš nainštalovaný
  const fromPw = state.portWatch.scores.filter(
    (x): x is PortWatchScore & { channel: AutoChannel } => x.channel !== null && isAuto(x.channel) && !state.releases.removed.includes(x.channel),
  );
  const installed = state.builds.map((b) => b.channel).filter(isAuto);
  const key = `${fromPw.map((x) => `${x.channel}:${x.score}`).join(',')}|${installed.join(',')}`;
  if (portsCache?.key === key) return portsCache.list;
  const auto: PortDef[] = fromPw.map((x) => autoPortDef(x.channel, x));
  for (const c of installed) if (!auto.some((p) => p.id === c)) auto.push(autoPortDef(c, null));
  portsCache = { key, list: [...STATIC_PORTS, ...auto] };
  return portsCache.list;
}

function portOf(channel: ChannelId): PortDef {
  const found = allPorts().find((p) => p.channels.includes(channel));
  if (found) return found;
  return isAuto(channel) ? autoPortDef(channel, null) : (STATIC_PORTS[0] as PortDef);
}

function portById(id: string): PortDef | null {
  return allPorts().find((p) => p.id === id) ?? null;
}

const REACHED_LABELS: Readonly<Record<string, string>> = {
  playable: 'hrateľné',
  world: 'vo svete',
  menu: 'hlavné menu',
  boots: 'prvý obraz',
  loads: 'exe beží',
  groundwork: 'základy',
};

const CZECH_BADGE: Readonly<Record<CzechState, { text: string; cls: string }>> = {
  current: { text: 'čeština ✓', cls: 'b-ok' },
  outdated: { text: 'čeština – stará verzia', cls: 'b-warn' },
  disabled: { text: 'čeština vypnutá', cls: 'b-muted' },
  none: { text: 'bez češtiny', cls: 'b-muted' },
  foreign: { text: 'iný jazykový mod', cls: 'b-bad' },
};

const VENDORS: readonly Vendor[] = ['NVIDIA', 'AMD', 'Intel'];

const PLANS: readonly { icon: string; text: string }[] = [
  { icon: '⇩', text: 'Ďalšie kolá ručných opráv češtiny – aktualizácia príde cez launcher jedným klikom.' },
  { icon: '+', text: `Porty, ktoré sa v PortWatch dostanú na 80 % a viac, pribudnú v menu „Nové z PortWatch“ automaticky.` },
  { icon: '⚙', text: 'Odporúčané nastavenia grafiky pre každý port podľa tvojej karty.' },
  { icon: '⟲', text: 'Automatická záloha uložení pred každou aktualizáciou buildu.' },
];

const NEWS: readonly { version: string; date: string; items: readonly string[] }[] = [
  {
    version: 'v1.15.0',
    date: '15. 12. 2026',
    items: [
      'Horný pás okna: tlačidlo ☕ Kúp mi kávu skopíruje Solana adresu na podporu projektu a tlačidlo GitHub otvorí stránku launchera.',
      'Uloženia a zálohy: nový panel Hotové uloženia – uloženia v rôznych fázach príbehu (zoznam z Americas Launcher na GitHube) sa nainštalujú jedným klikom do vybraných buildov. Súčasné uloženia sa predtým automaticky zálohujú.',
      'Uloženia a zálohy: panel Priečinky uložení ukazuje, kam ukladá každý build, či priečinok už existuje a kedy hra naposledy uložila.',
      'Príprava shaderov VIctory (PREPARAR.cmd) ukazuje priebeh vo Výstupe hry aj v spodnej lište – launcher číta log, do ktorého skript presmeruje výstup.',
      'Prvé vydanie launchera na GitHube – odteraz sa nové verzie ponúknu v spodnej lište a nainštalujú sa jedným klikom.',
      'Repozitár, z ktorého sa launcher aktualizuje, sa berie z package.json (nastaví ho skript npm run publish).',
      'Pri VODKA buildoch (VODKA, vodka-rdna) sa v spodnej lište pri tlačidle Pripraviť shadery dá vybrať kvalita prípravy: Plná, Vyvážená alebo Rýchla – rovnako ako v launcheri VODKA.',
      'Konzola sa pri behu hry aj prípravy shaderov drží na najnovšom riadku – aj po prekreslení stránky (kým ju sám neposunieš vyššie).',
      'Príprava shaderov je vidieť: spodná lišta ukazuje „Pripravujem shadery“ s posledným stavom namiesto „Hrá sa“, tlačidlo Zastaviť sa volá Zastaviť prípravu a launcher prepne na stránku portu s konzolou.',
      'Konzola ukazuje aj priebeh, ktorý program prepisuje na jednom riadku (percentá, počty shaderov).',
      'Opravené: režim Vyvážená pri vodka-rdna spúšťal neznámu voľbu a príprava hneď skončila chybou; staršie vodka.exe teraz dostanú --pipelines.',
      'Opravené: sťahovanie runtime pred prípravou zlyhalo, keď bol launcher spustený z PowerShell 7 (Get-FileHash).',
    ],
  },
  {
    version: 'v1.14.0',
    date: '15. 12. 2026',
    items: [
      'Spodná lišta ukazuje stav nášho launchera: aktuálna verzia alebo dostupná aktualizácia s dátumom vydania a tlačidlom Aktualizovať launcher.',
      'Launcher sa aktualizuje sám z GitHub Releases: stiahne inštalačku, overí ju, nainštaluje sa a znova otvorí. Nastavenia ostanú.',
      'Aktualizácie launchera sa kontrolujú pri spustení, každé 4 hodiny a tlačidlom Skontrolovať vľavo dole.',
    ],
  },
  {
    version: 'v1.13.1',
    date: '15. 12. 2026',
    items: [
      'Launcher sa volá VIce-CZ/SK Launcher. Nastavenia, uloženia aj čas hrania ostali zachované.',
    ],
  },
  {
    version: 'v1.13.0',
    date: '15. 12. 2026',
    items: [
      'Porty majú oficiálne logá z ich GitHub repozitárov (VODKA, vodka-rdna, victory-bogdy, ReVive…); kde logo nie je, zobrazí sa avatar autora.',
      'Logo portu je aj vo veľkom obrázku na stránke portu. Obrázky sa ukladajú na disk, takže fungujú aj bez internetu.',
    ],
  },
  {
    version: 'v1.12.1',
    date: '15. 12. 2026',
    items: [
      'Prihlásenie na GitHub už netreba – launcher má vlastný prístup a kontroluje aktualizácie bez limitu 60 za hodinu.',
    ],
  },
  {
    version: 'v1.12.0',
    date: '15. 12. 2026',
    items: [
      'Spodná lišta ako vo VODKA: stav buildu, Pripraviť shadery a Hrať pre každý port.',
      'Kontrola PC: karta, VRAM, ovládač, pagefile, výnimky Defendera, herný režim – opravy jedným klikom.',
      'Nastavenia hry pre všetky porty: stupne kvality podľa VRAM a RAM, zapíšu sa do každého buildu.',
    ],
  },
  {
    version: 'v1.10.0',
    date: '15. 12. 2026',
    items: [
      'Nový vzhľad: jednotné ikony v celom launcheri, prehľadnejšia karta portu a zbalený výstup hry.',
      'Pri aktualizácii vidíš, odkedy je dostupná (napr. „dostupná od 12. 12. 2026, pred 3 dňami“) – na stránke portu, v Mojich buildoch aj pri výbere verzie.',
      'Pred každým spustením launcher skontroluje novú verziu a ponúkne „Aktualizovať a hrať“ alebo „Hrať bez aktualizácie“ (dá sa vypnúť v Nastaveniach).',
    ],
  },
  {
    version: 'v1.7.0',
    date: '15. 12. 2026',
    items: [
      'Automatické porty: port, ktorý sa v rebríčku PortWatch dostane na 80 % a viac, sa sám objaví v menu „Nové z PortWatch“ (najviac 8).',
      'Inštalácia, aktualizácia, čeština, zálohy a prenos uložení fungujú aj pri nich – z GitHub vydaní s kontrolou SHA-256.',
      'Forky VODKA dostanú automaticky celý panel ⚙ Nastavenia hry; ostatné porty panel ⚙ Nastavenia hry s ich INI súbormi.',
      '⚙ Nastavenia hry aj pre LarpCity a larp-amd (options.ini, controls.ini…) – ich launcher netreba.',
    ],
  },
  {
    version: 'v1.3.0',
    date: '15. 12. 2026',
    items: [
      'Stránky portov ako v American Launcheri: zoznam portov (VODKA based / Larp based) a detail vybraného portu.',
      'Hrať, prepínač Series S / Series X (Larp porty) a Zastaviť priamo na stránke portu, stav „Beží…“.',
      'Konzola s výstupom hry a riadkom na vstup (napr. Enter pri sivej obrazovke po kompilácii shaderov).',
      'Riadok „Nainštalované v“ s tlačidlami Otvoriť a Spravovať, upozornenia k prvému spusteniu a klávesové skratky.',
      'Po skončení hry konzola ukáže, koľko si hral tentoraz a spolu.',
    ],
  },
  {
    version: 'v1.2.0',
    date: '15. 12. 2026',
    items: [
      'Nový vzhľad: bočné menu so sekciami Hrať, Knižnica a Viac.',
      'Každý port má vlastnú stránku – inštalácia ľubovoľnej verzie, aktualizácia, čeština, skóre PortWatch.',
      'Domov: Rýchla hra, odporúčané porty podľa tvojej grafickej karty, čas hrania.',
      'Uloženia a zálohy: záloha a obnova uložení každého buildu jedným klikom.',
      'Stav portov: rebríček PortWatch s filtrom podľa výrobcu karty.',
    ],
  },
  {
    version: 'v1.1.0',
    date: '14. 12. 2026',
    items: ['Porty vodka-rdna a larp-amd.', 'Rebríček PortWatch.', 'LarpCity sa sťahuje z git.larpcity.xyz (GitHub zmazaný).'],
  },
  {
    version: 'v1.0.0',
    date: '13. 12. 2026',
    items: ['Prvá verzia: buildy VODKA a LarpCity, čeština jedným kliknutím, aktualizácie s overením SHA-256.'],
  },
];

// ---------- pomocníci ----------

function $<T extends HTMLElement>(id: string): T {
  const el = document.getElementById(id);
  if (!el) throw new Error(`Chýba prvok #${id}`);
  return el as T;
}

type Child = Node | string | null | undefined | false;

function h<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  attrs: Readonly<Record<string, string>> = {},
  ...children: Child[]
): HTMLElementTagNameMap[K] {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (k === 'class') el.className = v;
    else el.setAttribute(k, v);
  }
  for (const c of children) {
    if (c === null || c === undefined || c === false) continue;
    el.append(typeof c === 'string' ? document.createTextNode(c) : c);
  }
  return el;
}

function button(label: string, cls: string, onClick: () => void | Promise<void>, disabled = false): HTMLButtonElement {
  const b = h('button', { class: `btn ${cls}` }, label);
  b.disabled = disabled;
  b.addEventListener('click', () => void onClick());
  return b;
}

function badge(text: string, cls: string): HTMLSpanElement {
  return h('span', { class: `badge ${cls}` }, text);
}

// ---------- ikony (jednotná sada čiarových ikon namiesto emoji) ----------

const ICONS = {
  play: ['M7 4.5v15l12.5-7.5z'],
  download: ['M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4', 'M7 10l5 5 5-5', 'M12 15V3'],
  refresh: ['M21 12a9 9 0 1 1-2.64-6.36L21 8', 'M21 3v5h-5'],
  sliders: ['M4 21v-7', 'M4 10V3', 'M12 21v-9', 'M12 8V3', 'M20 21v-5', 'M20 12V3', 'M1 14h6', 'M9 8h6', 'M17 16h6'],
  folder: ['M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z'],
  more: ['M5 12h.01', 'M12 12h.01', 'M19 12h.01'],
  stop: ['M6 6h12v12H6z'],
  check: ['M20 6L9 17l-5-5'],
  alert: ['M10.3 3.9L1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0z', 'M12 9v4', 'M12 17h.01'],
  info: ['M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20z', 'M12 16v-4', 'M12 8h.01'],
  terminal: ['M4 17l6-6-6-6', 'M12 19h8'],
  clock: ['M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20z', 'M12 6v6l4 2'],
  external: ['M15 3h6v6', 'M10 14L21 3', 'M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6'],
  chevDown: ['M6 9l6 6 6-6'],
  chevUp: ['M18 15l-6-6-6 6'],
  lang: ['M5 8l6 6', 'M4 14l6-6 2-3', 'M2 5h12', 'M7 2h1', 'M22 22l-5-10-5 10', 'M14 18h6'],
  trophy: ['M8 21h8', 'M12 17v4', 'M7 4h10v5a5 5 0 0 1-10 0z', 'M17 5h3v2a3 3 0 0 1-3 3', 'M7 5H4v2a3 3 0 0 0 3 3'],
  arrowUp: ['M12 19V5', 'M5 12l7-7 7 7'],
  user: ['M20 21a8 8 0 0 0-16 0', 'M12 13a4 4 0 1 0 0-8 4 4 0 0 0 0 8z'],
  home: ['M3 10.5L12 3l9 7.5', 'M5 9.5V21h14V9.5', 'M10 21v-6h4v6'],
  gamepad: ['M6 12h4', 'M8 10v4', 'M15 13h.01', 'M18 11h.01', 'M17.3 5H6.7a4 4 0 0 0-4 3.6l-.7 6.9A3 3 0 0 0 5 19c1 0 1.9-.5 2.4-1.3L9 15h6l1.6 2.7A2.8 2.8 0 0 0 19 19a3 3 0 0 0 3-3.5l-.7-6.9A4 4 0 0 0 17.3 5z'],
  layers: ['M12 2L2 7l10 5 10-5-10-5z', 'M2 17l10 5 10-5', 'M2 12l10 5 10-5'],
  archive: ['M21 8v13H3V8', 'M1 3h22v5H1z', 'M10 12h4'],
  chart: ['M3 3v18h18', 'M7 16v-5', 'M12 16V8', 'M17 16v-8'],
  news: ['M4 22h16a2 2 0 0 0 2-2V4a2 2 0 0 0-2-2H8a2 2 0 0 0-2 2v16a2 2 0 0 1-2 2zm0 0a2 2 0 0 1-2-2v-9c0-1.1.9-2 2-2h2', 'M18 14h-8', 'M15 18h-5', 'M10 6h8v4h-8z'],
  shield: ['M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z', 'M9 12l2 2 4-4'],
  gear: ['M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6z', 'M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z'],
} as const;
type IconName = keyof typeof ICONS;

const SVG_NS = 'http://www.w3.org/2000/svg';
function icon(name: IconName, cls = ''): SVGSVGElement {
  const svg = document.createElementNS(SVG_NS, 'svg');
  svg.setAttribute('viewBox', '0 0 24 24');
  svg.setAttribute('class', `ic ic-${name}${cls ? ` ${cls}` : ''}`);
  svg.setAttribute('aria-hidden', 'true');
  for (const d of ICONS[name]) {
    const p = document.createElementNS(SVG_NS, 'path');
    p.setAttribute('d', d);
    svg.append(p);
  }
  return svg;
}

/** Tlačidlo s ikonou a textom. */
function ibutton(ic: IconName, label: string, cls: string, onClick: () => void | Promise<void>, disabled = false): HTMLButtonElement {
  const b = h('button', { class: `btn ${cls}` }, icon(ic), label ? h('span', {}, label) : null);
  b.disabled = disabled;
  b.addEventListener('click', () => void onClick());
  return b;
}

/** „dnes“, „včera“, „pred 3 dňami“, „pred 2 týždňami“… */
function fmtAgo(iso: string): string {
  const t = Date.parse(iso);
  if (!Number.isFinite(t)) return '';
  const days = Math.floor((Date.now() - t) / 86_400_000);
  if (days <= 0) {
    const hrs = Math.floor((Date.now() - t) / 3_600_000);
    return hrs <= 0 ? 'práve teraz' : hrs === 1 ? 'pred hodinou' : `pred ${hrs} hodinami`;
  }
  if (days === 1) return 'včera';
  if (days < 14) return `pred ${days} dňami`;
  if (days < 60) return `pred ${Math.floor(days / 7)} týždňami`;
  const months = Math.floor(days / 30);
  return months < 12 ? `pred ${months} mesiacmi` : `pred ${Math.floor(days / 365)} rokmi`;
}

/** „dostupná od 12. 12. 2026 (pred 3 dňami)“ */
function availableSince(u: UpdateInfo): string {
  const d = fmtDate(u.publishedAt);
  return d ? `dostupná od ${d} (${fmtAgo(u.publishedAt)})` : 'dostupná';
}

// ---------- dialóg ----------

interface DialogAction<T extends string> {
  value: T;
  label: string;
  cls: string;
  icon?: IconName;
}

/** Modálne okno v štýle launchera; vráti hodnotu zvoleného tlačidla (Esc / klik mimo = `cancel`). */
function dialogBox<T extends string>(opts: {
  icon: IconName;
  tone: 'upd' | 'info' | 'warn';
  title: string;
  body: Child[];
  actions: DialogAction<T>[];
  cancel: T;
}): Promise<T> {
  return new Promise((resolve) => {
    const back = h('div', { class: 'dlg-back' });
    const close = (v: T): void => {
      document.removeEventListener('keydown', onKey);
      back.remove();
      resolve(v);
    };
    const onKey = (e: KeyboardEvent): void => {
      if (e.key === 'Escape') close(opts.cancel);
    };
    const box = h(
      'div',
      { class: `dlg dlg-${opts.tone}`, role: 'dialog' },
      h('div', { class: 'dlg-ico' }, icon(opts.icon)),
      h('h3', { class: 'dlg-title' }, opts.title),
      h('div', { class: 'dlg-body' }, ...opts.body),
      h(
        'div',
        { class: 'dlg-actions' },
        ...opts.actions.map((a) =>
          a.icon ? ibutton(a.icon, a.label, a.cls, () => close(a.value)) : button(a.label, a.cls, () => close(a.value)),
        ),
      ),
    );
    back.append(box);
    back.addEventListener('mousedown', (e) => {
      if (e.target === back) close(opts.cancel);
    });
    document.addEventListener('keydown', onKey);
    document.body.append(back);
    box.querySelector<HTMLButtonElement>('.btn')?.focus();
  });
}

function fmtDate(iso: string): string {
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? '' : d.toLocaleDateString('sk-SK', { day: 'numeric', month: 'numeric', year: 'numeric' });
}

function fmtDateTime(iso: string): string {
  const d = new Date(iso);
  return Number.isNaN(d.getTime())
    ? ''
    : d.toLocaleString('sk-SK', { day: 'numeric', month: 'numeric', year: 'numeric', hour: '2-digit', minute: '2-digit' });
}

/** Ukazovateľ priebehu; šírka cez CSSOM, lebo CSP nepovoľuje inline štýly. */
function meter(pct: number): HTMLDivElement {
  const fill = h('div');
  fill.style.width = `${Math.max(0, Math.min(100, pct)).toFixed(1)}%`;
  return h('div', { class: 'meter' }, fill);
}

function fmtSize(bytes: number): string {
  if (bytes >= 1e9) return `${(bytes / 1e9).toFixed(2)} GB`;
  if (bytes >= 1e6) return `${Math.round(bytes / 1e6)} MB`;
  return `${Math.max(1, Math.round(bytes / 1e3))} kB`;
}

function fmtNum(n: number): string {
  return n.toLocaleString('sk-SK');
}

function fmtScore(n: number): string {
  return n.toLocaleString('sk-SK', { minimumFractionDigits: 1, maximumFractionDigits: 1 });
}

function fmtDuration(sec: number): string {
  if (sec < 60) return 'menej ako minúta';
  const hrs = Math.floor(sec / 3600);
  const min = Math.floor((sec % 3600) / 60);
  return hrs > 0 ? `${hrs} h ${min} min` : `${min} min`;
}

/** podpora projektu – Solana peňaženka autora a repozitár launchera */
const SOLANA_WALLET = 'GEjLNPtfMZmH9NPcKMcRESFksKtEKmqAa7mL3rNG1asU';
const LAUNCHER_REPO_URL = 'https://github.com/krajc8/VIce-CZ-SK-Launcher';

let toastTimer = 0;
function toast(r: ActionResult | string, error = false): void {
  const el = $('toast');
  el.textContent = typeof r === 'string' ? r : r.message;
  el.classList.toggle('err', typeof r === 'string' ? error : !r.ok);
  el.hidden = false;
  window.clearTimeout(toastTimer);
  toastTimer = window.setTimeout(() => (el.hidden = true), 7000);
}

// ---------- stav ----------

type PwFilter = Vendor | 'all' | 'mine';

interface State {
  settings: Settings | null;
  builds: InstalledBuild[];
  releases: ReleaseList;
  czech: CzechPackInfo | null;
  portWatch: PortWatchData;
  sys: SystemInfo;
  playtime: PlaytimeEntry[];
  busy: boolean;
  page: string;
  port: PortId;
  /** vybraný variant (kanál) pri inštalácii na stránke portu */
  portChannel: Partial<Record<PortId, ChannelId>>;
  savesBuild: string;
  pwFilter: PwFilter;
  /** vybraná inštalácia na stránke portu (ak má port viac inštalácií) */
  portBuild: Partial<Record<PortId, string>>;
  /** naposledy otvorený port v rodine (pre bočné menu) */
  familyPort: Partial<Record<FamilyId, PortId>>;
  /** výstup a stav procesov spustených z launchera */
  runs: Map<string, { running: boolean; log: string[]; task: RunTask; progress: string }>;
  panel: '' | 'install' | 'manage' | 'settings';
  /** nastavenia VODKA buildu (panel ⚙ Nastavenia hry) */
  vodka: VodkaSetup | null;
  vodkaDraft: Record<string, string>;
  vodkaLoading: boolean;
  /** INI nastavenia ostatných portov (panel ⚙ Nastavenia hry) */
  ini: IniSetup | null;
  iniDraft: Record<string, string>;
  iniLoading: boolean;
  iniFilter: string;
  /** zobraziť aj všetky hodnoty zo súborov */
  iniAll: boolean;
  /** v paneli nastavení rozbalené pokročilé (technické) nastavenia */
  settingsAdvanced: boolean;
  /** rozbalený výstup hry na stránke portu */
  consoleOpen: boolean;
  /** výsledok Kontroly PC */
  pc: PcInfo | null;
  /** rozpracované spoločné nastavenia (null = ako v uložených nastaveniach) */
  commonEdit: { values: Record<string, string>; tier: string; override: boolean; use: boolean } | null;
  /** výsledok posledného zápisu do buildov */
  commonResult: string[];
  /** aktualizácia samotného launchera (GitHub Releases) */
  launcherUpd: LauncherUpdate | null;
}

const state: State = {
  settings: null,
  builds: [],
  releases: { releases: [], errors: [], unsupported: {}, removed: [] },
  czech: null,
  portWatch: { updated: '', scores: [], error: '' },
  sys: { gpuVendor: '', gpuName: '' },
  playtime: [],
  busy: false,
  page: 'home',
  port: 'vodka-rdna',
  portChannel: {},
  savesBuild: '',
  pwFilter: 'all',
  portBuild: {},
  familyPort: {},
  runs: new Map(),
  panel: '',
  vodka: null,
  vodkaDraft: {},
  vodkaLoading: false,
  ini: null,
  iniDraft: {},
  iniLoading: false,
  iniFilter: '',
  iniAll: false,
  settingsAdvanced: false,
  consoleOpen: false,
  pc: null,
  commonEdit: null,
  commonResult: [],
  launcherUpd: null,
};

function pwForPort(p: PortDef): { score: PortWatchScore; rank: number } | null {
  const repo = p.repo.toLowerCase();
  const i = state.portWatch.scores.findIndex((x) => x.repo.toLowerCase() === repo);
  const score = state.portWatch.scores[i];
  return score ? { score, rank: i + 1 } : null;
}

function buildsOf(p: PortDef): InstalledBuild[] {
  return state.builds.filter((b) => p.channels.includes(b.channel));
}

function releasesFor(channel: ChannelId): RemoteRelease[] {
  return state.releases.releases.filter((r) => r.channel === channel);
}

function defaultChannel(p: PortDef): ChannelId {
  const chosen = state.portChannel[p.id];
  if (chosen) return chosen;
  const installed = buildsOf(p)[0];
  if (installed) return installed.channel;
  if (p.id === 'larpcity') {
    if (state.sys.gpuVendor === 'NVIDIA') return 'larp-nvidia';
    if (state.sys.gpuVendor === 'Intel') return 'larp-arc';
  }
  return p.channels[0] ?? 'vodka';
}

async function act(fn: () => Promise<ActionResult>, refreshAfter = true): Promise<void> {
  if (state.busy) {
    toast('Počkaj, kým sa dokončí predchádzajúca akcia.', true);
    return;
  }
  state.busy = true;
  document.body.classList.add('busy');
  try {
    toast(await fn());
  } catch (e) {
    toast(e instanceof Error ? e.message : String(e), true);
  } finally {
    state.busy = false;
    document.body.classList.remove('busy');
    if (refreshAfter) await refreshBuilds(true);
  }
}

function newTask(): string {
  return `t${Date.now()}`;
}

const MODE_LABELS: Readonly<Record<LaunchMode, string>> = { default: 'Launcher', 'series-s': 'Series S', 'series-x': 'Series X' };

function isLaunchMode(v: string | null): v is LaunchMode {
  return v === 'default' || v === 'series-s' || v === 'series-x';
}

/** Zvolený spôsob spustenia buildu (pamätá sa v localStorage). */
function modeOf(b: InstalledBuild): LaunchMode {
  const saved = localStorage.getItem(`mode:${b.id}`);
  if (isLaunchMode(saved) && b.modes.includes(saved)) return saved;
  const first = b.modes[0];
  if (!first || (b.modes.includes('default') && b.kind !== 'vodka')) return 'default';
  const pre = state.settings?.larpPreset ?? 'series-x';
  return b.modes.includes(pre) ? pre : first;
}

function isRun(id: string): boolean {
  return state.runs.get(id)?.running === true;
}

/** Beží príprava shaderov (nie hra) – spodná lišta a karta portu ukazujú priebeh namiesto „Hrá sa“. */
function isPrep(id: string): boolean {
  const r = state.runs.get(id);
  return r?.running === true && r.task !== 'play';
}

/** Krátky stav prípravy: posledný ukazovateľ priebehu alebo posledný riadok výstupu. */
function prepText(id: string): string {
  const r = state.runs.get(id);
  if (!r) return '';
  const what = r.task === 'setup' ? 'Sťahujem runtime' : 'Pripravujem shadery';
  const last = r.progress || ([...r.log].reverse().find((l) => l.trim() !== '' && !/^>\s/.test(l)) ?? '');
  // časová pečiatka a úroveň z logu vodka.exe nie sú pre hráča zaujímavé
  const clean = last.replace(/^\d{4}-\d\d-\d\dT[\d:.]+Z\s+[A-Z]+\s+/, '').trim();
  return clean && !clean.startsWith(what) ? `${what} · ${clean}` : `${what}…`;
}

/** Obnoví len text priebehu v spodnej lište (bez prekreslenia celej lišty pri každom percente). */
function renderPrepProgress(id: string): void {
  const el = document.querySelector<HTMLElement>('#bottombar .bb-build.prep');
  if (!el || el.dataset['build'] !== id) return;
  const t = prepText(id);
  el.textContent = t;
  el.title = t;
  const head = document.querySelector<HTMLElement>('.con-head .con-prep');
  if (head && head.dataset['build'] === id) head.textContent = t;
}

/** build, pri ktorom práve prebieha kontrola pred spustením (tlačidlo Hrať ukazuje „Kontrolujem…“) */
let checkingLaunch = '';

function withTimeout<T>(p: Promise<T>, ms: number): Promise<T | null> {
  return Promise.race([p, new Promise<null>((r) => window.setTimeout(() => r(null), ms))]);
}

/**
 * Pred spustením overí, či pre build nevyšla novšia verzia. Ak áno, ponúkne aktualizáciu
 * (s dátumom, odkedy je dostupná). Bez internetu alebo pri pomalej odpovedi sa hra spustí normálne.
 */
async function checkBeforeLaunch(b: InstalledBuild): Promise<'play' | 'update' | 'cancel'> {
  if (state.settings?.checkBeforeLaunch === false) return 'play';
  checkingLaunch = b.id;
  renderAll();
  let fresh: InstalledBuild[] | null = null;
  try {
    fresh = await withTimeout(api.checkUpdates(), 12000);
  } catch {
    fresh = null;
  } finally {
    checkingLaunch = '';
  }
  if (fresh) state.builds = fresh;
  renderAll();
  const cur = state.builds.find((x) => x.id === b.id);
  const u = cur?.update;
  if (!u) return 'play';
  const r = await dialogBox<'update' | 'play' | 'cancel'>({
    icon: 'arrowUp',
    tone: 'upd',
    title: `Pre ${portOf(b.channel).name} vyšla nová verzia`,
    body: [
      h(
        'div',
        { class: 'dlg-ver' },
        h('span', { class: 'dlg-old' }, b.version),
        h('span', { class: 'dlg-arrow' }, '→'),
        h('span', { class: 'dlg-new' }, u.version),
        u.prerelease ? badge('testovacia', 'b-warn') : null,
      ),
      h('p', {}, h('span', { class: 'dlg-since' }, icon('clock'), `Aktualizácia je ${availableSince(u)}.`)),
      h('p', { class: 'muted' }, 'Uloženia, nastavenia, shader cache aj čeština ostanú zachované.'),
    ],
    actions: [
      { value: 'update', label: 'Aktualizovať a hrať', cls: 'btn-play', icon: 'download' },
      { value: 'play', label: 'Hrať bez aktualizácie', cls: 'btn-ghost', icon: 'play' },
    ],
    cancel: 'cancel',
  });
  return r;
}

function launch(b: InstalledBuild): void {
  if (checkingLaunch || state.busy) {
    if (state.busy) toast('Počkaj, kým sa dokončí predchádzajúca akcia.', true);
    return;
  }
  void (async () => {
    const choice = await checkBeforeLaunch(b);
    if (choice === 'cancel') return;
    if (choice === 'update') {
      const target = state.builds.find((x) => x.id === b.id)?.update?.version ?? '';
      let ok = false;
      await act(async () => {
        const r = await api.updateBuild(b.id, newTask());
        ok = r.ok;
        return r;
      });
      // po aktualizácii sa spustí ten istý build (ak ostal na mieste a už je aktuálny)
      // (niektoré porty sa aktualizujú do nového priečinka – vtedy sa spustí nová inštalácia)
      const after =
        state.builds.find((x) => x.id === b.id && !x.update) ?? state.builds.find((x) => x.channel === b.channel && x.version === target);
      if (!ok || !after) return;
      startGame(after);
      return;
    }
    startGame(b);
  })();
}

function startGame(b: InstalledBuild): void {
  void act(async () => {
    // neuložené nastavenia VODKA sa pred spustením uložia
    if (b.kind === 'vodka' && state.vodka?.buildId === b.id && Object.keys(state.vodkaDraft).length > 0) {
      const r = await api.vodkaSave(b.id, state.vodkaDraft);
      if (!r.ok) return r;
      state.vodkaDraft = {};
      state.vodka = null;
    }
    // jedny nastavenia pre všetky porty sa zapíšu do spúšťaného buildu
    const s = state.settings;
    if (s?.useCommon && Object.keys(s.common).length > 0) {
      const r = await applyCommonTo(b, s.common);
      if (!r.ok) toast(`Spoločné nastavenia sa nezapísali (${r.message}) – hra sa spustí so svojimi.`, true);
    }
    return api.launch(b.id, modeOf(b));
  }, false);
}

function modeLabel(b: InstalledBuild, m: LaunchMode): string {
  return b.kind === 'vodka' && m === 'default' ? 'Launcher VODKA' : MODE_LABELS[m];
}

function modeTitle(b: InstalledBuild, m: LaunchMode): string {
  if (m === 'default') return 'Spustiť cez vlastný launcher portu';
  return b.kind === 'vodka' ? `Spustiť priamo ako Xbox ${MODE_LABELS[m]} – nastavenia z ⚙ Nastavenia hry` : `Spustiť cez ${m}.cmd`;
}

// ---------- navigácia ----------

const PAGE_TITLES: Readonly<Record<string, string>> = {
  home: 'Domov',
  installed: 'Moje buildy',
  saves: 'Uloženia a zálohy',
  czech: 'Čeština',
  portwatch: 'Stav portov',
  news: 'Novinky',
  settings: 'Nastavenia',
  pcsetup: 'Kontrola PC',
  common: 'Nastavenia hry pre všetky porty',
};

function familyOf(id: FamilyId): readonly PortDef[] {
  return allPorts().filter((p) => p.family === id);
}

function showPage(page: string): void {
  if (page.startsWith('fam:')) {
    const fam = FAMILIES.find((f) => f.id === page.slice(4));
    if (!fam) return;
    const portId = state.familyPort[fam.id] ?? familyOf(fam.id)[0]?.id;
    if (!portId) return;
    page = `port:${portId}`;
  }
  const isPort = page.startsWith('port:');
  const port = isPort ? portById(page.slice(5)) : null;
  if (isPort) {
    if (!port) return;
    if (state.port !== port.id) state.panel = '';
    state.port = port.id;
    state.familyPort[port.family] = port.id;
  }
  state.page = page;
  if (isPort) renderPort();
  const section = isPort ? 'port' : page;
  const navKey = port ? `fam:${port.family}` : page;
  document.querySelectorAll<HTMLButtonElement>('[data-page]').forEach((b) => b.classList.toggle('active', b.dataset['page'] === navKey));
  document.querySelectorAll<HTMLElement>('.page').forEach((s) => s.classList.toggle('active', s.id === `page-${section}`));
  const fam = port ? FAMILIES.find((f) => f.id === port.family) : undefined;
  $('title-page').textContent = port ? `${fam?.name ?? ''} – ${port.name}` : (PAGE_TITLES[page] ?? '');
  $('content').scrollTop = 0;
  if (page === 'saves') void renderSaves();
  if (page === 'pcsetup') {
    renderPcSetup();
    if (!state.pc) void loadPc();
  }
  if (page === 'common') renderCommon();
  renderUpdateAlert();
  renderBottomBar();
}

function renderNav(): void {
  const cur = portById(state.port);
  $('nav-ports').replaceChildren(
    ...FAMILIES.filter((f) => familyOf(f.id).length > 0).map((f) => {
      const ports = familyOf(f.id);
      const mine = ports.flatMap(buildsOf);
      const running = mine.some((b) => isRun(b.id));
      const dot = running ? 'dot run' : mine.some((b) => b.update) ? 'dot upd' : mine.length > 0 ? 'dot on' : 'dot';
      const key = `fam:${f.id}`;
      const b = h(
        'button',
        {
          class: `nav-btn nav-port${state.page.startsWith('port:') && cur?.family === f.id ? ' active' : ''}`,
          'data-page': key,
          title: `${f.sub}: ${ports.map((p) => p.name).join(', ')}`,
        },
        h('span', { class: dot }),
        f.label,
        h('span', { class: 'pct' }, String(ports.length)),
      );
      b.addEventListener('click', () => showPage(key));
      return b;
    }),
  );
  $('nav-installed-count').textContent = state.builds.length > 0 ? String(state.builds.length) : '';
}

// ---------- domov ----------

function quickBuild(): InstalledBuild | null {
  const id = $<HTMLSelectElement>('quick-build').value;
  return state.builds.find((b) => b.id === id) ?? null;
}

function renderHome(): void {
  const sel = $<HTMLSelectElement>('quick-build');
  const prev = sel.value || state.settings?.lastBuildId || '';
  sel.replaceChildren(...state.builds.map((b) => h('option', { value: b.id }, `${portOf(b.channel).name} · ${b.version} · ${b.name}`)));
  const preferred =
    state.builds.find((b) => b.id === prev) ?? state.builds.find((b) => b.czech === 'current' && !b.update) ?? state.builds[0];
  if (preferred) sel.value = preferred.id;
  sel.hidden = state.builds.length < 2;
  $<HTMLButtonElement>('quick-play').disabled = state.builds.length === 0;

  const b = quickBuild();
  $('quick-desc').textContent = b
    ? [
        `Port: ${channelLabel(b.channel)} ${b.version}`,
        b.czech === 'current' ? 'čeština ✓' : 'bez aktuálnej češtiny',
        b.update ? `nová verzia ${b.update.version} ${availableSince(b.update)}` : 'aktuálny',
      ].join(' · ')
    : 'Zatiaľ nemáš žiadny build. Vyber port v menu Hrať → Porty a nainštaluj ho jedným klikom.';

  renderRecommended();
  renderPlaytime();

  const cz = state.czech;
  const pct = cz && cz.totalTexts > 0 ? (cz.fixedTexts / cz.totalTexts) * 100 : 0;
  const withCz = state.builds.filter((x) => x.czech === 'current').length;
  $('home-czech').replaceChildren(
    h('div', { class: 'big-num' }, cz?.available ? `verzia ${cz.version}` : 'nedostupná'),
    meter(pct),
    h(
      'div',
      { class: 'muted small' },
      cz && cz.totalTexts > 0
        ? `Celá hra po česky (${fmtNum(cz.totalTexts)} textov), ručne opravených ${fmtNum(cz.fixedTexts)} (${pct.toFixed(1)} %). Aktuálna v ${withCz} z ${state.builds.length} buildov.`
        : '',
    ),
    h(
      'div',
      { class: 'btn-row' },
      button('Nainštalovať do všetkých', 'btn-accent btn-small', () => act(() => api.installCzechAll()), !cz?.available || state.builds.length === 0),
      button('Podrobnosti', 'btn-ghost btn-small', () => showPage('czech')),
    ),
  );

  $('home-plans').replaceChildren(...PLANS.map((p) => h('div', { class: 'plan' }, h('span', { class: 'pi' }, p.icon), p.text)));
}

function portChip(x: PortWatchScore): HTMLButtonElement {
  const ch = x.channel;
  const can = ch !== null;
  const chip = h(
    'button',
    {
      class: `chip${can ? ' can' : ''}${!can && !x.repo ? ' off' : ''}`,
      title: can ? 'Launcher ho vie nainštalovať' : x.repo ? 'Otvoriť GitHub' : 'Súkromný build',
    },
    x.name,
    h('small', {}, `${fmtScore(x.score)} %`),
  );
  chip.addEventListener('click', () => {
    if (ch) showPage(`port:${portOf(ch).id}`);
    else if (x.repo) void api.openUrl(`https://github.com/${x.repo}`);
  });
  return chip;
}

function recommendedFor(v: Vendor): PortWatchScore[] {
  return state.portWatch.scores
    .filter((x) => x.vendors.includes(v) && x.score >= 70)
    // porty, ktoré launcher pozná, len pre karty, pre ktoré sú určené (vodka-rdna / larp-amd = AMD)
    .filter((x) => x.channel === null || portOf(x.channel).vendors.includes(v))
    .slice(0, 5);
}

function renderRecommended(): void {
  const mine = state.sys.gpuVendor;
  $('gpu-name').textContent = state.sys.gpuName ? `Tvoja karta: ${state.sys.gpuName}` : '';
  const box = $('home-rec');
  if (state.portWatch.scores.length === 0) {
    box.replaceChildren(h('div', { class: 'empty' }, state.portWatch.error || 'Načítavam hodnotenia z PortWatch…'));
    return;
  }
  const order: Vendor[] = mine ? [mine, ...VENDORS.filter((v) => v !== mine)] : [...VENDORS];
  box.replaceChildren(
    ...order.map((v) => {
      const list = recommendedFor(v);
      return h(
        'div',
        { class: `rec-row${v === mine ? ' mine' : ''}` },
        h('div', { class: `vendor v-${v}` }, h('i'), h('div', {}, v, v === mine ? h('small', {}, 'tvoja karta') : null)),
        h(
          'div',
          { class: 'chips' },
          ...(list.length > 0 ? list.map(portChip) : [h('span', { class: 'muted small' }, 'Zatiaľ žiadny hrateľný port.')]),
        ),
      );
    }),
  );
}

function renderPlaytime(): void {
  const list = state.playtime;
  const total = list.reduce((s, e) => s + e.seconds, 0);
  $('play-total').textContent = list.length > 0 ? `Spolu: ${fmtDuration(total)}` : '';
  const box = $('home-playtime');
  if (list.length === 0) {
    box.replaceChildren(h('div', { class: 'muted' }, 'Čas hrania sa začne merať, keď spustíš hru z launchera.'));
    return;
  }
  box.replaceChildren(
    ...list.slice(0, 6).map((e) =>
      h(
        'div',
        { class: 'pt-row' },
        h('b', {}, e.channel ? portOf(e.channel).name : e.name, h('span', {}, ` · ${e.name}`)),
        h('span', {}, `${fmtDuration(e.seconds)} · `, e.running ? h('span', { class: 'live' }, 'práve beží') : `naposledy ${fmtDate(e.lastPlayed)}`),
      ),
    ),
  );
}

// ---------- stránka portu (zoznam portov rodiny + detail + konzola) ----------

function statBox(label: string, value: string): HTMLDivElement {
  return h('div', { class: 'stat' }, h('span', {}, label), h('b', {}, value));
}

function selectedBuild(p: PortDef): InstalledBuild | null {
  const mine = buildsOf(p);
  const chosen = mine.find((b) => b.id === state.portBuild[p.id]);
  return (
    chosen ??
    mine.find((b) => isRun(b.id)) ??
    mine.find((b) => b.id === state.settings?.lastBuildId) ??
    mine.find((b) => b.czech === 'current' && !b.update) ??
    mine[0] ??
    null
  );
}

/* --- oficiálne logá portov (z GitHub repozitára, inak avatar autora) --- */
const artCache = new Map<string, PortArt | null>();
const artPending = new Set<string>();

/** GitHub repozitár, z ktorého sa berie logo (LarpCity je mimo GitHubu a vlastné logo nemá). */
function artRepo(p: PortDef): string | null {
  return p.id === 'larpcity' || !/^[\w.-]+\/[\w.-]+$/.test(p.repo) ? null : p.repo;
}

function portArtOf(p: PortDef): PortArt | null {
  const repo = artRepo(p);
  if (!repo) return null;
  if (artCache.has(repo)) return artCache.get(repo) ?? null;
  if (!artPending.has(repo)) {
    artPending.add(repo);
    api
      .portArt(repo)
      .catch((): null => null)
      .then((art) => {
        artCache.set(repo, art);
        artPending.delete(repo);
        if (!art) return;
        document.querySelectorAll<HTMLElement>('[data-art-repo]').forEach((el) => {
          if (el.dataset['artRepo'] === repo) fillArt(el, art);
        });
      });
  }
  return null;
}

function fillArt(el: HTMLElement, art: PortArt): void {
  const kind = el.dataset['artKind'];
  if (kind === 'banner' && art.source !== 'logo') return;
  const img = h('img', { src: art.url, alt: '', draggable: 'false' });
  el.replaceChildren(img);
  el.classList.add('has-art', `art-${art.source}`);
}

function portTile(p: PortDef): HTMLDivElement {
  const el = h('div', { class: p.family === 'auto' ? 'port-tile pt-auto' : `port-tile pt-${p.id}` }, p.short);
  const repo = artRepo(p);
  if (repo) {
    el.dataset['artRepo'] = repo;
    el.dataset['artKind'] = 'tile';
    const art = portArtOf(p);
    if (art) fillArt(el, art);
  }
  return el;
}

/** Veľké logo portu v obrázku vpravo na karte portu (len skutočné logo, nie avatar). */
function portBannerLogo(p: PortDef): HTMLDivElement {
  const el = h('div', { class: 'pd-art-port' });
  const repo = artRepo(p);
  if (repo) {
    el.dataset['artRepo'] = repo;
    el.dataset['artKind'] = 'banner';
    const art = portArtOf(p);
    if (art) fillArt(el, art);
  }
  return el;
}

function portListItem(p: PortDef): HTMLButtonElement {
  const mine = buildsOf(p);
  const pw = pwForPort(p);
  const running = mine.some((b) => isRun(b.id));
  const upd = mine.find((b) => b.update)?.update ?? null;
  const mark = running
    ? h('span', { class: 'pl-mark run', title: 'Beží' })
    : upd
      ? h('span', { class: 'pl-mark upd', title: `Dostupná aktualizácia ${upd.version} – ${availableSince(upd)}` }, icon('arrowUp'))
      : mine.length > 0
        ? h('span', { class: 'pl-mark ok', title: 'Nainštalovaný' }, icon('check'))
        : null;
  const b = h(
    'button',
    { class: `pl-item${p.id === state.port ? ' active' : ''}` },
    h('div', { class: 'pl-icon' }, portTile(p), mark),
    h(
      'div',
      { class: 'pl-text' },
      h('b', {}, p.name),
      h('span', {}, `${p.author} · ${p.vendors.length === 1 ? `len ${p.vendors[0] ?? ''}` : p.vendors.join(' / ')}`),
    ),
    h('span', { class: 'pl-score' }, pw ? `${Math.round(pw.score.score)} %` : ''),
  );
  b.addEventListener('click', () => showPage(`port:${p.id}`));
  return b;
}

// konzola sa vytvorí raz, aby sa pri prekreslení stránky nestratil rozpísaný príkaz ani posun
interface ConsoleView {
  root: HTMLDivElement;
  log: HTMLPreElement;
  input: HTMLInputElement;
  send: HTMLButtonElement;
  buildId: string;
  /** konzola sa drží na poslednom riadku, kým ju používateľ neposunie vyššie */
  stick: boolean;
}
let consoleView: ConsoleView | null = null;

function getConsole(): ConsoleView {
  if (consoleView) return consoleView;
  const log = h('pre', { class: 'con-log' });
  const input = h('input', { class: 'con-input', placeholder: 'Vstup pre bežiaci build – prázdne Odoslať = Enter' });
  const send = h('button', { class: 'btn btn-ghost btn-small' }, 'Odoslať');
  const view: ConsoleView = {
    root: h('div', { class: 'console' }, log, h('div', { class: 'con-bar' }, h('span', { class: 'con-prompt' }, '›'), input, send)),
    log,
    input,
    send,
    buildId: '',
    stick: true,
  };
  // pri odpojení z DOM (prekreslenie stránky) prehliadač vynuluje scrollTop – riadi sa preto príznakom, nie polohou
  log.addEventListener('scroll', () => {
    if (!log.isConnected || log.clientHeight === 0) return;
    view.stick = log.scrollHeight - log.scrollTop - log.clientHeight < 40;
  });
  const doSend = (): void => {
    if (!view.buildId) return;
    const text = input.value;
    input.value = '';
    void api.sendInput(view.buildId, text).then((r) => {
      if (!r.ok) toast(r);
    });
  };
  send.addEventListener('click', doSend);
  input.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') doSend();
  });
  consoleView = view;
  return view;
}

function fillConsole(buildId: string): void {
  const c = getConsole();
  const run = state.runs.get(buildId);
  const changed = c.buildId !== buildId;
  c.buildId = buildId;
  c.input.disabled = !run?.running;
  c.send.disabled = !run?.running;
  if (!changed && c.log.dataset['n'] === String(run?.log.length ?? 0)) {
    consoleToBottom(c); // konzolu práve znova vložilo prekreslenie stránky – scrollTop je 0
    return;
  }
  c.log.textContent = run && run.log.length > 0 ? `${run.log.join('\n')}\n` : 'Výstup hry sa zobrazí tu po stlačení Hrať.\n';
  c.log.dataset['n'] = String(run?.log.length ?? 0);
  c.stick = true;
  consoleToBottom(c);
}

/** Posunie konzolu na najnovší riadok – aj keď bola práve znova vložená do stránky. */
function consoleToBottom(c: ConsoleView): void {
  if (!c.stick) return;
  c.log.scrollTop = c.log.scrollHeight;
  requestAnimationFrame(() => {
    if (c.stick) c.log.scrollTop = c.log.scrollHeight;
  });
}

function onRun(e: RunEvent): void {
  let run = state.runs.get(e.buildId);
  // nový beh: hlavička konzoly a lišta sa musia prekresliť (inak ostane „zatiaľ prázdny“)
  const isNew = !run;
  if (!run) {
    run = { running: e.running, log: [], task: e.task, progress: '' };
    state.runs.set(e.buildId, run);
  }
  const stateChanged = isNew || run.running !== e.running || run.task !== e.task;
  run.running = e.running;
  run.task = e.task;
  if (stateChanged) run.progress = '';
  if (e.progress !== undefined) {
    run.progress = e.progress;
    if (!stateChanged) renderPrepProgress(e.buildId);
  } else if (e.line !== null && e.line.trim() !== '') {
    run.progress = '';
    if (!stateChanged) renderPrepProgress(e.buildId);
  }
  if (e.line !== null) {
    run.log.push(e.line);
    if (run.log.length > 1500) run.log.splice(0, run.log.length - 1500);
  }
  const c = consoleView;
  if (c && c.buildId === e.buildId && e.line !== null) {
    if (c.log.dataset['n'] === '0') c.log.textContent = '';
    c.log.append(`${e.line}\n`);
    c.log.dataset['n'] = String(run.log.length);
    consoleToBottom(c);
  }
  if (stateChanged) {
    if (!e.running && state.vodka?.buildId === e.buildId) state.vodka = null;
    // port mohol pri ukončení prepísať svoje INI – načítajú sa znova
    if (!e.running && state.ini?.buildId === e.buildId) state.ini = null;
    renderNav();
    renderBottomBar();
    if (state.page.startsWith('port:')) renderPort();
  }
}

function note(kind: 'warn' | 'info', text: string): HTMLDivElement {
  return h('div', { class: `note n-${kind}` }, h('span', { class: 'note-ico' }, icon(kind === 'warn' ? 'alert' : 'info')), h('span', {}, text));
}

function manageButtons(b: InstalledBuild, running: boolean): HTMLDivElement {
  return h(
    'div',
    { class: 'panel pd-panel' },
    h('div', { class: 'item-title' }, `${b.name} `, badge(b.version, 'b-info'), badge(CZECH_BADGE[b.czech].text, CZECH_BADGE[b.czech].cls)),
    h(
      'div',
      { class: 'item-actions pd-manage' },
      b.update ? button(`Aktualizovať na ${b.update.version}`, 'btn-update btn-small', () => act(() => api.updateBuild(b.id, newTask())), running) : null,
      b.czech === 'current'
        ? button('Vypnúť češtinu', 'btn-ghost btn-small', () => act(() => api.disableCzech(b.id)))
        : button('Pridať češtinu', 'btn-ghost btn-small', () => act(() => api.installCzech(b.id))),
      button('Uloženia a zálohy', 'btn-ghost btn-small', () => {
        state.savesBuild = b.id;
        showPage('saves');
      }),
      b.managed
        ? button('Odstrániť build', 'btn-warn btn-small', () => act(() => api.removeBuild(b.id)), running)
        : h('span', { class: 'muted small' }, 'Build je mimo priečinka launchera – odstrániť ho môžeš len ručne.'),
    ),
  );
}

function whereRow(p: PortDef, b: InstalledBuild | null, mine: InstalledBuild[]): HTMLDivElement {
  if (!b) {
    return h(
      'div',
      { class: 'pd-where' },
      h('span', { class: 'pd-folder' }, icon('folder')),
      h(
        'div',
        { class: 'pd-where-text' },
        h('small', {}, 'Zatiaľ nenainštalované'),
        h('b', {}, `Nainštaluje sa do ${state.settings?.buildsDir || 'priečinka buildov'} – čeština sa pridá automaticky.`),
      ),
    );
  }
  let pick: HTMLSelectElement | null = null;
  if (mine.length > 1) {
    const s = h('select', { class: 'select select-small' }, ...mine.map((x) => h('option', { value: x.id }, `${x.name} · ${x.version}`)));
    s.value = b.id;
    s.addEventListener('change', () => {
      state.portBuild[p.id] = s.value;
      renderPort();
    });
    pick = s;
  }
  return h(
    'div',
    { class: 'pd-where' },
    h('span', { class: 'pd-folder' }, icon('folder')),
    h('div', { class: 'pd-where-text' }, h('small', {}, 'Nainštalované v'), h('b', {}, b.dir)),
    pick,
    ibutton('external', 'Otvoriť', 'btn-ghost btn-small', () => api.openFolder(b.dir)),
    ibutton('more', 'Spravovať', `btn-ghost btn-small${state.panel === 'manage' ? ' on' : ''}`, () => {
      state.panel = state.panel === 'manage' ? '' : 'manage';
      renderPort();
    }),
  );
}

/** Výstup hry – zbalený, kým hra nebeží (rozbalí sa sám pri spustení). */
function consoleBox(b: InstalledBuild | null, running: boolean): HTMLDivElement {
  const con = getConsole();
  const open = running || state.consoleOpen;
  const lines = b ? (state.runs.get(b.id)?.log.length ?? 0) : 0;
  const prep = running && b !== null && isPrep(b.id);
  const head = h(
    'button',
    { class: `con-head${open ? ' open' : ''}` },
    icon('terminal'),
    h('b', {}, prep ? 'Príprava shaderov' : 'Výstup hry'),
    h('span', { class: `muted${prep ? ' con-prep' : ''}`, 'data-build': b?.id ?? '' }, prep && b ? prepText(b.id) : running ? 'beží – výstup sa zapisuje' : lines > 0 ? `${fmtNum(lines)} riadkov z posledného spustenia` : 'zatiaľ prázdny'),
    icon(open ? 'chevUp' : 'chevDown', 'ic-chev'),
  );
  head.disabled = running;
  head.addEventListener('click', () => {
    state.consoleOpen = !state.consoleOpen;
    renderPort();
  });
  return h('div', { class: `con-wrap${open ? ' open' : ''}` }, head, open ? con.root : null);
}

function renderPort(): void {
  const p = portById(state.port);
  if (!p) return;
  const root = $('page-port');
  const pw = pwForPort(p);
  const mine = buildsOf(p);
  const b = selectedBuild(p);
  const running = b ? isRun(b.id) : false;
  const channel = defaultChannel(p);
  const rels = releasesFor(channel);
  const latest = rels[0];

  // --- stĺpec so zoznamom portov rodiny ---
  const fam = FAMILIES.find((f) => f.id === p.family);
  const list = h(
    'div',
    { class: 'port-list' },
    h('div', { class: 'pl-head' }, fam ? fam.label : '', h('small', {}, fam?.sub ?? '')),
    ...familyOf(p.family).map(portListItem),
    h(
      'div',
      { class: 'pl-other' },
      h('small', {}, 'Ďalšie porty'),
      ...allPorts().filter((x) => x.family !== p.family).map((x) => {
        const o = h('button', { class: 'pl-mini' }, portTile(x), x.name);
        o.addEventListener('click', () => showPage(`port:${x.id}`));
        return o;
      }),
    ),
  );

  // --- karta portu ---
  const checking = b !== null && checkingLaunch === b.id;
  const status = running
    ? h('div', { class: 'pd-status s-run' }, b && isPrep(b.id) ? 'Pripravujú sa shadery – priebeh je v konzole nižšie' : 'Beží')
    : checking
      ? h('div', { class: 'pd-status s-chk' }, 'Kontrolujem aktualizácie…')
      : b?.update
        ? h('div', { class: 'pd-status s-upd' }, `Nainštalované ${b.version} · vyšla ${b.update.version}`)
        : b
          ? h('div', { class: 'pd-status s-ok' }, `Nainštalované · ${b.version} · aktuálne`)
          : h('div', { class: 'pd-status' }, latest ? `Nenainštalované · najnovšia ${latest.version}` : 'Nenainštalované');

  const playBtn = b
    ? ibutton('play', checking ? 'Kontrolujem…' : running ? (isPrep(b.id) ? 'Pripravujú sa shadery…' : 'Beží') : 'Hrať', 'btn-play', () => launch(b), running || checking)
    : ibutton(
        'download',
        latest ? `Nainštalovať ${latest.version}` : 'Nedostupné',
        'btn-play',
        () => {
          if (latest) void act(() => api.installRelease(latest.channel, latest.tag, newTask()));
        },
        !latest,
      );

  let seg: HTMLDivElement | null = null;
  if (b && b.modes.length > 1) {
    const cur = modeOf(b);
    seg = h(
      'div',
      { class: 'seg' },
      ...b.modes.map((m) => {
        const s = h('button', { class: `seg-btn${cur === m ? ' on' : ''}`, title: modeTitle(b, m) }, modeLabel(b, m));
        s.disabled = running;
        s.addEventListener('click', () => {
          localStorage.setItem(`mode:${b.id}`, m);
          renderPort();
        });
        return s;
      }),
    );
  }

  const stopBtn = b && running ? ibutton('stop', 'Zastaviť', 'btn-stop', () => act(() => api.stopGame(b.id), false)) : null;

  // aktualizácia: jasný pruh s verziou a dátumom, odkedy je dostupná
  const updBar =
    b?.update && !running
      ? h(
          'div',
          { class: 'pd-update' },
          h('span', { class: 'pd-update-ico' }, icon('arrowUp')),
          h(
            'div',
            { class: 'pd-update-text' },
            h('b', {}, `Nová verzia ${b.update.version}`, b.update.prerelease ? badge('testovacia', 'b-warn') : null),
            h('small', {}, `Aktualizácia je ${availableSince(b.update)} · máš ${b.version}`),
          ),
          ibutton('download', 'Aktualizovať', 'btn-update', () => act(() => api.updateBuild(b.id, newTask()))),
        )
      : null;

  const tool = (ic: IconName, label: string, panel: 'install' | 'settings'): HTMLButtonElement => {
    const on = state.panel === panel;
    const t = ibutton(ic, label, `btn-tool${on ? ' on' : ''}`, () => {
      state.panel = on ? '' : panel;
      renderPort();
    });
    t.append(icon(on ? 'chevUp' : 'chevDown', 'ic-chev'));
    return t;
  };
  const czTool = b
    ? b.czech === 'current'
      ? h('span', { class: 'pd-chip ok', title: 'Čeština je nainštalovaná a aktuálna' }, icon('check'), 'Čeština')
      : ibutton('lang', b.czech === 'outdated' ? 'Aktualizovať češtinu' : 'Pridať češtinu', 'btn-tool', () => act(() => api.installCzech(b.id)), !state.czech?.available)
    : null;
  const toolbar = h(
    'div',
    { class: 'pd-tools' },
    b ? tool('sliders', 'Nastavenia hry', 'settings') : null,
    tool('download', b ? 'Verzie' : 'Vybrať verziu', 'install'),
    b && !b.update ? ibutton('refresh', 'Skontrolovať', 'btn-tool', () => checkAll()) : null,
    czTool,
  );

  const site = p.id === 'larpcity' ? 'https://git.larpcity.xyz/' : `https://github.com/${p.repo}`;
  const ghLink = h('a', { class: 'pd-link' }, p.id === 'larpcity' ? 'git.larpcity.xyz' : 'GitHub', icon('external'));
  ghLink.addEventListener('click', () => void api.openUrl(site));

  const art = h('div', { class: 'hero-art' });
  applyHeroImage(art);
  const card = h(
    'div',
    { class: 'pd-card' },
    h(
      'div',
      { class: 'pd-main' },
      status,
      h('h1', { class: 'pd-title' }, p.name),
      h('div', { class: 'pd-by' }, `od ${p.author}`, h('span', { class: 'dotsep' }), p.vendors.join(' · ')),
      h('p', { class: 'pd-about' }, p.about),
      h('div', { class: 'pd-row' }, playBtn, seg, stopBtn),
      updBar,
      toolbar,
      h(
        'div',
        { class: 'pd-meta' },
        ghLink,
        pw ? h('span', { class: 'pd-pw' }, icon('trophy'), `PortWatch #${pw.rank} · ${fmtScore(pw.score.score)} %`) : null,
        ...p.vendors.map((v) => badge(v, v === state.sys.gpuVendor ? 'b-ok' : 'b-muted')),
      ),
    ),
    h(
      'div',
      { class: 'pd-art' },
      art,
      h('div', { class: 'pd-art-shade' }),
      portBannerLogo(p),
      h('div', { class: 'pd-art-logo' }, 'GRAND THEFT AUTO', h('span', {}, 'VI'), h('small', {}, p.name)),
    ),
  );

  // --- rozbaľovacie panely ---
  let panel: HTMLElement | null = null;
  if (state.panel === 'install') panel = installPanel(p, channel, rels);
  else if (state.panel === 'manage' && b) panel = manageButtons(b, running);
  else if (state.panel === 'settings' && b?.kind === 'vodka') panel = vodkaPanel(b, running);
  else if (state.panel === 'settings' && b) panel = iniPanel(b, running);

  // automaticky pridaný port, ktorý launcher nevie nainštalovať (napr. vydáva len .msi)
  const why = isAuto(channel) && !b ? state.releases.unsupported[channel] : undefined;
  const unsupportedNote = why
    ? h(
        'div',
        { class: 'notes' },
        note('warn', why),
        h(
          'div',
          { class: 'btn-row' },
          button('Otvoriť vydania na GitHube', 'btn-ghost btn-small', () => api.openUrl(`https://github.com/${p.repo}/releases`)),
        ),
      )
    : null;

  // --- PortWatch ---
  const s = pw?.score;
  const stats = h(
    'div',
    { class: 'port-stats' },
    statBox('Skóre PortWatch', s ? `${fmtScore(s.score)} %` : '—'),
    statBox('Snímky (ref. PC)', s && s.fps !== null ? `${fmtScore(s.fps)} fps` : '—'),
    statBox('Stav', s ? (REACHED_LABELS[s.reached] ?? s.reached) : '—'),
    statBox('Testeri', s ? fmtNum(s.testers) : '—'),
    statBox('Pády za hodinu', s && s.crashesPerHour !== null ? s.crashesPerHour.toFixed(2) : '—'),
  );

  const con = getConsole();
  if (b) fillConsole(b.id);
  else {
    con.buildId = '';
    con.log.textContent = 'Po inštalácii sa tu zobrazí výstup hry.\n';
    con.log.dataset['n'] = '0';
    con.input.disabled = true;
    con.send.disabled = true;
  }

  root.replaceChildren(
    h(
      'div',
      { class: 'port-layout' },
      list,
      h(
        'div',
        { class: 'port-detail' },
        card,
        whereRow(p, b, mine),
        unsupportedNote,
        panel,
        stats,
        h('div', { class: 'notes' }, note('warn', p.warn), note('info', b?.kind === 'vodka' && p.family === 'auto' ? STATIC_PORTS[1]?.tip ?? p.tip : p.tip), p.launch ? note('info', p.launch) : null),
        consoleBox(b, running),
      ),
    ),
  );
  if (state.panel === 'install') showReleaseMeta();
}

let showReleaseMeta: () => void = () => undefined;

// ---------- jednoduché nastavenia (spoločné pre všetky porty) ----------

/** Nastavenia, ktoré jednoduchý režim pozná – každý port ich mapuje na svoje kľúče. */
type SimpleName =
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

interface SimpleField {
  choices: VodkaChoice[];
  /** hodnota vrátane neuloženej zmeny */
  cur: string;
  changed: boolean;
  set: (value: string) => void;
}

type SimpleLookup = (name: SimpleName) => SimpleField | null;

interface SimplePreset {
  id: string;
  icon: string;
  title: string;
  text: string;
  recommended?: boolean;
  values: Partial<Record<SimpleName, readonly string[]>>;
}

function upscalerForGpu(): readonly string[] {
  const v = state.sys.gpuVendor;
  if (v === 'NVIDIA') return ['dlss', 'fsr'];
  if (v === 'Intel') return ['xess', 'fsr'];
  return ['fsr', 'xess'];
}

function simplePresets(): SimplePreset[] {
  const up = upscalerForGpu();
  return [
    {
      id: 'smooth',
      icon: '🚀',
      title: 'Plynulá hra',
      text: 'Najviac FPS, obraz je o niečo menej ostrý. Pre slabšie počítače.',
      values: {
        upscaler: up,
        upscaler_mode: ['performance', 'balanced'],
        motion_blur: ['off', 'false', '0'],
        draw: ['70%'],
        crowd: ['65%'],
        traffic: ['65%'],
        texture: ['1 level down', 'medium'],
        quality_preset: ['low', 'medium'],
        dof: ['off'],
      },
    },
    {
      id: 'balanced',
      icon: '⚖',
      title: 'Vyvážené',
      text: 'Pekný obraz aj plynulý chod. Najlepšia voľba pre väčšinu hráčov.',
      recommended: true,
      values: {
        upscaler: up,
        upscaler_mode: ['balanced', 'quality'],
        motion_blur: ['off', 'false', '0'],
        draw: ['default', '100%'],
        crowd: ['default', '100%'],
        traffic: ['default', '100%'],
        texture: ['full', 'high'],
        quality_preset: ['high', 'medium'],
        dof: ['default', 'on'],
      },
    },
    {
      id: 'pretty',
      icon: '✨',
      title: 'Krajší obraz',
      text: 'Najostrejší a najbohatší obraz, menej FPS. Pre silné počítače.',
      values: {
        upscaler: up,
        upscaler_mode: ['quality', 'ultra quality'],
        draw: ['100%', 'default'],
        crowd: ['default', '100%'],
        traffic: ['default', '100%'],
        texture: ['full', 'ultra', 'high'],
        quality_preset: ['ultra', 'high'],
        dof: ['on', 'default'],
      },
    },
  ];
}

/** Pre predvoľbu nájde hodnoty, ktoré daný port naozaj podporuje. */
function resolvePreset(p: SimplePreset, get: SimpleLookup): { field: SimpleField; value: string }[] {
  const out: { field: SimpleField; value: string }[] = [];
  for (const [name, wanted] of Object.entries(p.values) as [SimpleName, readonly string[]][]) {
    const field = get(name);
    if (!field) continue;
    for (const w of wanted) {
      const c = field.choices.find((x) => x.value.toLowerCase() === w.toLowerCase());
      if (c) {
        out.push({ field, value: c.value });
        break;
      }
    }
  }
  return out;
}

interface SimpleQuestion {
  name: SimpleName;
  title: string;
  text: string;
}

const SIMPLE_QUESTIONS: readonly SimpleQuestion[] = [
  { name: 'fps', title: 'Limit snímok (FPS)', text: '40 je plynulé a stabilné. 60 potrebuje silný počítač.' },
  { name: 'window', title: 'Zobrazenie hry', text: 'Bez okraja = cez celú obrazovku, ale ľahko sa prepneš inam.' },
  { name: 'resolution', title: 'Rozlíšenie', text: 'Zvyčajne rovnaké ako má tvoj monitor.' },
  { name: 'motion_blur', title: 'Rozmazanie pri pohybe', text: 'Väčšina hráčov ho vypína – obraz je ostrejší.' },
  { name: 'prompts', title: 'Ikony tlačidiel v hre', text: 'Podľa toho, na čom hráš.' },
];

/** krátky popis voľby na tlačidlo („Predvolené (hra)“ → „Predvolené“) */
const shortChoice = (label: string): string => label.replace(/\s*\((hra|hry)\)$/, '');

function simpleControl(f: SimpleField, running: boolean): HTMLElement {
  const short = f.choices.length > 0 && f.choices.length <= 5 && f.choices.every((c) => shortChoice(c.label).length <= 14);
  if (short) {
    return h(
      'div',
      { class: 'seg st-seg' },
      ...f.choices.map((c) => {
        const b = h('button', { class: `seg-btn${c.value === f.cur ? ' on' : ''}` }, shortChoice(c.label));
        b.disabled = running;
        b.addEventListener('click', () => f.set(c.value));
        return b;
      }),
    );
  }
  const sel = h('select', { class: 'select st-select' }, ...f.choices.map((c) => h('option', { value: c.value }, c.label)));
  if (!f.choices.some((c) => c.value === f.cur)) sel.append(h('option', { value: f.cur }, f.cur || '—'));
  sel.value = f.cur;
  sel.disabled = running;
  sel.addEventListener('change', () => f.set(sel.value));
  return sel;
}

interface SettingsShell {
  get: SimpleLookup;
  dirty: number;
  running: boolean;
  save: () => void;
  discard: () => void;
  /** upozornenia nad jednoduchým režimom */
  notes: Child[];
  /** stav pod jednoduchým režimom (napr. runtime VODKA) */
  status: Child;
  /** obsah po rozbalení „Pokročilé nastavenia“ */
  advanced: () => Child[];
  /** počet pokročilých nastavení na tlačidle */
  advancedCount: number;
}

/** Spoločný vzhľad panela: predvoľby → základné otázky → pokročilé (skryté) → lišta Uložiť. */
function settingsPanel(s: SettingsShell): HTMLDivElement {
  const presets = simplePresets()
    .map((p) => ({ p, vals: resolvePreset(p, s.get) }))
    .filter((x) => x.vals.length > 0);
  const presetCards = presets.map(({ p, vals }) => {
    const active = vals.every((v) => v.field.cur === v.value);
    const card = h(
      'button',
      { class: `st-preset${active ? ' on' : ''}` },
      h('span', { class: 'st-preset-ico' }, p.icon),
      h('b', {}, p.title, p.recommended ? h('em', {}, 'odporúčané') : null),
      h('small', {}, p.text),
      active ? h('span', { class: 'st-preset-check' }, '✓ vybrané') : null,
    );
    card.disabled = s.running;
    card.addEventListener('click', () => {
      for (const v of vals) v.field.set(v.value);
    });
    return card;
  });

  const questions = SIMPLE_QUESTIONS.map((q) => ({ q, f: s.get(q.name) }))
    .filter((x): x is { q: SimpleQuestion; f: SimpleField } => x.f !== null && x.f.choices.length > 1)
    .map(({ q, f }) =>
      h(
        'div',
        { class: `st-q${f.changed ? ' changed' : ''}` },
        h('div', { class: 'st-q-text' }, h('b', {}, q.title), h('small', {}, q.text)),
        simpleControl(f, s.running),
      ),
    );

  const adv = state.settingsAdvanced;
  return h(
    'div',
    { class: 'panel pd-panel vk-panel st-panel' },
    h(
      'div',
      { class: 'st-head' },
      h('b', {}, '⚙  Nastavenia hry'),
      h('small', { class: 'muted' }, 'Vyber si, ako chceš hrať. Nastavenie sa prejaví pri ďalšom spustení hry.'),
    ),
    s.running ? note('warn', 'Hra práve beží – nastavenia zmeníš po jej zastavení (alebo v hre klávesou F10).') : null,
    state.settings?.useCommon
      ? h(
          'div',
          { class: 'note n-info common-note' },
          h('span', {}, 'Tento build preberá spoločné nastavenia pre všetky porty – pred spustením hry prepíšu zmeny urobené tu.'),
          button('Otvoriť', 'btn-ghost btn-small', () => showPage('common')),
        )
      : null,
    ...s.notes,
    presetCards.length > 0 ? h('div', { class: 'st-step' }, h('span', { class: 'st-num' }, '1'), 'Ako chceš hrať?') : null,
    presetCards.length > 0 ? h('div', { class: 'st-presets' }, ...presetCards) : null,
    questions.length > 0 ? h('div', { class: 'st-step' }, h('span', { class: 'st-num' }, presetCards.length > 0 ? '2' : '1'), 'Základné nastavenia') : null,
    questions.length > 0 ? h('div', { class: 'st-questions' }, ...questions) : null,
    s.status,
    h(
      'div',
      { class: 'st-adv-row' },
      button(
        `${adv ? '▴' : '▾'}  Pokročilé nastavenia${s.advancedCount > 0 ? ` (${s.advancedCount})` : ''}`,
        `btn-ghost btn-small${adv ? ' on' : ''}`,
        () => {
          state.settingsAdvanced = !state.settingsAdvanced;
          renderPort();
        },
      ),
      h('small', { class: 'muted' }, 'Pre skúsených – bežný hráč ich meniť nemusí.'),
    ),
    ...(adv ? s.advanced() : []),
    s.dirty > 0
      ? h(
          'div',
          { class: 'st-savebar' },
          h('span', {}, `Máš ${s.dirty} ${s.dirty === 1 ? 'neuloženú zmenu' : s.dirty < 5 ? 'neuložené zmeny' : 'neuložených zmien'}`),
          button('Zrušiť', 'btn-ghost btn-small', s.discard),
          button('💾  Uložiť', 'btn-accent', s.save, s.running),
        )
      : null,
  );
}

// ---------- nastavenia VODKA (namiesto ich launchera) ----------

const VODKA_GROUPS: ReadonlyArray<readonly [VodkaGroup, string]> = [
  ['performance', 'Výkon'],
  ['display', 'Zobrazenie'],
  ['image', 'Obraz'],
  ['controller', 'Ovládač'],
  ['advanced', 'Pokročilé'],
];

function loadVodka(b: InstalledBuild): void {
  if (state.vodkaLoading) return;
  state.vodkaLoading = true;
  void api
    .vodkaSetup(b.id)
    .then((v) => {
      if (state.vodka?.buildId !== v?.buildId) state.vodkaDraft = {};
      state.vodka = v;
    })
    .catch((e: unknown) => toast(e instanceof Error ? e.message : String(e), true))
    .finally(() => {
      state.vodkaLoading = false;
      if (state.panel === 'settings' && state.page.startsWith('port:')) renderPort();
    });
}

function saveVodka(b: InstalledBuild): void {
  const values = { ...state.vodkaDraft };
  void act(async () => {
    const r = await api.vodkaSave(b.id, values);
    if (r.ok) {
      state.vodkaDraft = {};
      state.vodka = null;
      prepModes.delete(b.id);
    }
    return r;
  }, false).then(() => renderPort());
}

function vodkaRuntimes(b: InstalledBuild, components: string[]): void {
  void act(() => api.vodkaRuntimes(b.id, components), false);
}

function vodkaPanel(b: InstalledBuild, running: boolean): HTMLDivElement {
  const v = state.vodka;
  if (!v || v.buildId !== b.id) {
    loadVodka(b);
    return h('div', { class: 'panel pd-panel' }, h('span', { class: 'muted' }, 'Načítavam nastavenia…'));
  }
  const val = (k: string): string => state.vodkaDraft[k] ?? v.values[k] ?? '';
  const dirty = Object.keys(state.vodkaDraft).length;
  const groups = VODKA_GROUPS.map(([g, title]) =>
    h(
      'div',
      { class: 'vk-group' },
      h('h4', {}, title),
      ...v.defs
        .filter((d) => d.group === g)
        .map((d) => {
          const key = `${d.source}:${d.key}`;
          const cur = val(key);
          const sel = h('select', { class: 'select select-small' }, ...d.choices.map((c) => h('option', { value: c.value }, c.label)));
          if (!d.choices.some((c) => c.value === cur)) sel.append(h('option', { value: cur }, cur));
          sel.value = cur;
          sel.addEventListener('change', () => {
            if (sel.value === v.values[key]) delete state.vodkaDraft[key];
            else state.vodkaDraft[key] = sel.value;
            renderPort();
          });
          return h(
            'label',
            { class: `vk-row${key in state.vodkaDraft ? ' changed' : ''}`, title: d.help },
            h('span', { class: 'vk-label' }, d.label, h('small', {}, d.help)),
            sel,
          );
        }),
    ),
  );
  const missing = v.runtimes.filter((r) => r.recommended && !r.installed && r.component !== '');
  const runtimes = h(
    'div',
    { class: 'vk-group vk-rt' },
    h('h4', {}, 'Runtime'),
    h('small', { class: 'muted' }, 'Sťahujú sa z oficiálnych zdrojov skriptom portu, ktorý overí SHA-256. Chýbajúce odporúčané sa stiahnu aj samy pred prvou hrou.'),
    ...v.runtimes.map((r) =>
      h(
        'div',
        { class: 'vk-rt-row' },
        badge(r.installed ? 'OK' : r.recommended ? 'chýba' : 'voliteľné', r.installed ? 'b-ok' : r.recommended ? 'b-warn' : 'b-muted'),
        h('span', {}, r.label),
        !r.installed && r.component !== '' ? button('Stiahnuť', 'btn-ghost btn-small', () => vodkaRuntimes(b, [r.component]), running) : null,
      ),
    ),
    h(
      'div',
      { class: 'btn-row' },
      missing.length > 0
        ? button(`Stiahnuť odporúčané (${missing.length})`, 'btn-accent btn-small', () => vodkaRuntimes(b, missing.map((r) => r.component)), running)
        : null,
      button('⚙  Pripraviť shadery vopred', 'btn-ghost btn-small', () => act(() => api.vodkaShaders(b.id), false), running),
    ),
  );
  const get: SimpleLookup = (name) => {
    const key = VODKA_SIMPLE[name];
    const d = key ? v.defs.find((x) => `${x.source}:${x.key}` === key) : undefined;
    if (!key || !d) return null;
    return {
      choices: d.choices,
      cur: val(key),
      changed: key in state.vodkaDraft,
      set: (value) => {
        if (value === (v.values[key] ?? '')) delete state.vodkaDraft[key];
        else state.vodkaDraft[key] = value;
        renderPort();
      },
    };
  };
  const status =
    missing.length > 0
      ? h(
          'div',
          { class: 'st-status st-warn' },
          h(
            'span',
            {},
            `⬇  Hre ${missing.length === 1 ? 'chýba 1 súčasť – stiahne sa sama' : `${missing.length < 5 ? 'chýbajú' : 'chýba'} ${missing.length} ${missing.length < 5 ? 'súčasti' : 'súčastí'} – stiahnu sa samé`} pri prvom kliknutí na Hrať.`,
          ),
          button('Stiahnuť teraz', 'btn-ghost btn-small', () => vodkaRuntimes(b, missing.map((r) => r.component)), running),
        )
      : h('div', { class: 'st-status st-ok' }, h('span', {}, '✓  Všetko potrebné na spustenie je pripravené.'));
  return settingsPanel({
    get,
    dirty,
    running,
    save: () => saveVodka(b),
    discard: () => {
      state.vodkaDraft = {};
      renderPort();
    },
    notes: [v.problem ? note('warn', v.problem) : null],
    status,
    advancedCount: v.defs.length,
    advanced: () => [
      h('small', { class: 'muted st-adv-note' }, 'Všetko, čo nastavuje launcher VODKA. Grafika sa dá meniť aj v hre klávesou F10.'),
      h('div', { class: 'vk-grid' }, ...groups, runtimes),
      h('div', { class: 'vk-paths muted small' }, `Uloženia a nastavenia: ${v.dataDir}  ·  Cache shaderov: ${v.cacheDir}  ·  Konfigurácia: ${v.configFile}`),
    ],
  });
}

// ---------- nastavenia ostatných portov (ich INI súbory) ----------

const BOOL_PAIRS: ReadonlyArray<readonly [string, string]> = [
  ['true', 'false'],
  ['on', 'off'],
  ['yes', 'no'],
  ['enabled', 'disabled'],
];

/** Pre hodnoty typu true/false vráti obe možnosti v pôvodnom zápise (True/FALSE…). */
function boolChoices(value: string): [string, string] | null {
  const low = value.toLowerCase();
  for (const [on, off] of BOOL_PAIRS) {
    if (low !== on && low !== off) continue;
    const upper = value === value.toUpperCase();
    const cap = value[0] === value[0]?.toUpperCase();
    const fmt = (s: string): string => (upper ? s.toUpperCase() : cap ? s[0]?.toUpperCase() + s.slice(1) : s);
    return [fmt(on), fmt(off)];
  }
  return null;
}

function loadIni(b: InstalledBuild): void {
  if (state.iniLoading) return;
  state.iniLoading = true;
  void api
    .iniSetup(b.id)
    .then((v) => {
      if (state.ini?.buildId !== v?.buildId) state.iniDraft = {};
      state.ini = v;
    })
    .catch((e: unknown) => toast(e instanceof Error ? e.message : String(e), true))
    .finally(() => {
      state.iniLoading = false;
      if (state.panel === 'settings' && state.page.startsWith('port:')) renderPort();
    });
}

function iniControl(e: IniEntry, cur: string, running: boolean, set: (val: string) => void): HTMLElement {
  if (e.choices.length > 0) {
    const sel = h('select', { class: 'select select-small' }, ...e.choices.map((c) => h('option', { value: c.value }, c.label)));
    if (!e.choices.some((c) => c.value === cur)) sel.append(h('option', { value: cur }, cur));
    sel.value = cur;
    sel.disabled = running;
    sel.addEventListener('change', () => set(sel.value));
    return sel;
  }
  const pair = boolChoices(e.value);
  if (pair) {
    const sel = h('select', { class: 'select select-small' }, h('option', { value: pair[0] }, 'Zapnuté'), h('option', { value: pair[1] }, 'Vypnuté'));
    if (cur !== pair[0] && cur !== pair[1]) sel.append(h('option', { value: cur }, cur));
    sel.value = cur;
    sel.disabled = running;
    sel.addEventListener('change', () => set(sel.value));
    return sel;
  }
  const inp = h('input', { class: 'input input-small', value: cur, spellcheck: 'false' });
  inp.disabled = running;
  inp.addEventListener('change', () => set(inp.value));
  return inp;
}

function iniPanel(b: InstalledBuild, running: boolean): HTMLDivElement {
  const v = state.ini;
  if (!v || v.buildId !== b.id) {
    loadIni(b);
    return h('div', { class: 'panel pd-panel' }, h('span', { class: 'muted' }, 'Načítavam nastavenia…'));
  }
  const dirty = Object.keys(state.iniDraft).length;
  const rows: { el: HTMLElement; text: string }[] = [];
  const row = (e: IniEntry, all: boolean): HTMLElement => {
    const key = `${e.file}\n${e.section}\n${e.key}`;
    const cur = state.iniDraft[key] ?? e.value;
    const set = (val: string): void => {
      if (val === e.value) delete state.iniDraft[key];
      else state.iniDraft[key] = val;
      renderPort();
    };
    const sub = all ? (e.label !== e.key ? e.label : e.help) : e.hint || e.help;
    const el = h(
      'label',
      { class: `vk-row${key in state.iniDraft ? ' changed' : ''}`, title: [e.hint, e.help, `${e.file} · ${e.key}`].filter((x) => x !== '').join('\n\n') },
      h('span', { class: 'vk-label' }, all ? e.key : e.label, sub ? h('small', {}, `${e.restart ? '⟳ ' : ''}${sub}`) : null),
      iniControl(e, cur, running, set),
    );
    rows.push({ el, text: `${e.key} ${e.label} ${e.hint} ${e.section} ${e.help}`.toLowerCase() });
    return el;
  };

  // hlavné nastavenia v rovnakých skupinách ako pri VODKA
  const seen = new Set<string>();
  const main = VODKA_GROUPS.map(([g, title]) => {
    const items = v.entries.filter((e) => e.group === g && !seen.has(`${e.file}\n${e.key}`));
    for (const e of items) seen.add(`${e.file}\n${e.key}`);
    return items.length > 0 ? h('div', { class: 'vk-group' }, h('h4', {}, title), ...items.map((e) => row(e, false))) : null;
  }).filter((x): x is HTMLDivElement => x !== null);

  // všetky hodnoty zo súborov (pokročilé)
  const searching = state.iniFilter.trim() !== '';
  const showAll = state.iniAll || searching;
  const allGroups = showAll
    ? v.files.map((file) => {
        const entries = v.entries.filter((e) => e.file === file);
        let lastSection: string | null = null;
        const children: HTMLElement[] = [];
        for (const e of entries) {
          if (e.section !== lastSection) {
            lastSection = e.section;
            if (e.section) children.push(h('div', { class: 'ini-sec' }, `[${e.section}]`));
          }
          children.push(row(e, true));
        }
        const created = v.created.includes(file);
        return h(
          'div',
          { class: 'vk-group ini-file' },
          h('h4', {}, file, created ? h('small', { class: 'muted' }, ' · vytvorí sa pri uložení') : null),
          ...(children.length > 0 ? children : [h('small', { class: 'muted' }, 'Súbor nemá žiadne hodnoty.')]),
        );
      })
    : [];

  // filter bez prekreslenia (pole hľadania nestratí kurzor)
  const applyFilter = (): void => {
    const q = state.iniFilter.trim().toLowerCase();
    for (const r of rows) r.el.hidden = q !== '' && !r.text.includes(q);
  };
  const search = h('input', { class: 'input input-small ini-search', placeholder: 'Hľadať nastavenie…', value: state.iniFilter });
  search.addEventListener('input', () => {
    const before = state.iniFilter.trim() !== '';
    state.iniFilter = search.value;
    // pri hľadaní sa zobrazia aj všetky hodnoty zo súborov – prekresliť a vrátiť kurzor
    if (before !== (state.iniFilter.trim() !== '') && !state.iniAll) {
      renderPort();
      const again = document.querySelector<HTMLInputElement>('.ini-search');
      again?.focus();
      again?.setSelectionRange(again.value.length, again.value.length);
      return;
    }
    applyFilter();
  });
  applyFilter();
  const save = (): void => {
    const values = { ...state.iniDraft };
    void act(async () => {
      const r = await api.iniSave(b.id, values);
      if (r.ok) {
        state.iniDraft = {};
        state.ini = null;
      }
      return r;
    }, false).then(() => renderPort());
  };
  const fieldOf = (e: IniEntry): SimpleField => {
    const key = `${e.file}\n${e.section}\n${e.key}`;
    const pair = e.choices.length === 0 ? boolChoices(e.value) : null;
    return {
      choices: pair ? [{ value: pair[0], label: 'Zapnuté' }, { value: pair[1], label: 'Vypnuté' }] : e.choices,
      cur: state.iniDraft[key] ?? e.value,
      changed: key in state.iniDraft,
      set: (value) => {
        if (value === e.value) delete state.iniDraft[key];
        else state.iniDraft[key] = value;
        renderPort();
      },
    };
  };
  const get: SimpleLookup = (name) => {
    const found = (INI_SIMPLE[name] ?? [])
      .map(([file, key]) => v.entries.find((e) => e.key === key && file.test(e.file)))
      .filter((e): e is IniEntry => e !== undefined);
    // limit FPS zo spúšťača má prednosť – ak je „Predvolené“, rozhoduje menu F10 (settings.ini)
    const first = found[0];
    const e = name === 'fps' && first && found.length > 1 && first.value === 'default' && !(`${first.file}\n${first.section}\n${first.key}` in state.iniDraft) ? found[1] : first;
    return e ? fieldOf(e) : null;
  };
  return settingsPanel({
    get,
    dirty,
    running,
    save,
    discard: () => {
      state.iniDraft = {};
      renderPort();
    },
    notes: [v.note ? note(v.created.length > 0 ? 'info' : 'warn', v.note) : null],
    status: null,
    advancedCount: v.entries.length,
    advanced: () => [
      h(
        'div',
        { class: 'st-adv-head' },
        h('small', { class: 'muted' }, 'Tie isté nastavenia ako v launcheri portu a v menu F10. ⟳ = platí od ďalšieho spustenia hry.'),
        search,
      ),
      main.length > 0 ? h('div', { class: 'vk-grid' }, ...main) : null,
      h(
        'div',
        { class: 'btn-row ini-all-row' },
        button(
          `${showAll ? '▴' : '▾'}  Všetky hodnoty zo súborov (${v.entries.length})`,
          `btn-ghost btn-small${showAll ? ' on' : ''}`,
          () => {
            state.iniAll = !state.iniAll;
            renderPort();
          },
          searching,
        ),
        h('small', { class: 'muted' }, 'Kvalita tieňov, textúr, dohľady a ďalšie hodnoty portu.'),
      ),
      showAll ? h('div', { class: 'vk-grid' }, ...allGroups) : null,
      h('div', { class: 'vk-paths muted small' }, `Súbory: ${v.files.join('  ·  ') || '—'}`),
    ],
  });
}

const OPTIONS_FILE = /(^|[\\/])options\.ini$/i;
const SETTINGS_FILE = /(^|[\\/])settings\.ini$/i;

function installPanel(p: PortDef, channel: ChannelId, rels: RemoteRelease[]): HTMLDivElement {
  const variantSel = h('select', { class: 'select' }, ...p.channels.map((c) => h('option', { value: c }, variantLabel(c))));
  variantSel.value = channel;
  variantSel.addEventListener('change', () => {
    if (isChannelId(variantSel.value)) state.portChannel[p.id] = variantSel.value;
    renderPort();
  });
  const versionSel = h(
    'select',
    { class: 'select' },
    ...rels.map((r, i) =>
      h('option', { value: r.tag }, `${r.version}${r.prerelease ? ' · test' : ''}${i === 0 ? ' · najnovšia' : ''} · ${fmtDate(r.publishedAt)} (${fmtAgo(r.publishedAt)})`),
    ),
  );
  const meta = h('div', { class: 'rel-meta' });
  const notes = h('pre', { class: 'rel-notes' });
  showReleaseMeta = (): void => {
    const r = rels.find((x) => x.tag === versionSel.value);
    if (!r) {
      meta.replaceChildren(
        state.releases.errors.length > 0
          ? `Zoznam vydaní sa nepodarilo načítať: ${state.releases.errors.join('; ')}`
          : 'Pre tento port zatiaľ nie je vydanie.',
      );
      notes.hidden = true;
      return;
    }
    const link = h('a', {}, 'stránka vydania');
    link.addEventListener('click', () => void api.openUrl(r.pageUrl));
    meta.replaceChildren(`${r.title} · vydané ${fmtDate(r.publishedAt)} (${fmtAgo(r.publishedAt)})${r.full.size > 0 ? ` · ${fmtSize(r.full.size)}` : ''} · obsahuje len runtime, žiadne herné súbory · `, link);
    notes.hidden = false;
    notes.textContent = r.notes.trim() || 'Bez zoznamu zmien.';
  };
  versionSel.addEventListener('change', () => showReleaseMeta());
  const installBtn = button(
    'Nainštalovať',
    'btn-accent',
    () => {
      const r = rels.find((x) => x.tag === versionSel.value);
      if (r) void act(() => api.installRelease(r.channel, r.tag, newTask()));
    },
    rels.length === 0,
  );
  return h(
    'div',
    { class: 'panel pd-panel' },
    h('div', { class: 'muted small pd-panel-head' }, 'Nainštalovať ľubovoľnú verziu – uloženia a nastavenia sa prenesú zo staršej inštalácie.'),
    h(
      'div',
      { class: 'port-install' },
      p.channels.length > 1 ? h('label', {}, 'Variant (grafická karta)', variantSel) : null,
      h('label', {}, 'Verzia', versionSel),
      installBtn,
    ),
    meta,
    notes,
  );
}

function buildItem(b: InstalledBuild): HTMLDivElement {
  const cz = CZECH_BADGE[b.czech];
  return h(
    'div',
    { class: 'item' },
    h(
      'div',
      { class: 'item-main' },
      h(
        'div',
        { class: 'item-title' },
        `${b.name} `,
        badge(b.version, 'b-info'),
        badge(cz.text, cz.cls),
        b.update ? badge(`nová ${b.update.version}${b.update.prerelease ? ' (test)' : ''}`, 'b-warn') : null,
      ),
      h('div', { class: 'item-sub' }, `${channelLabel(b.channel)} · ${b.dir}`),
      b.update ? h('div', { class: 'item-since' }, icon('clock'), `Aktualizácia ${b.update.version} je ${availableSince(b.update)}`) : null,
      b.newerCopy
        ? h('div', { class: 'item-sub' }, `Staršia kópia – najnovšiu verziu máš nainštalovanú v „${b.newerCopy}“. Tento priečinok môžeš nechať alebo odstrániť.`)
        : null,
    ),
    h(
      'div',
      { class: 'item-actions' },
      button('Hrať', 'btn-accent btn-small', () => launch(b)),
      b.update ? button('Aktualizovať', 'btn-update btn-small', () => act(() => api.updateBuild(b.id, newTask()))) : null,
      b.czech === 'current'
        ? button('Vypnúť češtinu', 'btn-ghost btn-small', () => act(() => api.disableCzech(b.id)))
        : button('Pridať češtinu', 'btn-ghost btn-small', () => act(() => api.installCzech(b.id))),
      button('Zálohy', 'btn-ghost btn-small', () => {
        state.savesBuild = b.id;
        showPage('saves');
      }),
      button('Priečinok', 'btn-ghost btn-small', () => api.openFolder(b.dir)),
      b.managed ? button('Odstrániť', 'btn-warn btn-small', () => act(() => api.removeBuild(b.id))) : null,
    ),
  );
}

// ---------- moje buildy ----------

function renderInstalled(): void {
  const list = $('builds-list');
  if (state.builds.length === 0) {
    list.replaceChildren(
      h('div', { class: 'panel empty' }, 'Zatiaľ žiadny build. Vyber port v menu Hrať → Porty alebo pridaj priečinok v Nastaveniach.'),
    );
    return;
  }
  list.replaceChildren(...state.builds.map(buildItem));
}

// ---------- uloženia ----------

// hotové uloženia z GitHubu + priečinky uložení všetkých buildov
let savePackList: SavePackList | null = null;
let savePackPick = '';
let saveFolderList: SaveFolder[] = [];
/** priečinky (cesty), do ktorých sa hotové uloženie nainštaluje */
const savePackTargets = new Set<string>();
let savePackLoading = false;

function folderKey(f: SaveFolder): string {
  return f.dir.toLowerCase();
}

async function loadSavePacks(refresh: boolean): Promise<void> {
  if (savePackLoading) return;
  savePackLoading = true;
  renderSavePacks();
  try {
    savePackList = await api.savePacks(refresh);
  } finally {
    savePackLoading = false;
  }
  renderSavePacks();
}

async function loadSaveFolders(): Promise<void> {
  saveFolderList = await api.saveFolders();
  const keys = new Set(saveFolderList.map(folderKey));
  for (const k of [...savePackTargets]) if (!keys.has(k)) savePackTargets.delete(k);
  if (savePackTargets.size === 0) {
    const mine = saveFolderList.find((f) => f.buildIds.includes(state.savesBuild)) ?? saveFolderList[0];
    if (mine) savePackTargets.add(folderKey(mine));
  }
  renderSaveFolders();
  renderSavePacks();
}

function renderSavePacks(): void {
  const box = $('saves-packs');
  const list = savePackList;
  const packs = list?.packs ?? [];
  if (savePackPick && !packs.some((p) => p.name === savePackPick)) savePackPick = '';
  const targets = saveFolderList.filter((f) => savePackTargets.has(folderKey(f)));
  const install = button(
    'Nainštalovať',
    'btn-accent btn-small',
    () =>
      act(() => api.installSavePack(savePackPick, targets.flatMap((f) => f.buildIds)), false).then(async () => {
        await loadSaveFolders();
        await renderSaves();
      }),
    savePackPick === '' || targets.length === 0,
  );
  install.prepend(icon('download'));
  const reload = button('', 'btn-ghost btn-small btn-icon', () => loadSavePacks(true), savePackLoading);
  reload.title = 'Znova načítať zoznam';
  reload.append(icon('refresh'));

  const targetChips = saveFolderList.map((f) => {
    const on = savePackTargets.has(folderKey(f));
    const c = h('button', { class: `chip${on ? ' active' : ''}` }, f.buildNames.join(', '));
    c.title = f.dir;
    c.addEventListener('click', () => {
      if (on) savePackTargets.delete(folderKey(f));
      else savePackTargets.add(folderKey(f));
      renderSavePacks();
    });
    return c;
  });

  const rows = packs.map((p) => {
    const row = h(
      'button',
      { class: `pack-row${p.name === savePackPick ? ' active' : ''}` },
      icon('archive'),
      h('span', { class: 'pack-name' }, p.name.replace(/\.zip$/i, '')),
      p.size > 0 ? h('span', { class: 'pack-size' }, fmtSize(p.size)) : null,
    );
    row.addEventListener('click', () => {
      savePackPick = p.name === savePackPick ? '' : p.name;
      renderSavePacks();
    });
    return row;
  });

  const source = list
    ? h('a', { class: 'link', href: '#' }, list.source)
    : null;
  source?.addEventListener('click', (e) => {
    e.preventDefault();
    if (list) void api.openUrl(list.sourceUrl);
  });

  box.replaceChildren(
    h('div', { class: 'packs-head' }, h('h3', {}, 'Hotové uloženia'), packs.length > 0 ? badge(String(packs.length), 'b-muted') : null),
    h(
      'div',
      { class: 'item-sub wrap' },
      'Uloženia hry v rôznych fázach príbehu. Inštalácia nimi nahradí uloženia vybraných buildov – tie súčasné sa predtým automaticky zálohujú a vrátiš ich tlačidlom Obnoviť nižšie. Zdroj: ',
      source,
    ),
    h('div', { class: 'packs-bar' }, h('span', { class: 'muted small' }, 'Inštalovať do:'), ...targetChips, h('span', { class: 'grow' }), reload, install),
    h('div', { class: 'packs-error' }, list?.error ?? ''),
    h(
      'div',
      { class: 'packs-list' },
      ...(rows.length > 0
        ? rows
        : [h('div', { class: 'empty' }, savePackLoading || !list ? 'Načítavam zoznam uložení…' : 'Zoznam uložení je prázdny.')]),
    ),
  );
}

function renderSaveFolders(): void {
  const box = $('saves-folders');
  const reload = button('', 'btn-ghost btn-small btn-icon', async () => {
    await loadSaveFolders();
  });
  reload.title = 'Znova načítať';
  reload.append(icon('refresh'));
  box.replaceChildren(
    h('div', { class: 'packs-head' }, h('h3', {}, 'Priečinky uložení'), h('span', { class: 'grow' }), reload),
    ...(saveFolderList.length > 0
      ? saveFolderList.map((f) => {
          const open = button('', 'btn-ghost btn-small btn-icon', () => api.openFolder(f.dir), !f.exists);
          open.title = 'Otvoriť priečinok';
          open.append(icon('folder'));
          return h(
            'div',
            { class: 'sf-row' },
            h('div', { class: 'sf-head' }, h('i', { class: `sf-dot ${f.exists && f.files > 0 ? 'ok' : 'warn'}` }), h('b', {}, f.buildNames.join(', ')), open),
            h('code', { class: 'sf-path' }, f.dir),
            h(
              'div',
              { class: f.exists && f.files > 0 ? 'sf-note' : 'sf-note warn' },
              !f.exists
                ? 'Priečinok zatiaľ neexistuje – spusti hru v tomto porte aspoň raz, vytvorí sa sám. Inštalácia uloženia ho vytvorí tiež.'
                : f.files === 0
                  ? 'Priečinok je prázdny – hra ešte neuložila.'
                  : `${f.files} súborov${f.modified ? ` · posledné uloženie ${fmtDateTime(f.modified)}` : ''}`,
            ),
          );
        })
      : [h('div', { class: 'empty' }, state.builds.length === 0 ? 'Žiadny build – najprv nainštaluj port.' : 'Načítavam…')]),
  );
}

async function renderSaves(): Promise<void> {
  if (!savePackList && !savePackLoading) void loadSavePacks(false);
  renderSaveFolders();
  renderSavePacks();
  if (state.builds.length > 0) void loadSaveFolders();
  const chips = $('saves-builds');
  const info = $('saves-info');
  const backups = $('saves-backups');
  if (state.builds.length === 0) {
    chips.replaceChildren();
    info.replaceChildren(h('div', { class: 'empty' }, 'Žiadny build – najprv nainštaluj port.'));
    backups.replaceChildren();
    return;
  }
  if (!state.builds.some((b) => b.id === state.savesBuild)) {
    const last = state.settings?.lastBuildId ?? '';
    state.savesBuild = state.builds.some((b) => b.id === last) ? last : (state.builds[0]?.id ?? '');
  }
  chips.replaceChildren(
    ...state.builds.map((b) => {
      const c = h('button', { class: `chip${b.id === state.savesBuild ? ' active' : ''}` }, b.name, h('small', {}, portOf(b.channel).name));
      c.addEventListener('click', () => {
        state.savesBuild = b.id;
        void renderSaves();
      });
      return c;
    }),
  );
  const id = state.savesBuild;
  const [si, list] = await Promise.all([api.saveInfo(id), api.listBackups(id)]);
  if (id !== state.savesBuild) return;
  info.replaceChildren(
    si
      ? h(
          'div',
          { class: 'item-main' },
          h(
            'div',
            { class: 'item-title' },
            `Aktuálne uloženia: ${si.files} súborov · ${fmtSize(si.size)}`,
            si.modified ? badge(`posledné ${fmtDateTime(si.modified)}`, 'b-info') : null,
          ),
          h('div', { class: 'item-sub' }, si.savesDir),
        )
      : h('div', { class: 'muted' }, 'Tento build zatiaľ nemá uloženia – vzniknú po prvom uložení v hre.'),
    h(
      'div',
      { class: 'btn-row' },
      button('Zálohovať teraz', 'btn-accent btn-small', () => act(() => api.backupSaves(id), false).then(() => renderSaves()), !si),
      si ? button('Otvoriť priečinok', 'btn-ghost btn-small', () => api.openFolder(si.savesDir)) : null,
    ),
    ...[transferRow(id, si !== null)].filter((x): x is HTMLElement => x !== null),
  );
  backups.replaceChildren(
    ...(list.length > 0
      ? list.map((bk: SaveBackup) =>
          h(
            'div',
            { class: 'item' },
            h(
              'div',
              { class: 'item-main' },
              h('div', { class: 'item-title' }, fmtDateTime(bk.createdAt) || bk.id, badge(bk.note || 'záloha', 'b-muted')),
              h('div', { class: 'item-sub' }, `${bk.files} súborov · ${fmtSize(bk.size)}`),
            ),
            h(
              'div',
              { class: 'item-actions' },
              button('Obnoviť', 'btn-update btn-small', () => act(() => api.restoreBackup(id, bk.id), false).then(() => renderSaves())),
              button('Priečinok', 'btn-ghost btn-small', () => api.openFolder(bk.dir)),
              button('Zmazať', 'btn-warn btn-small', () => act(() => api.deleteBackup(id, bk.id), false).then(() => renderSaves())),
            ),
          ),
        )
      : [h('div', { class: 'panel empty' }, 'Zatiaľ žiadna záloha.')]),
  );
}

/** Prenos uloženia medzi buildmi: vybraný build ↔ iný build. */
function transferRow(id: string, hasSaves: boolean): HTMLElement | null {
  const others = state.builds.filter((b) => b.id !== id);
  const current = state.builds.find((b) => b.id === id);
  if (!current || others.length === 0) return null;
  const sel = h(
    'select',
    { class: 'select select-small' },
    ...others.map((b) => h('option', { value: b.id }, `${b.name} · ${portOf(b.channel).name} · ${b.version}`)),
  );
  const run = (fromId: string, toId: string): Promise<void> =>
    act(() => api.transferSaves(fromId, toId), false).then(() => renderSaves());
  return h(
    'div',
    { class: 'transfer' },
    h('div', { class: 'item-title' }, 'Preniesť uloženia do iného buildu'),
    h(
      'div',
      { class: 'item-sub' },
      'Všetky porty používajú rovnaký formát uložení. Uloženia cieľového buildu sa pred prenosom automaticky zálohujú.',
    ),
    h(
      'div',
      { class: 'btn-row' },
      sel,
      button(`${current.name} → vybraný`, 'btn-accent btn-small', () => run(id, sel.value), !hasSaves),
      button(`vybraný → ${current.name}`, 'btn-ghost btn-small', () => run(sel.value, id)),
    ),
  );
}

// ---------- čeština ----------

/** Poďakovanie autorom, z ktorých práce preklad vychádza. */
function renderCzechCredits(): void {
  const authorUrl = 'https://github.com/Adriandix';
  $('czech-credits').replaceChildren(
    h('div', { class: 'item-title' }, 'Poďakovanie'),
    h(
      'div',
      { class: 'item-sub' },
      'Veľká vďaka patrí ',
      h('strong', {}, 'Adriandix'),
      ', od ktorého pochádza základný súbor prekladu. Na jeho práci stavia celá táto lokalizácia, ktorú ďalej opravujeme a dopĺňame.',
    ),
    h('div', { class: 'item-actions' }, button('Adriandix na GitHube', 'btn-ghost btn-small', () => void api.openUrl(authorUrl))),
  );
}

function renderCzech(): void {
  renderCzechCredits();
  const cz = state.czech;
  const info = $('czech-info');
  if (!cz) {
    info.replaceChildren('Načítavam…');
    return;
  }
  const pct = cz.totalTexts > 0 ? (cz.fixedTexts / cz.totalTexts) * 100 : 0;
  info.replaceChildren(
    h('div', { class: 'item-title' }, `Česká lokalizácia ${cz.version} `, cz.available ? badge('pripravená', 'b-ok') : badge('chýba', 'b-bad')),
    meter(pct),
    h(
      'div',
      { class: 'item-sub' },
      cz.totalTexts > 0
        ? `Celá hra je preložená; ručne opravených ${fmtNum(cz.fixedTexts)} z ${fmtNum(cz.totalTexts)} textov (${pct.toFixed(1)} %), skontrolovaných ${fmtNum(cz.checkedKeys)} kľúčov · ${fmtDate(cz.date)}`
        : `Zdroj: ${cz.source}`,
    ),
  );
  $<HTMLButtonElement>('czech-all').disabled = !cz.available || state.builds.length === 0;

  const list = $('czech-list');
  if (state.builds.length === 0) {
    list.replaceChildren(h('div', { class: 'panel empty' }, 'Žiadny build – najprv nainštaluj port.'));
    return;
  }
  list.replaceChildren(
    ...state.builds.map((b) => {
      const st = CZECH_BADGE[b.czech];
      return h(
        'div',
        { class: 'item' },
        h(
          'div',
          { class: 'item-main' },
          h('div', { class: 'item-title' }, `${b.name} `, badge(st.text, st.cls)),
          h('div', { class: 'item-sub' }, `${channelLabel(b.channel)} ${b.version}`),
        ),
        h(
          'div',
          { class: 'item-actions' },
          button(b.czech === 'current' ? 'Preinštalovať' : 'Nainštalovať', 'btn-accent btn-small', () => act(() => api.installCzech(b.id)), !cz.available),
          button('Vypnúť', 'btn-ghost btn-small', () => act(() => api.disableCzech(b.id)), b.czech === 'none' || b.czech === 'disabled'),
        ),
      );
    }),
  );
}

// ---------- stav portov (PortWatch) ----------

/** Port z rebríčka, ktorý launcher vie nainštalovať (automatický port len s vydaním ZIP pre Windows). */
function installable(x: PortWatchScore): boolean {
  const ch = x.channel;
  if (ch === null) return false;
  return !isAuto(ch) || (releasesFor(ch).length > 0 && !state.releases.unsupported[ch]);
}

function renderPortWatch(): void {
  const pw = state.portWatch;
  const mineRepos = new Set(state.builds.map((b) => portOf(b.channel).repo.toLowerCase()));
  const filters: { id: PwFilter; label: string }[] = [
    { id: 'all', label: 'Všetky' },
    ...VENDORS.map((v): { id: PwFilter; label: string } => ({ id: v, label: v === state.sys.gpuVendor ? `${v} · tvoja karta` : v })),
    { id: 'mine', label: 'Dá sa nainštalovať' },
  ];
  $('pw-filter').replaceChildren(
    ...filters.map((f) => {
      const c = h('button', { class: `chip${state.pwFilter === f.id ? ' active' : ''}` }, f.label);
      c.addEventListener('click', () => {
        state.pwFilter = f.id;
        renderPortWatch();
      });
      return c;
    }),
  );
  $('pw-note').textContent = [
    'Skóre z hlásení testerov na portwatch-vi.xyz (referenčné PC RTX 4070 / Ryzen 7 7700X, 1440p). Zelený okraj = port máš nainštalovaný. Ukončené a zmazané porty sa nezobrazujú.',
    pw.updated ? `Aktualizované ${new Date(pw.updated).toLocaleString('sk-SK')}.` : '',
    pw.error,
  ]
    .filter(Boolean)
    .join(' ');
  const list = $('pw-list');
  const f = state.pwFilter;
  const rows = pw.scores
    .map((x, i) => ({ x, rank: i + 1 }))
    .filter(({ x }) => x.score >= 50 && !(x.channel !== null && state.releases.removed.includes(x.channel)))
    .filter(({ x }) => (f === 'all' ? true : f === 'mine' ? installable(x) : x.vendors.includes(f)))
    .slice(0, 20);
  if (rows.length === 0) {
    list.replaceChildren(
      h('div', { class: 'panel empty' }, pw.error || (pw.scores.length === 0 ? 'Načítavam rebríček…' : 'Žiadny port pre tento filter.')),
    );
    return;
  }
  list.replaceChildren(
    ...rows.map(({ x, rank }) => {
      const ch = x.channel;
      const crash = x.crashesPerHour;
      return h(
        'div',
        { class: `item pw-item${rank <= 3 ? ' top' : ''}${x.repo && mineRepos.has(x.repo.toLowerCase()) ? ' mine' : ''}` },
        h('div', { class: 'pw-rank' }, String(rank)),
        h(
          'div',
          { class: 'item-main' },
          h('div', { class: 'item-title' }, x.name),
          h('div', { class: 'item-sub' }, x.repo || 'súkromný build'),
          h(
            'div',
            { class: 'pw-tags' },
            badge(x.rt === 'on' ? 'RT zap.' : 'RT vyp.', 'b-muted'),
            ...x.oses.map((o) => badge(o, 'b-info')),
            ...x.vendors.map((v) => badge(v, v === state.sys.gpuVendor ? 'b-ok' : 'b-muted')),
          ),
        ),
        h(
          'div',
          { class: 'pw-score' },
          h('div', { class: 'num' }, fmtScore(x.score), h('small', {}, '%')),
          h('div', { class: 'lbl' }, REACHED_LABELS[x.reached] ?? x.reached),
        ),
        h('div', { class: 'pw-wide' }, meter(x.score)),
        h(
          'div',
          { class: 'pw-wide pw-stats' },
          h('div', {}, 'Snímky', h('b', {}, x.fps !== null ? `${fmtScore(x.fps)} fps` : '—')),
          h('div', {}, 'Grafika', h('b', {}, x.render !== null ? `${Math.round(x.render * 100)} %` : '—')),
          h('div', {}, 'Pamäť', h('b', {}, x.vramGb !== null && x.ramGb !== null ? `${x.vramGb} GB VRAM · ${x.ramGb} GB RAM` : '—')),
          h('div', {}, 'Testeri · pády', h('b', {}, `${fmtNum(x.testers)} · ${crash !== null ? `${crash.toFixed(2)}/h` : '—'}`)),
        ),
        h(
          'div',
          { class: 'pw-wide item-actions' },
          ch
            ? button('Otvoriť port', 'btn-accent btn-small', () => showPage(`port:${portOf(ch).id}`))
            : h('span', { class: 'item-sub' }, x.repo ? 'Launcher ho pridá automaticky, keď sa v rebríčku dostane vyššie.' : 'Súkromný build – nedá sa stiahnuť.'),
          ch && isAuto(ch) ? badge(installable(x) ? 'pridaný automaticky' : 'pridaný – bez ZIP pre Windows', installable(x) ? 'b-info' : 'b-warn') : null,
          x.repo ? button('GitHub', 'btn-ghost btn-small', () => api.openUrl(`https://github.com/${x.repo}`)) : null,
        ),
      );
    }),
  );
}

// ---------- novinky ----------

function renderNews(): void {
  $('news-list').replaceChildren(
    ...NEWS.map((n) =>
      h('div', { class: 'panel news' }, h('h3', {}, n.version, h('small', {}, n.date)), h('ul', {}, ...n.items.map((i) => h('li', {}, i)))),
    ),
  );
}

// ---------- nastavenia ----------

function renderSettings(): void {
  const s = state.settings;
  if (!s) return;
  $<HTMLInputElement>('set-game').value = s.gameDir;
  $<HTMLInputElement>('set-builds').value = s.buildsDir;
  $<HTMLTextAreaElement>('set-extra').value = s.extraBuildDirs.join('\n');
  $<HTMLInputElement>('set-czsrc').value = s.czechSourceDir;
  $<HTMLInputElement>('set-test').checked = s.includeTest;
  $<HTMLInputElement>('set-autocz').checked = s.autoCzech;
  $<HTMLInputElement>('set-prelaunch').checked = s.checkBeforeLaunch;
}

async function saveSettingsFromForm(): Promise<void> {
  if (!state.settings) return;
  state.settings = await api.saveSettings({
    ...state.settings,
    gameDir: $<HTMLInputElement>('set-game').value.trim(),
    buildsDir: $<HTMLInputElement>('set-builds').value.trim(),
    extraBuildDirs: $<HTMLTextAreaElement>('set-extra')
      .value.split(/\r?\n/)
      .map((x) => x.trim())
      .filter(Boolean),
    czechSourceDir: $<HTMLInputElement>('set-czsrc').value.trim(),
    includeTest: $<HTMLInputElement>('set-test').checked,
    autoCzech: $<HTMLInputElement>('set-autocz').checked,
    checkBeforeLaunch: $<HTMLInputElement>('set-prelaunch').checked,
  });
  toast('Nastavenia uložené.');
  renderSettings();
  state.czech = await api.czechInfo();
  await refreshReleases();
  await refreshBuilds(true);
}

// ---------- obrázok v hlavičke (použije sa, ak je v assets) ----------

const HERO_IMAGES: readonly string[] = ['assets/hero-leonida.png', 'assets/hero-leonida.jpg'];
let heroUrl: string | null = null;

function applyHeroImage(el: HTMLElement): void {
  if (!heroUrl) return;
  el.classList.add('has-img');
  el.style.backgroundImage = `url('${heroUrl}')`;
}

function probeHero(i = 0): void {
  const src = HERO_IMAGES[i];
  if (!src) return;
  const img = new Image();
  img.onload = (): void => {
    heroUrl = src;
    document.querySelectorAll<HTMLElement>('.hero-art').forEach(applyHeroImage);
  };
  img.onerror = (): void => probeHero(i + 1);
  img.src = src;
}

// ---------- priebeh ----------

function onProgress(p: Progress): void {
  const box = $('progress');
  const fill = $('progress-fill');
  if (p.phase === 'done' || p.phase === 'error') {
    box.hidden = true;
    return;
  }
  box.hidden = false;
  const known = p.phase === 'download' && p.total > 0;
  fill.classList.toggle('indet', !known);
  fill.style.width = known ? `${((p.received / p.total) * 100).toFixed(1)}%` : '0';
  $('progress-text').textContent = known
    ? `${p.message} – ${fmtSize(p.received)} / ${fmtSize(p.total)} (${Math.round((p.received / p.total) * 100)} %)`
    : p.message;
}

// ---------- načítanie ----------

function renderAll(): void {
  renderNav();
  renderHome();
  renderInstalled();
  renderCzech();
  renderPortWatch();
  if (state.page.startsWith('port:')) renderPort();
  if (state.page === 'pcsetup') renderPcSetup();
  if (state.page === 'common' && !commonDirty()) renderCommon();
  renderUpdateAlert();
  renderBottomBar();
  renderNavPc();
}

/** Aktualizácie, ktoré hráč v tomto spustení launchera odložil („Neskôr“) – kľúč id:verzia. */
const dismissedUpdates = new Set<string>();

/** Veľké upozornenie navrchu obsahu: len nainštalované buildy, ktoré majú novšiu verziu. */
function renderUpdateAlert(): void {
  const slot = $('update-alert');
  const list = state.builds.filter((b) => {
    if (!b.update || isRun(b.id) || dismissedUpdates.has(`${b.id}:${b.update.version}`)) return false;
    // na stránke portu je vlastný pruh s aktualizáciou
    return state.page !== `port:${portOf(b.channel).id}`;
  });
  slot.replaceChildren(
    ...list.map((b) => {
      const u = b.update;
      if (!u) return h('span', {});
      const port = portOf(b.channel);
      return h(
        'div',
        { class: 'upd-alert' },
        h('span', { class: 'upd-alert-ico' }, icon('arrowUp')),
        h(
          'div',
          { class: 'upd-alert-text' },
          h('b', {}, `${port.name}: dostupná aktualizácia ${u.version}`, u.prerelease ? badge('testovacia', 'b-warn') : null),
          h('small', {}, `Nainštalovaná verzia ${b.version} (${b.name}) · aktualizácia je ${availableSince(u)}. Uloženia aj nastavenia ostanú.`),
        ),
        ibutton('download', 'Aktualizovať', 'btn-update', () => act(() => api.updateBuild(b.id, newTask()))),
        button('Zobraziť port', 'btn-ghost btn-small', () => showPage(`port:${port.id}`)),
        button('Neskôr', 'btn-ghost btn-small', () => {
          dismissedUpdates.add(`${b.id}:${u.version}`);
          renderUpdateAlert();
        }),
      );
    }),
  );
}

async function refreshBuilds(withUpdates: boolean): Promise<void> {
  state.builds = await api.listBuilds();
  renderAll();
  if (!withUpdates) return;
  try {
    state.builds = await api.checkUpdates();
    renderAll();
  } catch {
    /* bez internetu ostane zoznam bez aktualizácií */
  }
}

async function refreshReleases(): Promise<void> {
  try {
    state.releases = await api.listReleases();
  } catch (e) {
    state.releases = { releases: [], errors: [e instanceof Error ? e.message : String(e)], unsupported: {}, removed: [] };
  }
  // zoznam vydaní mení aj to, ktoré automatické porty sa zobrazia (zmazané repozitáre)
  renderAll();
}

async function refreshPortWatch(force: boolean): Promise<void> {
  try {
    state.portWatch = await api.portWatch(force);
  } catch (e) {
    state.portWatch = { updated: '', scores: [], error: e instanceof Error ? e.message : String(e) };
  }
  renderAll();
}

async function checkAll(): Promise<void> {
  toast('Kontrolujem nové verzie…');
  await refreshReleases();
  await refreshBuilds(true);
  const n = state.builds.filter((b) => b.update).length;
  toast(n > 0 ? `Dostupné aktualizácie: ${n}` : 'Všetky buildy sú aktuálne.');
}

const NAV_ICONS: Readonly<Record<string, IconName>> = {
  home: 'home',
  'ports-fold': 'gamepad',
  installed: 'layers',
  saves: 'archive',
  czech: 'lang',
  portwatch: 'chart',
  news: 'news',
  settings: 'gear',
  pcsetup: 'shield',
  common: 'sliders',
};

/** Znaky v bočnom menu nahradí jednotnými ikonami. */
function navIcons(): void {
  document.querySelectorAll<HTMLButtonElement>('.nav-btn').forEach((b) => {
    const name = NAV_ICONS[b.dataset['page'] ?? b.id];
    const slot = b.querySelector('.ico');
    if (name && slot) slot.replaceChildren(icon(name));
    const chev = b.querySelector('.chev');
    if (chev) chev.replaceChildren(icon('chevUp'));
  });
}

// ---------- spoločné nastavenia pre všetky porty ----------

/** jednoduché nastavenia -> kľúč VODKA (`launch:` = launcher-config.json, `picture:` = settings.ini) */
const VODKA_SIMPLE: Partial<Record<SimpleName, string>> = {
  fps: 'picture:frame_rate',
  resolution: 'launch:resolution',
  window: 'picture:display_mode',
  upscaler: 'picture:upscaler',
  upscaler_mode: 'picture:upscaler_mode',
  framegen: 'picture:frame_generation',
  motion_blur: 'picture:motion_blur',
  draw: 'picture:draw_scale',
  crowd: 'picture:crowd_density',
  traffic: 'picture:traffic_density',
  texture: 'picture:texture_detail',
  dof: 'picture:depth_of_field',
};

/** jednoduché nastavenia -> [súbor, kľúč] v INI portoch v poradí podľa priority */
const INI_SIMPLE: Partial<Record<SimpleName, ReadonlyArray<readonly [RegExp, string]>>> = {
  fps: [[OPTIONS_FILE, 'frame_rate'], [SETTINGS_FILE, 'frame_rate']],
  resolution: [[SETTINGS_FILE, 'resolution']],
  window: [[SETTINGS_FILE, 'display_mode']],
  upscaler: [[SETTINGS_FILE, 'upscaler']],
  upscaler_mode: [[SETTINGS_FILE, 'upscaler_mode']],
  framegen: [[SETTINGS_FILE, 'frame_generation']],
  motion_blur: [[SETTINGS_FILE, 'motion_blur']],
  texture: [[SETTINGS_FILE, 'texture_quality'], [SETTINGS_FILE, 'texture_detail']],
  quality_preset: [[SETTINGS_FILE, 'graphics_quality_preset']],
  prompts: [[OPTIONS_FILE, 'prompts']],
};

/** Ako sa spoločná hodnota volá v rôznych portoch (prvá zhoda vyhráva). */
const COMMON_ALIASES: Readonly<Record<string, readonly string[]>> = {
  on: ['on', 'true', '1', 'enabled', 'yes'],
  off: ['off', 'false', '0', 'disabled', 'no'],
  full: ['full', 'ultra', 'high'],
  '1 level down': ['1 level down', 'medium', 'high'],
  '2 levels down': ['2 levels down', 'low', 'medium'],
  '2x': ['2x', 'on', 'true', '1'],
  'ultra quality': ['ultra quality', 'quality'],
  ultra: ['ultra', 'high'],
  playstation: ['playstation', 'ps', 'ps5'],
  // port bez XeSS / DLSS (napr. larp-amd) dostane FSR
  xess: ['xess', 'fsr'],
  dlss: ['dlss', 'fsr'],
};

function pickChoice(choices: readonly VodkaChoice[], want: string): string | null {
  const alts = COMMON_ALIASES[want.toLowerCase()] ?? [want];
  for (const a of alts) {
    const c = choices.find((x) => x.value.toLowerCase() === a.toLowerCase());
    if (c) return c.value;
  }
  return null;
}

type CommonName = SimpleName | 'console';

interface CommonField {
  name: CommonName;
  title: string;
  text: string;
  choices: VodkaChoice[];
}

const KEEP: VodkaChoice = { value: '', label: 'Nemeniť' };
const cc = (value: string, label: string): VodkaChoice => ({ value, label });

function commonFields(): CommonField[] {
  const scr = state.pc && state.pc.screenW > 0 ? `${state.pc.screenW}x${state.pc.screenH}` : '';
  const res = ['3840x2160', '3440x1440', '2560x1440', '1920x1200', '1920x1080', '1600x900', '1280x720'];
  return [
    { name: 'console', title: 'Profil konzoly', text: 'Series X = väčšia dohľadnosť, tiene a svetlo. Series S = menej pamäte, pre slabšie karty.', choices: [KEEP, cc('series-x', 'Series X'), cc('series-s', 'Series S')] },
    { name: 'fps', title: 'Limit snímok (FPS)', text: '40 je plynulé a stabilné. 60 potrebuje silný počítač.', choices: [KEEP, cc('30', '30'), cc('40', '40'), cc('60', '60'), cc('default', 'Bez limitu')] },
    {
      name: 'resolution',
      title: 'Rozlíšenie',
      text: scr ? `Tvoj monitor má ${scr.replace('x', ' × ')}.` : 'Zvyčajne rovnaké ako má tvoj monitor.',
      choices: [KEEP, cc('default', 'Predvolené hrou'), ...(scr && !res.includes(scr) ? [cc(scr, `${scr.replace('x', ' × ')} (monitor)`)] : []), ...res.map((r) => cc(r, `${r.replace('x', ' × ')}${r === scr ? ' (monitor)' : ''}`))],
    },
    { name: 'window', title: 'Zobrazenie hry', text: 'Bez okraja = cez celú obrazovku, ale ľahko sa prepneš inam.', choices: [KEEP, cc('borderless', 'Bez okraja'), cc('windowed', 'V okne')] },
    { name: 'upscaler', title: 'Upscaler', text: 'Na AMD FSR alebo XeSS, DLSS len na NVIDIA RTX.', choices: [KEEP, cc('fsr', 'AMD FSR'), cc('xess', 'Intel XeSS'), cc('dlss', 'NVIDIA DLSS'), cc('off', 'Vypnutý')] },
    {
      name: 'upscaler_mode',
      title: 'Kvalita upscalera',
      text: 'Nižšia kvalita = viac FPS.',
      choices: [KEEP, cc('performance', 'Výkon'), cc('balanced', 'Vyvážený'), cc('quality', 'Kvalita'), cc('ultra quality', 'Ultra kvalita'), cc('native', 'Natívne')],
    },
    { name: 'framegen', title: 'Generovanie snímok', text: 'Viac FPS, ale vyššia odozva. Ak hra padá, vypni ho.', choices: [KEEP, cc('off', 'Vypnuté'), cc('2x', '2×')] },
    { name: 'texture', title: 'Textúry', text: 'Nižšie textúry šetria pamäť grafiky (menej pádov).', choices: [KEEP, cc('full', 'Plné'), cc('1 level down', 'O úroveň nižšie'), cc('2 levels down', 'O dve nižšie')] },
    { name: 'draw', title: 'Dohľadnosť', text: 'Menšia dohľadnosť = viac FPS (len VODKA porty).', choices: [KEEP, cc('70%', '70 %'), cc('80%', '80 %'), cc('90%', '90 %'), cc('100%', '100 %')] },
    { name: 'motion_blur', title: 'Rozmazanie pri pohybe', text: 'Väčšina hráčov ho vypína – obraz je ostrejší.', choices: [KEEP, cc('off', 'Vypnuté'), cc('on', 'Zapnuté')] },
    { name: 'prompts', title: 'Ikony tlačidiel v hre', text: 'Podľa toho, na čom hráš (len porty, ktoré to podporujú).', choices: [KEEP, cc('playstation', 'PlayStation'), cc('xbox', 'Xbox')] },
  ];
}

interface Tier {
  id: string;
  title: string;
  vram: number;
  ram: number;
  desc: string;
  values: Partial<Record<CommonName, string>>;
}

function tiers(): Tier[] {
  const up = upscalerForGpu()[0] ?? 'fsr';
  const upName = up === 'dlss' ? 'DLSS' : up === 'xess' ? 'XeSS' : 'FSR';
  return [
    { id: 'low', title: 'Nízka', vram: 0, ram: 0, desc: `Series S · ${upName} Výkon · textúry o 2 nižšie · dohľad 70 %`, values: { console: 'series-s', upscaler_mode: 'performance', texture: '2 levels down', draw: '70%', crowd: '65%', traffic: '65%', quality_preset: 'low', framegen: 'off' } },
    { id: 'medium', title: 'Stredná', vram: 8, ram: 16, desc: `Series S · ${upName} Vyvážený · textúry o 1 nižšie`, values: { console: 'series-s', upscaler_mode: 'balanced', texture: '1 level down', draw: '90%', crowd: '85%', traffic: '85%', quality_preset: 'medium' } },
    { id: 'high', title: 'Vysoká', vram: 12, ram: 16, desc: `Series X · ${upName} Kvalita · plné textúry`, values: { console: 'series-x', upscaler_mode: 'quality', texture: 'full', draw: '100%', crowd: '100%', traffic: '100%', quality_preset: 'high' } },
    { id: 'ultra', title: 'Ultra', vram: 16, ram: 32, desc: `Series X · ${upName} Ultra kvalita · plné textúry`, values: { console: 'series-x', upscaler_mode: 'ultra quality', texture: 'full', draw: '100%', crowd: '100%', traffic: '100%', quality_preset: 'ultra' } },
  ];
}

/** RAM sa hlási o kúsok menšia (napr. 31,9 GB) – tolerancia 1 GB */
function tierUnlocked(t: Tier): boolean {
  const pc = state.pc;
  if (!pc) return t.vram === 0;
  return (pc.vramGb ?? 0) + 0.5 >= t.vram && pc.ramGb + 1 >= t.ram;
}

function recommendedTier(): Tier | null {
  if (!state.pc) return null;
  const ok = tiers().filter(tierUnlocked);
  return ok[ok.length - 1] ?? null;
}

/** Zapíše spoločné nastavenia do jedného buildu. Vracia počet zmien alebo chybu. */
async function applyCommonTo(b: InstalledBuild, values: Readonly<Record<string, string>>): Promise<ActionResult & { changed: number }> {
  let changed = 0;
  const con = values['console'];
  if (con && isLaunchMode(con) && b.modes.includes(con) && modeOf(b) !== con) {
    localStorage.setItem(`mode:${b.id}`, con);
    changed++;
  }
  const want = (n: SimpleName): string => values[n] ?? '';
  if (b.kind === 'vodka') {
    const v = await api.vodkaSetup(b.id);
    if (!v) return { ok: false, message: 'nastavenia sa nenačítali', changed };
    const changes: Record<string, string> = {};
    for (const [name, key] of Object.entries(VODKA_SIMPLE) as [SimpleName, string][]) {
      const w = want(name);
      const def = v.defs.find((d) => `${d.source}:${d.key}` === key);
      if (!w || !def) continue;
      const val = pickChoice(def.choices, w);
      if (val !== null && val !== (v.values[key] ?? '')) changes[key] = val;
    }
    if (Object.keys(changes).length > 0) {
      const r = await api.vodkaSave(b.id, changes);
      if (!r.ok) return { ...r, changed };
      changed += Object.keys(changes).length;
    }
  } else if (b.hasIni) {
    const s = await api.iniSetup(b.id);
    if (!s) return { ok: false, message: 'nastavenia sa nenačítali', changed };
    const changes: Record<string, string> = {};
    for (const [name, list] of Object.entries(INI_SIMPLE) as [SimpleName, ReadonlyArray<readonly [RegExp, string]>][]) {
      const w = want(name);
      if (!w) continue;
      const found = list.map(([file, key]) => s.entries.find((e) => e.key === key && file.test(e.file))).filter((e): e is IniEntry => e !== undefined);
      // limit FPS je v dvoch súboroch (spúšťač aj menu F10) – zapíše sa do oboch
      for (const e of name === 'fps' ? found : found.slice(0, 1)) {
        const pair = e.choices.length === 0 ? boolChoices(e.value) : null;
        const choices = pair ? [cc(pair[0], 'on'), cc(pair[1], 'off')] : e.choices;
        let val = pickChoice(choices, pair ? (COMMON_ALIASES['on']?.includes(w) ? pair[0] : COMMON_ALIASES['off']?.includes(w) ? pair[1] : w) : w);
        if (val === null && choices.length === 0 && (name === 'fps' || name === 'resolution')) val = w;
        if (val !== null && val !== e.value) changes[`${e.file}\n${e.section}\n${e.key}`] = val;
      }
    }
    if (Object.keys(changes).length > 0) {
      const r = await api.iniSave(b.id, changes);
      if (!r.ok) return { ...r, changed };
      changed += Object.keys(changes).length;
    }
  }
  if (state.vodka?.buildId === b.id) {
    state.vodka = null;
    state.vodkaDraft = {};
  }
  if (state.ini?.buildId === b.id) {
    state.ini = null;
    state.iniDraft = {};
  }
  return { ok: true, message: changed > 0 ? `${changed} zmien` : 'bez zmeny', changed };
}

function commonEdit(): NonNullable<State['commonEdit']> {
  if (!state.commonEdit) {
    const s = state.settings;
    state.commonEdit = { values: { ...(s?.common ?? {}) }, tier: s?.commonTier ?? '', override: s?.tierOverride ?? false, use: s?.useCommon ?? false };
  }
  return state.commonEdit;
}

function commonDirty(): boolean {
  const e = state.commonEdit;
  const s = state.settings;
  if (!e || !s) return false;
  return JSON.stringify(e.values) !== JSON.stringify(s.common) || e.tier !== s.commonTier || e.override !== s.tierOverride || e.use !== s.useCommon;
}

async function saveCommon(applyAll: boolean): Promise<void> {
  const s = state.settings;
  const e = state.commonEdit;
  if (!s || !e) return;
  state.settings = await api.saveSettings({ ...s, common: { ...e.values }, commonTier: e.tier, tierOverride: e.override, useCommon: e.use });
  state.commonEdit = null;
  if (!applyAll) {
    toast(e.use ? 'Uložené. Zapíšu sa do každého buildu pred spustením hry.' : 'Spoločné nastavenia uložené.');
    renderCommon();
    renderBottomBar();
    return;
  }
  const results: string[] = [];
  await act(async () => {
    let fails = 0;
    for (const b of state.builds) {
      if (isRun(b.id)) {
        results.push(`${b.name}: hra beží – preskočené`);
        continue;
      }
      try {
        const r = await applyCommonTo(b, state.settings?.common ?? {});
        if (!r.ok) fails++;
        results.push(`${b.name}: ${r.ok ? r.message : `chyba – ${r.message}`}`);
      } catch (err) {
        fails++;
        results.push(`${b.name}: chyba – ${err instanceof Error ? err.message : String(err)}`);
      }
    }
    return { ok: fails === 0, message: fails === 0 ? `Nastavenia zapísané do ${state.builds.length} buildov.` : `Zapísané s chybami (${fails}).` };
  }, false);
  state.commonResult = results;
  renderCommon();
  renderBottomBar();
}

function renderCommon(): void {
  const root = $('page-common');
  const e = commonEdit();
  const pc = state.pc;
  const rec = recommendedTier();
  const tierCards = tiers().map((t) => {
    const unlocked = tierUnlocked(t) || e.override;
    const active = e.tier === t.id;
    const card = h(
      'button',
      { class: `tier${active ? ' on' : ''}` },
      h(
        'div',
        { class: 'tier-top' },
        h('b', {}, t.title),
        active ? badge('Aktívna', 'b-pc-warn') : rec?.id === t.id ? badge('Odporúčaná', 'b-pc-ok') : badge(tierUnlocked(t) ? 'Odomknutá' : 'Zamknutá', tierUnlocked(t) ? 'b-pc-info' : 'b-pc-bad'),
      ),
      h('small', { class: 'req' }, t.vram === 0 ? 'Akýkoľvek hardvér' : `Potrebuje ${t.vram} GB VRAM · ${t.ram} GB RAM`),
      h('small', {}, t.desc),
    );
    card.disabled = !unlocked;
    card.addEventListener('click', () => {
      e.tier = t.id;
      for (const [k, v] of Object.entries(t.values)) if (v) e.values[k] = v;
      if (!e.values['upscaler']) e.values['upscaler'] = upscalerForGpu()[0] ?? 'fsr';
      renderCommon();
    });
    return card;
  });

  const questions = commonFields().map((f) => {
    const cur = e.values[f.name] ?? '';
    const field: SimpleField = {
      choices: f.choices,
      cur,
      changed: cur !== (state.settings?.common[f.name] ?? ''),
      set: (value) => {
        if (value === '') delete e.values[f.name];
        else e.values[f.name] = value;
        renderCommon();
      },
    };
    return h('div', { class: `st-q${field.changed ? ' changed' : ''}` }, h('div', { class: 'st-q-text' }, h('b', {}, f.title), h('small', {}, f.text)), simpleControl(field, false));
  });

  const use = h('input', { type: 'checkbox' });
  use.checked = e.use;
  use.addEventListener('change', () => {
    e.use = use.checked;
    renderCommon();
  });
  const dirty = commonDirty();
  const hw = pc ? [pc.gpuName, pc.vramGb !== null ? `${pc.vramGb} GB VRAM` : '', `${pc.ramGb} GB RAM`, pc.driver ? `${pc.gpuVendor === 'AMD' ? 'Adrenalin ' : ''}${pc.driver}` : ''].filter(Boolean).join(' · ') : 'Zisťujem hardvér…';

  root.replaceChildren(
    h('div', { class: 'page-head' }, h('h2', {}, 'Nastavenia hry pre všetky porty')),
    h('p', { class: 'lead' }, 'Jedny nastavenia pre VODKA, vodka-rdna, LarpCity, larp-amd, VIctory aj ďalšie porty. Launcher ich preloží na súbory každého portu – nastavuješ raz, platí všade.'),
    h(
      'div',
      { class: 'panel' },
      h(
        'div',
        { class: 'cm-head' },
        h('div', {}, h('b', {}, 'Kvalita grafiky '), e.override ? badge('Odomknuté ručne', 'b-pc-warn') : badge('Podľa hardvéru', 'b-pc-ok'), h('p', { class: 'muted small' }, 'Vyššie stupne sa odomknú podľa VRAM a RAM tvojho PC. Zabráni to pádom pri nedostatku pamäte.'), h('div', { class: 'hw-line' }, hw)),
        button(e.override ? 'Zamknúť podľa hardvéru' : 'Odomknúť všetko', 'btn-ghost btn-small', () => {
          e.override = !e.override;
          renderCommon();
        }),
      ),
      h('div', { class: 'tier-grid' }, ...tierCards),
    ),
    h('div', { class: 'sec-head' }, h('h3', {}, 'Základné nastavenia'), h('span', { class: 'muted small' }, '„Nemeniť“ = každý port si nechá svoje')),
    h('div', { class: 'panel st-panel' }, h('div', { class: 'st-questions' }, ...questions)),
    h(
      'div',
      { class: 'panel' },
      h('label', { class: 'check' }, use, h('span', {}, h('b', {}, 'Používať tieto nastavenia pre všetky porty'), h('small', { class: 'muted cm-block' }, 'Pred každým spustením hry sa zapíšu do spúšťaného buildu. Zmeny na stránke portu sa vtedy prepíšu.'))),
      h(
        'div',
        { class: 'cm-apply' },
        button('Uložiť', 'btn-ghost', () => saveCommon(false), !dirty),
        ibutton('check', `Uložiť a zapísať do všetkých buildov (${state.builds.length})`, 'btn-accent', () => saveCommon(true), state.builds.length === 0),
        dirty ? h('small', { class: 'muted' }, 'Máš neuložené zmeny.') : null,
      ),
      state.commonResult.length > 0 ? h('div', { class: 'cm-builds' }, ...state.commonResult.map((r) => { const [n, ...rest] = r.split(': '); return h('div', {}, h('b', {}, n ?? ''), `: ${rest.join(': ')}`); })) : null,
    ),
  );
}

// ---------- Kontrola PC ----------

let pcLoading = false;

async function loadPc(): Promise<void> {
  if (pcLoading) return;
  pcLoading = true;
  if (state.page === 'pcsetup') renderPcSetup();
  try {
    state.pc = await api.pcCheck();
  } catch (err) {
    toast(err instanceof Error ? err.message : String(err), true);
  } finally {
    pcLoading = false;
  }
  renderPcSetup();
  renderNavPc();
  if (state.page === 'common') renderCommon();
}

/** Kontroly z hlavného procesu + odporúčanie nastavení pre VRAM a portu podľa PortWatch. */
function pcChecks(): PcCheck[] {
  const pc = state.pc;
  if (!pc) return [];
  const out = [...pc.checks];
  const rec = recommendedTier();
  const s = state.settings;
  if (rec) {
    const cur = tiers().find((t) => t.id === s?.commonTier);
    const using = s?.useCommon === true && cur !== undefined;
    const tooHigh = using && cur !== undefined && !tierUnlocked(cur);
    const vram = pc.vramGb !== null ? `${pc.vramGb} GB` : 'tvoju kartu';
    out.splice(Math.min(2, out.length), 0, {
      id: 'preset',
      title: 'Nastavenia pre tvoju VRAM',
      status: tooHigh ? 'warn' : using && cur.id === rec.id ? 'ok' : 'info',
      text: tooHigh
        ? `Používaš stupeň ${cur.title}, ktorý potrebuje viac pamäte, než má tvoje PC. Odporúčame ${rec.title} (${rec.desc}).`
        : using && cur.id === rec.id
          ? `Zodpovedá odporúčaniu pre ${vram}: ${rec.title} (${rec.desc}).`
          : `Odporúčané pre ${vram}: ${rec.title} (${rec.desc}). Nastaví sa jedným klikom pre všetky porty.`,
      fix: using && cur.id === rec.id ? null : { id: 'preset', label: `Použiť ${rec.title}`, admin: false, restart: false, recommended: tooHigh, url: '' },
    });
  }
  if (pc.gpuVendor !== '') {
    const best = recommendedFor(pc.gpuVendor).slice(0, 3);
    if (best.length > 0) {
      const top = best[0];
      const have = top?.channel ? state.builds.some((b) => b.channel === top.channel) : false;
      out.splice(Math.min(3, out.length), 0, {
        id: 'portwatch',
        title: `Najlepšie porty pre ${pc.gpuVendor} (PortWatch)`,
        status: have ? 'ok' : 'info',
        text: `${best.map((x) => `${x.name} ${fmtScore(x.score)}${x.fps ? ` · ${Math.round(x.fps)} fps` : ''}`).join(' · ')}.${have ? ' Najlepší máš nainštalovaný.' : ''}`,
        fix: !have && top?.channel ? { id: `port:${portOf(top.channel).id}`, label: `Otvoriť ${top.name}`, admin: false, restart: false, recommended: false, url: '' } : null,
      });
    }
  }
  return out;
}

function renderNavPc(): void {
  const n = pcChecks().filter((c) => c.status === 'warn' || c.status === 'bad').length;
  $('nav-pc-count').textContent = n > 0 ? String(n) : '';
}

const PC_BADGE: Readonly<Record<PcCheck['status'], [string, string]>> = {
  ok: ['OK', 'b-pc-ok'],
  warn: ['Odporúčané', 'b-pc-warn'],
  bad: ['Treba opraviť', 'b-pc-bad'],
  info: ['Info', 'b-pc-info'],
};

function applyPreset(): void {
  const rec = recommendedTier();
  const s = state.settings;
  if (!rec || !s) return;
  const values: Record<string, string> = { ...s.common };
  for (const [k, v] of Object.entries(rec.values)) if (v) values[k] = v;
  if (!values['upscaler']) values['upscaler'] = upscalerForGpu()[0] ?? 'fsr';
  state.commonEdit = { values, tier: rec.id, override: s.tierOverride, use: true };
  void saveCommon(true).then(() => renderPcSetup());
}

function runPcFix(c: PcCheck): void {
  const f = c.fix;
  if (!f) return;
  if (f.url) {
    void api.openUrl(f.url);
    return;
  }
  if (f.id === 'preset') return applyPreset();
  if (f.id.startsWith('port:')) return showPage(f.id);
  void act(() => api.pcFix([f.id]), false).then(() => loadPc());
}

function renderPcSetup(): void {
  const root = $('page-pcsetup');
  const checks = pcChecks();
  const issues = checks.filter((c) => c.status === 'warn' || c.status === 'bad');
  const fixable = issues.filter((c) => c.fix && c.fix.recommended && !c.fix.url && c.fix.id !== 'preset' && !c.fix.id.startsWith('port:'));
  const status = pcLoading || !state.pc ? badge('Kontrolujem…', 'b-pc-info') : issues.length > 0 ? badge(`${issues.length} na pozretie`, 'b-pc-warn') : badge('Všetko v poriadku', 'b-pc-ok');
  const anyAdmin = fixable.some((c) => c.fix?.admin);
  root.replaceChildren(
    h('div', { class: 'page-head' }, h('h2', {}, 'Kontrola PC')),
    h('p', { class: 'lead' }, 'Skontroluje PC kvôli najčastejším príčinám pádov a nízkych FPS a opraví ich jedným klikom.'),
    h(
      'div',
      { class: 'panel pc-head' },
      h('div', { class: 'pc-head-text' }, h('b', {}, 'Stav PC '), status, h('small', {}, anyAdmin ? 'Niektoré opravy si raz vypýtajú povolenie správcu. Nič sa nezmení, kým nestlačíš tlačidlo.' : 'Nič sa nezmení, kým nestlačíš tlačidlo.')),
      ibutton('refresh', 'Skontrolovať znova', 'btn-ghost', () => loadPc(), pcLoading),
      fixable.length > 0
        ? ibutton('check', `Opraviť odporúčané (${fixable.length})`, 'btn-accent', () => {
            void act(() => api.pcFix(fixable.map((c) => c.fix?.id ?? '')), false).then(() => loadPc());
          })
        : ibutton('check', 'Nie je čo opraviť', 'btn-ghost', () => undefined, true),
    ),
    !state.pc
      ? h('div', { class: 'pc-loading' }, 'Kontrolujem tvoje PC…')
      : h(
          'div',
          { class: 'panel pc-list' },
          ...checks.map((c) => {
            const [label, cls] = PC_BADGE[c.status];
            const f = c.fix;
            return h(
              'div',
              { class: 'pc-row' },
              h('span', { class: `sdot ${c.status}` }),
              h('div', { class: 'pc-body' }, h('b', {}, c.title), badge(label, cls), h('p', {}, c.text)),
              f
                ? h(
                    'div',
                    { class: 'pc-fix' },
                    ibutton(f.url ? 'external' : f.id.startsWith('port:') ? 'gamepad' : 'check', f.label, f.recommended && c.status !== 'ok' ? 'btn-accent btn-small' : 'btn-ghost btn-small', () => runPcFix(c)),
                    f.admin || f.restart ? h('small', {}, [f.admin ? 'požiada o povolenie správcu' : '', f.restart ? 'platí po reštarte' : ''].filter(Boolean).join(' · ')) : null,
                  )
                : null,
            );
          }),
        ),
  );
}

// ---------- spodná lišta: stav · build · Pripraviť shadery · Hrať ----------

let barBuildId = '';

// ---------- kvalita prípravy shaderov (VODKA: launch.prepareMode) ----------
const PREP_KEY = 'launch:prepareMode';
const PREP_MODES: readonly { value: string; label: string; help: string }[] = [
  { value: 'full', label: 'Plná', help: 'Shadery aj všetky pipeline – trvá najdlhšie, hra potom beží najplynulejšie.' },
  { value: 'balanced', label: 'Vyvážená', help: 'Shadery a pipeline pre tvoje nastavenia grafiky – kratšia príprava, občas trhnutie.' },
  { value: 'fast', label: 'Rýchla', help: 'Len shadery – najrýchlejšia príprava, pipeline sa dokompilujú počas hry.' },
];
const prepModes = new Map<string, string>();
const prepLoading = new Set<string>();

/** Uložený režim prípravy shaderov buildu VODKA; prvýkrát ho načíta na pozadí. */
function prepModeOf(b: InstalledBuild): string | null {
  if (state.vodka?.buildId === b.id) return state.vodka.values[PREP_KEY] ?? 'full';
  const known = prepModes.get(b.id);
  if (known !== undefined) return known;
  if (!prepLoading.has(b.id)) {
    prepLoading.add(b.id);
    void api
      .vodkaSetup(b.id)
      .then((v) => {
        prepModes.set(b.id, v?.values[PREP_KEY] ?? 'full');
        renderBottomBar();
      })
      .catch(() => prepModes.set(b.id, 'full'))
      .finally(() => prepLoading.delete(b.id));
  }
  return null;
}

function setPrepMode(b: InstalledBuild, value: string): void {
  const m = PREP_MODES.find((x) => x.value === value);
  if (!m) return;
  void act(async () => {
    const r = await api.vodkaSave(b.id, { [PREP_KEY]: value });
    if (!r.ok) return r;
    prepModes.set(b.id, value);
    if (state.vodka?.buildId === b.id) {
      state.vodka.values[PREP_KEY] = value;
      delete state.vodkaDraft[PREP_KEY];
    }
    return { ok: true, message: `Príprava shaderov pre ${b.name}: ${m.label}. ${m.help}` };
  }, false).then(() => {
    if (state.page.startsWith('port:')) renderPort();
    renderBottomBar();
  });
}

function prepModeSelect(b: InstalledBuild, disabled: boolean): HTMLElement | null {
  if (b.kind !== 'vodka') return null;
  const cur = prepModeOf(b);
  const sel = h(
    'select',
    { class: 'select select-small bb-prep', title: 'Ako dôkladne pripraviť shadery (rovnaká voľba ako v launcheri VODKA)' },
    ...PREP_MODES.map((m) => h('option', { value: m.value, title: m.help }, `Shadery: ${m.label}`)),
  );
  sel.value = cur ?? 'full';
  sel.disabled = disabled || cur === null;
  const help = PREP_MODES.find((m) => m.value === sel.value)?.help ?? '';
  sel.title = `Kvalita prípravy shaderov – ${help}`;
  sel.addEventListener('change', () => setPrepMode(b, sel.value));
  return sel;
}

/** Spustí prípravu shaderov a prepne na stránku portu, kde je v konzole vidieť jej priebeh. */
async function startPrep(b: InstalledBuild): Promise<void> {
  await act(() => api.prepareShaders(b.id), false);
  if (!isRun(b.id)) return;
  barBuildId = b.id;
  const port = portOf(b.channel);
  if (state.page !== `port:${port.id}`) showPage(`port:${port.id}`);
  else renderPort();
  renderBottomBar();
}

function barBuild(): InstalledBuild | null {
  if (state.page.startsWith('port:')) {
    const p = portById(state.port);
    return p ? selectedBuild(p) : null;
  }
  return (
    state.builds.find((b) => b.id === barBuildId) ??
    state.builds.find((b) => isRun(b.id)) ??
    state.builds.find((b) => b.id === state.settings?.lastBuildId) ??
    state.builds.find((b) => !b.newerCopy) ??
    state.builds[0] ??
    null
  );
}

function barLink(text: string, onClick: () => void): HTMLAnchorElement {
  const a = h('a', {}, text);
  a.addEventListener('click', onClick);
  return a;
}

async function checkLauncher(): Promise<void> {
  state.launcherUpd = await api.checkLauncherUpdate();
  renderLauncherUpdate();
}

async function updateLauncher(): Promise<void> {
  const u = state.launcherUpd;
  if (!u || (u.phase !== 'available' && u.phase !== 'ready')) return;
  if ([...state.runs.values()].some((r) => r.running)) {
    toast('Najprv ukonči hru – launcher sa pri aktualizácii reštartuje.', true);
    return;
  }
  const notes = u.notes.length > 900 ? `${u.notes.slice(0, 900)}…` : u.notes;
  const choice = await dialogBox({
    icon: 'download',
    tone: 'upd',
    title: `Aktualizovať launcher na v${u.latest}?`,
    body: [
      h('p', {}, `Máš v${u.current}. Nová verzia je ${availableSince({ version: u.latest, publishedAt: u.publishedAt, prerelease: false })}.`),
      notes ? h('pre', { class: 'lu-notes' }, notes) : null,
      h('p', { class: 'muted' }, `Launcher stiahne inštalačku${u.size ? ` (${fmtSize(u.size)})` : ''}, nainštaluje sa a znova sa otvorí. Nastavenia, buildy aj uloženia ostanú.`),
    ],
    actions: [
      { value: 'go', label: 'Aktualizovať teraz', cls: 'btn-accent', icon: 'download' },
      { value: 'cancel', label: 'Neskôr', cls: 'btn-ghost' },
    ],
    cancel: 'cancel',
  });
  if (choice !== 'go') return;
  toast(await api.installLauncherUpdate());
}

/** verzia vľavo dole v menu + spodná lišta */
function renderLauncherUpdate(): void {
  const u = state.launcherUpd;
  const ver = document.getElementById('nav-ver');
  if (ver && u) {
    ver.textContent = `v${u.current}`;
    ver.classList.toggle('has-upd', u.phase === 'available' || u.phase === 'downloading' || u.phase === 'ready');
    ver.title = u.phase === 'available' ? `Dostupná nová verzia launchera v${u.latest}` : '';
  }
  renderBottomBar();
}

/** ľavá časť spodnej lišty: stav nášho launchera (aktualizácie z GitHub Releases) */
function launcherStatus(): { dot: string; title: string; sub: Child; action: HTMLElement | null } {
  const u = state.launcherUpd;
  const cur = u ? `v${u.current}` : '';
  const recheck = (): HTMLAnchorElement => barLink('Skontrolovať', () => void checkLauncher());
  if (!u || u.phase === 'idle' || u.phase === 'checking') {
    return { dot: 'info', title: `VIce-CZ/SK Launcher ${cur}`, sub: 'Kontrolujem aktualizácie launchera…', action: null };
  }
  if (u.phase === 'available') {
    const since = availableSince({ version: u.latest, publishedAt: u.publishedAt, prerelease: false });
    return {
      dot: 'warn',
      title: `Dostupná aktualizácia launchera v${u.latest}`,
      sub: h('span', {}, `máš ${cur} · ${since}${u.message ? ` · ${u.message}` : ''} · `, barLink('Čo je nové', () => void api.openUrl(u.url))),
      action: u.assetName
        ? ibutton('download', 'Aktualizovať launcher', 'btn-accent bb-lu', () => updateLauncher())
        : ibutton('external', 'Stránka vydania', 'btn-ghost bb-lu', () => api.openUrl(u.url)),
    };
  }
  if (u.phase === 'downloading' || u.phase === 'ready') {
    const bar = h('span', { class: 'lu-bar' }, h('span', { style: `width:${u.percent}%` }));
    return {
      dot: 'info',
      title: u.phase === 'ready' ? `Inštalujem launcher v${u.latest}…` : `Sťahujem launcher v${u.latest} · ${u.percent} %`,
      sub: h('span', { class: 'lu-prog' }, bar, u.phase === 'ready' ? 'Launcher sa zavrie a po inštalácii sa znova otvorí.' : u.size ? fmtSize(u.size) : ''),
      action: null,
    };
  }
  if (u.phase === 'current') {
    return { dot: 'ok', title: `VIce-CZ/SK Launcher ${cur} · aktuálna verzia`, sub: h('span', {}, `Skontrolované ${fmtDateTime(u.checkedAt)} · `, recheck()), action: null };
  }
  if (u.phase === 'unpublished') {
    return {
      dot: '',
      title: `VIce-CZ/SK Launcher ${cur}`,
      sub: h('span', {}, `Aktualizácie sa začnú ponúkať po zverejnení na GitHube (${u.repo}) · `, recheck()),
      action: null,
    };
  }
  return { dot: 'bad', title: `VIce-CZ/SK Launcher ${cur}`, sub: h('span', {}, `${u.message} · `, barLink('Skúsiť znova', () => void checkLauncher())), action: null };
}

function renderBottomBar(): void {
  const root = document.getElementById('bottombar');
  if (!root) return;
  const onPort = state.page.startsWith('port:');
  const port = onPort ? portById(state.port) : null;
  const b = barBuild();
  const ls = launcherStatus();
  let sub: Child = ls.sub;
  // na stránke portu: krátky stav jeho buildu pri tlačidlách (inde ho ukazuje výber buildu)
  let buildNote: Child = null;
  const prepping = b !== null && isPrep(b.id);
  if (b && prepping) {
    const txt = prepText(b.id);
    buildNote = h('small', { class: 'bb-build run prep', 'data-build': b.id, title: txt }, txt);
  } else if (onPort && b) {
    const mode = b.modes.length > 0 ? ` · ${modeLabel(b, modeOf(b))}` : '';
    const txt = isRun(b.id)
      ? `Hrá sa · ${b.name}`
      : checkingLaunch === b.id
        ? `Kontrolujem ${b.name}…`
        : `${b.name} · ${b.version}${mode}${state.settings?.useCommon ? ' · spoločné nastavenia' : ''}`;
    buildNote = h('small', { class: `bb-build${isRun(b.id) ? ' run' : ''}`, title: txt }, txt);
  } else if (port) {
    buildNote = h('small', { class: 'bb-build' }, `${port.name} nie je nainštalovaný`);
  } else if (b && isRun(b.id)) {
    buildNote = h('small', { class: 'bb-build run' }, 'Hrá sa');
  }
  const pcIssues = pcChecks().filter((c) => c.status === 'bad').length;
  if (pcIssues > 0) {
    const link = h('a', {}, `Kontrola PC: ${pcIssues} ${pcIssues === 1 ? 'problém' : 'problémy'}`);
    link.addEventListener('click', () => showPage('pcsetup'));
    sub = h('span', {}, sub, ' · ', link);
  }

  let picker: Child = null;
  if (!onPort && state.builds.length > 1) {
    const sel = h('select', { class: 'select select-small', title: 'Ktorý build spustiť' }, ...state.builds.map((x) => h('option', { value: x.id }, `${x.name} · ${x.version}`)));
    sel.value = b?.id ?? '';
    sel.addEventListener('change', () => {
      barBuildId = sel.value;
      renderBottomBar();
    });
    picker = sel;
  }
  const running = b ? isRun(b.id) : false;
  const canPrepare = b !== null && (b.kind === 'vodka' || b.prepareFile !== '');
  const prep = ibutton('layers', prepping ? 'Pripravujú sa…' : 'Pripraviť shadery', 'btn-ghost', () => {
    if (b) void startPrep(b);
  }, !canPrepare || running);
  prep.title = !b ? '' : canPrepare ? 'Pripraví shadery vopred bez spustenia hry – prvá hra potom nebude sekať.' : `${b.name} pripravuje shadery sám pri prvom spustení hry.`;
  const main: HTMLElement = !b
    ? ibutton('download', port ? 'Nainštalovať' : 'Vybrať port', 'btn-play bb-play', () => {
        if (port) {
          state.panel = 'install';
          renderPort();
        } else showPage(`port:${state.port}`);
      })
    : running
      ? ibutton('stop', prepping ? 'Zastaviť prípravu' : 'Zastaviť', 'btn-ghost bb-play', () => act(() => api.stopGame(b.id), false))
      : ibutton('play', checkingLaunch === b.id ? 'Kontrolujem…' : 'Hrať', 'btn-play bb-play', () => launch(b), checkingLaunch !== '');
  root.classList.toggle('lu-avail', state.launcherUpd?.phase === 'available');
  root.replaceChildren(
    h('div', { class: 'bb-status' }, h('span', { class: `sdot ${ls.dot}` }), h('div', { class: 'bb-text' }, h('b', {}, ls.title), h('small', {}, sub)), ls.action),
    h('div', { class: 'bb-actions' }, buildNote, picker, b ? prepModeSelect(b, !canPrepare || running) : null, prep, main),
  );
}

function wire(): void {
  navIcons();
  document
    .querySelectorAll<HTMLButtonElement>('.nav-btn[data-page]')
    .forEach((b) => b.addEventListener('click', () => showPage(b.dataset['page'] ?? 'home')));
  $('ports-fold').addEventListener('click', () => {
    const open = $('ports-fold').classList.toggle('open');
    $('nav-ports').classList.toggle('closed', !open);
  });
  $('quick-build').addEventListener('change', renderHome);
  $('quick-play').addEventListener('click', () => {
    const b = quickBuild();
    if (b) launch(b);
  });
  $('quick-check').addEventListener('click', () => void checkAll());
  $('nav-coffee').addEventListener('click', () => {
    void api.copyText(SOLANA_WALLET).then(
      () => toast(`☕ Ďakujem! Solana adresa je skopírovaná: ${SOLANA_WALLET}`),
      () => toast(`Solana adresa: ${SOLANA_WALLET}`),
    );
  });
  $('nav-github').addEventListener('click', () => void api.openUrl(LAUNCHER_REPO_URL));
  $('nav-check').addEventListener('click', () => {
    void checkLauncher();
    void checkAll();
  });
  $('builds-refresh').addEventListener('click', () => void checkAll());
  $('pw-refresh').addEventListener('click', () => void refreshPortWatch(true));
  $('pw-open').addEventListener('click', () => void api.openUrl('https://portwatch-vi.xyz/'));
  $('czech-all').addEventListener('click', () => void act(() => api.installCzechAll()));
  $('set-save').addEventListener('click', () => void saveSettingsFromForm());
  document.querySelectorAll<HTMLButtonElement>('[data-pick]').forEach((b) =>
    b.addEventListener('click', () => {
      void (async () => {
        const input = $<HTMLInputElement>(b.dataset['pick'] ?? '');
        const picked = await api.pickFolder('Vyber priečinok', input.value);
        if (picked) input.value = picked;
      })();
    }),
  );
  api.onProgress(onProgress);
  api.onRun(onRun);
  api.onLauncherUpdate((u) => {
    state.launcherUpd = u;
    renderLauncherUpdate();
  });
  api.onPlaytime((list) => {
    state.playtime = list;
    renderPlaytime();
  });
}

async function init(): Promise<void> {
  wire();
  probeHero();
  renderNews();
  const info = await api.appInfo();
  $('app-version').textContent = `Launcher v${info.version}`;
  $('nav-ver').textContent = `v${info.version}`;
  state.launcherUpd = await api.launcherUpdate();
  state.settings = await api.getSettings();
  renderSettings();
  const [czech, playtime] = await Promise.all([api.czechInfo(), api.playtime()]);
  state.czech = czech;
  state.playtime = playtime;
  for (const r of await api.runStates()) state.runs.set(r.buildId, { running: r.running, log: r.log, task: r.task, progress: '' });
  await refreshBuilds(false);
  void api.systemInfo().then((sys) => {
    state.sys = sys;
    renderAll();
  });
  void loadPc();
  await Promise.all([refreshReleases(), refreshPortWatch(false)]);
  await refreshBuilds(true);
}

void init();
