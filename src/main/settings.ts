import { app } from 'electron';
import { promises as fs, statSync, readFileSync } from 'node:fs';
import path from 'node:path';
import type { Settings } from '../shared/types';
import { exists, isRecord, readJson } from './fsutil';
import { isLang, langFromLcid, type Lang } from '../shared/i18n';

const GAME_EXE = 'game_scarlett_master.exe';

function settingsPath(): string {
  return path.join(app.getPath('userData'), 'settings.json');
}

function detectGameDir(): string {
  const candidates = ['C:\\Games\\GTA-VI', 'D:\\Games\\GTA-VI', 'E:\\Games\\GTA-VI', 'C:\\GTA-VI', 'D:\\GTA-VI'];
  return candidates.find((d) => exists(path.join(d, GAME_EXE))) ?? '';
}

export function isGameDir(dir: string): boolean {
  return dir !== '' && exists(path.join(dir, GAME_EXE));
}

function defaultBuildsDir(gameDir: string): string {
  if (gameDir) return path.join(path.dirname(gameDir), 'GTA-VI-Builds');
  return path.join(app.getPath('home'), 'GTA-VI-Builds');
}

function defaults(): Settings {
  const gameDir = detectGameDir();
  return {
    gameDir,
    buildsDir: defaultBuildsDir(gameDir),
    extraBuildDirs: [],
    includeTest: true,
    autoCzech: true,
    czechSourceDir: '',
    larpPreset: 'series-x',
    lastBuildId: '',
    checkBeforeLaunch: true,
    useCommon: false,
    common: {},
    commonTier: '',
    tierOverride: false,
    language: 'sk',
    installLangStamp: '',
    trayWhilePlaying: true,
  };
}

function str(v: unknown, fallback: string): string {
  return typeof v === 'string' ? v : fallback;
}

function bool(v: unknown, fallback: boolean): boolean {
  return typeof v === 'boolean' ? v : fallback;
}

function strRecord(v: unknown): Record<string, string> {
  const out: Record<string, string> = {};
  if (!isRecord(v)) return out;
  for (const [k, x] of Object.entries(v)) if (typeof x === 'string' && /^[a-z_]+$/.test(k)) out[k] = x;
  return out;
}

export function sanitize(raw: unknown): Settings {
  const d = defaults();
  if (!isRecord(raw)) return d;
  const extra = Array.isArray(raw['extraBuildDirs'])
    ? raw['extraBuildDirs'].filter((x): x is string => typeof x === 'string' && x.trim() !== '')
    : d.extraBuildDirs;
  const preset = raw['larpPreset'] === 'series-s' ? 'series-s' : 'series-x';
  const gameDir = str(raw['gameDir'], d.gameDir);
  return {
    gameDir,
    buildsDir: str(raw['buildsDir'], '') || defaultBuildsDir(gameDir),
    extraBuildDirs: extra,
    includeTest: bool(raw['includeTest'], d.includeTest),
    autoCzech: bool(raw['autoCzech'], d.autoCzech),
    czechSourceDir: str(raw['czechSourceDir'], d.czechSourceDir),
    larpPreset: preset,
    lastBuildId: str(raw['lastBuildId'], d.lastBuildId),
    checkBeforeLaunch: bool(raw['checkBeforeLaunch'], d.checkBeforeLaunch),
    useCommon: bool(raw['useCommon'], d.useCommon),
    common: strRecord(raw['common']),
    commonTier: str(raw['commonTier'], d.commonTier),
    tierOverride: bool(raw['tierOverride'], d.tierOverride),
    language: isLang(raw['language']) ? raw['language'] : d.language,
    installLangStamp: str(raw['installLangStamp'], d.installLangStamp),
    trayWhilePlaying: bool(raw['trayWhilePlaying'], d.trayWhilePlaying),
  };
}

let current: Settings | null = null;

/**
 * Jazyk zvolený v inštalačke: NSIS ho pri ručnej (nie tichej) inštalácii zapíše
 * do install-lang.txt vedľa exe. Prevezme sa raz za každý nový zápis súboru,
 * potom platí voľba z Nastavení.
 */
function installerLanguage(): { lang: Lang; stamp: string } | null {
  try {
    const file = path.join(path.dirname(app.getPath('exe')), 'install-lang.txt');
    const raw = readFileSync(file, 'utf8');
    const lang = langFromLcid(raw);
    if (!lang) return null;
    return { lang, stamp: `${raw.trim()}@${statSync(file).mtimeMs}` };
  } catch {
    return null;
  }
}

export async function loadSettings(): Promise<Settings> {
  if (current) return current;
  current = sanitize(await readJson(settingsPath()));
  const inst = installerLanguage();
  if (inst && inst.stamp !== current.installLangStamp) {
    current = await saveSettings({ ...current, language: inst.lang, installLangStamp: inst.stamp });
  }
  return current;
}

export async function saveSettings(s: Settings): Promise<Settings> {
  current = sanitize(s);
  await fs.mkdir(path.dirname(settingsPath()), { recursive: true });
  await fs.writeFile(settingsPath(), JSON.stringify(current, null, 2), 'utf8');
  return current;
}
