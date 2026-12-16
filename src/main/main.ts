import { app, BrowserWindow, clipboard, dialog, ipcMain, Menu, shell, Tray, type MessageBoxOptions } from 'electron';
import path from 'node:path';
import type { ActionResult, AutoChannel, ChannelId, InstalledBuild, LaunchMode, Progress, ReleaseList, Settings, ShaderStatus } from '../shared/types';
import { shaderStatus } from './shadercache';
import { iniSave, iniSetup } from './ini';
import { findBuild, launchFileForMode, scanBuilds } from './builds';
import { czechInfo, czechState, disableCzech, installCzech } from './czech';
import { errorText, exists } from './fsutil';
import { cleanupTemp, installRelease, prepareVictory, removeBuild, repairNestedUpdates, updateBuild } from './installer';
import { fetchPortWatch } from './portwatch';
import { latestFor, listReleases, updateFor } from './releases';
import { listPlaytime, onPlaytimeChange, startSession } from './playtime';
import { attachExternal, isAttached, isRunning, onRunEvent, onRunExit, runStates, sendInput, startRun, startSteps, stopRun, stopRunOnly } from './runner';
import {
  backupBeforeUpdate,
  backupSaves,
  deleteBackup,
  installSavePack,
  listBackups,
  planTransfer,
  restoreBackup,
  saveFolders,
  saveInfo,
  savePacks,
  transferSaves,
} from './saves';
import { loadSettings, saveSettings } from './settings';
import { tr } from '../shared/i18n';
import { listGameProcesses, systemInfo, type GameProcess } from './system';
import { pcCheck, pcFix } from './pcsetup';
import { portArt } from './portart';
import { checkLauncherUpdate, installLauncherUpdate, launcherUpdateState, onLauncherUpdate, startLauncherUpdateTimer } from './selfupdate';
import { runtimeStep, vodkaSave, vodkaSetup, vodkaSteps } from './vodka';

let win: BrowserWindow | null = null;


/** Texty potvrdzovacích okien v jazyku launchera (zdroj je slovenský). */
async function localizeBox(o: MessageBoxOptions): Promise<MessageBoxOptions> {
  const lang = (await loadSettings()).language;
  const t = (x: string): string => tr(lang, x);
  return {
    ...o,
    message: t(o.message),
    ...(o.title !== undefined ? { title: t(o.title) } : {}),
    ...(o.detail !== undefined ? { detail: t(o.detail) } : {}),
    ...(o.buttons !== undefined ? { buttons: o.buttons.map(t) } : {}),
  };
}

function fmtDuration(sec: number): string {
  const h = Math.floor(sec / 3600);
  const m = Math.floor((sec % 3600) / 60);
  return h > 0 ? `${h} h ${m} min` : `${m} min`;
}
let busy = false;

