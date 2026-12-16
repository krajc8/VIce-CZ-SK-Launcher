/**
 * Stav cache shaderov buildu – či sú shadery pripravené, rozpracované alebo zastarané po aktualizácii.
 *
 * VODKA a Larp (rovnaký engine): <cache>/pipelines/created-shaders.bin + blobs-…/warm-manifest-v1.bin
 * (manifest vzniká až po dokončenej príprave pipeline). VODKA 1.4.2+ má cache v balíkoch (shaders.data, blobs.data)
 * bez týchto súborov – preto má prednosť záznam launchera o dokončenej príprave (prepmark.ts).
 * VIctory: %LOCALAPPDATA%\VIctoryBogdy\bogdy-cache + logy prípravy; úspešná príprava končí súhrnom
 * `prepared  N/M shaders (…)`.
 */
import { promises as fs } from 'node:fs';
import path from 'node:path';
import type { InstalledBuild, Settings, ShaderStatus } from '../shared/types';
import { exists, readText } from './fsutil';
import { readPrepareMark } from './prepmark';
import { vodkaCacheDir } from './vodka';

async function mtime(p: string): Promise<number | null> {
  try {
    return (await fs.stat(p)).mtimeMs;
  } catch {
    return null;
  }
}

async function entries(dir: string): Promise<string[]> {
  try {
    return await fs.readdir(dir);
  } catch {
    return [];
  }
}

const pad = (n: number): string => String(n).padStart(2, '0');
/** „16. 12. 0:37“ */
function when(ms: number): string {
  const d = new Date(ms);
  return `${d.getDate()}. ${d.getMonth() + 1}. ${d.getHours()}:${pad(d.getMinutes())}`;
}
const num = (s: string): string => Number(s).toLocaleString('sk-SK');

const status = (state: ShaderStatus['state'], label: string, detail: string, at: number | null = null): ShaderStatus => ({ state, label, detail, at });

const STALE = 'Build sa od poslednej prípravy aktualizoval – shadery treba pripraviť znova (inak sa pripravia pri štarte hry).';

/** VODKA / Larp: cache enginu v priečinku `cacheDir`. */
async function engineStatus(cacheDir: string, exe: string, canPrepare: boolean): Promise<ShaderStatus> {
  const pipes = path.join(cacheDir, 'pipelines');
  let manifest: number | null = null;
  for (const name of await entries(pipes)) {
    if (!name.startsWith('blobs')) continue;
    const t = await mtime(path.join(pipes, name, 'warm-manifest-v1.bin'));
    if (t !== null && (manifest === null || t > manifest)) manifest = t;
  }
  const shaders = await mtime(path.join(pipes, 'created-shaders.bin'));
  const exeTime = await mtime(exe);
  const where = `Cache: ${cacheDir}`;

  // záznam launchera o úspešne dokončenej príprave platí pre každé rozloženie cache
  const mark = await readPrepareMark(cacheDir);
  if (mark !== null) {
    if (exeTime !== null && exeTime > mark.at) return status('stale', 'Shadery treba pripraviť znova', `${STALE}\n${where}`, mark.at);
    if (mark.mode === 'fast') {
      return status(
        'partial',
        'Shadery čiastočne',
        `Shadery sú preložené Rýchlou prípravou (${when(mark.at)}), pipeline sa dokompilujú pri štarte hry. Pre plnú prípravu zvoľ Shadery: Plná a stlač Pripraviť shadery.\n${where}`,
        mark.at,
      );
    }
    return status('ready', 'Shadery pripravené', `Príprava dobehla ${when(mark.at)}. Hra sa spustí bez dlhého čakania.\n${where}`, mark.at);
  }

  if (manifest !== null) {
    if (exeTime !== null && exeTime > manifest) return status('stale', 'Shadery treba pripraviť znova', `${STALE}\n${where}`, manifest);
    return status('ready', 'Shadery pripravené', `Shadery aj pipeline sú pripravené (${when(manifest)}). Hra sa spustí bez dlhého čakania.\n${where}`, manifest);
  }
  if (shaders !== null) {
    if (exeTime !== null && exeTime > shaders) return status('stale', 'Shadery treba pripraviť znova', `${STALE}\n${where}`, shaders);
    return status(
      'partial',
      'Shadery čiastočne',
      `Shadery sú preložené (${when(shaders)}), pipeline ešte nie – buď bola zvolená Rýchla príprava, alebo príprava nedobehla. Dokompilujú sa pri štarte hry, alebo stlač Pripraviť shadery (pokračuje tam, kde prestala).\n${where}`,
      shaders,
    );
  }
  if ((await entries(path.join(cacheDir, 'shaders'))).length > 0) {
    return status(
      'partial',
      'Shadery čiastočne',
      `V cache sú shadery, ale dokončená príprava nie je zaznamenaná – nedobehla, alebo ich čiastočne preložila hra. Stlač Pripraviť shadery – hotové sa preskočia a pokračuje tam, kde prestala.\n${where}`,
    );
  }
  const how = canPrepare
    ? 'Prvý štart hry ich bude dlho pripravovať – lepšie je stlačiť Pripraviť shadery vopred.'
    : 'Pripraví ich hra pri prvom spustení (desiatky minút) – nechaj ju dobehnúť.';
  return status('none', 'Shadery nepripravené', `Cache shaderov je prázdna. ${how}\n${where}`);
}

