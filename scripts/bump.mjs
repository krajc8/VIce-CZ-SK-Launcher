// Zvýši verziu launchera podľa schémy projektu: každé číslo okrem prvého ide 0–9, potom pretečie.
//   1.0.0 → 1.0.1 → … → 1.0.9 → 1.1.0 → … → 1.9.9 → 2.0.0
// Použitie (v priečinku launcher):
//   npm run bump              – zapíše novú verziu do package.json a package-lock.json
//   npm run bump -- --dry-run – len vypíše, aká verzia by nasledovala
// Potom doplň Novinky (NEWS v src/renderer/app.ts) a spusti npm run publish.
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const DRY = process.argv.includes('--dry-run');

/** Nasledujúca verzia; vráti null pri verzii mimo schémy (napr. 1.15.0). */
export function nextVersion(v) {
  const m = /^(\d+)\.(\d)\.(\d)$/.exec(v);
  if (!m) return null;
  let [major, minor, patch] = [Number(m[1]), Number(m[2]), Number(m[3])];
  patch += 1;
  if (patch > 9) {
    patch = 0;
    minor += 1;
    if (minor > 9) {
      minor = 0;
      major += 1;
    }
  }
  return `${major}.${minor}.${patch}`;
}

function setVersion(file, from, to) {
  if (!existsSync(file)) return;
  const json = JSON.parse(readFileSync(file, 'utf8'));
  if (json.version !== from) return;
  json.version = to;
  if (json.packages?.['']?.version === from) json.packages[''].version = to;
  writeFileSync(file, JSON.stringify(json, null, 2) + '\n', 'utf8');
}

function main() {
  const pkgPath = join(root, 'package.json');
  const current = JSON.parse(readFileSync(pkgPath, 'utf8')).version;
  const next = nextVersion(current);
  if (!next) {
    console.error(`✖ Verzia ${current} nie je v tvare X.Y.Z s Y, Z od 0 do 9.`);
    process.exit(1);
  }
  if (DRY) {
    console.log(`${current} → ${next} (dry-run, nič sa nezmenilo)`);
  } else {
    setVersion(pkgPath, current, next);
    setVersion(join(root, 'package-lock.json'), current, next);
    console.log(`✔ ${current} → ${next}\n  Teraz doplň Novinky pre v${next} (NEWS v src/renderer/app.ts) a spusti npm run publish.`);
  }
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) main();
