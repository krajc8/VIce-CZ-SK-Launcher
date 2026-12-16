import { tr, trExact, type Lang } from '../shared/i18n.js';

/**
 * Preklad rozhrania: texty v kóde sú slovenské a pri inom jazyku ich
 * MutationObserver prekladá priamo v DOM (texty aj title/placeholder/alt/aria-label).
 * Výstup hry a poznámky k vydaniam (<pre>) sa prekladajú len ako celý známy text,
 * vstupné polia sa nemenia.
 */

const ATTRS = ['title', 'placeholder', 'alt', 'aria-label'] as const;
const SKIP_TAGS = new Set(['SCRIPT', 'STYLE', 'TEXTAREA', 'INPUT', 'CODE']);

let lang: Lang = 'sk';
const done = new WeakMap<Node, string>();

function skipped(el: Element | null): boolean {
  return el === null || SKIP_TAGS.has(el.tagName) || el.closest('[translate="no"]') !== null;
}

function translateText(node: Text): void {
  const data = node.data;
  if (done.get(node) === data) return;
  const parent = node.parentElement;
  if (skipped(parent)) return;
  const inPre = parent?.closest('pre') !== null;
  const out = inPre ? (trExact(lang, data) ?? data) : tr(lang, data);
  done.set(node, out);
  if (out !== data) node.data = out;
}

function translateAttrs(el: Element): void {
  if (skipped(el)) return;
  for (const a of ATTRS) {
    const v = el.getAttribute(a);
    if (v === null || v === '') continue;
    const out = tr(lang, v);
    if (out !== v) el.setAttribute(a, out);
  }
}

function translateTree(root: Node): void {
  if (root.nodeType === Node.TEXT_NODE) {
    translateText(root as Text);
    return;
  }
  if (!(root instanceof Element) && !(root instanceof DocumentFragment)) return;
  if (root instanceof Element) translateAttrs(root);
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT | NodeFilter.SHOW_ELEMENT);
  for (let n = walker.nextNode(); n; n = walker.nextNode()) {
    if (n.nodeType === Node.TEXT_NODE) translateText(n as Text);
    else if (n instanceof Element) translateAttrs(n);
  }
}

let observer: MutationObserver | null = null;

/** Zapne preklad pre zvolený jazyk (pri 'sk' nerobí nič). Volá sa raz pri štarte. */
export function startTranslation(l: Lang): void {
  lang = l;
  document.documentElement.lang = l;
  if (l === 'sk' || observer) return;
  translateTree(document.body);
  document.title = tr(l, document.title);
  observer = new MutationObserver((records) => {
    for (const r of records) {
      if (r.type === 'characterData') translateText(r.target as Text);
      else if (r.type === 'attributes' && r.target instanceof Element) translateAttrs(r.target);
      else r.addedNodes.forEach((n) => translateTree(n));
    }
  });
  observer.observe(document.body, {
    subtree: true,
    childList: true,
    characterData: true,
    attributes: true,
    attributeFilter: [...ATTRS],
  });
}