const PREPARED = /^prepared\s+(\d+)\/\d+ shaders \((\d+) cached, (\d+) newly translated/m;
const TIMING = /^timing\s.*?wall_ms=(\d+).*?mode=(\S+)/m;

/** VIctory: logy prípravy v %LOCALAPPDATA%\VIctoryBogdy\amd-preload-v1\logs. */
async function victoryStatus(b: InstalledBuild): Promise<ShaderStatus> {
  const local = process.env['LOCALAPPDATA'] ?? '';
  const home = path.join(local, 'VIctoryBogdy');
  const chosen = ((await readText(path.join(home, 'launcher-cache-dir.txt'))) ?? '').trim();
  const cacheDir = chosen !== '' && path.basename(chosen) === 'bogdy-cache' ? chosen : path.join(home, 'bogdy-cache');
  const logs = path.join(home, 'amd-preload-v1', 'logs');
  const where = `Cache: ${cacheDir}`;
  const exeTime = await mtime(path.join(b.dir, 'victory-amd.exe'));

  // názvy začínajú časom (yyyyMMdd-HHmmss) – zoradené zostupne = od najnovšej
  const files = (await entries(logs)).filter((f) => f.endsWith('-prepare.log.stdout.log')).sort().reverse();
  let newest: number | null = null;
  for (const [i, f] of files.slice(0, 20).entries()) {
    const file = path.join(logs, f);
    const t = await mtime(file);
    if (i === 0) newest = t;
    const text = (await readText(file)) ?? '';
    const m = PREPARED.exec(text);
    if (!m || t === null) continue;
    if (exeTime !== null && exeTime > t) return status('stale', 'Shadery treba pripraviť znova', `${STALE}\n${where}`, t);
    const tm = TIMING.exec(text);
    const took = tm ? ` za ${Math.max(1, Math.round(Number(tm[1]) / 60000))} min, režim ${tm[2]}` : '';
    const later = i > 0 && newest !== null && newest > t ? `\nNeskoršia príprava (${when(newest)}) nedobehla – hotová cache ostala platná.` : '';
    return status(
      'ready',
      'Shadery pripravené',
      `Pripravené ${when(t)}${took}: ${num(m[1] ?? '0')} shaderov a pipeline (${num(m[2] ?? '0')} z cache, ${num(m[3] ?? '0')} nových). Hra sa spustí bez dlhého čakania.${later}\n${where}`,
      t,
    );
  }
  if (newest !== null || exists(path.join(cacheDir, 'pipelines', 'created-shaders.bin'))) {
    return status(
      'partial',
      'Shadery čiastočne',
      `Príprava ešte nikdy nedobehla do konca${newest !== null ? ` (posledná ${when(newest)})` : ''}. Stlač Pripraviť shadery – pokračuje tam, kde prestala.\n${where}`,
    );
  }
  return status('none', 'Shadery nepripravené', `Shadery ešte neboli pripravené. Prvá príprava trvá okolo hodiny – spusti ju vopred tlačidlom Pripraviť shadery.\n${where}`);
}

export async function shaderStatus(b: InstalledBuild, s: Settings): Promise<ShaderStatus> {
  try {
    if (b.kind === 'victory') return await victoryStatus(b);
    if (b.kind === 'vodka') return await engineStatus(await vodkaCacheDir(b, s), path.join(b.dir, 'vodka.exe'), true);
    if (b.kind === 'larp') {
      const exe = [path.join(b.dir, 'bin', 'larp.exe'), path.join(b.dir, 'larp.exe')].find((p) => exists(p)) ?? '';
      return await engineStatus(path.join(b.dir, 'cache'), exe, b.prepareFile !== '');
    }
  } catch {
    // nečitateľná cache = stav nepoznáme
  }
  return status('unknown', '', '');
}
