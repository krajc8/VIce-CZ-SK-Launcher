import { execFile } from 'node:child_process';
import { createHash } from 'node:crypto';
import { createWriteStream, promises as fs } from 'node:fs';
import path from 'node:path';
import type { ActionResult, InstalledBuild, Progress, ReleaseAsset, RemoteRelease, Settings } from '../shared/types';
import { buildId, channelFamily, readMarker, scanBuilds, writeMarker } from './builds';
import { czechState, installCzech } from './czech';
import { gameActivity, hasPwsh7 } from './system';
import { errorText, exists, isDir, isRecord, listDirs, readText } from './fsutil';
import { expectedSha256 } from './releases';
import { backupBeforeUpdate } from './saves';

const VICTORY_FOLDER_FILE = 'game-folder.txt';

export type ProgressSink = (p: Progress) => void;

const SYSTEM_TAR = path.join(process.env['SystemRoot'] ?? 'C:\\Windows', 'System32', 'tar.exe');

function run(file: string, args: string[], cwd?: string): Promise<void> {
  return new Promise((resolve, reject) => {
    execFile(file, args, { windowsHide: true, maxBuffer: 16 * 1024 * 1024, ...(cwd ? { cwd } : {}) }, (err, _out, stderr) => {
      if (err) reject(new Error(`${path.basename(file)}: ${stderr.trim() || err.message}`));
      else resolve();
    });
  });
}

async function download(asset: ReleaseAsset, dest: string, taskId: string, sink: ProgressSink): Promise<string> {
  const res = await fetch(asset.url, { headers: { 'User-Agent': 'VIce-CZ-SK-Launcher' } });
  if (!res.ok || !res.body) throw new Error(`Sťahovanie zlyhalo (HTTP ${res.status}).`);
  const total = Number(res.headers.get('content-length')) || asset.size;
  const hash = createHash('sha256');
  const out = createWriteStream(dest);
  const reader = res.body.getReader();
  let received = 0;
  let lastReport = 0;
  try {
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      hash.update(value);
      received += value.byteLength;
      if (!out.write(value)) await new Promise<void>((r) => out.once('drain', () => r()));
      if (Date.now() - lastReport > 150) {
        lastReport = Date.now();
        sink({ taskId, phase: 'download', received, total, message: `Sťahujem ${asset.name}` });
      }
    }
  } finally {
    await new Promise<void>((r) => out.end(() => r()));
  }
  sink({ taskId, phase: 'download', received, total, message: `Stiahnuté ${asset.name}` });
  return hash.digest('hex');
}

/** Stiahne, overí SHA-256 a rozbalí balík do dočasného priečinka. Vráti koreň obsahu balíka. */
async function fetchAndExtract(
  rel: RemoteRelease,
  asset: ReleaseAsset,
  workRoot: string,
  taskId: string,
  sink: ProgressSink,
): Promise<{ root: string; tmp: string }> {
  const tmp = path.join(workRoot, `.sk-tmp-${Date.now()}`);
  await fs.mkdir(tmp, { recursive: true });
  const zip = path.join(tmp, asset.name);
  const got = await download(asset, zip, taskId, sink);
  sink({ taskId, phase: 'verify', received: 0, total: 0, message: 'Overujem kontrolný súčet SHA-256…' });
  const want = await expectedSha256(rel, asset);
  if (!want) throw new Error('Vydanie nemá kontrolný súčet SHA-256, z bezpečnosti ho neinštalujem.');
  if (want !== got) throw new Error('Kontrolný súčet nesedí – súbor je poškodený alebo podvrhnutý.');
  sink({ taskId, phase: 'extract', received: 0, total: 0, message: 'Rozbaľujem…' });
  const out = path.join(tmp, 'x');
  await fs.mkdir(out);
  await run(SYSTEM_TAR, ['-xf', zip, '-C', out]);
  await fs.rm(zip, { force: true });
  return { root: await packageRoot(out), tmp };
}

/** Súbory vedľa obalového priečinka, ktoré sú len návodom k balíku (napr. INSTALL-UPDATE.txt v UPDATE zipe LarpCity). */
const DOC_FILE = /\.(txt|md|html?|pdf)$/i;

/**
 * Koreň obsahu balíka. Balíky LarpCity majú všetko v priečinku „Larp“ – FULL zip len ten priečinok,
 * UPDATE zip ešte aj INSTALL-UPDATE.txt vedľa neho. Obal sa zloží, keď je jediným priečinkom
 * a vedľa neho sú nanajvýš návody (priečinok `bin` obalom nie je nikdy).
 */
