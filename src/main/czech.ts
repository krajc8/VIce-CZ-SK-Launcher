import { app } from 'electron';
import { promises as fs } from 'node:fs';
import path from 'node:path';
import type { ActionResult, CzechPackInfo, CzechState, Settings } from '../shared/types';
import { errorText, exists, isRecord, readJson, sha256File, stamp } from './fsutil';
import { gameRunning as systemGameRunning } from './system';

const HOOK = 'lt_hook.dll';
const PACK = 'lt_ui.bin';
const DISABLED_HOOK = 'CZ-disabled-lt_hook.dll';

function bundledDir(): string {
  return app.isPackaged
    ? path.join(process.resourcesPath, 'cestina')
    : path.join(app.getAppPath(), 'resources', 'cestina');
}

interface PackSource {
  dir: string;
  hook: string;
  pack: string;
}

/** Zdroj češtiny: vlastný priečinok z nastavení (ak má lt_ui.bin), inak balík pribalený v launcheri. */
function packSource(s: Settings): PackSource {
  const bundled = bundledDir();
  const custom = s.czechSourceDir.trim();
  if (custom && exists(path.join(custom, PACK))) {
    const customHook = path.join(custom, HOOK);
    return { dir: custom, pack: path.join(custom, PACK), hook: exists(customHook) ? customHook : path.join(bundled, HOOK) };
  }
  return { dir: bundled, pack: path.join(bundled, PACK), hook: path.join(bundled, HOOK) };
}

function num(v: unknown): number {
  return typeof v === 'number' && Number.isFinite(v) ? v : 0;
}

export async function czechInfo(s: Settings): Promise<CzechPackInfo> {
  const src = packSource(s);
  const manifest = await readJson(path.join(bundledDir(), 'cestina.json'));
  const m = isRecord(manifest) ? manifest : {};
  const custom = src.dir !== bundledDir();
  let date = typeof m['date'] === 'string' ? m['date'] : '';
  if (custom) {
    try {
      date = (await fs.stat(src.pack)).mtime.toISOString();
    } catch {
      /* ponecháme dátum z manifestu */
    }
  }
  return {
    available: exists(src.pack) && exists(src.hook),
    version: custom ? 'vlastný zdroj' : typeof m['version'] === 'string' ? m['version'] : '?',
    date,
    fixedTexts: num(m['fixedTexts']),
    totalTexts: num(m['totalTexts']),
    checkedKeys: num(m['checkedKeys']),
    source: src.dir,
  };
}

export async function czechState(buildDir: string, s: Settings): Promise<CzechState> {
  const src = packSource(s);
  const hook = path.join(buildDir, 'mods', HOOK);
  if (!exists(hook)) return exists(path.join(buildDir, DISABLED_HOOK)) ? 'disabled' : 'none';
  const [hookHash, srcHookHash] = await Promise.all([sha256File(hook), sha256File(src.hook)]);
  if (srcHookHash && hookHash !== srcHookHash) return 'foreign';
  const installedPack = [path.join(buildDir, 'packs', PACK), path.join(buildDir, 'mods', PACK)].find(exists);
  if (!installedPack) return 'outdated';
  const [a, b] = await Promise.all([sha256File(installedPack), sha256File(src.pack)]);
  return a !== null && a === b ? 'current' : 'outdated';
}

/** Beží niektorý runtime (aj automaticky pridaného portu)? */
export function gameRunning(): Promise<boolean> {
  return systemGameRunning();
}

/** Rovnaké rozmiestnenie ako pôvodný CZ mod (switch.ps1): hook do mods\, lt_ui.bin do packs\, mods\ a koreňa. */
export async function installCzech(buildDir: string, s: Settings): Promise<ActionResult> {
  if (await gameRunning()) return { ok: false, message: 'Najprv zavri hru.' };
  const src = packSource(s);
  if (!exists(src.pack) || !exists(src.hook)) {
    return { ok: false, message: `Balík češtiny sa nenašiel (${src.dir}).` };
  }
  try {
    const mods = path.join(buildDir, 'mods');
    const packs = path.join(buildDir, 'packs');
    await fs.mkdir(mods, { recursive: true });
    await fs.mkdir(packs, { recursive: true });
    const srcHash = await sha256File(src.pack);
    for (const dest of [path.join(packs, PACK), path.join(buildDir, PACK), path.join(mods, PACK)]) {
      if (exists(dest) && !exists(`${dest}.cz-backup`) && (await sha256File(dest)) !== srcHash) {
        await fs.copyFile(dest, `${dest}.cz-backup`);
      }
      await fs.copyFile(src.pack, dest);
    }
    const hook = path.join(mods, HOOK);
    if (exists(hook) && (await sha256File(hook)) !== (await sha256File(src.hook))) {
      await fs.copyFile(hook, `${hook}.bak-${stamp()}`);
    }
    await fs.copyFile(src.hook, hook);
    const disabled = path.join(buildDir, DISABLED_HOOK);
    if (exists(disabled)) await fs.rm(disabled, { force: true });
    return { ok: true, message: 'Čeština je nainštalovaná. Spusti hru.' };
  } catch (e) {
    return { ok: false, message: `Inštalácia češtiny zlyhala: ${errorText(e)}` };
  }
}

/** Vypne češtinu (hra pôjde v pôvodnom jazyku); hook sa len odloží, dá sa znova zapnúť. */
export async function disableCzech(buildDir: string): Promise<ActionResult> {
  if (await gameRunning()) return { ok: false, message: 'Najprv zavri hru.' };
  const hook = path.join(buildDir, 'mods', HOOK);
  if (!exists(hook)) return { ok: true, message: 'Čeština v tomto builde nie je zapnutá.' };
  try {
    await fs.rename(hook, path.join(buildDir, DISABLED_HOOK)).catch(async () => {
      await fs.rm(path.join(buildDir, DISABLED_HOOK), { force: true });
      await fs.rename(hook, path.join(buildDir, DISABLED_HOOK));
    });
    return { ok: true, message: 'Čeština je vypnutá.' };
  } catch (e) {
    return { ok: false, message: `Vypnutie zlyhalo: ${errorText(e)}` };
  }
}
