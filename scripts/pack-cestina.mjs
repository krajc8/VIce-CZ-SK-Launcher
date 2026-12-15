// Pribalí aktuálnu češtinu do resources/cestina (lt_ui.bin + lt_hook.dll + cestina.json).
// Zdroj: tools/SubtitleTranslator/czpack/lt_ui.bin (výstup `relocalize.py build`)
//        a lt_hook.dll z nainštalovaného buildu alebo pôvodného CZ modu.
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { copyFileSync, existsSync, mkdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const project = join(root, '..');
const tool = join(project, 'tools', 'SubtitleTranslator');
const out = join(root, 'resources', 'cestina');
mkdirSync(out, { recursive: true });

const pack = join(tool, 'czpack', 'lt_ui.bin');
if (!existsSync(pack)) throw new Error(`Chýba ${pack} – spusti najprv relocalize.py build.`);
const hookCandidates = [
  join(project, 'Larp-1.4', 'mods', 'lt_hook.dll'),
  join(homedir(), 'Downloads', 'GTA VI CZ', 'GTA VI CZ', 'mods', 'lt_hook.dll'),
];
const hook = hookCandidates.find((p) => existsSync(p));
if (!hook) throw new Error('Nenašiel sa lt_hook.dll.');

copyFileSync(pack, join(out, 'lt_ui.bin'));
copyFileSync(hook, join(out, 'lt_hook.dll'));

const sha = (p) => createHash('sha256').update(readFileSync(p)).digest('hex');

// Štatistiku spočíta Python modul larpack (rovnaký, aký balík vyrába).
const py = join(tool, '.venv', 'Scripts', 'python.exe');
const code = [
  'import json,sys',
  'from pathlib import Path as P',
  'from larpack import LarPack',
  "a=LarPack.load(P('czpack/cz-original.bin')).texts",
  "b=LarPack.load(P('czpack/lt_ui.bin')).texts",
  "s=json.load(open('czpack/cz-gemini.json',encoding='utf-8'))",
  'print(json.dumps({"total":len(b),"fixed":sum(1 for k,v in b.items() if a.get(k)!=v),"checked":len(s)}))',
].join('\n');
const stats = JSON.parse(execFileSync(py, ['-X', 'utf8', '-c', code], { cwd: tool, encoding: 'utf8' }).trim());

const mtime = statSync(pack).mtime;
const z = (n) => String(n).padStart(2, '0');
const version = `${mtime.getFullYear()}.${z(mtime.getMonth() + 1)}.${z(mtime.getDate())}-${z(mtime.getHours())}${z(mtime.getMinutes())}`;
const manifest = {
  version,
  date: mtime.toISOString(),
  totalTexts: stats.total,
  fixedTexts: stats.fixed,
  checkedKeys: stats.checked,
  ltUiSha256: sha(join(out, 'lt_ui.bin')),
  hookSha256: sha(join(out, 'lt_hook.dll')),
};
writeFileSync(join(out, 'cestina.json'), JSON.stringify(manifest, null, 2));
console.log('čeština pribalená:', manifest);
