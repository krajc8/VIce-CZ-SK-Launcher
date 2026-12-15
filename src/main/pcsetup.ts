/**
 * Kontrola PC (ako „PC Setup“ v launcheri VODKA): grafická karta, VRAM, ovládač, RAM, pagefile,
 * výnimky Defendera pre cache shaderov, herný režim a napájanie. Opravy jedným klikom –
 * tie, ktoré potrebujú správcu, sa spustia naraz s jednou výzvou Windows (UAC).
 */
import { app } from 'electron';
import { execFile } from 'node:child_process';
import { promises as fs } from 'node:fs';
import path from 'node:path';
import type { ActionResult, ChannelId, GpuVendor, InstalledBuild, PcCheck, PcFix, PcInfo, Settings } from '../shared/types';
import { scanBuilds } from './builds';
import { exists, isRecord, readJson } from './fsutil';
import { hasPwsh7, systemInfo, vendorOf } from './system';
import { vodkaSetup } from './vodka';

interface ExecResult {
  code: number;
  stdout: string;
}

function runPs(script: string, timeout: number): Promise<ExecResult> {
  const encoded = Buffer.from(script, 'utf16le').toString('base64');
  return new Promise((resolve) => {
    execFile(
      'powershell.exe',
      ['-NoProfile', '-NonInteractive', '-ExecutionPolicy', 'Bypass', '-EncodedCommand', encoded],
      { windowsHide: true, timeout, maxBuffer: 8 * 1024 * 1024 },
      (err, stdout) => {
        const code = err ? (typeof (err as { code?: unknown }).code === 'number' ? Number((err as { code?: unknown }).code) : 1) : 0;
        resolve({ code, stdout: String(stdout) });
      },
    );
  });
}

const PROBE = String.raw`
[Console]::OutputEncoding = [Text.Encoding]::UTF8
$ErrorActionPreference = 'SilentlyContinue'
$o = [ordered]@{}
$o.gpus = @(Get-CimInstance Win32_VideoController | ForEach-Object {
  @{ name = [string]$_.Name; driver = [string]$_.DriverVersion; w = [int]$_.CurrentHorizontalResolution; h = [int]$_.CurrentVerticalResolution; hz = [int]$_.CurrentRefreshRate } })
$o.adapters = @(Get-ItemProperty 'HKLM:\SYSTEM\ControlSet001\Control\Class\{4d36e968-e325-11ce-bfc1-08002be10318}\0*' | ForEach-Object {
  $m = 0
  try { $m = [double]$_.'HardwareInformation.qwMemorySize' } catch {}
  if (-not $m) { try { $m = [double][uint32]$_.'HardwareInformation.MemorySize' } catch {} }
  @{ name = [string]$_.DriverDesc; mem = $m; radeon = [string]$_.RadeonSoftwareVersion } })
$o.ram = 0
try { $o.ram = [double](Get-CimInstance Win32_PhysicalMemory | Measure-Object Capacity -Sum).Sum } catch {}
if (-not $o.ram) { try { $o.ram = [double](Get-CimInstance Win32_ComputerSystem).TotalPhysicalMemory } catch {} }
$o.autoPage = [bool](Get-CimInstance Win32_ComputerSystem).AutomaticManagedPagefile
$o.paging = @((Get-ItemProperty 'HKLM:\SYSTEM\CurrentControlSet\Control\Session Manager\Memory Management').PagingFiles | ForEach-Object { [string]$_ })
$o.sysDrive = [string]$env:SystemDrive
$o.sysFree = 0
try { $o.sysFree = [double](Get-CimInstance Win32_LogicalDisk -Filter "DeviceID='$($env:SystemDrive)'").FreeSpace } catch {}
$gm = (Get-ItemProperty 'HKCU:\Software\Microsoft\GameBar').AutoGameModeEnabled
$o.gameMode = if ($null -eq $gm) { -1 } else { [int]$gm }
$o.scheme = [string]((powercfg /getactivescheme) -join ' ')
$o.saver = [string]((powercfg /query SCHEME_MAX | Select-Object -First 1) -join ' ')
$o.defender = $false
try { $o.defender = [bool](Get-MpComputerStatus).RealTimeProtectionEnabled } catch {}
$o.excl = @()
try { $o.excl = @((Get-MpPreference).ExclusionPath | Where-Object { $_ } | ForEach-Object { [string]$_ }) } catch {}
$o | ConvertTo-Json -Depth 4 -Compress
`;

