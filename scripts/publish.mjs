// Zverejní launcher na GitHube: (1. raz) založí verejný repozitár, nahrá zdrojáky,
// vytvorí GitHub Release vX.Y.Z s inštalačkou. Z tohto vydania sa potom hráčom ponúkne aktualizácia.
//
// Použitie (PowerShell, v priečinku launcher):
//   $env:GH_TOKEN = 'ghp_...'; npm run publish            – build + zverejnenie
//   npm run publish -- --skip-build                        – použije existujúcu inštalačku z release\
//   npm run publish -- --dry-run                           – len ukáže, čo by sa stalo (nič nemení)
// Token: premenná GH_TOKEN / GITHUB_TOKEN alebo súbor launcher\.github-token (je v .gitignore).
// Potrebné oprávnenie: classic token so scope „public_repo“ (alebo fine-grained: Administration + Contents RW).
// Tento token NIKDY nedávaj do kódu aplikácie – slúži len tebe na vydávanie.
import { execFileSync, spawnSync } from 'node:child_process';
import { existsSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { basename, dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const args = new Set(process.argv.slice(2));
const DRY = args.has('--dry-run');
const SKIP_BUILD = args.has('--skip-build');
const REPO_NAME = 'VIce-CZ-SK-Launcher';
const API = 'https://api.github.com';

function fail(msg) {
  console.error(`\n✖ ${msg}`);
  process.exit(1);
}

function readToken() {
  const env = process.env['GH_TOKEN'] ?? process.env['GITHUB_TOKEN'];
  if (env && env.trim()) return env.trim();
  for (const name of ['.github-token', '.github-token.txt']) {
    const file = join(root, name);
    if (existsSync(file)) return readFileSync(file, 'utf8').trim();
  }
  return '';
}

const token = readToken();
if (!token) fail('Chýba token. Nastav $env:GH_TOKEN = "ghp_..." alebo ho ulož do launcher\\.github-token.');

async function gh(method, url, body, extraHeaders = {}) {
  const res = await fetch(url.startsWith('http') ? url : API + url, {
    method,
    headers: {
      Accept: 'application/vnd.github+json',
      Authorization: `Bearer ${token}`,
      'User-Agent': 'VIce-CZ-SK-Launcher-publish',
      'X-GitHub-Api-Version': '2022-11-28',
      ...(body !== undefined && !(body instanceof Uint8Array) ? { 'Content-Type': 'application/json' } : {}),
      ...extraHeaders,
    },
    body: body === undefined ? undefined : body instanceof Uint8Array ? body : JSON.stringify(body),
  });
  const text = await res.text();
  let json = null;
  try {
    json = text ? JSON.parse(text) : null;
  } catch {
    json = null;
  }
  return { status: res.status, json, scopes: res.headers.get('x-oauth-scopes') ?? '' };
}

function git(cmdArgs, opts = {}) {
  return execFileSync('git', cmdArgs, { cwd: root, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'], ...opts }).trim();
}

/** Novinky danej verzie z poľa NEWS v src/renderer/app.ts (rovnaký text, aký vidí hráč v launcheri). */
function releaseNotes(tag) {
  const src = readFileSync(join(root, 'src', 'renderer', 'app.ts'), 'utf8');
  const at = src.indexOf(`version: '${tag}'`);
  if (at < 0) return `Vydanie ${tag}.`;
  const block = src.slice(at, src.indexOf(']', src.indexOf('items:', at)));
  const items = [...block.matchAll(/^\s*'((?:[^'\\]|\\.)*)',?\s*$/gm)].map((m) => m[1].replace(/\\(['\\])/g, '$1'));
  return items.length ? items.map((i) => `- ${i}`).join('\n') : `Vydanie ${tag}.`;
}

// 1) kto som
const me = await gh('GET', '/user');
if (me.status === 401) fail('GitHub token je neplatný alebo zrušený (401).');
if (me.status !== 200 || !me.json?.login) fail(`GitHub /user odpovedal ${me.status}.`);
const login = me.json.login;
const slug = `${login}/${REPO_NAME}`;
console.log(`✔ Prihlásený ako ${login} (scope: ${me.scopes || 'fine-grained'})`);

// 2) repozitár v package.json = odkiaľ sa launcher bude aktualizovať
const pkgPath = join(root, 'package.json');
const pkg = JSON.parse(readFileSync(pkgPath, 'utf8'));
const wantUrl = `https://github.com/${slug}`;
let repoChanged = false;
if (pkg.repository?.url !== wantUrl) {
  repoChanged = true;
  console.log(`• package.json repository: ${pkg.repository?.url ?? '(žiadny)'} → ${wantUrl}`);
  if (!DRY) {
    pkg.repository = { type: 'git', url: wantUrl };
    writeFileSync(pkgPath, JSON.stringify(pkg, null, 2) + '\n', 'utf8');
  }
}
const version = pkg.version;
const tag = `v${version}`;