export async function packageRoot(out: string): Promise<string> {
  const entries = await fs.readdir(out, { withFileTypes: true });
  const dirs = entries.filter((e) => e.isDirectory());
  const only = dirs.length === 1 ? dirs[0] : undefined;
  if (!only || only.name.toLowerCase() === 'bin') return out;
  const rest = entries.filter((e) => e !== only);
  return rest.every((e) => e.isFile() && DOC_FILE.test(e.name)) ? path.join(out, only.name) : out;
}

/** Náhradné shadery LarpCity: UPDATE návod káže starý priečinok pred rozbalením zmazať (vyradené shadery by ostali). */
const SHADER_REPLACE = path.join('bin', 'shader-replace');

/**
 * Oprava inštalácií pokazených launcherom do 1.0.4: UPDATE zip LarpCity sa rozbalil do vnoreného
 * priečinka `<build>\Larp` namiesto koreňa buildu (runtime ostal starý, verzia v značke už nová).
 * Obsah vnoreného priečinka sa presunie do koreňa ako pri správnej aktualizácii.
 */
export async function repairNestedUpdate(build: InstalledBuild): Promise<boolean> {
  if (build.kind !== 'larp') return false;
  const nested = path.join(build.dir, 'Larp');
  if (!exists(path.join(nested, 'bin')) || !exists(path.join(nested, 'BUILD.txt')) || !exists(path.join(build.dir, 'bin'))) return false;
  if (exists(path.join(nested, SHADER_REPLACE))) await fs.rm(path.join(build.dir, SHADER_REPLACE), { recursive: true, force: true });
  await fs.cp(nested, build.dir, { recursive: true, force: true });
  await fs.rm(nested, { recursive: true, force: true });
  return true;
}

/** Pri štarte launchera opraví vnorené aktualizácie (len keď hra ani príprava shaderov nebeží). */
export async function repairNestedUpdates(s: Settings): Promise<string[]> {
  if (await busyMessage()) return [];
  const fixed: string[] = [];
  for (const b of await scanBuilds(s)) {
    try {
      if (await repairNestedUpdate(b)) fixed.push(b.name);
    } catch {
      // ďalší pokus pri ďalšom štarte launchera
    }
  }
  return fixed;
}

async function uniqueDir(base: string): Promise<string> {
  let dir = base;
  for (let i = 2; exists(dir); i++) dir = `${base}-${i}`;
  return dir;
}

function safeName(s: string): string {
  return s.replace(/[^\w.-]+/g, '_');
}

async function newestOther(s: Settings, rel: RemoteRelease, exclude: string): Promise<InstalledBuild | null> {
  const fam = channelFamily(rel.channel);
  const all = (await scanBuilds(s)).filter((b) => channelFamily(b.channel) === fam && path.resolve(b.dir) !== path.resolve(exclude));
  if (all.length === 0) return null;
  const withTime = await Promise.all(
    all.map(async (b) => ({ b, t: (await fs.stat(b.dir).catch(() => null))?.mtimeMs ?? 0 })),
  );
  withTime.sort((x, y) => y.t - x.t);
  return withTime[0]?.b ?? null;
}

/** VODKA: prenosný režim + prevzatie nastavení staršej inštalácie (uloženia a cache ostanú tam, kde boli). */
async function setupVodka(dir: string, prev: InstalledBuild | null): Promise<string> {
  await fs.writeFile(path.join(dir, 'vodka-portable.txt'), '');
  if (!prev) return 'Pri prvom spustení nastav v launcheri VODKA priečinok hry.';
  const cfgPath = path.join(prev.dir, 'launcher-config.json');
  const raw = await readText(cfgPath);
  if (raw === null) return '';
  let cfg: unknown;
  try {
    cfg = JSON.parse(raw) as unknown;
  } catch {
    return '';
  }
  if (!isRecord(cfg)) return '';
  const paths = cfg['paths'];
  if (isRecord(paths)) paths['larpExe'] = path.join(dir, 'vodka.exe');
  await fs.writeFile(path.join(dir, 'launcher-config.json'), JSON.stringify(cfg, null, 2), 'utf8');
  const win = path.join(prev.dir, 'launcher-window.json');
  if (exists(win)) await fs.copyFile(win, path.join(dir, 'launcher-window.json'));
  return `Nastavenia prevzaté z ${prev.name}.`;
}