function createWindow(): void {
  win = new BrowserWindow({
    width: 1360,
    height: 860,
    minWidth: 1060,
    minHeight: 660,
    backgroundColor: '#0a0710',
    title: `VIce-CZ/SK Launcher ${app.getVersion()}`,
    icon: path.join(__dirname, '..', 'r', 'renderer', 'assets', 'icon.ico'),
    titleBarStyle: 'hidden',
    titleBarOverlay: { color: '#0d0914', symbolColor: '#e6dbee', height: 34 },
    show: false,
    webPreferences: {
      preload: path.join(__dirname, '..', 'preload', 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
    },
  });
  // ready-to-show na niektorých zostavách (AMD/Windows 11) nepríde – okno by ostalo skryté.
  const reveal = (): void => {
    if (win && !win.isDestroyed() && !win.isVisible()) {
      win.show();
      win.focus();
    }
  };
  win.once('ready-to-show', reveal);
  win.on('close', (e) => {
    if (quitting || !gameActive || !trayPref) return;
    e.preventDefault();
    hiddenForGame = true;
    closedDuringGame = true;
    void hideToTray();
  });
  win.webContents.once('did-finish-load', reveal);
  setTimeout(reveal, 3000);
  win.webContents.setWindowOpenHandler(({ url }) => {
    if (url.startsWith('https://')) void shell.openExternal(url);
    return { action: 'deny' };
  });
  void win.loadFile(path.join(__dirname, '..', 'r', 'renderer', 'index.html'));
}

// ---------- hra spustená mimo launchera + ikona pri hodinách ----------

let tray: Tray | null = null;
let quitting = false;
let gameActive = false;
/** okno schoval launcher kvôli hre (po jej skončení sa samo vráti) */
let hiddenForGame = false;
let trayHintShown = false;
/** používateľ zavrel okno počas hry – po jej skončení sa launcher ukončí */
let closedDuringGame = false;
/** posledná hodnota nastavenia „schovať k hodinám“ (close handler je synchrónny) */
let trayPref = true;
/** PID procesov hry, ktoré už watcher videl (build sa hľadá len raz) */
const seenPids = new Set<number>();

function appIcon(): string {
  return path.join(__dirname, '..', 'r', 'renderer', 'assets', 'icon.ico');
}

function showWindow(): void {
  if (!win || win.isDestroyed()) return;
  if (win.isMinimized()) win.restore();
  win.show();
  win.focus();
  hiddenForGame = false;
  closedDuringGame = false;
  tray?.destroy();
  tray = null;
}

async function hideToTray(): Promise<void> {
  if (!win || win.isDestroyed()) return;
  const lang = (await loadSettings()).language;
  const t = (x: string): string => tr(lang, x);
  if (!tray) {
    tray = new Tray(appIcon());
    tray.setToolTip(t('VIce-CZ/SK Launcher – hra beží'));
    tray.setContextMenu(
      Menu.buildFromTemplate([
        { label: t('Otvoriť launcher'), click: showWindow },
        { type: 'separator' },
        {
          label: t('Ukončiť launcher'),
          click: () => {
            quitting = true;
            app.quit();
          },
        },
      ]),
    );
    tray.on('click', showWindow);
  }
  win.hide();
  if (!trayHintShown) {
    trayHintShown = true;
    tray.displayBalloon({ iconType: 'info', title: t('Launcher je pri hodinách'), content: t('Kým hra beží, launcher čaká tu. Klikni na ikonu a otvoríš ho.') });
  }
}

/** Build, ktorému patrí proces hry: runtime v priečinku buildu, potom cesta v príkaze, inak naposledy spustený build. */
function buildOfProcess(builds: InstalledBuild[], p: GameProcess, lastBuildId: string): InstalledBuild | null {
  const norm = (x: string): string => path.resolve(x).toLowerCase() + path.sep;
  const exe = p.exe.toLowerCase();
  const cmd = p.cmd.toLowerCase();
  return (
    builds.find((b) => exe !== '' && exe.startsWith(norm(b.dir))) ??
    builds.find((b) => cmd.includes(path.resolve(b.dir).toLowerCase())) ??
    builds.find((b) => b.id === lastBuildId) ??
    null
  );
}

async function watchGame(): Promise<void> {
  const games = (await listGameProcesses()).filter((p) => !p.prep);
  const fresh = games.filter((p) => !seenPids.has(p.pid) && !isAttached(p.pid));
  const s = await loadSettings();
  if (fresh.length > 0) {
    const builds = await scanBuilds(s);
    for (const p of fresh) {
      seenPids.add(p.pid);
      const b = buildOfProcess(builds, p, s.lastBuildId);
      // build spustený z launchera už svoj beh má – ten sa nemení
      if (b && !isRunning(b.id) && attachExternal(b.id, p.pid, p.exe, p.started)) await startSession(b).catch(() => undefined);
    }
  }
  const live = new Set(games.map((p) => p.pid));
  for (const pid of seenPids) if (!live.has(pid)) seenPids.delete(pid);
  trayPref = s.trayWhilePlaying;
  const active = games.length > 0;
  if (active && !gameActive && s.trayWhilePlaying && win?.isVisible()) {
    hiddenForGame = true;
    await hideToTray();
  }
  if (!active && gameActive && closedDuringGame) {
    quitting = true;
    app.quit();
  } else if (!active && gameActive && hiddenForGame) showWindow();
  gameActive = active;
}

function startGameWatch(): void {
  let busy = false;
  const tick = (): void => {
    if (busy) return;
    busy = true;
    void watchGame()
      .catch(() => undefined)
      .finally(() => {
        busy = false;
      });
  };
  tick();
  setInterval(tick, 4000);
}

function sendProgress(p: Progress): void {
  win?.webContents.send('progress', p);
}

/** Jedna dlhá operácia naraz (sťahovanie / prepisovanie súborov). */
async function exclusive(fn: () => Promise<ActionResult>): Promise<ActionResult> {
  if (busy) return { ok: false, message: 'Práve prebieha iná inštalácia, počkaj na jej koniec.' };
  busy = true;
  try {
    return await fn();
  } catch (e) {
    return { ok: false, message: errorText(e) };
  } finally {
    busy = false;
  }
}

/** Vydania všetkých portov vrátane nainštalovaných automatických portov, ktoré vypadli z vrchu rebríčka. */
async function allReleases(s: Settings, force = false, known?: InstalledBuild[]): Promise<ReleaseList> {
  const builds = known ?? (await scanBuilds(s));
  const autos = builds.map((b) => b.channel).filter((c): c is AutoChannel => c.startsWith('auto:'));
  return listReleases(s.includeTest, force, autos);
}

async function buildsWithUpdates(s: Settings, force: boolean): Promise<InstalledBuild[]> {
  const builds = await scanBuilds(s);
  const list = await allReleases(s, force, builds);
  for (const b of builds) {
    const latest = updateFor(list, b.channel, b.version);
    // najnovšia verzia už je nainštalovaná v inom priečinku – to nie je aktualizácia, len staršia kópia
    const copy = latest
      ? builds.find((o) => o.id !== b.id && o.channel === b.channel && o.version.toLowerCase() === latest.version.toLowerCase())
      : undefined;
    if (copy) {
      b.newerCopy = copy.name;
    } else if (latest) {
      b.update = { version: latest.version, publishedAt: latest.publishedAt, prerelease: latest.prerelease };
    } else if (process.env['SK_SMOKE'] && process.env['SK_SMOKE_FAKEUPD']) {
      // len skúšobný beh: falošná aktualizácia na otestovanie dialógu pred spustením (hra sa nespustí)
      b.update = { version: 'v9.9.9', publishedAt: new Date(Date.now() - 3 * 86_400_000).toISOString(), prerelease: false };
    }
  }
  return builds;
}

function registerIpc(): void {
  ipcMain.handle('app:info', () => ({ version: app.getVersion(), name: app.getName() }));
  ipcMain.handle('launcher:update', () => launcherUpdateState());
  ipcMain.handle('launcher:check', () => checkLauncherUpdate());
  ipcMain.handle('launcher:install', () => installLauncherUpdate(runStates().some((r) => r.running)));
  onLauncherUpdate((u) => win?.webContents.send('launcher-update', u));
  startLauncherUpdateTimer();
  ipcMain.handle('settings:get', () => loadSettings());
  ipcMain.handle('settings:save', (_e, s: Settings) => saveSettings(s));
  ipcMain.handle('dialog:folder', async (_e, title: string, current: string) => {
    const opts: Electron.OpenDialogOptions = { title, properties: ['openDirectory', 'createDirectory'] };
    if (current && exists(current)) opts.defaultPath = current;
    const r = win ? await dialog.showOpenDialog(win, opts) : await dialog.showOpenDialog(opts);
    return r.canceled ? null : (r.filePaths[0] ?? null);
  });

  ipcMain.handle('builds:list', async () => scanBuilds(await loadSettings()));
  ipcMain.handle('builds:check', async () => buildsWithUpdates(await loadSettings(), true));
  ipcMain.handle('releases:list', async () => {
    const s = await loadSettings();
    return allReleases(s);
  });

  ipcMain.handle('portwatch:get', (_e, force: boolean) => fetchPortWatch(force === true));

  ipcMain.handle('releases:install', (_e, channel: ChannelId, tag: string, taskId: string) =>
    exclusive(async () => {
      const s = await loadSettings();
      const rel = (await allReleases(s)).releases.find((r) => r.channel === channel && r.tag === tag);
      if (!rel) return { ok: false, message: 'Vydanie sa nenašlo, obnov zoznam.' };
      const res = await installRelease(rel, s, taskId, sendProgress);
      if (res.ok) await saveSettings(s);
      return res;
    }),
  );

  ipcMain.handle('builds:update', (_e, id: string, taskId: string) =>
    exclusive(async () => {
      const s = await loadSettings();
      const build = await findBuild(s, id);
      if (!build) return { ok: false, message: 'Build sa nenašiel.' };
      const list = await allReleases(s);
      const rel = updateFor(list, build.channel, build.version);
      if (!rel) {
        return latestFor(list, build.channel)
          ? { ok: true, message: `${build.name} je aktuálny (${build.version}).` }
          : { ok: false, message: 'Pre tento build sa nenašlo vydanie.' };
      }
      return updateBuild(build, rel, s, taskId, sendProgress);
    }),
  );

  ipcMain.handle('builds:remove', (_e, id: string) =>
    exclusive(async () => {
      const s = await loadSettings();
      const build = await findBuild(s, id);
      if (!build) return { ok: false, message: 'Build sa nenašiel.' };
      const answer = win
        ? await dialog.showMessageBox(win, await localizeBox({
            type: 'warning',
            buttons: ['Odstrániť', 'Zrušiť'],
            defaultId: 1,
            cancelId: 1,
            title: 'Odstrániť build',
            message: `Naozaj odstrániť ${build.name}?`,
            detail: `Zmaže sa celý priečinok ${build.dir} vrátane uložení a cache v ňom.`,
          }))
        : { response: 1 };
      if (answer.response !== 0) return { ok: false, message: 'Zrušené.' };
      return removeBuild(build);
    }),
  );

  ipcMain.handle('czech:info', async () => czechInfo(await loadSettings()));
  ipcMain.handle('czech:install', (_e, id: string) =>
    exclusive(async () => {
      const s = await loadSettings();
      const build = await findBuild(s, id);
      return build ? installCzech(build.dir, s) : { ok: false, message: 'Build sa nenašiel.' };
    }),
  );
  ipcMain.handle('czech:installAll', () =>
    exclusive(async () => {
      const s = await loadSettings();
      const builds = await scanBuilds(s);
      if (builds.length === 0) return { ok: false, message: 'Nenašiel sa žiadny build.' };
      const failed: string[] = [];
      for (const b of builds) {
        const r = await installCzech(b.dir, s);
        if (!r.ok) failed.push(`${b.name}: ${r.message}`);
      }
      return failed.length === 0
        ? { ok: true, message: `Čeština nainštalovaná do ${builds.length} buildov.` }
        : { ok: false, message: failed.join(' | ') };
    }),
  );
  ipcMain.handle('czech:disable', (_e, id: string) =>
    exclusive(async () => {
      const build = await findBuild(await loadSettings(), id);
      return build ? disableCzech(build.dir) : { ok: false, message: 'Build sa nenašiel.' };
    }),
  );

  ipcMain.handle('game:launch', async (_e, id: string, mode: LaunchMode): Promise<ActionResult> => {
    const s = await loadSettings();
    const build = await findBuild(s, id);
    if (!build) return { ok: false, message: 'Build sa nenašiel.' };
    if (build.kind === 'vodka' && (mode === 'series-x' || mode === 'series-s')) {
      // priame spustenie vodka.exe s nastaveniami z nášho launchera (ich launcher sa neotvorí)
      const vendor = (await systemInfo()).gpuVendor;
      const plan = await vodkaSteps(build, s, vendor, 'play', mode);
      if (plan.error) return { ok: false, message: plan.error };
      const r = startSteps(build.id, plan.steps);
      if (!r.ok) return r;
      if (s.lastBuildId !== id) await saveSettings({ ...s, lastBuildId: id });
      await startSession(build).catch(() => undefined);
      const dl = plan.steps.length > 1 ? ' Najprv sa stiahnu chýbajúce runtime.' : '';
      return { ok: true, message: `Spúšťam ${build.name} (${mode === 'series-x' ? 'Series X' : 'Series S'}).${dl}` };
    }
    const file = launchFileForMode(build, mode === 'series-x' || mode === 'series-s' ? mode : 'default');
    if (!exists(file)) return { ok: false, message: `Chýba ${path.basename(file)}.` };
    if (build.kind === 'victory') {
      const ready = await prepareVictory(build.dir, s);
      if (!ready.ok) return ready;
    }
    const r = startRun(build.id, file, build.dir);
    if (!r.ok) return r;
    if (s.lastBuildId !== id) await saveSettings({ ...s, lastBuildId: id });
    await startSession(build).catch(() => undefined);
    return { ok: true, message: `Spúšťam ${build.name} (${path.basename(file)})…` };
  });
  ipcMain.handle('game:stop', (_e, id: string) => stopRun(id));

  const vodkaBuild = async (id: string): Promise<InstalledBuild | null> => {
    const b = await findBuild(await loadSettings(), id);
    return b && b.kind === 'vodka' ? b : null;
  };
  ipcMain.handle('vodka:setup', async (_e, id: string) => {
    const b = await vodkaBuild(id);
    return b ? vodkaSetup(b, await loadSettings(), (await systemInfo()).gpuVendor) : null;
  });
  ipcMain.handle('vodka:save', async (_e, id: string, values: unknown): Promise<ActionResult> => {
    const b = await vodkaBuild(id);
    if (!b) return { ok: false, message: 'Build sa nenašiel.' };
    if (typeof values !== 'object' || values === null) return { ok: false, message: 'Neplatné nastavenia.' };
    const clean: Record<string, string> = {};
    for (const [k, v] of Object.entries(values)) if (typeof v === 'string') clean[k] = v;
    try {
      const n = await vodkaSave(b, await loadSettings(), clean);
      return { ok: true, message: `Nastavenia uložené (${n}). Platia od ďalšieho spustenia hry.` };
    } catch (e) {
      return { ok: false, message: errorText(e) };
    }
  });
  ipcMain.handle('vodka:runtimes', async (_e, id: string, components: unknown): Promise<ActionResult> => {
    const b = await vodkaBuild(id);
    if (!b) return { ok: false, message: 'Build sa nenašiel.' };
    const list = Array.isArray(components) ? components.filter((c): c is string => typeof c === 'string' && /^[A-Za-z0-9]+$/.test(c)) : [];
    if (list.length === 0) return { ok: false, message: 'Nie je čo sťahovať.' };
    const step = runtimeStep(b, list);
    const r = startSteps(b.id, [{ ...step, continueOnError: false }], 'setup');
    return r.ok ? { ok: true, message: `Sťahujem ${list.join(', ')} – priebeh je v konzole.` } : r;
  });
  ipcMain.handle('ini:setup', async (_e, id: string) => {
    const b = await findBuild(await loadSettings(), id);
    return b && b.kind !== 'vodka' ? iniSetup(b) : null;
  });
  ipcMain.handle('ini:save', async (_e, id: string, values: unknown): Promise<ActionResult> => {
    const b = await findBuild(await loadSettings(), id);
    if (!b || b.kind === 'vodka') return { ok: false, message: 'Build sa nenašiel.' };
    if (typeof values !== 'object' || values === null) return { ok: false, message: 'Neplatné nastavenia.' };
    if (isRunning(b.id)) return { ok: false, message: 'Najprv zastav hru – port si nastavenia pri ukončení môže prepísať.' };
    const clean: Record<string, string> = {};
    for (const [k, v] of Object.entries(values)) if (typeof v === 'string') clean[k] = v;
    try {
      const n = await iniSave(b, clean);
      return { ok: true, message: `Nastavenia uložené (${n}). Platia od ďalšieho spustenia hry.` };
    } catch (e) {
      return { ok: false, message: errorText(e) };
    }
  });
  ipcMain.handle('vodka:shaders', async (_e, id: string): Promise<ActionResult> => {
    const b = await vodkaBuild(id);
    if (!b) return { ok: false, message: 'Build sa nenašiel.' };
    const plan = await vodkaSteps(b, await loadSettings(), (await systemInfo()).gpuVendor, 'shaders', null);
    if (plan.error) return { ok: false, message: plan.error };
    const r = startSteps(b.id, plan.steps, 'shaders');
    return r.ok ? { ok: true, message: 'Príprava shaderov beží – priebeh je v konzole.' } : r;
  });
  ipcMain.handle('game:shaders', async (_e, id: string): Promise<ActionResult> => {
    const s = await loadSettings();
    const b = await findBuild(s, id);
    if (!b) return { ok: false, message: 'Build sa nenašiel.' };
    if (isRunning(b.id)) return { ok: false, message: 'Najprv zastav hru.' };
    if (b.kind === 'vodka') {
      const plan = await vodkaSteps(b, s, (await systemInfo()).gpuVendor, 'shaders', null);
      if (plan.error) return { ok: false, message: plan.error };
      const r = startSteps(b.id, plan.steps, 'shaders');
      return r.ok ? { ok: true, message: 'Príprava shaderov beží – priebeh je v konzole.' } : r;
    }
    if (b.prepareFile === '' || !exists(b.prepareFile)) {
      return { ok: false, message: `${b.name} nemá samostatnú prípravu shaderov – pripraví ich sám pri prvom spustení hry.` };
    }
    if (b.kind === 'victory') {
      const ready = await prepareVictory(b.dir, s);
      if (!ready.ok) return ready;
    }
    const r = startRun(b.id, b.prepareFile, b.dir, 'shaders');
    return r.ok ? { ok: true, message: `Príprava shaderov beží (${path.basename(b.prepareFile)}) – priebeh je v konzole.` } : r;
  });
  ipcMain.handle('game:shaderStatus', async (_e, id: string): Promise<ShaderStatus | null> => {
    const s = await loadSettings();
    const b = await findBuild(s, id);
    return b ? shaderStatus(b, s) : null;
  });
  ipcMain.handle('pc:check', async () => pcCheck(await loadSettings()));
  ipcMain.handle('pc:fix', async (_e, ids: unknown): Promise<ActionResult> => {
    const list = Array.isArray(ids) ? ids.filter((x): x is string => typeof x === 'string') : [];
    try {
      return await pcFix(await loadSettings(), list);
    } catch (e) {
      return { ok: false, message: errorText(e) };
    }
  });
  ipcMain.handle('game:input', (_e, id: string, text: string) => sendInput(id, String(text)));
  ipcMain.handle('game:states', () => runStates());
  onRunEvent((ev) => win?.webContents.send('run', ev));
  onRunExit(async (id, startedAt, task) => {
    if (task === 'shaders') return 'Príprava shaderov skončila. Ak skončila chybou, stlač Pripraviť shadery znova – pokračuje tam, kde prestala.';
    if (task === 'setup') return null;
    const sessionSec = Math.max(0, (Date.now() - new Date(startedAt).getTime()) / 1000);
    const entry = (await listPlaytime()).find((e) => e.buildId === id);
    return `Hral si ${fmtDuration(sessionSec)}, spolu ${fmtDuration(entry?.seconds ?? sessionSec)}.`;
  });

  ipcMain.handle('system:info', () => systemInfo());
  ipcMain.handle('port:art', (_e, repo: unknown) => (typeof repo === 'string' ? portArt(repo) : null));
  ipcMain.handle('playtime:list', () => listPlaytime());
  onPlaytimeChange((list) => win?.webContents.send('playtime', list));

  const withBuild = async <T>(id: string, fn: (b: InstalledBuild) => Promise<T>, missing: T): Promise<T> => {
    const build = await findBuild(await loadSettings(), id);
    return build ? fn(build) : missing;
  };
  const noBuild: ActionResult = { ok: false, message: 'Build sa nenašiel.' };
  ipcMain.handle('saves:info', (_e, id: string) => withBuild(id, saveInfo, null));
  ipcMain.handle('saves:backups', (_e, id: string) => withBuild(id, listBackups, []));
  ipcMain.handle('saves:backup', (_e, id: string) => exclusive(() => withBuild(id, backupSaves, noBuild)));
  ipcMain.handle('saves:restore', (_e, id: string, backupId: string) =>
    exclusive(async () => {
      const answer = win
        ? await dialog.showMessageBox(win, await localizeBox({
            type: 'question',
            buttons: ['Obnoviť', 'Zrušiť'],
            defaultId: 1,
            cancelId: 1,
            title: 'Obnoviť uloženia',
            message: 'Nahradiť súčasné uloženia vybranou zálohou?',
            detail: 'Súčasné uloženia sa pred obnovou automaticky zálohujú.',
          }))
        : { response: 1 };
      if (answer.response !== 0) return { ok: false, message: 'Zrušené.' };
      return withBuild(id, (b) => restoreBackup(b, backupId), noBuild);
    }),
  );
  ipcMain.handle('saves:delete', (_e, id: string, backupId: string) =>
    exclusive(() => withBuild(id, (b) => deleteBackup(b, backupId), noBuild)),
  );

  ipcMain.handle('saves:transfer', (_e, fromId: string, toId: string) =>
    exclusive(async (): Promise<ActionResult> => {
      const s = await loadSettings();
      const [from, to] = await Promise.all([findBuild(s, String(fromId)), findBuild(s, String(toId))]);
      if (!from || !to) return noBuild;
      const plan = await planTransfer(from, to);
      if (typeof plan === 'string') return { ok: false, message: plan };
      const answer = win
        ? await dialog.showMessageBox(win, await localizeBox({
            type: 'question',
            buttons: ['Preniesť', 'Zrušiť'],
            defaultId: 1,
            cancelId: 1,
            title: 'Preniesť uloženia',
            message: `Preniesť uloženia z ${from.name} do ${to.name}?`,
            detail:
              `${plan.files} súborov
Z: ${plan.from}
Do: ${plan.to}

` +
              (plan.targetHasSaves
                ? `Súčasné uloženia ${to.name} sa nahradia. Predtým sa automaticky zálohujú a vrátiš ich cez Obnoviť.`
                : `${to.name} zatiaľ nemá uloženia, nič sa neprepíše.`),
          }))
        : { response: 1 };
      if (answer.response !== 0) return { ok: false, message: 'Zrušené.' };
      return transferSaves(from, to);
    }),
  );

  ipcMain.handle('saves:folders', async () => saveFolders(await scanBuilds(await loadSettings())));
  ipcMain.handle('saves:packs', (_e, refresh: unknown) => savePacks(refresh === true));
  ipcMain.handle('saves:installPack', (_e, name: unknown, ids: unknown) =>
    exclusive(async (): Promise<ActionResult> => {
      if (typeof name !== 'string' || !Array.isArray(ids)) return { ok: false, message: 'Neplatná požiadavka.' };
      const wanted = new Set(ids.filter((x): x is string => typeof x === 'string'));
      const targets = (await scanBuilds(await loadSettings())).filter((b) => wanted.has(b.id));
      if (targets.length === 0) return { ok: false, message: 'Vyber aspoň jeden build.' };
      const label = name.replace(/\.zip$/i, '');
      const answer = win
        ? await dialog.showMessageBox(win, await localizeBox({
            type: 'question',
            buttons: ['Nainštalovať', 'Zrušiť'],
            defaultId: 1,
            cancelId: 1,
            title: 'Nainštalovať uloženie',
            message: `Nainštalovať uloženie „${label}“?`,
            detail:
              `Do: ${targets.map((b) => b.name).join(', ')}\n\n` +
              'Súčasné uloženia sa nahradia. Predtým sa automaticky zálohujú a vrátiš ich tlačidlom Obnoviť v zozname záloh. ' +
              'Uloženie obsahuje aj nastavenia hry (ovládanie, zvuk) autora uloženia.',
          }))
        : { response: 1 };
      if (answer.response !== 0) return { ok: false, message: 'Zrušené.' };
      return installSavePack(name, targets);
    }),
  );

  ipcMain.handle('shell:folder', async (_e, dir: string) => {
    if (exists(dir)) await shell.openPath(dir);
  });
  ipcMain.handle('shell:url', async (_e, url: string) => {
    if (/^https:\/\//.test(url)) await shell.openExternal(url);
  });
  ipcMain.handle('clipboard:write', (_e, text: unknown) => {
    if (typeof text === 'string' && text.length <= 4096) clipboard.writeText(text);
  });
}

/** Skúšobný beh (SK_SMOKE=<priečinok>): vypíše buildy a vydania, uloží snímku okna a skončí. */
async function smokeTest(outDir: string): Promise<void> {
  const s = await loadSettings();
  const testWatch = Number(process.env['SK_SMOKE_WATCH'] ?? 0);
  if (testWatch > 0) {
    // hra spustená mimo launchera: priradenie k buildu, ikona pri hodinách, návrat okna po skončení
    await new Promise((r) => setTimeout(r, 4000));
    startGameWatch();
    const t0 = Date.now();
    while (Date.now() - t0 < testWatch * 1000) {
      await new Promise((r) => setTimeout(r, 2000));
      const st = runStates().map((r) => `${r.buildId}:${r.running ? 'beží' : 'nie'}:${r.log.slice(-1)[0] ?? ''}`);
      if (process.env['SK_SMOKE_WATCH_CLOSE'] && gameActive && Date.now() - t0 < 2500 && win) {
        // ako by používateľ otvoril okno z ikony a zavrel ho krížikom
        showWindow();
        win.close();
      }
      const bar = win && !win.isDestroyed() ? String(await win.webContents.executeJavaScript("document.getElementById('bottombar')?.innerText.replace(/\\s+/g, ' ') ?? ''")) : '';
      console.log('WATCH', Math.round((Date.now() - t0) / 1000), JSON.stringify({ visible: win?.isVisible() ?? null, tray: tray !== null, gameActive, runs: st, bar: bar.slice(0, 160) }));
    }
  }
  const testTransfer = process.env['SK_SMOKE_TRANSFER'];
  if (testTransfer) {
    for (const b of await scanBuilds(s)) console.log('REAL', b.name, b.kind, JSON.stringify((await saveInfo(b))?.savesDir ?? null));
    const fake = (name: string): InstalledBuild => ({
      id: `t-${name}`, kind: 'larp', channel: 'larp-amd', name, version: 'test', dir: path.join(testTransfer, name),
      launchFile: '', managed: false, czech: 'none', update: null, modes: [], modeFiles: {}, hasIni: false,
      prepareFile: '',
    });
    const [a, b, c] = [fake('A'), fake('B'), fake('C')];
    console.log('SAME', JSON.stringify(await transferSaves(a, a)));
    console.log('C->A', JSON.stringify(await transferSaves(c, a)));
    console.log('A->B', JSON.stringify(await transferSaves(a, b)));
    console.log('B-BACKUPS', JSON.stringify((await listBackups(b)).map((x) => [x.note, x.files])));
    console.log('A->C', JSON.stringify(await transferSaves(a, c)));
    console.log('C-INFO', JSON.stringify(await saveInfo(c)));
    for (const x of [a, b, c]) for (const bk of await listBackups(x)) await deleteBackup(x, bk.id);
  }
  const testPack = process.env['SK_SMOKE_SAVEPACK'];
  if (testPack) {
    // hotové uloženie do falošných buildov v testPack (skutočné uloženia sa nemenia)
    const fake = (name: string): InstalledBuild => ({
      id: `p-${name}`, kind: 'larp', channel: 'larp-amd', name, version: 'test', dir: path.join(testPack, name),
      launchFile: '', managed: false, czech: 'none', update: null, modes: [], modeFiles: {}, hasIni: false,
      prepareFile: '',
    });
    const [a, b] = [fake('A'), fake('B')];
    const list = await savePacks(true);
    console.log('PACKS', list.error, JSON.stringify(list.packs.map((p) => [p.name, p.size])));
    console.log('BAD-NAME', JSON.stringify(await installSavePack('..\\x.zip', [a])));
    console.log('FOLDERS-BEFORE', JSON.stringify(await saveFolders([a, b])));
    console.log('INSTALL-1', JSON.stringify(await installSavePack('Chapter 1 - Jason House.zip', [a, b], true)));
    console.log('INSTALL-2', JSON.stringify(await installSavePack('%20 Story.zip', [a], true)));
    console.log('A-BACKUPS', JSON.stringify((await listBackups(a)).map((x) => [x.note, x.files])));
    console.log('FOLDERS-AFTER', JSON.stringify(await saveFolders([a, b])));
    for (const x of [a, b]) for (const bk of await listBackups(x)) await deleteBackup(x, bk.id);
  }
  const testIni = process.env['SK_SMOKE_INI'];
  if (testIni) {
    // nastavenia hry: čo launcher vidí pri každom builde + zápis do skúšobnej kópie (bez settings.ini)
    for (const b of await scanBuilds(s)) {
      if (b.kind === 'vodka') continue;
      const st = await iniSetup(b);
      const groups: Record<string, number> = {};
      for (const e of st.entries) groups[e.group || '-'] = (groups[e.group || '-'] ?? 0) + 1;
      console.log('INI', b.name, b.kind, b.hasIni, JSON.stringify(st.files), 'created=' + JSON.stringify(st.created), JSON.stringify(groups), st.note.slice(0, 40));
      for (const e of st.entries.filter((x) => x.group !== '').slice(0, 40)) console.log('   ', e.group, e.label, '=', e.value, e.restart ? '(restart)' : '', JSON.stringify(e.choices.map((c) => c.label).slice(0, 6)));
    }
    const fs = await import('node:fs/promises');
    await fs.mkdir(testIni, { recursive: true });
    await fs.copyFile(path.join('C:\\Games', 'GTA-VI-Builds', 'larp-amd-ice', 'options.ini'), path.join(testIni, 'options.ini')).catch((e: unknown) => console.log('COPY', String(e)));
    const fake: InstalledBuild = {
      id: 't-ini', kind: 'larp', channel: 'larp-amd-ice', name: 'ini-test', version: 'test', dir: testIni,
      launchFile: '', managed: false, czech: 'none', update: null, modes: [], modeFiles: {}, hasIni: true,
      prepareFile: '',
    };
    const before = await iniSetup(fake);
    console.log('FAKE files', JSON.stringify(before.files), 'created', JSON.stringify(before.created));
    const sfile = path.join('data', '7952987A', 'settings.ini');
    const k = (...p: string[]): string => p.join('\n');
    console.log('SAVE', await iniSave(fake, { [k(sfile, 'picture', 'frame_rate')]: '40', [k(sfile, 'picture', 'upscaler')]: 'fsr', [k('options.ini', '', 'prompts')]: 'playstation' }));
    const after = await iniSetup(fake);
    console.log('AFTER created', JSON.stringify(after.created), JSON.stringify(after.entries.filter((e) => /^(frame_rate|upscaler|prompts|resolution)$/.test(e.key)).map((e) => [e.file, e.key, e.value])));
    app.quit();
    return;
  }
  const testAuto = process.env['SK_SMOKE_AUTOBACKUP'];
  if (testAuto) {
    const b = (await scanBuilds(s)).find((x) => x.name === testAuto);
    if (b) {
      for (let i = 0; i < 7; i++) {
        console.log('AUTO', i, JSON.stringify(await backupBeforeUpdate(b, `9.9.${i}`)));
        await new Promise((r) => setTimeout(r, 30));
      }
      const list = await listBackups(b);
      console.log('LIST', JSON.stringify(list.map((x) => [x.note, x.files])));
      for (const x of list) await deleteBackup(b, x.id);
    }
    app.quit();
    return;
  }
  const testSaves = process.env['SK_SMOKE_SAVES'];
  if (testSaves) {
    const b = (await scanBuilds(s)).find((x) => x.name === testSaves);
    if (b) {
      console.log('INFO', JSON.stringify(await saveInfo(b)));
      console.log('BACKUP', JSON.stringify(await backupSaves(b)));
      const list = await listBackups(b);
      console.log('LIST', JSON.stringify(list.map((x) => [x.id, x.note, x.files, x.size])));
      for (const x of list) console.log('DELETE', JSON.stringify(await deleteBackup(b, x.id)));
      console.log('AFTER', (await listBackups(b)).length, JSON.stringify(await systemInfo()));
    }
    app.quit();
    return;
  }
  const testVodka = process.env['SK_SMOKE_VODKA'];
  if (testVodka) {
    // VODKA bez ich launchera: nastavenia, uloženie, príkaz spustenia (hra sa nespustí)
    const b = (await scanBuilds({ ...s, extraBuildDirs: [testVodka] })).find((x) => path.resolve(x.dir) === path.resolve(testVodka));
    if (b) {
      const vendor = (await systemInfo()).gpuVendor;
      console.log('BUILD', b.name, b.channel, b.version, JSON.stringify(b.modes));
      const v1 = await vodkaSetup(b, s, vendor);
      console.log('SETUP', JSON.stringify({ cfg: v1.configFile, game: v1.gameDir, data: v1.dataDir, cache: v1.cacheDir, problem: v1.problem }));
      console.log('RUNTIMES', JSON.stringify(v1.runtimes));
      console.log('SAVE', await vodkaSave(b, s, { 'picture:frame_rate': '40', 'picture:upscaler': 'xess', 'picture:motion_blur': 'off', 'launch:resolution': '1920x1080', 'launch:perfOverlay': 'on', 'launch:cardBudget': '' }));
      const v2 = await vodkaSetup(b, s, vendor);
      console.log('VALUES', JSON.stringify(Object.fromEntries(Object.entries(v2.values).filter(([k]) => /frame_rate|upscaler$|motion_blur|resolution|perfOverlay|cardBudget|console/.test(k)))));
      for (const kind of ['play', 'shaders'] as const) {
        const plan = await vodkaSteps(b, s, vendor, kind, kind === 'play' ? 'series-s' : null);
        console.log('PLAN', kind, plan.error);
        for (const st of plan.steps) {
          const larp = Object.entries(st.env ?? {}).filter(([k]) => /^LARP_|^NO_COLOR/.test(k));
          console.log('  STEP', st.file, JSON.stringify(st.args), JSON.stringify(Object.fromEntries(larp)));
        }
      }
      const runFor = Number(process.env['SK_SMOKE_VODKA_RUN'] ?? '0');
      if (runFor > 0) {
        // ostrý test: stiahnutie runtime + štart vodka.exe, po runFor sekundách od štartu hry sa zastaví
        const plan = await vodkaSteps(b, s, vendor, 'play', 'series-s');
        let gameAt = 0;
        onRunEvent((e) => {
          console.log('RUN', e.running ? 'on ' : 'off', e.line ?? '');
          if (e.line?.startsWith('> vodka.exe')) gameAt = Date.now();
        });
        console.log('START', JSON.stringify(startSteps(b.id, plan.steps)));
        const t0 = Date.now();
        while (runStates().some((r) => r.running) && Date.now() - t0 < 600000 && !(gameAt > 0 && Date.now() - gameAt > runFor * 1000)) {
          await new Promise((r) => setTimeout(r, 1000));
        }
        console.log('STOP', JSON.stringify(await stopRun(b.id)));
        await new Promise((r) => setTimeout(r, 1500));
      }
    } else console.log('Build sa nenašiel:', testVodka);
    app.quit();
    return;
  }
  if (process.env['SK_SMOKE_RUN']) {
    // test spúšťača: .cmd vypíše riadky, počká na vstup a skončí
    const fs = await import('node:fs/promises');
    const dir = path.join(outDir, 'run-test');
    await fs.mkdir(dir, { recursive: true });
    const file = path.join(dir, 'series-x.cmd');
    await fs.writeFile(file, ['@echo off', 'echo game: test čeština áéíóú', 'set /p X=zadaj:', 'echo dostal som [%X%]', 'ping -n 30 127.0.0.1 >nul', 'echo koniec', ''].join(String.fromCharCode(13, 10)), 'utf8');
    onRunEvent((e) => console.log('RUN', e.running ? 'on ' : 'off', e.line ?? ''));
    onRunExit(async () => 'exit-hook');
    console.log('START', JSON.stringify(startRun('test', file, dir)));
    await new Promise((r) => setTimeout(r, 1500));
    console.log('INPUT', JSON.stringify(sendInput('test', 'ahoj')));
    await new Promise((r) => setTimeout(r, 1500));
    console.log('STOP', JSON.stringify(await stopRunOnly('test')));
    await new Promise((r) => setTimeout(r, 1500));
    console.log('STATES', JSON.stringify(runStates()));
    await fs.rm(dir, { recursive: true, force: true });
    app.quit();
    return;
  }
  const testInstall = process.env['SK_SMOKE_INSTALL'];
  if (testInstall) {
    // skúšobná inštalácia do izolovaného priečinka (nastavenia sa neukladajú)
    const t: Settings = { ...s, gameDir: '', buildsDir: path.join(outDir, 'builds'), extraBuildDirs: [] };
    const cut = testInstall.lastIndexOf(':');
    const channel = testInstall.slice(0, cut);
    const oldTag = testInstall.slice(cut + 1);
    const list = await allReleases(t);
    const rel = list.releases.find((r) => r.channel === channel && r.tag === oldTag);
    console.log('RELEASES', JSON.stringify(list.releases.filter((r) => r.channel === channel).map((r) => [r.tag, r.prerelease, r.full.sha256])), JSON.stringify(list.errors), JSON.stringify(list.unsupported));
    if (rel) {
      console.log('INSTALL', JSON.stringify(await installRelease(rel, t, 'smoke', (p) => { if (p.phase !== 'download') console.log(p.phase, p.message); })));
      const b1 = await buildsWithUpdates(t, false);
      console.log('AFTER INSTALL', JSON.stringify(b1.map((b) => [b.name, b.kind, b.version, b.czech, b.update?.version ?? null, path.basename(b.launchFile), b.modes, b.hasIni])));
      for (const b of b1) if (b.hasIni) { const st = await iniSetup(b); console.log('INI', JSON.stringify(st.files), st.entries.length, JSON.stringify(st.entries.slice(0, 6))); }
      const target = b1[0];
      const latest = latestFor(list, rel.channel);
      if (target && latest) {
        console.log('UPDATE', JSON.stringify(await updateBuild(target, latest, t, 'smoke2', () => undefined)));
        const b2 = await buildsWithUpdates(t, false);
        console.log('AFTER UPDATE', JSON.stringify(b2.map((b) => [b.name, b.version, b.czech, b.update?.version ?? null])));
        console.log('DISABLE', JSON.stringify(await disableCzech(target.dir)), await czechState(target.dir, t));
      }
    }
    app.quit();
    return;
  }
  const builds = await buildsWithUpdates(s, true);
  const rel = await allReleases(s);
  const info = await czechInfo(s);
  const pw = await fetchPortWatch(true);
  console.log(JSON.stringify({ settings: s, builds, czech: info, releases: rel.releases.map((r) => `${r.channel} ${r.version}`), errors: rel.errors, unsupported: rel.unsupported }, null, 2));
  console.log('PC', JSON.stringify(await pcCheck(s), null, 1));
  console.log('PORTWATCH', pw.updated, pw.error, JSON.stringify(pw.scores.slice(0, 8).map((x) => [x.name, x.score, x.channel, x.fps])));
  await new Promise((r) => setTimeout(r, 6000));
  const lu = await checkLauncherUpdate();
  console.log('LAUNCHER-UPDATE', JSON.stringify({ ...lu, notes: lu.notes.slice(0, 120) }));
  if (process.env['SK_SMOKE_LAUNCHER_INSTALL']) console.log('LAUNCHER-INSTALL', JSON.stringify(await installLauncherUpdate(false)), JSON.stringify(launcherUpdateState().percent));
  if (win) {
    const fs = await import('node:fs/promises');
    for (const page of (process.env['SK_SMOKE_PAGES'] ?? 'home').split(',')) {
      // „a>b“ = klik na [data-page=a] a potom na selektor b (napr. fam:larp>.pl-item:nth-of-type(2))
      const [pg, extra] = page.split('>');
      console.log('PAGE', pg, await win.webContents.executeJavaScript(`(() => { const e = document.querySelector('[data-page="${pg}"]'); if (!e) return 'nenájdené'; try { e.click(); } catch (x) { return 'chyba ' + x; } return e.outerHTML.slice(0, 120) + ' | aktívna: ' + (document.querySelector('.page.active')?.id ?? '-'); })()`));
      if (extra) {
        await new Promise((r) => setTimeout(r, 300));
        for (const sel of extra.split('+')) {
          await win.webContents.executeJavaScript(`document.querySelector(${JSON.stringify(sel)})?.click()`);
          await new Promise((r) => setTimeout(r, 300));
        }
      }
      await new Promise((r) => setTimeout(r, 1500));
      await win.webContents.executeJavaScript("document.querySelector('.vk-panel')?.scrollIntoView()");
      win.webContents.invalidate();
      await new Promise((r) => setTimeout(r, 700));
      await fs.writeFile(path.join(outDir, `smoke-${page.replace(/[^a-z0-9]+/gi, "-")}.png`), (await win.capturePage()).toPNG());
      if (process.env['SK_SMOKE_TEXT']) await fs.writeFile(path.join(outDir, `smoke-${page.replace(/[^a-z0-9]+/gi, "-")}.txt`), String(await win.webContents.executeJavaScript('(() => { const nl = String.fromCharCode(10); return document.body.innerText + nl + [...document.querySelectorAll("[title],[placeholder]")].map((e) => (e.getAttribute("title") ?? "") + " | " + (e.getAttribute("placeholder") ?? "")).join(nl); })()')));
    }
    console.log(await win.webContents.executeJavaScript(`(() => { const e = document.getElementById('page-home'); return JSON.stringify({h: e.offsetHeight, cls: e.className, n: e.innerText.length}); })()`));
  }
  app.quit();
}

// launcher sa premenoval (GTA VI SK Launcher → VIce-CZ/SK Launcher); nastavenia, cache a čas hrania ostávajú v pôvodnom priečinku
app.setPath('userData', path.join(app.getPath('appData'), 'GTA VI SK Launcher'));

// skúšobný beh môže používať vlastný priečinok nastavení (nedotkne sa skutočných nastavení launchera)
if (process.env['SK_SMOKE'] && process.env['SK_SMOKE_USERDATA']) app.setPath('userData', process.env['SK_SMOKE_USERDATA']);

if (!app.requestSingleInstanceLock()) {
  app.quit();
} else {
  app.on('second-instance', () => showWindow());
  app.on('before-quit', () => {
    quitting = true;
  });
  app.whenReady().then(async () => {
    registerIpc();
    createWindow();
    if (!process.env['SK_SMOKE']) startGameWatch();
    await cleanupTemp(await loadSettings()).catch(() => undefined);
    if (!process.env['SK_SMOKE']) await repairNestedUpdates(await loadSettings()).catch(() => []);
    const smoke = process.env['SK_SMOKE'];
    if (smoke) await smokeTest(smoke);
  }).catch((e: unknown) => {
    dialog.showErrorBox('VIce-CZ/SK Launcher', errorText(e));
  });
  app.on('window-all-closed', () => app.quit());
}