interface Probe {
  gpus: { name: string; driver: string; w: number; h: number; hz: number }[];
  adapters: { name: string; mem: number; radeon: string }[];
  ram: number;
  autoPage: boolean;
  paging: string[];
  sysDrive: string;
  sysFree: number;
  gameMode: number;
  scheme: string;
  saver: string;
  defender: boolean;
  excl: string[];
}

const num = (v: unknown): number => (typeof v === 'number' && Number.isFinite(v) ? v : 0);
const text = (v: unknown): string => (typeof v === 'string' ? v : '');
const list = (v: unknown): unknown[] => (Array.isArray(v) ? v : v === null || v === undefined ? [] : [v]);

function parseProbe(out: string): Probe {
  let raw: unknown = null;
  try {
    raw = JSON.parse(out.trim().replace(/^﻿/, ''));
  } catch {
    raw = null;
  }
  const r = isRecord(raw) ? raw : {};
  return {
    gpus: list(r['gpus']).filter(isRecord).map((g) => ({ name: text(g['name']), driver: text(g['driver']), w: num(g['w']), h: num(g['h']), hz: num(g['hz']) })),
    adapters: list(r['adapters']).filter(isRecord).map((a) => ({ name: text(a['name']), mem: num(a['mem']), radeon: text(a['radeon']) })),
    ram: num(r['ram']),
    autoPage: r['autoPage'] === true,
    paging: list(r['paging']).map(text),
    sysDrive: text(r['sysDrive']) || 'C:',
    sysFree: num(r['sysFree']),
    gameMode: typeof r['gameMode'] === 'number' ? r['gameMode'] : -1,
    scheme: text(r['scheme']),
    saver: text(r['saver']),
    defender: r['defender'] === true,
    excl: list(r['excl']).map(text).filter((x) => /^[a-z]:\\/i.test(x)),
  };
}

/** Pre ktoré karty je port robený (chýba = pre všetky). */
const PORT_VENDORS: Partial<Record<ChannelId, readonly GpuVendor[]>> = {
  'vodka-rdna': ['AMD'],
  'larp-amd': ['AMD'],
  'larp-amd-ice': ['AMD'],
  'larp-nvidia': ['NVIDIA'],
  'larp-arc': ['Intel'],
  'victory-bogdy': ['AMD', 'NVIDIA'],
};

/** Minimálna verzia ovládača, ktorú port vyžaduje (z launchera portu). */
const PORT_DRIVER: Partial<Record<ChannelId, { vendor: GpuVendor; version: string; label: string }>> = {
  'vodka-rdna': { vendor: 'AMD', version: '26.11.2', label: 'Adrenalin' },
};

const DRIVER_URL: Readonly<Record<GpuVendor, string>> = {
  AMD: 'https://www.amd.com/en/support/download/drivers.html',
  NVIDIA: 'https://www.nvidia.com/en-us/drivers/',
  Intel: 'https://www.intel.com/content/www/us/en/download/785597/intel-arc-iris-xe-graphics-windows.html',
  '': 'https://www.catalog.update.microsoft.com/',
};

function cmpVersion(a: string, b: string): number {
  const pa = a.split(/[^0-9]+/).filter(Boolean).map(Number);
  const pb = b.split(/[^0-9]+/).filter(Boolean).map(Number);
  for (let i = 0; i < Math.max(pa.length, pb.length); i++) {
    const d = (pa[i] ?? 0) - (pb[i] ?? 0);
    if (d !== 0) return d;
  }
  return 0;
}

/** NVIDIA: 32.0.15.6094 -> 560.94 */
function nvidiaVersion(driver: string): string {
  const digits = driver.split('.').slice(-2).join('').slice(-5);
  return digits.length === 5 ? `${digits.slice(0, 3)}.${digits.slice(3)}` : driver;
}

const gb = (bytes: number): number => Math.round(bytes / 1024 ** 3);

function fix(id: string, label: string, opts: Partial<Omit<PcFix, 'id' | 'label'>> = {}): PcFix {
  return { id, label, admin: false, restart: false, recommended: true, url: '', ...opts };
}