/** LarpCity: game-dir.txt, prípadne prenos uložení a nastavení ich vlastným skriptom (kópia, starý build ostane). */
async function setupLarp(dir: string, s: Settings, prev: InstalledBuild | null): Promise<string> {
  if (s.gameDir) await fs.writeFile(path.join(dir, 'game-dir.txt'), `\uFEFF${s.gameDir}`, 'utf8');
  const script = path.join(dir, 'bin', 'update-from-old-folder.ps1');
  if (!prev || !exists(script)) return s.gameDir ? '' : 'Spusti configure.cmd a vyber priečinok hry.';
  try {
    await run('powershell.exe', ['-NoProfile', '-ExecutionPolicy', 'Bypass', '-File', script, '-From', prev.dir, '-Mode', 'Copy', '-Yes'], dir);
    return `Uloženia, nastavenia a cache skopírované z ${prev.name}.`;
  } catch (e) {
    return `Prenos z ${prev.name} sa nepodaril (${errorText(e)}).`;
  }
}

/** Súbory a priečinky larp-amd s uloženiami a nastaveniami (podľa ich README / launcher2.ps1). */
const LARP_AMD_USER = ['data', 'cache', 'game-dir.txt', 'options.ini', 'launcher.ini', 'controls.ini', 'bindings.ini'];

/** larp-amd (iceboerg00): game-dir.txt a kópia uložení, nastavení a cache zo staršieho priečinka. */
async function setupLarpAmdIce(dir: string, s: Settings, prev: InstalledBuild | null): Promise<string> {
  const copied: string[] = [];
  if (prev) {
    for (const name of LARP_AMD_USER) {
      const from = path.join(prev.dir, name);
      if (!exists(from)) continue;
      try {
        await fs.cp(from, path.join(dir, name), { recursive: true, force: true });
        copied.push(name);
      } catch (e) {
        return `Prenos z ${prev.name} sa nepodaril (${errorText(e)}).`;
      }
    }
  }
  if (!copied.includes('game-dir.txt') && s.gameDir) await fs.writeFile(path.join(dir, 'game-dir.txt'), s.gameDir, 'utf8');
  if (copied.length > 0 && prev) return `Uloženia a nastavenia skopírované z ${prev.name}.`;
  return s.gameDir
    ? 'V launcheri larp-amd stlač „Use the recommended settings for this PC“. Prvé spustenie zostaví shadery (10–30 min).'
    : 'V launcheri larp-amd vyber priečinok hry (Browse...).';
}

/** VIctory Bogdy: priečinok hry pre PLAY.cmd (game-folder.txt – jeden riadok bez konca riadku a bez BOM). */
async function setupVictory(dir: string, s: Settings, prev: InstalledBuild | null): Promise<string> {
  const prevFolder = prev ? path.join(prev.dir, VICTORY_FOLDER_FILE) : '';
  if (prevFolder && exists(prevFolder)) await fs.copyFile(prevFolder, path.join(dir, VICTORY_FOLDER_FILE));
  else if (s.gameDir) await fs.writeFile(path.join(dir, VICTORY_FOLDER_FILE), s.gameDir, 'utf8');
  const notes = ['Uloženia sú spoločné pre všetky verzie (%LOCALAPPDATA%\\VIctoryBogdy).'];
  if (!(await hasPwsh7())) notes.push('Na spustenie treba PowerShell 7: winget install --id Microsoft.PowerShell');
  return notes.join(' ');
}

/** Pred spustením VIctory Bogdy: game-folder.txt podľa nastavení a kontrola PowerShell 7. */
export async function prepareVictory(dir: string, s: Settings): Promise<ActionResult> {
  if (!(await hasPwsh7())) {
    return {
      ok: false,
      message:
        'victory-bogdy potrebuje PowerShell 7 (pwsh). Nainštaluj ho príkazom „winget install --id Microsoft.PowerShell“ alebo z aka.ms/powershell a spusti launcher znova.',
    };
  }
  const file = path.join(dir, VICTORY_FOLDER_FILE);
  if (s.gameDir && !exists(file)) await fs.writeFile(file, s.gameDir, 'utf8');
  return { ok: true, message: '' };
}

