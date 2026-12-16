import { CS_PAIRS } from './i18n-cs.js';

/** Jazyk rozhrania launchera. Zdrojové texty v kóde sú slovenské. */
export type Lang = 'sk' | 'cs';

export const LANGS: ReadonlyArray<{ id: Lang; name: string }> = [
  { id: 'sk', name: 'Slovenčina' },
  { id: 'cs', name: 'Čeština' },
];

export function isLang(v: unknown): v is Lang {
  return v === 'sk' || v === 'cs';
}

/** LCID jazyka z inštalačky NSIS ($LANGUAGE): 1029 = čeština, 1051 = slovenčina. */
export function langFromLcid(lcid: string): Lang | null {
  const n = Number.parseInt(lcid.trim(), 10);
  if (n === 1029) return 'cs';
  if (n === 1051) return 'sk';
  return null;
}

interface Dict {
  exact: Map<string, string>;
  /** úseky podľa prvých dvoch znakov, v každom koši najdlhšie prvé */
  byPrefix: Map<string, string[]>;
}

let dict: Dict | null = null;
const cache = new Map<string, string>();
const CACHE_MAX = 5000;
const LETTER = /\p{L}/u;

function isLetter(ch: string | undefined): boolean {
  return ch !== undefined && LETTER.test(ch);
}

function buildDict(): Dict {
  const exact = new Map<string, string>();
  for (const line of CS_PAIRS.split('\n')) {
    const at = line.indexOf(' ⇒ ');
    if (at <= 0) continue;
    const sk = line.slice(0, at).trim();
    const cs = line.slice(at + 3).trim();
    if (sk !== '' && cs !== '' && sk !== cs) exact.set(sk, cs);
  }
  const byPrefix = new Map<string, string[]>();
  for (const k of exact.keys()) {
    if (k.length < 2) continue;
    const p = k.slice(0, 2);
    const list = byPrefix.get(p);
    if (list) list.push(k);
    else byPrefix.set(p, [k]);
  }
  for (const list of byPrefix.values()) list.sort((x, y) => y.length - x.length);
  return { exact, byPrefix };
}

/**
 * Nahradí známe úseky (statické časti šablón) v dlhšom texte. Najdlhší úsek vyhráva;
 * kde úsek začína/končí písmenom, nesmie byť súčasťou dlhšieho slova.
 */
function replaceSegments(d: Dict, text: string): string {
  let out = '';
  let i = 0;
  while (i < text.length) {
    let hit: string | null = null;
    const list = d.byPrefix.get(text.slice(i, i + 2));
    if (list) {
      for (const k of list) {
        if (!text.startsWith(k, i)) continue;
        if (isLetter(k[0]) && isLetter(text[i - 1])) continue;
        if (isLetter(k[k.length - 1]) && isLetter(text[i + k.length])) continue;
        hit = k;
        break;
      }
    }
    if (hit !== null) {
      out += d.exact.get(hit) ?? hit;
      i += hit.length;
    } else {
      out += text[i] ?? '';
      i += 1;
    }
  }
  return out;
}

function getDict(): Dict {
  if (!dict) dict = buildDict();
  return dict;
}

/** Celý text presne zo slovníka (bez prekladu úsekov); null = nie je v slovníku. */
export function trExact(lang: Lang, text: string): string | null {
  if (lang === 'sk') return null;
  const core = text.trim();
  const hit = getDict().exact.get(core);
  if (hit === undefined) return null;
  const start = text.indexOf(core);
  return text.slice(0, start) + hit + text.slice(start + core.length);
}

/** Preloží slovenský text do zvoleného jazyka (celý text alebo jeho známe úseky). */
export function tr(lang: Lang, text: string): string {
  if (lang === 'sk' || !/\p{L}/u.test(text)) return text;
  const cached = cache.get(text);
  if (cached !== undefined) return cached;
  let out = trExact(lang, text);
  if (out === null) {
    out = replaceSegments(getDict(), text);
  }
  if (cache.size >= CACHE_MAX) cache.clear();
  cache.set(text, out);
  return out;
}