// ---------- záznam výnimiek Defendera (bez správcu sa zoznam výnimiek nedá prečítať) ----------

function recordPath(): string {
  return path.join(app.getPath('userData'), 'pcsetup.json');
}

async function recordedExclusions(): Promise<string[]> {
  const raw = await readJson(recordPath());
  return isRecord(raw) && Array.isArray(raw['defender']) ? raw['defender'].filter((x): x is string => typeof x === 'string') : [];
}

async function recordExclusions(paths: string[]): Promise<void> {
  const all = [...new Set([...(await recordedExclusions()), ...paths])];
  await fs.mkdir(path.dirname(recordPath()), { recursive: true });
  await fs.writeFile(recordPath(), JSON.stringify({ defender: all }, null, 2), 'utf8');
}

/** Priečinky s cache shaderov: cache buildov + cache shaderov ovládača. */
async function cacheDirs(builds: InstalledBuild[], s: Settings, vendor: GpuVendor): Promise<string[]> {
  const out: string[] = [];
  for (const b of builds) {
    if (b.kind === 'vodka') {
      const v = await vodkaSetup(b, s, vendor).catch(() => null);
      if (v?.cacheDir) out.push(v.cacheDir);
      continue;
    }
    for (const sub of ['cache', 'data']) if (exists(path.join(b.dir, sub))) out.push(path.join(b.dir, sub));
  }
  const local = process.env['LOCALAPPDATA'] ?? '';
  if (local) {
    if (vendor === 'AMD') out.push(path.join(local, 'AMD', 'DxCache'));
    if (vendor === 'NVIDIA') out.push(path.join(local, 'NVIDIA', 'DXCache'));
    out.push(path.join(local, 'D3DSCache'));
  }
  const seen = new Set<string>();
  return out.filter((p) => {
    const k = path.resolve(p).toLowerCase();
    if (seen.has(k)) return false;
    seen.add(k);
    return true;
  });
}

function covered(p: string, excl: readonly string[]): boolean {
  const k = path.resolve(p).toLowerCase();
  return excl.some((e) => {
    const x = path.resolve(e).toLowerCase();
    return k === x || k.startsWith(x.endsWith('\\') ? x : `${x}\\`);
  });
}

async function freeBytes(dir: string): Promise<number | null> {
  try {
    let d = dir;
    while (!exists(d) && path.dirname(d) !== d) d = path.dirname(d);
    const st = await fs.statfs(d);
    return st.bavail * st.bsize;
  } catch {
    return null;
  }
}

interface Collected {
  info: PcInfo;
  defenderPaths: string[];
}

