import { app } from 'electron';
import { execFile } from 'node:child_process';
import { promises as fs } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import type { ActionResult, InstalledBuild, SaveBackup, SaveFolder, SaveInfo, SavePack, SavePackList } from '../shared/types';
import { errorText, exists, isDir, isRecord, listDirs, readJson } from './fsutil';
import { loadSettings } from './settings';
import { gameRunning } from './system';
import { vodkaDataDir } from './vodka';

const META = 'backup.json';

/** Title ID hry GTA VI – rovnaké vo všetkých portoch (<data>/7952987A/saves). */
const TITLE_ID = '7952987A';

/** Dátový priečinok buildu, v ktorom hra vytvára <titleId>/saves. */
async function dataDir(build: InstalledBuild): Promise<string | null> {
  if (build.kind === 'victory') {
    // VIctory Bogdy ukladá do %LOCALAPPDATA%\VIctoryBogdy\data (spoločné pre všetky verzie)
    const local = process.env['LOCALAPPDATA'];
    return local ? path.join(local, 'VIctoryBogdy', 'data') : null;
  }
  if (build.kind === 'vodka') return vodkaDataDir(build, await loadSettings());
  return path.join(build.dir, 'data');
}

/** Priečinok s uloženiami: <data>/<titleId>/saves (VODKA, victory-bogdy aj LarpCity / larp-amd). */
export async function savesDir(build: InstalledBuild): Promise<string | null> {
  const data = await dataDir(build);
  if (!data) return null;
  const preferred = path.join(data, TITLE_ID, 'saves');
  if (await isDir(preferred)) return preferred;
  for (const title of await listDirs(data)) {
    const s = path.join(title, 'saves');
    if (await isDir(s)) return s;
  }
  return null;
}

/** Kam sa uloženia prenesú: existujúci priečinok, inak ten, ktorý by hra vytvorila. */
async function targetSavesDir(build: InstalledBuild, titleId: string): Promise<string | null> {
  const existing = await savesDir(build);
  if (existing) return existing;
  const data = await dataDir(build);
  return data ? path.join(data, titleId, 'saves') : null;
}

function samePath(a: string, b: string): boolean {
  return path.resolve(a).toLowerCase() === path.resolve(b).toLowerCase();
}

export interface TransferPlan {
  from: string;
  to: string;
  files: number;
  size: number;
  /** Cieľ už má uloženia – pred prenosom sa zálohujú. */
  targetHasSaves: boolean;
}

/** Overí, či sa dajú uloženia preniesť, a vráti plán (alebo chybu). */
export async function planTransfer(source: InstalledBuild, target: InstalledBuild): Promise<TransferPlan | string> {
  if (source.id === target.id) return 'Zdrojový a cieľový build sú rovnaké.';
  const from = await savesDir(source);
  if (!from) return `${source.name} zatiaľ nemá uloženia.`;
  const st = await dirStats(from);
  if (st.files === 0) return `${source.name} nemá žiadne uložené súbory.`;
  const to = await targetSavesDir(target, path.basename(path.dirname(from)));
  if (!to) return `Pre ${target.name} sa nepodarilo zistiť priečinok s uloženiami.`;
  if (samePath(from, to)) return `${source.name} a ${target.name} používajú ten istý priečinok s uloženiami – prenos netreba.`;
  return { from, to, files: st.files, size: st.size, targetHasSaves: (await dirStats(to)).files > 0 };
}

/** Skopíruje uloženia zo zdroja do cieľa. Pôvodné uloženia cieľa sa najprv zálohujú. */
export async function transferSaves(source: InstalledBuild, target: InstalledBuild): Promise<ActionResult> {
  if (await gameRunning()) return { ok: false, message: 'Najprv zavri hru, potom prenášaj uloženia.' };
  const plan = await planTransfer(source, target);
  if (typeof plan === 'string') return { ok: false, message: plan };
  try {
    if (plan.targetHasSaves) await makeBackup(target, plan.to, `automaticky pred prenosom z ${source.name}`);
    // kópia najprv vedľa, až potom výmena – pri chybe ostanú pôvodné uloženia cieľa nedotknuté
    const tmp = `${plan.to}.sk-transfer`;
    await fs.rm(tmp, { recursive: true, force: true });
    await fs.mkdir(path.dirname(plan.to), { recursive: true });
    await fs.cp(plan.from, tmp, { recursive: true });
    await fs.rm(plan.to, { recursive: true, force: true });
    await fs.rename(tmp, plan.to);
    const kept = plan.targetHasSaves ? ` Pôvodné uloženia ${target.name} sú v zálohe.` : '';
    return { ok: true, message: `Uloženia prenesené z ${source.name} do ${target.name} (${plan.files} súborov).${kept}` };
  } catch (e) {
    return { ok: false, message: `Prenos zlyhal: ${errorText(e)}` };
  }
}

