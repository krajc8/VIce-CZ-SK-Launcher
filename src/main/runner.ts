import { type ChildProcess, execFile, spawn } from 'node:child_process';
import path from 'node:path';
import fs from 'node:fs';
import type { ActionResult, RunEvent, RunState, RunTask } from '../shared/types';
import { gameProcesses } from './system';

/** Koľko riadkov výstupu sa drží pre jeden build. */
const MAX_LINES = 1500;

interface Run {
  child: ChildProcess | null;
  running: boolean;
  task: RunTask;
  startedAt: string;
  log: string[];
  /** zvyšok neukončeného riadku zo stdout / stderr */
  partial: { out: string; err: string };
  /** sledované logy, do ktorých port presmeroval výstup (napr. VIctory PREPARAR.cmd) */
  tails?: LogTail[];
  /** kedy sa riadok priebehu naposledy zapísal aj do konzoly */
  progressAt?: number;
}

const VODKA_PROGRESS = /^PROGRESS (\d+)\/(\d+)$/;

/** Sledovanie súboru logu, do ktorého skript portu presmeroval výstup nástroja (konzola by inak ostala prázdna). */
interface LogTail {
  file: string;
  /** 'all' = všetky riadky, 'warn' = len varovania a chyby (podrobný log enginu) */
  mode: 'all' | 'warn';
  pos: number;
  rest: string;
  lastKey: string;
  lastPushAt: number;
  timer: NodeJS.Timeout | null;
}

/** Ako často sa opakujúci riadok priebehu zapíše aj do konzoly (inak ide len do spodnej lišty). */
const PROGRESS_LINE_MS = 20000;

/** Riadok priebehu VIctory (`containers scanning for shaders (files scanned: N, unique shaders: N, processed: N)`) po slovensky. */
function prettyProgress(line: string): string {
  const m = /scanning for shaders \(files scanned: (\d+), unique shaders: (\d+), processed: (\d+)\)/.exec(line);
  if (!m) return line.replace(/\s+/g, ' ').trim();
  const n = (s: string | undefined): string => Number(s ?? 0).toLocaleString('sk-SK');
  return `súbory hry: ${n(m[1])} · nájdené shadery: ${n(m[2])} · pripravené: ${n(m[3])}`;
}