async function collect(s: Settings): Promise<Collected> {
  const [probeOut, sys, builds] = await Promise.all([runPs(PROBE, 60000), systemInfo(), scanBuilds(s)]);
  const p = parseProbe(probeOut.stdout);
  const vendor = sys.gpuVendor;
  const gpu = p.gpus.find((g) => g.name === sys.gpuName) ?? p.gpus[0];
  const adapter = p.adapters.find((a) => a.name === sys.gpuName) ?? p.adapters.find((a) => vendorOf(a.name) === vendor);
  const vramGb = adapter && adapter.mem > 0 ? gb(adapter.mem) : null;
  const ramGb = gb(p.ram);
  const driver = vendor === 'AMD' && adapter?.radeon ? adapter.radeon : vendor === 'NVIDIA' && gpu ? nvidiaVersion(gpu.driver) : (gpu?.driver ?? '');
  const driverLabel = vendor === 'AMD' ? 'Adrenalin' : vendor === 'NVIDIA' ? 'GeForce' : 'Ovládač';
  const checks: PcCheck[] = [];
  const screen = p.gpus.find((g) => g.w > 0) ?? null;

  // grafická karta
  const vramText = vramGb !== null ? ` · ${vramGb} GB VRAM` : '';
  const monText = screen ? ` Monitor: ${screen.w}×${screen.h}${screen.hz > 1 ? ` ${screen.hz} Hz` : ''}.` : '';
  if (!sys.gpuName || vendor === '') {
    checks.push({ id: 'gpu', title: 'Grafická karta', status: 'bad', text: 'Nenašla sa samostatná grafická karta AMD, NVIDIA ani Intel Arc. Porty GTA VI potrebujú kartu s DirectX 12.', fix: null });
  } else {
    const low = vramGb !== null && vramGb < 8;
    checks.push({
      id: 'gpu',
      title: 'Grafická karta',
      status: low ? 'warn' : 'ok',
      text: `${sys.gpuName}${vramText}.${monText}${low ? ' Menej ako 8 GB VRAM – zvoľ nízku kvalitu a Series S, inak hra môže padať.' : ''}`,
      fix: null,
    });
  }

  // ovládač grafiky
  const reqs = builds
    .map((b) => ({ b, r: PORT_DRIVER[b.channel] }))
    .filter((x): x is { b: InstalledBuild; r: { vendor: GpuVendor; version: string; label: string } } => x.r !== undefined && x.r.vendor === vendor);
  const need = reqs.sort((a, b) => cmpVersion(b.r.version, a.r.version))[0];
  const drvFix = fix('driver', 'Stiahnuť ovládač', { url: DRIVER_URL[vendor], recommended: false });
  if (!driver) {
    checks.push({ id: 'driver', title: 'Ovládač grafiky', status: 'info', text: 'Verziu ovládača sa nepodarilo zistiť. Odporúčame najnovší ovládač.', fix: drvFix });
  } else if (need && cmpVersion(driver, need.r.version) < 0) {
    checks.push({
      id: 'driver',
      title: `Ovládač ${driverLabel}`,
      status: 'bad',
      text: `${driverLabel} ${driver} je starší, než vyžaduje ${need.b.name} (${need.r.label} ${need.r.version} a novší). Bez neho sa hra nemusí spustiť.`,
      fix: drvFix,
    });
  } else {
    checks.push({
      id: 'driver',
      title: `Ovládač ${driverLabel}`,
      status: 'ok',
      text: need ? `${driverLabel} ${driver} (spĺňa požiadavku ${need.b.name}: ${need.r.version}+).` : `${driverLabel} ${driver}.`,
      fix: drvFix,
    });
  }

  // porty vs. karta
  if (vendor !== '') {
    const wrong = builds.filter((b) => {
      const v = PORT_VENDORS[b.channel];
      return v !== undefined && !v.includes(vendor);
    });
    const notes: string[] = [];
    if (vendor === 'AMD' && builds.some((b) => b.channel === 'vodka-rdna')) notes.push('vodka-rdna je robený pre AMD Radeon (testovaný na RX 7900 XTX).');
    if (vendor === 'NVIDIA') notes.push('Ak hra padá v ovládači NVIDIA, vypni generovanie snímok (Frame Gen).');
    if (vendor === 'AMD') notes.push('DLSS na AMD nefunguje – používaj FSR alebo XeSS.');
    checks.push({
      id: 'ports',
      title: 'Porty pre tvoju kartu',
      status: wrong.length > 0 ? 'warn' : 'ok',
      text:
        (wrong.length > 0
          ? `Tieto buildy nie sú robené pre ${vendor}: ${wrong.map((b) => b.name).join(', ')}. Môžu padať alebo bežať pomaly.`
          : builds.length > 0
            ? `Všetky nainštalované porty podporujú tvoju kartu (${vendor}).`
            : 'Zatiaľ nemáš nainštalovaný žiadny port.') + (notes.length > 0 ? ` ${notes.join(' ')}` : ''),
      fix: null,
    });
  }

  // RAM
  checks.push({
    id: 'ram',
    title: 'Operačná pamäť',
    status: ramGb >= 16 ? 'ok' : 'warn',
    text: ramGb >= 16 ? `${ramGb} GB RAM.` : `${ramGb} GB RAM – hra potrebuje aspoň 16 GB. Zavri programy na pozadí a nechaj pagefile spravovaný systémom.`,
    fix: null,
  });

  // pagefile
  const sysFreeGb = gb(p.sysFree);
  const paging = p.paging.map((x) => x.trim()).filter((x) => x !== '');
  const pageFix = fix('pagefile', 'Nastaviť automaticky', { admin: true, restart: true });
  const lowDisk = p.sysFree > 0 && sysFreeGb < 20 ? ` Na disku ${p.sysDrive} je len ${sysFreeGb} GB voľného miesta – uvoľni aspoň 20 GB, aby mohol pagefile narásť (inak pády „os error 1455“).` : '';
  if (p.autoPage || paging.some((x) => /^\?:\\/.test(x)) || (paging.length > 0 && paging.every((x) => /\s0\s+0$/.test(x)))) {
    checks.push({ id: 'pagefile', title: 'Pagefile (virtuálna pamäť)', status: lowDisk ? 'warn' : 'ok', text: `Spravovaný systémom – Windows ho zväčší, keď hra potrebuje viac pamäte.${lowDisk}`, fix: null });
  } else if (paging.length === 0) {
    checks.push({ id: 'pagefile', title: 'Pagefile (virtuálna pamäť)', status: 'bad', text: `Pagefile je vypnutý. Hra ho potrebuje, inak padá pri nedostatku pamäte.${lowDisk}`, fix: pageFix });
  } else {
    checks.push({
      id: 'pagefile',
      title: 'Pagefile (virtuálna pamäť)',
      status: 'warn',
      text: `Pagefile má pevnú veľkosť (${paging.join(', ')}). Porty odporúčajú „Spravované systémom“ – menej pádov pri kompilácii shaderov.${lowDisk}`,
      fix: pageFix,
    });
  }

  // voľné miesto pre buildy
  const free = s.buildsDir ? await freeBytes(s.buildsDir) : null;
  if (free !== null) {
    const f = gb(free);
    checks.push({
      id: 'disk',
      title: 'Miesto na disku pre buildy',
      status: f >= 30 ? 'ok' : 'warn',
      text: f >= 30 ? `${f} GB voľných v ${s.buildsDir}.` : `Len ${f} GB voľných v ${s.buildsDir}. Build s cache shaderov má 2 – 6 GB, aktualizácie potrebujú miesto navyše.`,
      fix: null,
    });
  }

  // Defender
  const defenderPaths = await cacheDirs(builds, s, vendor);
  if (!p.defender) {
    checks.push({ id: 'defender', title: 'Výnimky Windows Defendera', status: 'ok', text: 'Ochrana Defendera v reálnom čase je vypnutá (alebo používaš iný antivírus) – výnimky netreba.', fix: null });
  } else {
    const known = [...p.excl, ...(await recordedExclusions())];
    const missing = defenderPaths.filter((d) => !covered(d, known));
    checks.push({
      id: 'defender',
      title: 'Výnimky Windows Defendera pre cache',
      status: missing.length > 0 ? 'warn' : 'ok',
      text:
        missing.length > 0
          ? `Defender kontroluje desaťtisíce súborov cache a spomaľuje prípravu shaderov aj hru. Pridať výnimky pre: ${missing.join(', ')}.`
          : 'Cache shaderov je vo výnimkách Defendera.',
      fix: missing.length > 0 ? fix('defender', 'Pridať výnimky', { admin: true }) : null,
    });
  }

  // herný režim
  checks.push({
    id: 'gamemode',
    title: 'Herný režim Windows',
    status: p.gameMode === 0 ? 'warn' : 'ok',
    text: p.gameMode === 0 ? 'Herný režim je vypnutý. Zapnutý dáva hre prednosť pred aktualizáciami a programami na pozadí.' : 'Zapnutý.',
    fix: p.gameMode === 0 ? fix('gamemode', 'Zapnúť') : null,
  });

  // napájanie
  const guid = (x: string): string => /([0-9a-f]{8}-[0-9a-f-]{27})/i.exec(x)?.[1]?.toLowerCase() ?? '';
  const planName = /\(([^)]+)\)/.exec(p.scheme)?.[1] ?? '';
  const saver = guid(p.saver) !== '' && guid(p.scheme) === guid(p.saver);
  checks.push({
    id: 'power',
    title: 'Plán napájania',
    status: saver ? 'warn' : 'ok',
    text: saver ? `Úsporný režim (${planName}) brzdí procesor aj grafiku. Prepni na Vysoký výkon.` : planName ? `${planName}.` : 'Nastavený.',
    fix: saver ? fix('power', 'Prepnúť na Vysoký výkon') : null,
  });

  // PowerShell 7 pre VIctory Bogdy
  if (builds.some((b) => b.kind === 'victory') && !(await hasPwsh7())) {
    checks.push({
      id: 'pwsh',
      title: 'PowerShell 7',
      status: 'bad',
      text: 'VIctory Bogdy sa spúšťa cez PowerShell 7, ktorý na tomto PC chýba. Nainštaluje sa cez winget (Windows sa môže spýtať na povolenie).',
      fix: fix('pwsh', 'Nainštalovať'),
    });
  }

  return {
    info: {
      gpuName: sys.gpuName,
      gpuVendor: vendor,
      vramGb,
      ramGb,
      driver,
      screenW: screen?.w ?? 0,
      screenH: screen?.h ?? 0,
      screenHz: screen?.hz ?? 0,
      checks,
    },
    defenderPaths,
  };
}

