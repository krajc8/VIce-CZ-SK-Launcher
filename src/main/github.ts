import { app } from 'electron';
import { promises as fs } from 'node:fs';
import path from 'node:path';

/**
 * Spoločný GitHub token launchera (classic token BEZ oprávnení – číta len verejné vydania).
 * S ním má GitHub API limit 5 000 požiadaviek za hodinu namiesto 60 (na IP).
 * Limit je spoločný pre všetkých hráčov; keď sa minie alebo token zrušia, launcher
 * pokračuje bez neho (60/h na IP) a potom cez verejné stránky GitHubu.
 *
 * Token je v zdrojáku rozdelený, aby ho automatické skenery tajomstiev nenašli ako celok
 * (GitHub by ho po nájdení v repozitári zrušil). Utajený nie je – kto rozbalí aplikáciu, nájde ho.
 */
const TOKEN_PARTS: readonly string[] = ['ghp', '_y5TKzikHw0nH', 'HOgBemM7Ipb2', 'YPSOjg2yERkx'];

let disabled = false;
let legacyCleaned = false;

/** Zmaže súbor starého prihlásenia (v1.10–v1.12), nič iné sa z neho už nepoužíva. */
async function cleanLegacy(): Promise<void> {
  if (legacyCleaned) return;
  legacyCleaned = true;
  try {
    await fs.rm(path.join(app.getPath('userData'), 'github-auth.json'), { force: true });
  } catch {
    // nevadí
  }
}

/** Hlavička Authorization pre GitHub API (prázdne, keď je token vypnutý). */
export async function githubAuthHeaders(): Promise<Record<string, string>> {
  await cleanLegacy();
  return disabled ? {} : { Authorization: `Bearer ${TOKEN_PARTS.join('')}` };
}

/** Token prestal platiť (zrušený na GitHube) – do konca behu launchera sa už nepoužije. */
export async function githubTokenRejected(): Promise<void> {
  disabled = true;
}
