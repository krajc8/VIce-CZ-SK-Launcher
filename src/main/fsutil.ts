import { createHash } from 'node:crypto';
import { createReadStream, existsSync, promises as fs } from 'node:fs';
import path from 'node:path';

export function exists(p: string): boolean {
  return existsSync(p);
}

export async function isDir(p: string): Promise<boolean> {
  try {
    return (await fs.stat(p)).isDirectory();
  } catch {
    return false;
  }
}

export async function listDirs(root: string): Promise<string[]> {
  try {
    const entries = await fs.readdir(root, { withFileTypes: true });
    return entries.filter((e) => e.isDirectory()).map((e) => path.join(root, e.name));
  } catch {
    return [];
  }
}

export async function readText(p: string): Promise<string | null> {
  try {
    return (await fs.readFile(p, 'utf8')).replace(/^﻿/, '');
  } catch {
    return null;
  }
}

export function isRecord(v: unknown): v is Record<string, unknown> {
  return typeof v === 'object' && v !== null && !Array.isArray(v);
}

export async function readJson(p: string): Promise<unknown> {
  const t = await readText(p);
  if (t === null) return null;
  try {
    return JSON.parse(t) as unknown;
  } catch {
    return null;
  }
}

const hashCache = new Map<string, { key: string; hash: string }>();

/** SHA-256 súboru (malými písmenami), s cache podľa veľkosti a času zmeny. */
export async function sha256File(p: string): Promise<string | null> {
  let st;
  try {
    st = await fs.stat(p);
  } catch {
    return null;
  }
  const key = `${st.size}:${st.mtimeMs}`;
  const cached = hashCache.get(p.toLowerCase());
  if (cached && cached.key === key) return cached.hash;
  const hash = await new Promise<string>((resolve, reject) => {
    const h = createHash('sha256');
    createReadStream(p)
      .on('data', (c) => h.update(c))
      .on('error', reject)
      .on('end', () => resolve(h.digest('hex')));
  });
  hashCache.set(p.toLowerCase(), { key, hash });
  return hash;
}

export function stamp(): string {
  const d = new Date();
  const z = (n: number): string => String(n).padStart(2, '0');
  return `${d.getFullYear()}${z(d.getMonth() + 1)}${z(d.getDate())}-${z(d.getHours())}${z(d.getMinutes())}`;
}

export function errorText(e: unknown): string {
  return e instanceof Error ? e.message : String(e);
}
