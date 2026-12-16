import { execFile } from 'node:child_process';
import type { GpuVendor, SystemInfo } from '../shared/types';

function exec(file: string, args: string[]): Promise<string> {
  return new Promise((resolve) => {
    execFile(file, args, { windowsHide: true, timeout: 15000, maxBuffer: 4 * 1024 * 1024 }, (err, stdout) => {
      resolve(err ? '' : stdout);
    });
  });
}

export function vendorOf(name: string): GpuVendor {
  if (/radeon|\bamd\b|ati\b/i.test(name)) return 'AMD';
  if (/nvidia|geforce|rtx|gtx|quadro/i.test(name)) return 'NVIDIA';
  if (/intel|\barc\b/i.test(name)) return 'Intel';
  return '';
}

let cached: SystemInfo | null = null;

/** Grafická karta (prednosť má samostatná karta pred integrovanou). */
export async function systemInfo(): Promise<SystemInfo> {
  if (cached) return cached;
  const out = await exec('powershell.exe', [
    '-NoProfile',
    '-Command',
    '(Get-CimInstance Win32_VideoController | Select-Object -ExpandProperty Name) -join "`n"',
  ]);
  const names = out
    .split(/\r?\n/)
    .map((x) => x.trim())
    .filter((x) => x !== '' && !/basic display|remote|virtual/i.test(x));
  const order: readonly GpuVendor[] = ['NVIDIA', 'AMD', 'Intel'];
  const pick =
    names.find((n) => vendorOf(n) !== '' && vendorOf(n) !== 'Intel' && !/graphics$/i.test(n)) ??
    names.find((n) => order.includes(vendorOf(n))) ??
    names[0] ??
    '';
  cached = { gpuVendor: vendorOf(pick), gpuName: pick };
  return cached;
}

/** Názvy bežiacich procesov (malými písmenami). */
export async function runningProcesses(): Promise<Set<string>> {
  const out = await exec('tasklist.exe', ['/fo', 'csv', '/nh']);
  const set = new Set<string>();
  for (const line of out.split(/\r?\n/)) {
    const m = /^"([^"]+)"/.exec(line);
    if (m?.[1]) set.add(m[1].toLowerCase());
  }
  return set;
}

/** Procesy, podľa ktorých launcher pozná, že hra beží (runtime VODKA / LarpCity / larp-amd). */
const BASE_PROCESSES: readonly string[] = ['vodka.exe', 'larp.exe', 'victory-amd.exe', 'game_scarlett_master.exe'];
const extraProcesses = new Set<string>();

/** Doplní runtime automaticky pridaného portu (napr. revive.exe, kestrel-next.exe). */
export function registerGameProcess(exe: string): void {
  const name = exe.toLowerCase();
  if (/^[\w.-]+\.exe$/.test(name) && !BASE_PROCESSES.includes(name)) extraProcesses.add(name);
}

export function gameProcesses(): string[] {
  return [...BASE_PROCESSES, ...extraProcesses];
}

export async function gameRunning(): Promise<boolean> {
  return (await gameActivity()).game;
}

/** Čo z runtime práve beží: hra, alebo len príprava shaderov (`vodka.exe prepare-shaders`, `victory-amd.exe prepare`). */
export interface GameActivity {
  game: boolean;
  prep: boolean;
}

const PREP_CMD = /\.exe"?\s+prepare(?:-shaders)?(?:\s|$)/i;

export async function gameActivity(): Promise<GameActivity> {
  const procs = await runningProcesses();
  const names = gameProcesses().filter((p) => procs.has(p));
  if (names.length === 0) return { game: false, prep: false };
  // Názvy sú overené regexom v registerGameProcess / BASE_PROCESSES, do filtra sa nedá nič podstrčiť.
  const filter = names.map((n) => `Name='${n}'`).join(' or ');
  const out = await exec('powershell.exe', [
    '-NoProfile',
    '-NonInteractive',
    '-Command',
    `Get-CimInstance Win32_Process -Filter "${filter}" | ForEach-Object { [string]$_.CommandLine }`,
  ]);
  const lines = out
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter((l) => l !== '');
  // Ak sa príkazové riadky nepodarilo zistiť, radšej predpokladaj hru.
  if (lines.length === 0) return { game: true, prep: false };
  const prep = lines.some((l) => PREP_CMD.test(l));
  const game = lines.some((l) => !PREP_CMD.test(l));
  return { game, prep };
}

/** PowerShell 7 (pwsh.exe) v PATH – podmienka PLAY.cmd buildu VIctory Bogdy. */
export async function hasPwsh7(): Promise<boolean> {
  return (await exec('where.exe', ['pwsh.exe'])).trim() !== '';
}

/** Bežiaci proces runtime hry (pre hru spustenú mimo launchera). */
export interface GameProcess {
  pid: number;
  /** čas spustenia procesu (ms od 1970), 0 = neznámy */
  started: number;
  exe: string;
  cmd: string;
  /** len príprava shaderov, nie hra */
  prep: boolean;
}

/** Procesy runtime hry s cestou a príkazom (prázdne pole, ak nebeží žiadny). */
export async function listGameProcesses(): Promise<GameProcess[]> {
  const procs = await runningProcesses();
  const names = gameProcesses().filter((p) => procs.has(p));
  if (names.length === 0) return [];
  const filter = names.map((n) => `Name='${n}'`).join(' or ');
  const out = await exec('powershell.exe', [
    '-NoProfile',
    '-NonInteractive',
    '-Command',
    `Get-CimInstance Win32_Process -Filter "${filter}" | ForEach-Object { $t = 0; if ($_.CreationDate) { $t = ([DateTimeOffset]$_.CreationDate).ToUnixTimeMilliseconds() }; '{0}|{1}|{2}|{3}' -f $_.ProcessId, $t, [string]$_.ExecutablePath, ([string]$_.CommandLine -replace '[\r\n]', ' ') }`,
  ]);
  const list: GameProcess[] = [];
  for (const line of out.split(/\r?\n/)) {
    const m = /^(\d+)\|(\d+)\|([^|]*)\|(.*)$/.exec(line.trim());
    if (!m?.[1] || m[2] === undefined || m[3] === undefined || m[4] === undefined) continue;
    list.push({ pid: Number(m[1]), started: Number(m[2]), exe: m[3], cmd: m[4], prep: PREP_CMD.test(m[4]) });
  }
  return list;
}
