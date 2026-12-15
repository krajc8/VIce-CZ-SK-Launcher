// Skopíruje HTML, CSS a obrázky UI do dist/renderer (TypeScript ich neprenáša).
import { cpSync, mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const src = join(root, 'src', 'renderer');
const out = join(root, 'dist', 'renderer');
mkdirSync(out, { recursive: true });
for (const f of ['index.html', 'styles.css', 'polish.css', 'assets']) {
  cpSync(join(src, f), join(out, f), { recursive: true });
}
cpSync(join(root, 'build', 'icon.ico'), join(out, 'assets', 'icon.ico'));
console.log('statické súbory -> dist/renderer');