function tailLines(buildId: string, run: Run, t: LogTail, lines: string[]): void {
  for (const raw of lines) {
    const line = raw.replace(/\r/g, '').replace(/\x1b\[[0-9;?]*[A-Za-z]/g, '');
    if (line.trim() === '') continue;
    if (t.mode === 'warn') {
      if (/\s(WARN|ERROR)\s/.test(line)) push(buildId, run, line.replace(/^\d{4}-\d\d-\d\dT[\d:.]+Z\s+/, ''));
      continue;
    }
    // rovnaký riadok len s inými číslami = ukazovateľ priebehu
    const key = line.replace(/\d+/g, '#');
    const now = Date.now();
    if (key === t.lastKey) {
      emit({ buildId, line: null, running: run.running, task: run.task, progress: prettyProgress(line) });
      if (now - t.lastPushAt < PROGRESS_LINE_MS) continue;
    }
    t.lastKey = key;
    t.lastPushAt = now;
    push(buildId, run, line);
  }
}

async function readTail(buildId: string, run: Run, t: LogTail): Promise<void> {
  let fh: fs.promises.FileHandle | null = null;
  try {
    fh = await fs.promises.open(t.file, 'r');
    const { size } = await fh.stat();
    if (size < t.pos) t.pos = 0;
    if (size === t.pos) return;
    const buf = Buffer.alloc(Math.min(size - t.pos, 4 * 1024 * 1024));
    const { bytesRead } = await fh.read(buf, 0, buf.length, t.pos);
    t.pos += bytesRead;
    const lines = (t.rest + buf.subarray(0, bytesRead).toString('utf8')).split('\n');
    t.rest = lines.pop() ?? '';
    tailLines(buildId, run, t, lines);
  } catch {
    // súbor ešte nevznikol alebo je práve zamknutý – skúsi sa znova
  } finally {
    await fh?.close().catch(() => undefined);
  }
}

function startTail(buildId: string, run: Run, file: string, mode: LogTail['mode']): void {
  run.tails ??= [];
  if (run.tails.some((x) => x.file === file)) return;
  const t: LogTail = { file, mode, pos: 0, rest: '', lastKey: '', lastPushAt: 0, timer: null };
  run.tails.push(t);
  let busy = false;
  t.timer = setInterval(() => {
    if (busy) return;
    busy = true;
    void readTail(buildId, run, t).finally(() => {
      busy = false;
    });
  }, 1000);
}

/** Po skončení procesu dočíta zvyšok sledovaných logov a sledovanie ukončí. */
async function stopTails(buildId: string, run: Run): Promise<void> {
  const tails = run.tails ?? [];
  run.tails = [];
  for (const t of tails) {
    if (t.timer) clearInterval(t.timer);
    await readTail(buildId, run, t);
    if (t.rest.trim() !== '') tailLines(buildId, run, t, [t.rest]);
  }
}

/** Skript ohlásil log, do ktorého presmeroval výstup (`… (log: C:\…\x-prepare.log)`) – začne sa sledovať. */
function watchLogMention(buildId: string, run: Run, line: string): void {
  const m = /\(log: ([A-Za-z]:\\[^()]+?\.log)\)\s*$/.exec(line);
  if (!m?.[1]) return;
  startTail(buildId, run, `${m[1]}.stdout.log`, 'all');
  startTail(buildId, run, m[1], 'warn');
}

const runs = new Map<string, Run>();
let emit: (e: RunEvent) => void = () => undefined;
let onExit: (buildId: string, startedAt: string, task: RunTask) => Promise<string | null> = async () => null;

export function onRunEvent(cb: (e: RunEvent) => void): void {
  emit = cb;
}

/** Spätné volanie pri skončení procesu; vrátený text sa pridá do konzoly (napr. čas hrania). */
export function onRunExit(cb: (buildId: string, startedAt: string, task: RunTask) => Promise<string | null>): void {
  onExit = cb;
}

function push(buildId: string, run: Run, line: string): void {
  run.log.push(line);
  if (run.log.length > MAX_LINES) run.log.splice(0, run.log.length - MAX_LINES);
  emit({ buildId, line, running: run.running, task: run.task });
}

function feed(buildId: string, run: Run, key: 'out' | 'err', chunk: Buffer): void {
  // ESC sekvencie farieb z konzoly nechceme zobrazovať
  const text = (run.partial[key] + chunk.toString('utf8')).replace(/\x1b\[[0-9;?]*[A-Za-z]/g, '');
  const lines = text.split('\n');
  const rest = lines.pop() ?? '';
  // riadok prepisovaný cez \r (ukazovateľ priebehu): platí jeho posledná neprázdna podoba
  const lastPart = (l: string): string => l.split('\r').filter((x) => x.trim() !== '').pop() ?? '';
  for (const l of lines) {
    const line = lastPart(l);
    // `vodka.exe prepare-shaders` píše priebeh ako samostatné riadky `PROGRESS 512/25985`
    const pm = VODKA_PROGRESS.exec(line.trim());
    if (pm) {
      const done = Number(pm[1]);
      const total = Number(pm[2]);
      const pct = total > 0 ? Math.floor((done / total) * 100) : 0;
      const text = `pripravené shadery: ${done.toLocaleString('sk-SK')} / ${total.toLocaleString('sk-SK')} (${pct} %)`;
      emit({ buildId, line: null, running: run.running, task: run.task, progress: text });
      const now = Date.now();
      if (done < total && now - (run.progressAt ?? 0) < PROGRESS_LINE_MS) continue;
      run.progressAt = now;
      push(buildId, run, text);
      continue;
    }
    push(buildId, run, line);
    watchLogMention(buildId, run, line);
  }
  const parts = rest.split('\r');
  run.partial[key] = parts.pop() ?? '';
  const progress = parts.filter((x) => x.trim() !== '').pop();
  if (progress !== undefined) emit({ buildId, line: null, running: run.running, task: run.task, progress: progress.trim() });
  if (PAUSE_PROMPT.test(run.partial[key])) answerPause(buildId, run, key);
}

/**
 * Výzva príkazu `pause` (EN/SK/CZ Windows). Skripty portov (napr. START_PACKAGE.cmd od VIctory)
 * ju volajú na konci prípravy shaderov alebo po chybe – v launcheri nie je okno, kde by sa dal stlačiť
 * kláves, takže beh by navždy ostal „bežiaci“. Výzva nemá koniec riadku, preto sa kontroluje rozpísaný riadok.
 */
const PAUSE_PROMPT = /press any key to continue|stlačením ľubovoľného klávesu|stisknutím libovolné klávesy/i;

function answerPause(buildId: string, run: Run, key: 'out' | 'err'): void {
  run.partial[key] = '';
  const stdin = run.child?.stdin;
  if (!stdin || stdin.destroyed) return;
  stdin.write('\r\n');
  push(buildId, run, '(skript čakal na stlačenie klávesu – launcher pokračuje automaticky)');
}

function flush(buildId: string, run: Run): void {
  for (const key of ['out', 'err'] as const) {
    if (run.partial[key]) push(buildId, run, run.partial[key]);
    run.partial[key] = '';
  }
}

export function isRunning(buildId: string): boolean {
  return runs.get(buildId)?.running === true;
}

export function anyRunning(): boolean {
  return [...runs.values()].some((r) => r.running);
}

export function runStates(): RunState[] {
  return [...runs.entries()].map(([buildId, r]) => ({ buildId, running: r.running, task: r.task, startedAt: r.startedAt, log: [...r.log] }));
}

/** Jeden krok spustenia (napr. stiahnutie runtime, potom hra). */
export interface RunStep {
  file: string;
  args: string[];
  cwd: string;
  /** úplné prostredie procesu (bez neho sa dedí prostredie launchera) */
  env?: NodeJS.ProcessEnv;
  /** skryť konzolové okno procesu (okno hry sa otvorí aj tak) */
  hide: boolean;
  /** pri chybe kroku pokračovať ďalším krokom */
  continueOnError?: boolean;
  /** text do konzoly pred krokom */
  label?: string;
  /** po úspešnom skončení kroku (kód 0, nezastavený) – napr. značka dokončenej prípravy shaderov */
  onSuccess?: () => Promise<void>;
}

function spawnStep(step: RunStep): ChildProcess {
  const isCmd = /\.(cmd|bat)$/i.test(step.file);
  if (isCmd) {
    return spawn('cmd.exe', ['/d', '/s', '/c', `"chcp 65001>nul & "${step.file}""`], {
      cwd: step.cwd,
      env: step.env,
      windowsHide: true,
      windowsVerbatimArguments: true,
      stdio: ['pipe', 'pipe', 'pipe'],
    });
  }
  return spawn(step.file, step.args, { cwd: step.cwd, env: step.env, windowsHide: step.hide, stdio: ['pipe', 'pipe', 'pipe'] });
}

/**
 * Spustí súbor buildu (.cmd cez cmd.exe v UTF-8, .exe priamo) so zachyteným výstupom.
 * Okná hry a vlastné launchery portov sa otvárajú normálne, skrytá je len konzola.
 */
export function startRun(buildId: string, file: string, cwd: string, task: RunTask = 'play'): ActionResult {
  return startSteps(buildId, [{ file, args: [], cwd, hide: false }], task);
}

/** Spustí kroky po sebe v jednej konzole buildu; ďalší krok začne, keď predchádzajúci skončí. */
export function startSteps(buildId: string, steps: RunStep[], task: RunTask = 'play'): ActionResult {
  if (isRunning(buildId)) return { ok: false, message: 'Tento build už beží.' };
  const first = steps[0];
  if (!first) return { ok: false, message: 'Nie je čo spustiť.' };
  const prev = runs.get(buildId);
  const run: Run = {
    child: null,
    running: true,
    task,
    startedAt: new Date().toISOString(),
    log: prev ? [...prev.log, ''] : [],
    partial: { out: '', err: '' },
  };
  runs.set(buildId, run);
  let stopped = false;
  let finished = false;
  const finish = (msg: string): void => {
    if (finished) return;
    finished = true;
    flush(buildId, run);
    void stopTails(buildId, run)
      .catch(() => undefined)
      .then(() => {
        run.running = false;
        run.child = null;
        push(buildId, run, msg);
        return onExit(buildId, run.startedAt, run.task);
      })
      .then((extra) => {
        if (extra) push(buildId, run, extra);
      })
      .catch(() => undefined);
  };
  const runStep = (i: number): void => {
    const step = steps[i];
    if (!step) return;
    const last = i === steps.length - 1;
    const name = path.basename(step.file);
    if (step.label) push(buildId, run, step.label);
    push(buildId, run, `> ${name}${step.args.length ? ` ${step.args.join(' ')}` : ''}`);
    // vodka pred prvým `PROGRESS` číta súbory hry (pri studenom disku aj minútu) – nech lišta nie je prázdna
    if (step.args[0] === 'prepare-shaders') {
      emit({ buildId, line: null, running: run.running, task: run.task, progress: 'hľadám shadery v súboroch hry…' });
    }
    let child: ChildProcess;
    try {
      child = spawnStep(step);
    } catch (e) {
      finish(`Spustenie zlyhalo: ${e instanceof Error ? e.message : String(e)}`);
      return;
    }
    run.child = child;
    child.stdout?.on('data', (c: Buffer) => feed(buildId, run, 'out', c));
    child.stderr?.on('data', (c: Buffer) => feed(buildId, run, 'err', c));
    child.stdin?.on('error', () => undefined);
    let done = false;
    const end = (code: number | null, error: string | null): void => {
      if (done) return;
      done = true;
      flush(buildId, run);
      const failed = error !== null || (code !== null && code !== 0);
      const proceed = (): void => {
        if (!last && !stopped && (!failed || step.continueOnError)) {
          if (failed) push(buildId, run, `${name} skončil s chybou${error ? `: ${error}` : ` (kód ${code})`} – pokračujem.`);
          runStep(i + 1);
          return;
        }
        if (error !== null) finish(`Spustenie zlyhalo: ${error}`);
        else finish(`${name} skončil${code !== null ? ` s kódom ${code}` : ''}.`);
      };
      // záznam o úspechu sa zapíše skôr, než launcher po skončení obnoví stav (napr. shaderov)
      if (!failed && code === 0 && !stopped && step.onSuccess) {
        step
          .onSuccess()
          .catch((e: unknown) => push(buildId, run, `Záznam o dokončení sa nepodarilo uložiť: ${e instanceof Error ? e.message : String(e)}`))
          .finally(proceed);
      } else proceed();
    };
    child.on('error', (e) => end(null, e.message));
    child.on('exit', (code) => {
      if (run.child === child && stopRequested.has(buildId)) stopped = true;
      end(code, null);
    });
  };
  stopRequested.delete(buildId);
  runStep(0);
  return { ok: true, message: `Spúšťam ${path.basename(steps[steps.length - 1]?.file ?? first.file)}…` };
}

/** Buildy, pri ktorých používateľ stlačil Zastaviť (ďalšie kroky sa nespustia). */
const stopRequested = new Set<string>();

export function sendInput(buildId: string, text: string): ActionResult {
  const run = runs.get(buildId);
  const stdin = run?.child?.stdin;
  if (!run?.running || !stdin || stdin.destroyed) return { ok: false, message: 'Build nebeží – vstup sa nedá poslať.' };
  stdin.write(`${text}\r\n`);
  push(buildId, run, `» ${text}`);
  return { ok: true, message: 'Odoslané.' };
}

function taskkill(args: string[]): Promise<void> {
  return new Promise((resolve) => {
    execFile('taskkill.exe', args, { windowsHide: true, timeout: 15000 }, () => resolve());
  });
}

/** Ukončí len strom procesov spustený launcherom. */
export async function stopRunOnly(buildId: string): Promise<ActionResult> {
  const run = runs.get(buildId);
  const pid = run?.child?.pid;
  if (run?.running) stopRequested.add(buildId);
  if (run?.running && pid !== undefined) {
    push(buildId, run, 'Zastavujem z launchera…');
    await taskkill(['/PID', String(pid), '/T', '/F']);
  }
  return { ok: true, message: 'Zastavené.' };
}

/** Ukončí strom procesov buildu aj bežiacu hru (larp.exe / vodka.exe / game_scarlett_master.exe môžu bežať mimo stromu). */
export async function stopRun(buildId: string): Promise<ActionResult> {
  await stopRunOnly(buildId);
  for (const exe of gameProcesses()) await taskkill(['/IM', exe, '/T', '/F']);
  return { ok: true, message: 'Hra zastavená.' };
}

/** PID hier spustených mimo launchera, ktoré launcher sleduje. */
const attached = new Set<number>();

export function isAttached(pid: number): boolean {
  return attached.has(pid);
}

function alive(pid: number): boolean {
  try {
    process.kill(pid, 0);
    return true;
  } catch (e) {
    // EPERM = proces existuje, len k nemu nie je prístup
    return e instanceof Error && 'code' in e && e.code === 'EPERM';
  }
}

/**
 * Hra beží, ale launcher ju nespustil (spustená pred jeho otvorením alebo mimo neho).
 * Build sa zobrazí ako bežiaci a po skončení procesu sa beh normálne ukončí.
 * Zastaviť funguje cez stopRun (ukončí runtime podľa názvu procesu).
 */
export function attachExternal(buildId: string, pid: number, exe: string, started: number): boolean {
  if (isRunning(buildId) || attached.has(pid)) return false;
  attached.add(pid);
  const prev = runs.get(buildId);
  const run: Run = {
    child: null,
    running: true,
    task: 'play',
    startedAt: new Date(started > 0 ? started : Date.now()).toISOString(),
    log: prev ? [...prev.log, ''] : [],
    partial: { out: '', err: '' },
  };
  runs.set(buildId, run);
  push(buildId, run, `Hra už beží (${path.basename(exe) || 'runtime'}, PID ${pid}) – spustená mimo launchera alebo pred jeho otvorením.`);
  push(buildId, run, 'Výstup hry sa sem nezapisuje. Zastaviť ju ukončí.');
  const timer = setInterval(() => {
    if (alive(pid)) return;
    clearInterval(timer);
    attached.delete(pid);
    run.running = false;
    push(buildId, run, 'Hra skončila.');
    void onExit(buildId, run.startedAt, run.task)
      .then((extra) => {
        if (extra) push(buildId, run, extra);
      })
      .catch(() => undefined);
  }, 2000);
  return true;
}