async function dirStats(dir: string): Promise<{ files: number; size: number; modified: number }> {
  let files = 0;
  let size = 0;
  let modified = 0;
  const walk = async (d: string): Promise<void> => {
    let entries;
    try {
      entries = await fs.readdir(d, { withFileTypes: true });
    } catch {
      return;
    }
    for (const e of entries) {
      const p = path.join(d, e.name);
      if (e.isDirectory()) await walk(p);
      else if (e.isFile()) {
        const st = await fs.stat(p).catch(() => null);
        if (!st) continue;
        files += 1;
        size += st.size;
        modified = Math.max(modified, st.mtimeMs);
      }
    }
  };
  await walk(dir);
  return { files, size, modified };
}

export async function saveInfo(build: InstalledBuild): Promise<SaveInfo | null> {
  const dir = await savesDir(build);
  if (!dir) return null;
  const st = await dirStats(dir);
  return {
    buildId: build.id,
    savesDir: dir,
    files: st.files,
    size: st.size,
    modified: st.modified > 0 ? new Date(st.modified).toISOString() : '',
  };
}

function safe(s: string): string {
  return s.replace(/[^\w.-]+/g, '_');
}

function backupRoot(build: InstalledBuild): string {
  return path.join(app.getPath('userData'), 'save-backups', `${safe(build.name)}-${build.id}`);
}

