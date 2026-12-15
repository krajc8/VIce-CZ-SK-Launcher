# VIce-CZ/SK Launcher – vývojárska dokumentácia

Prehľad pre hráčov je v [README](../README.md).

Windows launcher pre slovenských hráčov (Electron + striktný TypeScript):

- **Buildy:** nájde nainštalované VODKA a LarpCity buildy (priečinok hry, priečinok buildov, AmericasLauncher),
  stiahne a nainštaluje ľubovoľnú verziu z oficiálnych vydaní a aktualizuje existujúci build na mieste.
  Pri aktualizácii ostanú uloženia, cache, nastavenia aj čeština.
  - VODKA: GitHub `skuza-oss/vodka` (záloha `git.gtahub.st/skuza/vodka`), balík `vodka-win64.zip`.
  - vodka-rdna (VODKA pre AMD): GitHub `VGLALALA/vodka-rdna`, balík `vodka-rdna-win64.zip`.
  - larp-amd (iceboerg00): GitHub `iceboerg00/larp-amd`, balík `larp-amd-<verzia>.zip`, spúšťa sa `launcher.cmd`.
  - victory-bogdy (ByBogdy): GitHub `ByBogdy/victory-bogdy`, balík `victory-bogdy-v<verzia>-windows-x64-*.zip`,
    spúšťa sa `PLAY.cmd` (launcher zapíše `game-folder.txt`). Potrebuje PowerShell 7 (`pwsh`), uloženia sú
    v `%LOCALAPPDATA%\VIctoryBogdy\data`.
  - Zoznam vydaní z GitHubu: API s ETag (odpoveď 304 sa nepočíta do limitu 60/h), pri limite 403/429 záložne
    `releases.atom` + `expanded_assets` (aj s SHA-256), inak posledný zoznam z `releases-cache.json` v dátach
    launchera. Aktualizácia sa ponúkne len na novšiu verziu, nikdy nie na staršiu.
  - Spoločný GitHub token (`src/main/github.ts`, classic token BEZ oprávnení, rovnaký pre všetkých hráčov):
    limit API 5 000/h spoločne. Pri 403/429 (limit minutý) sa požiadavka zopakuje bez tokenu (60/h na IP),
    pri 401 (token zrušený) sa do konca behu vypne. Prihlásenie v aplikácii nie je. Nový token: GitHub →
    Settings → Developer settings → Tokens (classic) → bez zaškrtnutých oprávnení → vymeniť `TOKEN_PARTS`.
  - Pred každým spustením hry launcher overí aktualizáciu buildu (Nastavenia → „Pred každým spustením…“, max. 12 s,
    bez internetu sa hra spustí normálne) a ponúkne „Aktualizovať a hrať“ / „Hrať bez aktualizácie“.
  - LarpCity: len `git.larpcity.xyz/larpcity/larp` (GitHub `larpcity/larp` zmazal DMCA), varianty AMD / NVIDIA / Intel Arc.
  - Každý balík sa pred inštaláciou overí cez SHA-256 (`SHA256SUMS.txt` alebo digest z GitHubu). Bez súčtu sa neinštaluje.
  - Nový LarpCity build prevezme uloženia a nastavenia staršieho skriptom `update-from-old-folder.ps1 -Mode Copy`.
    Nový VODKA / vodka-rdna build prevezme `launcher-config.json`. Nový larp-amd skopíruje `data`, `cache`,
    `game-dir.txt` a `*.ini`; aktualizácia larp-amd neprepíše `options.ini` ani `bindings.ini`.
- **Rebríček PortWatch:** skóre, FPS, testeri a pády/h z `portwatch-vi.xyz/data/community.json`
  (cache 10 min). Skóre je aj pri nainštalovaných buildoch, vo výbere buildu a na Domove.