/** Používateľské súbory automaticky pridaného portu v koreni buildu (nastavenia a priečinok hry). */
async function autoUserFiles(dir: string): Promise<string[]> {
  try {
    return (await fs.readdir(dir, { withFileTypes: true }))
      .filter((d) => d.isFile() && (/\.ini$/i.test(d.name) || /^game-(dir|folder)\.txt$/i.test(d.name)) && !/example|sample|template/i.test(d.name))
      .map((d) => d.name);
  } catch {
    return [];
  }
}

/**
 * Automaticky pridaný port: skopíruje uloženia, cache a nastavenia zo staršej inštalácie toho istého
 * portu a zapíše priečinok hry (game-dir.txt, ktorý číta väčšina forkov LarpCity).
 */
async function setupAuto(dir: string, s: Settings, prev: InstalledBuild | null): Promise<string> {
  const copied: string[] = [];
  if (prev) {
    for (const name of ['data', 'cache', ...(await autoUserFiles(prev.dir))]) {
      const from = path.join(prev.dir, name);
      if (!exists(from)) continue;
      try {
        await fs.cp(from, path.join(dir, name), { recursive: true, force: true });
        copied.push(name);
      } catch (e) {
        return `Prenos z ${prev.name} sa nepodaril (${errorText(e)}).`;
      }
    }
  }
  if (!copied.some((n) => /^game-dir\.txt$/i.test(n)) && s.gameDir) await fs.writeFile(path.join(dir, 'game-dir.txt'), s.gameDir, 'utf8');
  if (exists(path.join(dir, 'vodka.exe'))) await fs.writeFile(path.join(dir, 'vodka-portable.txt'), '');
  const notes: string[] = [];
  if (copied.length > 0 && prev) notes.push(`Uloženia a nastavenia skopírované z ${prev.name}.`);
  notes.push('Port bol pridaný automaticky z PortWatch – ak sa nespustí, skús jeho vlastný štartovací súbor cez Otvoriť.');
  return notes.join(' ');
}

/** Nastavenia, ktoré aktualizácia nesmie prepísať (balík ich obsahuje s predvolenými hodnotami). */
async function keepOnUpdate(rel: RemoteRelease, dir: string): Promise<string[]> {
  if (rel.channel.startsWith('auto:')) return autoUserFiles(dir);
  if (rel.channel === 'victory-bogdy') return [VICTORY_FOLDER_FILE];
  return rel.channel === 'larp-amd-ice' ? ['options.ini', 'bindings.ini'] : [];
}

/** Názov priečinka novej inštalácie: kanál, pri automatických portoch názov repozitára. */
function folderName(rel: RemoteRelease): string {
  return safeName(rel.channel.startsWith('auto:') ? (rel.channel.split('/').pop() ?? rel.channel) : rel.channel);
}

export async function installRelease(rel: RemoteRelease, s: Settings, taskId: string, sink: ProgressSink): Promise<ActionResult> {
  if (!s.buildsDir) return { ok: false, message: 'V nastaveniach chýba priečinok pre buildy.' };
  if (s.gameDir && path.resolve(s.buildsDir).toLowerCase().startsWith(path.resolve(s.gameDir).toLowerCase() + path.sep)) {
    return { ok: false, message: 'Priečinok pre buildy nesmie byť vo vnútri priečinka hry.' };
  }
  let tmp = '';
  try {
    await fs.mkdir(s.buildsDir, { recursive: true });
    const got = await fetchAndExtract(rel, rel.full, s.buildsDir, taskId, sink);
    tmp = got.tmp;
    sink({ taskId, phase: 'copy', received: 0, total: 0, message: 'Inštalujem build…' });
    const target = await uniqueDir(path.join(s.buildsDir, folderName(rel)));
    await fs.rename(got.root, target);
    await writeMarker(target, { channel: rel.channel, version: rel.version, tag: rel.tag, installedAt: new Date().toISOString() });
    const prev = await newestOther(s, rel, target);
    const notes: string[] = [];
    notes.push(
      rel.channel.startsWith('auto:')
        ? await setupAuto(target, s, prev)
        : rel.channel === 'vodka' || rel.channel === 'vodka-rdna'
        ? await setupVodka(target, prev)
        : rel.channel === 'larp-amd-ice'
          ? await setupLarpAmdIce(target, s, prev)
          : rel.channel === 'victory-bogdy'
            ? await setupVictory(target, s, prev)
            : await setupLarp(target, s, prev),
    );
    if (s.autoCzech) {
      const cz = await installCzech(target, s);
      notes.push(cz.ok ? 'Čeština nainštalovaná.' : cz.message);
    }
    s.lastBuildId = buildId(target);
    sink({ taskId, phase: 'done', received: 0, total: 0, message: 'Hotovo' });
    return { ok: true, message: [`Nainštalované: ${rel.version}`, ...notes.filter(Boolean)].join(' ') };
  } catch (e) {
    sink({ taskId, phase: 'error', received: 0, total: 0, message: errorText(e) });
    return { ok: false, message: errorText(e) };
  } finally {
    if (tmp) await fs.rm(tmp, { recursive: true, force: true }).catch(() => undefined);
  }
}