export async function listBackups(build: InstalledBuild): Promise<SaveBackup[]> {
  const out: SaveBackup[] = [];
  for (const dir of await listDirs(backupRoot(build))) {
    const meta = await readJson(path.join(dir, META));
    const st = await dirStats(path.join(dir, 'saves'));
    out.push({
      id: path.basename(dir),
      buildName: build.name,
      createdAt: isRecord(meta) && typeof meta['createdAt'] === 'string' ? meta['createdAt'] : '',
      note: isRecord(meta) && typeof meta['note'] === 'string' ? meta['note'] : '',
      files: st.files,
      size: st.size,
      dir,
    });
  }
  return out.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

async function makeBackup(build: InstalledBuild, src: string, note: string): Promise<string> {
  const now = new Date();
  const id = now.toISOString().replace(/[:.]/g, '-');
  const dir = path.join(backupRoot(build), id);
  await fs.mkdir(dir, { recursive: true });
  await fs.cp(src, path.join(dir, 'saves'), { recursive: true });
  await fs.writeFile(path.join(dir, META), JSON.stringify({ createdAt: now.toISOString(), note, source: src }, null, 2), 'utf8');
  return id;
}

export async function backupSaves(build: InstalledBuild): Promise<ActionResult> {
  const src = await savesDir(build);
  if (!src) return { ok: false, message: `${build.name} zatiaľ nemá uloženia (hra ešte neuložila).` };
  try {
    await makeBackup(build, src, 'ručná záloha');
    return { ok: true, message: `Uloženia ${build.name} zálohované.` };
  } catch (e) {
    return { ok: false, message: `Záloha zlyhala: ${errorText(e)}` };
  }
}

const AUTO_NOTE = 'automatická záloha pred aktualizáciou';
/** koľko automatických záloh na build sa nechá (ručné sa nemažú nikdy) */
const AUTO_KEEP = 5;

/**
 * Automatická záloha pred aktualizáciou buildu. Build bez uložení → `{ ok: true, message: '' }`.
 * Necháva len posledných AUTO_KEEP automatických záloh, aby nezaberali miesto.
 */
export async function backupBeforeUpdate(build: InstalledBuild, version: string): Promise<ActionResult> {
  const src = await savesDir(build);
  if (!src || (await dirStats(src)).files === 0) return { ok: true, message: '' };
  try {
    await makeBackup(build, src, `${AUTO_NOTE} na ${version}`);
  } catch (e) {
    return { ok: false, message: `Automatická záloha uložení zlyhala, aktualizácia sa nespustila: ${errorText(e)}` };
  }
  const autos = (await listBackups(build)).filter((b) => b.note.startsWith(AUTO_NOTE));
  for (const old of autos.slice(AUTO_KEEP)) await fs.rm(old.dir, { recursive: true, force: true }).catch(() => undefined);
  return { ok: true, message: ' Uloženia sú zálohované (Uloženia a zálohy).' };
}

function validId(id: string): boolean {
  return /^[\w-]+$/.test(id);
}

export async function restoreBackup(build: InstalledBuild, backupId: string): Promise<ActionResult> {
  if (!validId(backupId)) return { ok: false, message: 'Neplatná záloha.' };
  if (await gameRunning()) return { ok: false, message: 'Najprv zavri hru, potom obnov uloženia.' };
  const from = path.join(backupRoot(build), backupId, 'saves');
  if (!(await isDir(from))) return { ok: false, message: 'Záloha sa nenašla.' };
  const target = await savesDir(build);
  if (!target) return { ok: false, message: 'Build zatiaľ nemá priečinok s uloženiami – spusti hru aspoň raz.' };
  try {
    // súčasný stav sa najprv zálohuje, nič sa nestratí
    await makeBackup(build, target, 'automaticky pred obnovou');
    await fs.rm(target, { recursive: true, force: true });
    await fs.cp(from, target, { recursive: true });
    return { ok: true, message: 'Uloženia obnovené. Predošlý stav je v zálohe „automaticky pred obnovou“.' };
  } catch (e) {
    return { ok: false, message: `Obnova zlyhala: ${errorText(e)}` };
  }
}

export async function deleteBackup(build: InstalledBuild, backupId: string): Promise<ActionResult> {
  if (!validId(backupId)) return { ok: false, message: 'Neplatná záloha.' };
  const dir = path.join(backupRoot(build), backupId);
  if (!exists(dir)) return { ok: false, message: 'Záloha sa nenašla.' };
  await fs.rm(dir, { recursive: true, force: true });
  return { ok: true, message: 'Záloha zmazaná.' };
}

// ---------- priečinky uložení všetkých buildov ----------

/** Všetky priečinky uložení nainštalovaných buildov; buildy so spoločným priečinkom sú v jednom riadku. */
export async function saveFolders(builds: readonly InstalledBuild[]): Promise<SaveFolder[]> {
  const byPath = new Map<string, SaveFolder>();
  for (const b of builds) {
    const dir = await targetSavesDir(b, TITLE_ID);
    if (!dir) continue;
    const key = path.resolve(dir).toLowerCase();
    const known = byPath.get(key);
    if (known) {
      known.buildIds.push(b.id);
      known.buildNames.push(b.name);
      continue;
    }
    const ok = await isDir(dir);
    const st = ok ? await dirStats(dir) : { files: 0, size: 0, modified: 0 };
    byPath.set(key, {
      dir,
      buildIds: [b.id],
      buildNames: [b.name],
      exists: ok,
      files: st.files,
      modified: st.modified > 0 ? new Date(st.modified).toISOString() : '',
    });
  }
  return [...byPath.values()];
}

// ---------- hotové uloženia z GitHubu (zoznam American Launchera) ----------

const PACK_REPO = 'isaac-btw/AmericasLauncher';
const PACK_RAW = `https://raw.githubusercontent.com/${PACK_REPO}/main/saves/`;
const PACK_API = `https://api.github.com/repos/${PACK_REPO}/contents/saves`;
const PACK_MAX_BYTES = 100 * 1024 * 1024;
const UA: Readonly<Record<string, string>> = { 'User-Agent': 'VIce-CZ-SK-Launcher' };

let packCache: SavePack[] = [];

function validPackName(n: string): boolean {
  return /\.zip$/i.test(n) && !/[\\/]|\.\./.test(n) && n.length < 200;
}

async function fetchPackList(): Promise<SavePack[]> {
  // API dá aj veľkosti; pri vyčerpanom limite (60/h bez tokenu) poslúži index.json z raw.githubusercontent.com
  try {
    const res = await fetch(PACK_API, { headers: { ...UA, Accept: 'application/vnd.github+json' } });
    if (res.ok) {
      const data: unknown = await res.json();
      if (Array.isArray(data)) {
        const out: SavePack[] = [];
        for (const e of data) {
          if (!isRecord(e) || e['type'] !== 'file') continue;
          const name = e['name'];
          if (typeof name !== 'string' || !validPackName(name)) continue;
          out.push({ name, size: typeof e['size'] === 'number' ? e['size'] : 0 });
        }
        if (out.length > 0) return out;
      }
    }
  } catch {
    // skúsime index.json
  }
  const res = await fetch(`${PACK_RAW}index.json`, { headers: UA });
  if (!res.ok) throw new Error(`GitHub odpovedal HTTP ${res.status}.`);
  const data: unknown = await res.json();
  if (!Array.isArray(data)) throw new Error('Zoznam uložení má neznámy formát.');
  return data.filter((n): n is string => typeof n === 'string' && validPackName(n)).map((name) => ({ name, size: 0 }));
}

export async function savePacks(refresh: boolean): Promise<SavePackList> {
  const base = { source: 'Americas Launcher (isaac-btw)', sourceUrl: `https://github.com/${PACK_REPO}/tree/main/saves` };
  if (packCache.length > 0 && !refresh) return { ...base, packs: packCache, error: '' };
  try {
    packCache = (await fetchPackList()).sort((a, b) => a.name.localeCompare(b.name, 'sk', { numeric: true }));
    return { ...base, packs: packCache, error: '' };
  } catch (e) {
    const msg = `Zoznam uložení sa nepodarilo načítať: ${errorText(e)}`;
    return { ...base, packs: packCache, error: packCache.length > 0 ? `${msg} Zobrazujem posledný načítaný.` : msg };
  }
}

const SYSTEM_TAR = path.join(process.env['SystemRoot'] ?? 'C:\\Windows', 'System32', 'tar.exe');

function tar(args: string[]): Promise<string> {
  return new Promise((resolve, reject) => {
    execFile(SYSTEM_TAR, args, { windowsHide: true, maxBuffer: 16 * 1024 * 1024 }, (err, out, stderr) => {
      if (err) reject(new Error(`tar: ${stderr.trim() || err.message}`));
      else resolve(out);
    });
  });
}

/** Stiahne ZIP a rozbalí ho do tmp; vráti priečinok saves z neho. Cesty v ZIP-e sa overia pred rozbalením. */
async function fetchPack(name: string, tmp: string): Promise<string> {
  const res = await fetch(PACK_RAW + encodeURIComponent(name), { headers: UA });
  if (!res.ok) throw new Error(`Sťahovanie zlyhalo (HTTP ${res.status}).`);
  const buf = Buffer.from(await res.arrayBuffer());
  if (buf.byteLength > PACK_MAX_BYTES) throw new Error('Súbor je podozrivo veľký, neinštalujem ho.');
  if (buf.subarray(0, 2).toString('latin1') !== 'PK') throw new Error('Stiahnutý súbor nie je ZIP.');
  const zip = path.join(tmp, 'pack.zip');
  await fs.writeFile(zip, buf);
  const entries = (await tar(['-tf', zip])).split(/\r?\n/).filter((l) => l.trim() !== '');
  const bad = entries.find((e) => path.isAbsolute(e) || /^[a-z]:/i.test(e) || e.split(/[\\/]/).includes('..'));
  if (bad !== undefined) throw new Error(`ZIP obsahuje nebezpečnú cestu (${bad}), neinštalujem ho.`);
  const out = path.join(tmp, 'x');
  await fs.mkdir(out);
  await tar(['-xf', zip, '-C', out]);
  // ZIP má vnútri priečinok „saves“; ak by chýbal, berieme koreň
  const inner = path.join(out, 'saves');
  const saves = (await isDir(inner)) ? inner : out;
  if ((await dirStats(saves)).files === 0) throw new Error('ZIP neobsahuje žiadne uložené súbory.');
  return saves;
}

/** Nainštaluje hotové uloženie do vybraných buildov. Súčasné uloženia sa pred výmenou zálohujú (Obnoviť ich vráti). */
export async function installSavePack(name: string, builds: readonly InstalledBuild[], ignoreGame = false): Promise<ActionResult> {
  if (!validPackName(name)) return { ok: false, message: 'Neplatný názov uloženia.' };
  if (builds.length === 0) return { ok: false, message: 'Vyber aspoň jeden build.' };
  if (!ignoreGame && (await gameRunning())) return { ok: false, message: 'Najprv zavri hru, potom inštaluj uloženie.' };
  const label = name.replace(/\.zip$/i, '');
  const tmp = await fs.mkdtemp(path.join(os.tmpdir(), 'vice-save-'));
  try {
    const src = await fetchPack(name, tmp);
    const done: string[] = [];
    const seen = new Set<string>();
    for (const b of builds) {
      const to = await targetSavesDir(b, TITLE_ID);
      if (!to) continue;
      const key = path.resolve(to).toLowerCase();
      if (!seen.has(key)) {
        seen.add(key);
        if ((await dirStats(to)).files > 0) await makeBackup(b, to, `automaticky pred inštaláciou „${label}“`);
        // kópia najprv vedľa, až potom výmena – pri chybe ostanú pôvodné uloženia nedotknuté
        const staging = `${to}.sk-pack`;
        await fs.rm(staging, { recursive: true, force: true });
        await fs.mkdir(path.dirname(to), { recursive: true });
        await fs.cp(src, staging, { recursive: true });
        await fs.rm(to, { recursive: true, force: true });
        await fs.rename(staging, to);
      }
      done.push(b.name);
    }
    if (done.length === 0) return { ok: false, message: 'Pre vybrané buildy sa nepodarilo zistiť priečinok s uloženiami.' };
    return {
      ok: true,
      message: `Uloženie „${label}“ nainštalované do: ${done.join(', ')}. Predošlé uloženia sú v zálohách – tlačidlo Obnoviť ich vráti.`,
    };
  } catch (e) {
    return { ok: false, message: `Inštalácia uloženia zlyhala: ${errorText(e)}` };
  } finally {
    await fs.rm(tmp, { recursive: true, force: true }).catch(() => undefined);
  }
}
