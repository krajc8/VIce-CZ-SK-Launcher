import { app } from 'electron';
import { promises as fs } from 'node:fs';
import path from 'node:path';
import type { InstalledBuild, PlaytimeEntry } from '../shared/types';
import { isChannel } from './builds';
import { isRecord, readJson } from './fsutil';
import { gameRunning } from './system';

/** Čas hrania sa ukladá do userData/playtime.json (len lokálne). */
function filePath(): string {
  return path.join(app.getPath('userData'), 'playtime.json');
}

const TICK_MS = 15_000;
/** Ako dlho čakať, kým sa proces hry objaví (larp-amd a VODKA majú najprv vlastné okno s nastaveniami). */
const START_GRACE_MS = 15 * 60_000;

let entries: PlaytimeEntry[] | null = null;
let session: { buildId: string; started: number; lastTick: number; seen: boolean } | null = null;
let timer: NodeJS.Timeout | null = null;
let notify: (list: PlaytimeEntry[]) => void = () => undefined;

function parse(raw: unknown): PlaytimeEntry[] {
  if (!Array.isArray(raw)) return [];
  const out: PlaytimeEntry[] = [];
  for (const v of raw) {
    if (!isRecord(v)) continue;
    const { buildId, name, channel, seconds, lastPlayed } = v;
    if (typeof buildId !== 'string' || typeof name !== 'string' || typeof seconds !== 'number') continue;
    out.push({
      buildId,
      name,
      channel: typeof channel === 'string' && isChannel(channel) ? channel : null,
      seconds: Math.max(0, seconds),
      lastPlayed: typeof lastPlayed === 'string' ? lastPlayed : '',
      running: false,
    });
  }
  return out;
}

async function load(): Promise<PlaytimeEntry[]> {
  if (!entries) entries = parse(await readJson(filePath()));
  return entries;
}

async function save(): Promise<void> {
  const list = await load();
  await fs.mkdir(path.dirname(filePath()), { recursive: true });
  const plain = list.map(({ running: _r, ...rest }) => rest);
  await fs.writeFile(filePath(), JSON.stringify(plain, null, 2), 'utf8');
}

export async function listPlaytime(): Promise<PlaytimeEntry[]> {
  const list = await load();
  return [...list].sort((a, b) => Number(b.running) - Number(a.running) || b.lastPlayed.localeCompare(a.lastPlayed));
}

export function onPlaytimeChange(cb: (list: PlaytimeEntry[]) => void): void {
  notify = cb;
}

async function emit(): Promise<void> {
  notify(await listPlaytime());
}

function stop(): void {
  if (timer) clearInterval(timer);
  timer = null;
  if (entries) for (const e of entries) e.running = false;
  session = null;
}

async function tick(): Promise<void> {
  if (!session) return;
  const list = await load();
  const entry = list.find((e) => e.buildId === session?.buildId);
  const now = Date.now();
  if (!entry) {
    stop();
    return;
  }
  if (await gameRunning()) {
    if (session.seen) entry.seconds += Math.round((now - session.lastTick) / 1000);
    session.seen = true;
    entry.running = true;
    entry.lastPlayed = new Date(now).toISOString();
    session.lastTick = now;
    await save();
    await emit();
    return;
  }
  if (session.seen || now - session.started > START_GRACE_MS) {
    stop();
    await save();
    await emit();
  }
}

/** Začne merať čas hrania spusteného buildu. */
export async function startSession(build: InstalledBuild): Promise<void> {
  const list = await load();
  let entry = list.find((e) => e.buildId === build.id);
  if (!entry) {
    entry = { buildId: build.id, name: build.name, channel: build.channel, seconds: 0, lastPlayed: '', running: false };
    list.push(entry);
  }
  entry.name = build.name;
  entry.channel = build.channel;
  entry.lastPlayed = new Date().toISOString();
  stop();
  const now = Date.now();
  session = { buildId: build.id, started: now, lastTick: now, seen: false };
  timer = setInterval(() => void tick().catch(() => undefined), TICK_MS);
  await save();
  await emit();
}