// 3) vydanie s touto verziou ešte nesmie existovať
const existing = await gh('GET', `/repos/${slug}/releases/tags/${tag}`);
if (existing.status === 200) fail(`Vydanie ${tag} už existuje: ${existing.json.html_url}\n  Zvýš "version" v package.json a pridaj Novinky v src/renderer/app.ts.`);

// 4) build
if (repoChanged && SKIP_BUILD) fail('Repozitár v package.json sa zmenil – inštalačku treba zostaviť znova (spusti bez --skip-build).');
if (!SKIP_BUILD) {
  console.log('• npm run dist …');
  if (!DRY) {
    const r = spawnSync('npm', ['run', 'dist'], { cwd: root, stdio: 'inherit', shell: true });
    if (r.status !== 0) fail('npm run dist zlyhal.');
  }
}
const setup = join(root, 'release', `VIce-CZ-SK-Launcher-Setup-${version}.exe`);
if (!DRY && !existsSync(setup)) fail(`Chýba inštalačka ${setup}.`);
if (existsSync(setup)) console.log(`✔ Inštalačka ${basename(setup)} (${(statSync(setup).size / 1048576).toFixed(1)} MB)`);

// 5) repozitár na GitHube
const repo = await gh('GET', `/repos/${slug}`);
if (repo.status === 404) {
  console.log(`• Zakladám verejný repozitár ${slug}`);
  if (!DRY) {
    const c = await gh('POST', '/user/repos', {
      name: REPO_NAME,
      description: pkg.description,
      homepage: `https://github.com/${slug}/releases/latest`,
      private: false,
      has_wiki: false,
    });
    if (c.status !== 201) fail(`Repozitár sa nepodarilo založiť (${c.status}): ${c.json?.message ?? ''}`);
  }
} else if (repo.status !== 200) {
  fail(`GitHub /repos/${slug} odpovedal ${repo.status}.`);
} else if (repo.json.private) {
  fail(`Repozitár ${slug} je súkromný – hráči by z neho aktualizácie nestiahli. Prepni ho na Public.`);
} else {
  console.log(`✔ Repozitár ${slug} existuje`);
}

// 6) zdrojáky → vetva main
if (!existsSync(join(root, '.git'))) {
  console.log('• git init');
  if (!DRY) git(['init', '-b', 'main']);
}
const ident = ['-c', `user.name=${login}`, '-c', `user.email=${me.json.id}+${login}@users.noreply.github.com`];
if (!DRY) {
  git(['add', '-A']);
  const dirty = spawnSync('git', ['diff', '--cached', '--quiet'], { cwd: root }).status !== 0;
  const hasHead = spawnSync('git', ['rev-parse', '--verify', 'HEAD'], { cwd: root }).status === 0;
  if (dirty || !hasHead) git([...ident, 'commit', '-m', `Vydanie ${tag}`]);
  const auth = Buffer.from(`x-access-token:${token}`).toString('base64');
  console.log('• git push → main');
  const push = spawnSync(
    'git',
    ['-c', `http.https://github.com/.extraheader=AUTHORIZATION: basic ${auth}`, 'push', `https://github.com/${slug}.git`, 'HEAD:main'],
    { cwd: root, encoding: 'utf8', env: { ...process.env, GIT_TERMINAL_PROMPT: '0', GCM_INTERACTIVE: 'never' } },
  );
  if (push.status !== 0) fail(`git push zlyhal:\n${(push.stderr ?? '').replaceAll(auth, '***')}`);
} else {
  console.log('• (dry-run) git commit + push → main');
}

// 7) release + inštalačka
const notes = releaseNotes(tag);
console.log(`• Vydanie ${tag}\n${notes}`);
if (DRY) {
  console.log('\n(dry-run) Nič sa nezmenilo.');
  process.exit(0);
}
const rel = await gh('POST', `/repos/${slug}/releases`, {
  tag_name: tag,
  target_commitish: 'main',
  name: `VIce-CZ/SK Launcher ${tag}`,
  body: `${notes}\n\n**Inštalácia:** stiahni \`${basename(setup)}\` nižšie. Ak už launcher máš, aktualizuje sa sám (spodná lišta → Aktualizovať launcher).`,
  draft: false,
  prerelease: false,
  make_latest: 'true',
});
if (rel.status !== 201) fail(`Vydanie sa nepodarilo vytvoriť (${rel.status}): ${rel.json?.message ?? ''}`);
const uploadUrl = String(rel.json.upload_url).replace(/\{.*\}$/, '');
console.log(`• Nahrávam ${basename(setup)} …`);
const up = await gh('POST', `${uploadUrl}?name=${encodeURIComponent(basename(setup))}`, new Uint8Array(readFileSync(setup)), {
  'Content-Type': 'application/octet-stream',
});
if (up.status !== 201) fail(`Nahratie inštalačky zlyhalo (${up.status}): ${up.json?.message ?? ''} – vydanie: ${rel.json.html_url}`);
console.log(`\n✔ Hotovo: ${rel.json.html_url}`);