export async function pcCheck(s: Settings): Promise<PcInfo> {
  return (await collect(s)).info;
}

const q = (x: string): string => `'${x.replace(/'/g, "''")}'`;

export async function pcFix(s: Settings, ids: readonly string[]): Promise<ActionResult> {
  const { info, defenderPaths } = await collect(s);
  const wanted = info.checks.filter((c) => c.fix !== null && c.fix.url === '' && ids.includes(c.fix.id));
  if (wanted.length === 0) return { ok: true, message: 'Nie je čo opraviť.' };
  const user: string[] = [];
  const admin: string[] = [];
  const done: string[] = [];
  let defender: string[] = [];
  for (const c of wanted) {
    switch (c.fix?.id) {
      case 'gamemode':
        user.push("New-Item -Path 'HKCU:\\Software\\Microsoft\\GameBar' -Force | Out-Null; Set-ItemProperty -Path 'HKCU:\\Software\\Microsoft\\GameBar' -Name AutoGameModeEnabled -Value 1 -Type DWord");
        break;
      case 'power':
        user.push('powercfg /setactive SCHEME_MIN');
        break;
      case 'pwsh':
        user.push('winget install --id Microsoft.PowerShell -e --silent --accept-source-agreements --accept-package-agreements');
        break;
      case 'pagefile':
        admin.push('$cs = Get-CimInstance Win32_ComputerSystem; Set-CimInstance -InputObject $cs -Property @{ AutomaticManagedPagefile = $true }');
        break;
      case 'defender': {
        defender = defenderPaths;
        for (const d of defender) await fs.mkdir(d, { recursive: true }).catch(() => undefined);
        admin.push(`Add-MpPreference -ExclusionPath @(${defender.map(q).join(', ')})`);
        break;
      }
      default:
        continue;
    }
    done.push(c.title);
  }
  const errors: string[] = [];
  if (user.length > 0) {
    const r = await runPs(`$ErrorActionPreference = 'Stop'\ntry {\n${user.join('\n')}\nexit 0 } catch { exit 1 }`, 600000);
    if (r.code !== 0) errors.push('niektoré opravy bez správcu zlyhali');
  }
  if (admin.length > 0) {
    const inner = Buffer.from(`$ErrorActionPreference = 'Stop'\ntry {\n${admin.join('\n')}\nexit 0 } catch { exit 1 }`, 'utf16le').toString('base64');
    const r = await runPs(
      `try { $p = Start-Process powershell.exe -Verb RunAs -Wait -PassThru -WindowStyle Hidden -ArgumentList '-NoProfile','-ExecutionPolicy','Bypass','-EncodedCommand','${inner}'; exit $p.ExitCode } catch { exit 5 }`,
      300000,
    );
    if (r.code === 5) errors.push('Windows nepovolil zmeny, ktoré potrebujú správcu');
    else if (r.code !== 0) errors.push('zmeny so správcom zlyhali');
    else if (defender.length > 0) await recordExclusions(defender);
  }
  const restart = wanted.some((c) => c.fix?.restart) && !errors.some((e) => e.includes('správc'));
  if (errors.length > 0) return { ok: false, message: `Hotovo len čiastočne: ${errors.join(', ')}.` };
  return { ok: true, message: `Opravené: ${done.join(', ')}.${restart ? ' Reštartuj Windows, aby sa zmena pagefile prejavila.' : ''}` };
}