/** Aktualizácia na mieste: nové súbory prepíšu staré, uloženia, cache, nastavenia aj čeština ostanú. */
/** Build sa nedá meniť, kým beží hra alebo príprava shaderov (súbory runtime sú zamknuté). */
async function busyMessage(): Promise<string | null> {
  const a = await gameActivity();
  if (a.game) return 'Najprv zavri hru.';
  if (a.prep) return 'Počkaj, kým dobehne príprava shaderov.';
  return null;
}

export async function updateBuild(
  build: InstalledBuild,
  rel: RemoteRelease,
  s: Settings,
  taskId: string,
  sink: ProgressSink,
): Promise<ActionResult> {
  const busy = await busyMessage();
  if (busy) return { ok: false, message: busy };
  sink({ taskId, phase: 'copy', received: 0, total: 0, message: 'Zálohujem uloženia…' });
  const saved = await backupBeforeUpdate(build, rel.version);
  if (!saved.ok) {
    sink({ taskId, phase: 'error', received: 0, total: 0, message: saved.message });
    return saved;
  }
  const before = await czechState(build.dir, s);
  const hadCzech = before === 'current' || before === 'outdated';
  const asset = rel.update ?? rel.full;
  let tmp = '';
  try {
    const got = await fetchAndExtract(rel, asset, path.dirname(build.dir), taskId, sink);
    tmp = got.tmp;
    sink({ taskId, phase: 'copy', received: 0, total: 0, message: 'Prepisujem súbory buildu…' });
    for (const name of await keepOnUpdate(rel, build.dir)) {
      if (exists(path.join(build.dir, name))) await fs.rm(path.join(got.root, name), { recursive: true, force: true });
    }
    if (exists(path.join(got.root, SHADER_REPLACE))) await fs.rm(path.join(build.dir, SHADER_REPLACE), { recursive: true, force: true });
    await fs.cp(got.root, build.dir, { recursive: true, force: true });
    const old = await readMarker(build.dir);
    await writeMarker(build.dir, {
      channel: rel.channel,
      version: rel.version,
      tag: rel.tag,
      installedAt: old?.installedAt || new Date().toISOString(),
    });
    let note = '';
    if (hadCzech) {
      const cz = await installCzech(build.dir, s);
      note = cz.ok ? ' Čeština ostala zapnutá.' : ` ${cz.message}`;
    }
    sink({ taskId, phase: 'done', received: 0, total: 0, message: 'Hotovo' });
    return { ok: true, message: `${build.name} aktualizovaný na ${rel.version}.${saved.message}${note}` };
  } catch (e) {
    sink({ taskId, phase: 'error', received: 0, total: 0, message: errorText(e) });
    return { ok: false, message: errorText(e) };
  } finally {
    if (tmp) await fs.rm(tmp, { recursive: true, force: true }).catch(() => undefined);
  }
}

export async function removeBuild(build: InstalledBuild): Promise<ActionResult> {
  if (!build.managed) return { ok: false, message: 'Tento build nespravuje launcher, odstráň ho ručne.' };
  const busy = await busyMessage();
  if (busy) return { ok: false, message: busy };
  try {
    await fs.rm(build.dir, { recursive: true, force: true });
    return { ok: true, message: `${build.name} odstránený.` };
  } catch (e) {
    return { ok: false, message: errorText(e) };
  }
}

/** Zvyšky prerušených inštalácií. */
export async function cleanupTemp(s: Settings): Promise<void> {
  if (!(await isDir(s.buildsDir))) return;
  for (const d of await listDirs(s.buildsDir)) {
    if (path.basename(d).startsWith('.sk-tmp-')) await fs.rm(d, { recursive: true, force: true }).catch(() => undefined);
  }
}
