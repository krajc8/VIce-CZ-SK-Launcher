/**
 * Záznam launchera o dokončenej príprave shaderov (`<cache>/sk-prepared.json`).
 * Vnútorné súbory cache sa medzi verziami VODKA menia (1.4.2: shaders.data/blobs.data, starší
 * created-shaders.bin + warm-manifest-v1.bin), preto si launcher úspešný koniec prípravy pamätá sám.
 */
import { promises as fs } from 'node:fs';
import path from 'node:path';
import { isRecord, readText } from './fsutil';

export type PrepareMode = 'fast' | 'balanced' | 'full';

export interface PrepareMark {
  mode: PrepareMode;
  /** čas dokončenia (ms) */
  at: number;
}

const FILE = 'sk-prepared.json';
const MODES: readonly PrepareMode[] = ['fast', 'balanced', 'full'];

export async function writePrepareMark(cacheDir: string, mode: PrepareMode): Promise<void> {
  const mark: PrepareMark = { mode, at: Date.now() };
  await fs.mkdir(cacheDir, { recursive: true });
  await fs.writeFile(path.join(cacheDir, FILE), JSON.stringify(mark, null, 2), 'utf8');
}

export async function readPrepareMark(cacheDir: string): Promise<PrepareMark | null> {
  const raw = await readText(path.join(cacheDir, FILE));
  if (raw === null) return null;
  try {
    const v: unknown = JSON.parse(raw);
    if (!isRecord(v)) return null;
    const mode = MODES.find((m) => m === v['mode']);
    const at = v['at'];
    return mode && typeof at === 'number' && Number.isFinite(at) ? { mode, at } : null;
  } catch {
    return null;
  }
}