- **Čeština jedným kliknutím** do ktoréhokoľvek buildu, alebo naraz do všetkých. Rozmiestnenie je rovnaké
  ako pri pôvodnom CZ mode: `mods\lt_hook.dll` a `lt_ui.bin` v `packs\`, `mods\` a koreni. Vypnutie len
  odloží hook ako `CZ-disabled-lt_hook.dll`.
- **Hrať:** VODKA a vodka-rdna sa spúšťajú **priamo bez ich launchera** (režim Series X / S):
  launcher nastaví premenné `LARP_*` z `launcher-config.json` a spustí
  `vodka.exe run <hra>\game_scarlett_master.exe --execute --console … -- -skipToIIS`, rovnako ako
  `vodka-launcher.exe` (`launcher/src-tauri/src/process/environment.rs`, GPL-3.0). Voľba „Launcher VODKA“ otvorí
  ich pôvodný launcher. larp-amd spúšťa `launcher.cmd`, LarpCity `series-x.cmd` alebo `series-s.cmd`.
- **⚙ Nastavenia hry (VODKA):** spúšťacie voľby sa ukladajú do `launcher-config.json` (ten istý súbor ako ich
  launcher), grafika (upscaler, limit FPS, hustota premávky…) do `<data>\7952987A\settings.ini`, ktorý číta
  `vodka.exe` aj menu F10. Runtime (D3D12, FSR, XeSS, SDL3, pri NVIDIA DLSS a Streamline) sťahuje skript
  portu `scripts\get-runtimes.ps1` s overením SHA-256. Chýbajúce odporúčané sa stiahnu samy pred prvou hrou.
  Tlačidlo „Pripraviť shadery vopred“ spustí `vodka.exe prepare-shaders`.
- **⚙ Nastavenia hry (ostatné porty – LarpCity, larp-amd, VIctory Bogdy, automatické):** rovnaké skupiny ako pri
  VODKA (Výkon, Zobrazenie, Obraz, Ovládač, Pokročilé) so slovenskými názvami (`src/main/ini.ts`). Grafika ide do
  `data\7952987A\settings.ini` (pri VIctory Bogdy `%LOCALAPPDATA%\VIctoryBogdy\data\7952987A\settings.ini`),
  spúšťač do `options.ini` / `controls.ini`. Možnosti sa berú z komentárov portu („Values: …“). Ak port ešte
  nebežal, súbor sa pri prvom uložení vytvorí zo vzoru (`resources/templates/larp-settings.ini`, všetko `default`;
  pri VIctory Bogdy z jeho `scripts\default-settings.ini`). Všetky ostatné hodnoty sú v „Všetky nastavenia zo súborov“.
- **Nastavenia hry pre všetky porty** (menu PC a hra): stupne kvality Nízka / Stredná / Vysoká / Ultra sa odomknú
  podľa VRAM a RAM (8/16, 12/16, 16/32 GB, ako vo VODKA). Spoločné hodnoty (`Settings.common`) sa prekladajú na kľúče
  portu (`VODKA_SIMPLE`, `INI_SIMPLE`, aliasy `COMMON_ALIASES` v `app.ts`, napr. XeSS → FSR, keď ho port nemá).
  Profil Series X/S sa uloží ako spôsob spustenia buildu. „Používať pre všetky porty“ ich zapíše pred každým spustením.
- **Kontrola PC** (`src/main/pcsetup.ts`): karta, VRAM (register `HardwareInformation.qwMemorySize`), ovládač
  (Adrenalin `RadeonSoftwareVersion`, minimum podľa portu – vodka-rdna 26.11.2), RAM, pagefile, voľné miesto,
  výnimky Defendera pre cache shaderov, herný režim, napájanie, PowerShell 7 pre VIctory. Opravy so správcom sa spustia
  naraz s jednou výzvou UAC. Výnimky Defendera bez správcu nevidno, preto si launcher pridané ukladá do `pcsetup.json`.
- **Spodná lišta:** vľavo stav samotného launchera (aktuálna verzia / dostupná aktualizácia s dátumom vydania
  a tlačidlom Aktualizovať launcher / priebeh sťahovania), vpravo Pripraviť shadery (VODKA `prepare-shaders`,
  VIctory `PREPARAR.cmd`) a Hrať pre otvorený port alebo vybraný build. Aktualizácie portov ukazuje pruh navrchu.
- **Aktualizácie launchera** (`src/main/selfupdate.ts`): kontrola pri štarte, každé 4 h a tlačidlom Skontrolovať
  vľavo dole. Číta najnovšie (nie prerelease) vydanie repozitára `LAUNCHER_REPO`, stiahne priloženú `.exe`
  inštalačku do `%TEMP%\vice-launcher-update`, overí veľkosť a SHA-256 (ak ho GitHub uvádza), spustí ju potichu
  (`/S --updated --force-run` – NSIS nainštaluje do toho istého priečinka a launcher znova otvorí) a launcher zavrie.
  Keď je GitHub API obmedzené, verziu zistí z verejnej stránky `/releases/latest` a `releases.atom`.

- **Logá portov** (`src/main/portart.ts`): oficiálne logo z GitHub repozitára portu (overené cesty pre VODKA,
  vodka-rdna a victory-bogdy, inak súbor `logo.*` / `icon.*` z repozitára), keď ho port nemá, avatar autora.
  Ukladá sa do `userData/port-art` na 7 dní, renderer ho dostane ako `data:` URL. LarpCity (mimo GitHubu) ostáva dlaždica.


## Vývoj

```
npm install
npm run typecheck      # kontrola typov
npm start              # zostaví a spustí launcher
npm run cestina        # pribalí aktuálny czpack\lt_ui.bin do resources\cestina
npm run dist           # inštalačka release\VIce-CZ-SK-Launcher-Setup-<verzia>.exe
```

Novú verziu vydáš tak, že spustíš `npm run bump` (zvýši `version` v `package.json`) a potom `npm run dist`.

### Číslovanie verzií

Prvé verejné vydanie je **1.0.0**. Každé ďalšie zvýši posledné číslo o 1; druhé a tretie číslo idú len 0–9:

```
1.0.0 → 1.0.1 → … → 1.0.9 → 1.1.0 → … → 1.9.9 → 2.0.0
```

`npm run bump` to spraví sám (`npm run bump -- --dry-run` len ukáže ďalšiu verziu).

### Zverejnenie na GitHube (aktualizácie pre hráčov)

Všetko robí jeden príkaz `npm run publish` (`scripts/publish.mjs`):

1. Raz: GitHub účet + token na vydávanie: GitHub → Settings → Developer settings → Personal access tokens →
   Tokens (classic) → Generate, zaškrtni **public_repo**. Ulož ho do `launcher\.github-token` (je v `.gitignore`)
   alebo do `$env:GH_TOKEN`. Tento token nikdy nedávaj do kódu aplikácie.
2. Pri každej verzii: `npm run bump`, pridaj Novinky (`NEWS` v `src/renderer/app.ts`) a spusti
   `npm run publish`. Skript:
   - zistí tvoj GitHub účet a zapíše `repository` do `package.json` (odtiaľ launcher berie, kde hľadať aktualizácie),
   - zostaví inštalačku (`npm run dist`; `--skip-build` použije hotovú),
   - prvýkrát založí **verejný** repozitár `<účet>/VIce-CZ-SK-Launcher`,
   - commitne a pushne zdrojáky do vetvy `main`,
   - vytvorí release `v<verzia>` s Novinkami a priloží `VIce-CZ-SK-Launcher-Setup-<verzia>.exe`.
   `npm run publish -- --dry-run` len vypíše, čo by spravil.
3. Do 4 hodín (alebo hneď po kliku na Skontrolovať) všetci hráči uvidia v spodnej lište „Dostupná aktualizácia launchera“.

Ručne to ide tiež: Releases → Draft a new release, tag `v<verzia>` (musí sedieť s `version`), priložiť inštalačku,
nezaškrtávať „pre-release“ (tie sa hráčom neponúkajú).

Inštalačka nie je podpísaná, Windows SmartScreen preto pri ručnom spustení môže varovať. Aktualizácie cez launcher sa to netýka (stiahnutý súbor nemá značku „z internetu“).

Skúšobne: `SK_SMOKE_LAUNCHER_REPO=<owner/repo>` a `SK_SMOKE_LAUNCHER_VER=1.0.0` nasimulujú dostupnú aktualizáciu,
`SK_SMOKE_LAUNCHER_INSTALL=1` ju aj stiahne (vo vývojovom režime sa nespúšťa).

Skúšobný beh bez klikania: `SK_SMOKE=<priečinok>` vypíše buildy a vydania a uloží snímky okna.
`SK_SMOKE_INSTALL=vodka:v0.7.4` k tomu otestuje inštaláciu, aktualizáciu a češtinu v `<priečinok>\builds`.
