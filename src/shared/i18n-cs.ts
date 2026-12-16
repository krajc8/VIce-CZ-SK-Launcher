/**
 * Český slovník launchera: každý riadok je „slovenský text ⇒ český text“.
 * Kľúče sú presné texty (alebo statické časti šablón) zo zdrojákov – i18n.ts
 * ich hľadá v celom texte aj ako úseky vnútri dlhších viet.
 * Pri novom texte v UI sem stačí doplniť riadok.
 */
export const CS_PAIRS = String.raw`
Vetva larp s vlastným D3D12 rendererom – VODKA a porty postavené na ňom (vodka-rdna, VIctory) ⇒ Větev larp s vlastním D3D12 rendererem – VODKA a porty postavené na něm (vodka-rdna, VIctory)
Pôvodný larp (LarpCity) a jeho priame forky, napr. larp-amd ⇒ Původní larp (LarpCity) a jeho přímé forky, např. larp-amd
Nové z PortWatch ⇒ Nové z PortWatch
Pridané automaticky – porty, ktoré sa v rebríčku PortWatch dostali vysoko ⇒ Přidané automaticky – porty, které se v žebříčku PortWatch dostaly vysoko
Prvé spustenie: zostavuje sa shader cache (desiatky minút, okolo 800 MB). Hra môže pri tom raz spadnúť – spusti ju znova, hotová časť cache sa zachová. ⇒ První spuštění: sestavuje se shader cache (desítky minut, kolem 800 MB). Hra může při tom jednou spadnout – spusť ji znovu, hotová část cache se zachová.
Grafiku (rozlíšenie, upscaler XeSS/FSR, limit FPS), ovládač aj runtime nastavíš tu v launcheri cez ⚙ Nastavenia hry – launcher VODKA netreba. F9 zobrazí výkonový panel, F10 menu nastavení v hre. ⇒ Grafiku (rozlišení, upscaler XeSS/FSR, limit FPS), ovladač i runtime nastavíš tady v launcheru přes ⚙ Nastavení hry – launcher VODKA není potřeba. F9 zobrazí výkonový panel, F10 menu nastavení ve hře.
VODKA upravená pre karty AMD Radeon (RDNA 2/3). Podľa PortWatch najrýchlejší port pre Radeony. Prvé spustenie zostavuje shadery a môže raz spadnúť – stačí spustiť znova. ⇒ VODKA upravená pro karty AMD Radeon (RDNA 2/3). Podle PortWatch nejrychlejší port pro Radeony. První spuštění sestavuje shadery a může jednou spadnout – stačí spustit znovu.
Spúšťa sa priamo (Series X / S) bez launchera VODKA; ich launcher ostáva ako voľba „Launcher VODKA“. ⇒ Spouští se přímo (Series X / S) bez launcheru VODKA; jejich launcher zůstává jako volba „Launcher VODKA“.
Pôvodný port VODKA – D3D12, XeSS/FSR, vlastný launcher s nastaveniami grafiky. Funguje na NVIDIA, AMD aj Intel Arc. ⇒ Původní port VODKA – D3D12, XeSS/FSR, vlastní launcher s nastavením grafiky. Funguje na NVIDIA, AMD i Intel Arc.
Prvé spustenie: príprava shaderov trvá približne hodinu aj viac (aj po každej aktualizácii). Nechaj ju dobehnúť, ďalšie štarty sú rýchle. Potrebuje PowerShell 7 (winget install --id Microsoft.PowerShell) a Radeon RX 6000 alebo novší. ⇒ První spuštění: příprava shaderů trvá přibližně hodinu i déle (i po každé aktualizaci). Nech ji doběhnout, další starty jsou rychlé. Potřebuje PowerShell 7 (winget install --id Microsoft.PowerShell) a Radeon RX 6000 nebo novější.
F10 otvorí menu enginu (obraz, ray tracing, textúry, ovládanie), F9 výkonový panel, F2 Bogdy Menu. Uloženia sú v %LOCALAPPDATA%\VIctoryBogdy\data. ⇒ F10 otevře menu enginu (obraz, ray tracing, textury, ovládání), F9 výkonový panel, F2 Bogdy Menu. Uložené hry jsou v %LOCALAPPDATA%\VIctoryBogdy\data.
VIctory Bogdy – runtime VIctory vyladený pre AMD Radeon (RDNA 2 a novšie), s menej zásekmi a AMD FSR vrátane generovania snímok. Cesta pre NVIDIA je experimentálna. ⇒ VIctory Bogdy – runtime VIctory vyladěný pro AMD Radeon (RDNA 2 a novější), s menším sekáním a AMD FSR včetně generování snímků. Cesta pro NVIDIA je experimentální.
Spúšťa sa cez PLAY.cmd (priečinok hry doplní launcher). ⇒ Spouští se přes PLAY.cmd (složku hry doplní launcher).
Prvé spustenie: hra kompiluje shadery – môže to trvať desiatky minút (30–40 min na 16 GB karte). Načítanie je pomalé, nezatváraj ju. Ak obrazovka po kompilácii ostane sivá, stlač raz Enter v okne hry (alebo Odoslať v konzole nižšie). ⇒ První spuštění: hra kompiluje shadery – může to trvat desítky minut (30–40 min na 16GB kartě). Načítání je pomalé, nezavírej ji. Pokud obrazovka po kompilaci zůstane šedá, stiskni jednou Enter v okně hry (nebo Odeslat v konzoli níže).
F9 zobrazí výkonový panel (FPS, čas snímky, pamäť), F10 menu nastavení: upscaler (FSR/DLSS) a ostrosť, generovanie snímok a Reflex – ostane uložené na ďalšie spustenie. ⇒ F9 zobrazí výkonový panel (FPS, čas snímku, paměť), F10 menu nastavení: upscaler (FSR/DLSS) a ostrost, generování snímků a Reflex – zůstane uloženo pro další spuštění.
Fork LarpCity vyladený pre AMD. Má vlastné okno s nastaveniami – pri prvom spustení stlač „Use the recommended settings for this PC“. ⇒ Fork LarpCity vyladěný pro AMD. Má vlastní okno s nastavením – při prvním spuštění stiskni „Use the recommended settings for this PC“.
Spúšťa sa cez launcher.cmd (vlastné okno larp-amd). ⇒ Spouští se přes launcher.cmd (vlastní okno larp-amd).
Series X = plná kvalita, Series S = pre karty so 6–12 GB VRAM. F9 zobrazí výkonový panel, F10 menu nastavení. ⇒ Series X = plná kvalita, Series S = pro karty se 6–12 GB VRAM. F9 zobrazí výkonový panel, F10 menu nastavení.
Port LarpCity vo variantoch pre AMD, NVIDIA a Intel Arc. GitHub repozitár zmazali (DMCA), launcher sťahuje z ich vlastného servera git.larpcity.xyz. ⇒ Port LarpCity ve variantách pro AMD, NVIDIA a Intel Arc. GitHub repozitář smazali (DMCA), launcher stahuje z jejich vlastního serveru git.larpcity.xyz.
Spúšťa sa ako Xbox Series X alebo Series S – vyber prepínačom vedľa tlačidla Hrať. ⇒ Spouští se jako Xbox Series X nebo Series S – vyber přepínačem vedle tlačítka Hrát.
Port bol pridaný automaticky z rebríčka PortWatch, launcher ho podrobne nepozná. Prvé spustenie väčšinou kompiluje shadery (desiatky minút) – nezatváraj hru. Ak sa nespustí, otvor priečinok buildu a pozri jeho README. ⇒ Port byl přidán automaticky ze žebříčku PortWatch, launcher ho podrobně nezná. První spuštění většinou kompiluje shadery (desítky minut) – nezavírej hru. Pokud se nespustí, otevři složku buildu a podívej se do jeho README.
Ak port ukladá nastavenia do INI súborov, upravíš ich tu cez ⚙ Nastavenia hry. Ak ich má len vo vlastnom okne, spustí sa jeho okno. V hre zvyčajne F9 = výkonový panel, F10 = menu nastavení. ⇒ Pokud port ukládá nastavení do INI souborů, upravíš je tady přes ⚙ Nastavení hry. Pokud je má jen ve vlastním okně, spustí se jeho okno. Ve hře obvykle F9 = výkonový panel, F10 = menu nastavení.
Pridaný automaticky – v rebríčku PortWatch má ⇒ Přidán automaticky – v žebříčku PortWatch má
. Launcher ho inštaluje a aktualizuje z GitHub vydaní (s kontrolou SHA-256), pridá češtinu a prenesie uloženia. ⇒ . Launcher ho instaluje a aktualizuje z GitHub vydání (s kontrolou SHA-256), přidá češtinu a přenese uložené hry.
Pridaný automaticky z PortWatch. Launcher ho inštaluje a aktualizuje z GitHub vydaní (s kontrolou SHA-256). ⇒ Přidán automaticky z PortWatch. Launcher ho instaluje a aktualizuje z GitHub vydání (s kontrolou SHA-256).
Spúšťa sa jeho štartovacím súborom (skript alebo vlastné okno portu); ak má Series S / X, vyberieš prepínačom. ⇒ Spouští se svým startovacím souborem (skript nebo vlastní okno portu); pokud má Series S / X, vybereš přepínačem.
hrateľné ⇒ hratelné
hlavné menu ⇒ hlavní menu
prvý obraz ⇒ první obraz
exe beží ⇒ exe běží
základy ⇒ základy
čeština – stará verzia ⇒ čeština – stará verze
bez češtiny ⇒ bez češtiny
iný jazykový mod ⇒ jiný jazykový mod
Ďalšie kolá ručných opráv češtiny – aktualizácia príde cez launcher jedným klikom. ⇒ Další kola ručních oprav češtiny – aktualizace přijde přes launcher jedním kliknutím.
Odporúčané nastavenia grafiky pre každý port podľa tvojej karty. ⇒ Doporučené nastavení grafiky pro každý port podle tvé karty.
Automatická záloha uložení pred každou aktualizáciou buildu. ⇒ Automatická záloha uložených her před každou aktualizací buildu.
Chýba prvok # ⇒ Chybí prvek #
práve teraz ⇒ právě teď
dňami ⇒ dny
týždňami ⇒ týdny
menej ako minúta ⇒ méně než minuta
Počkaj, kým sa dokončí predchádzajúca akcia. ⇒ Počkej, až se dokončí předchozí akce.
Sťahujem runtime ⇒ Stahuji runtime
Pripravujem shadery ⇒ Připravuji shadery
Pre ⇒ Pro
vyšla nová verzia ⇒ vyšla nová verze
Aktualizácia je ⇒ Aktualizace je
Uloženia, nastavenia, shader cache aj čeština ostanú zachované. ⇒ Uložené hry, nastavení, shader cache i čeština zůstanou zachovány.
Aktualizovať a hrať ⇒ Aktualizovat a hrát
Hrať bez aktualizácie ⇒ Hrát bez aktualizace
Spoločné nastavenia sa nezapísali ( ⇒ Společné nastavení se nezapsalo (
) – hra sa spustí so svojimi. ⇒ ) – hra se spustí se svým.
Spustiť cez vlastný launcher portu ⇒ Spustit přes vlastní launcher portu
Spustiť priamo ako Xbox ⇒ Spustit přímo jako Xbox
– nastavenia z ⚙ Nastavenia hry ⇒ – nastavení z ⚙ Nastavení hry
Spustiť cez ⇒ Spustit přes
Domov ⇒ Domů
Uloženia a zálohy ⇒ Uložené hry a zálohy
Stav portov ⇒ Stav portů
Nastavenia ⇒ Nastavení
Nastavenia hry pre všetky porty ⇒ Nastavení hry pro všechny porty
bez aktuálnej češtiny ⇒ bez aktuální češtiny
nová verzia ⇒ nová verze
aktuálny ⇒ aktuální
Zatiaľ nemáš žiadny build. Vyber port v menu Hrať → Porty a nainštaluj ho jedným klikom. ⇒ Zatím nemáš žádný build. Vyber port v menu Hrát → Porty a nainstaluj ho jedním kliknutím.
Celá hra po česky ( ⇒ Celá hra česky (
textov), ručne opravených ⇒ textů), ručně opravených
%). Aktuálna v ⇒ %). Aktuální v
Nainštalovať do všetkých ⇒ Nainstalovat do všech
Launcher ho vie nainštalovať ⇒ Launcher ho umí nainstalovat
Otvoriť GitHub ⇒ Otevřít GitHub
Súkromný build ⇒ Soukromý build
Tvoja karta: ⇒ Tvoje karta:
Načítavam hodnotenia z PortWatch… ⇒ Načítám hodnocení z PortWatch…
Zatiaľ žiadny hrateľný port. ⇒ Zatím žádný hratelný port.
Čas hrania sa začne merať, keď spustíš hru z launchera. ⇒ Čas hraní se začne měřit, když spustíš hru z launcheru.
práve beží ⇒ právě běží
Beží ⇒ Běží
Dostupná aktualizácia ⇒ Dostupná aktualizace
Nainštalovaný ⇒ Nainstalovaný
Vstup pre bežiaci build – prázdne Odoslať = Enter ⇒ Vstup pro běžící build – prázdné Odeslat = Enter
Odoslať ⇒ Odeslat
Výstup hry sa zobrazí tu po stlačení Hrať. ⇒ Výstup hry se zobrazí tady po stisknutí Hrát.
Aktualizovať na ⇒ Aktualizovat na
Vypnúť češtinu ⇒ Vypnout češtinu
Pridať češtinu ⇒ Přidat češtinu
Odstrániť build ⇒ Odstranit build
Build je mimo priečinka launchera – odstrániť ho môžeš len ručne. ⇒ Build je mimo složku launcheru – odstranit ho můžeš jen ručně.
Zatiaľ nenainštalované ⇒ Zatím nenainstalováno
Nainštaluje sa do ⇒ Nainstaluje se do
– čeština sa pridá automaticky. ⇒ – čeština se přidá automaticky.
priečinka buildov ⇒ složky buildů
Nainštalované v ⇒ Nainstalováno v
Otvoriť ⇒ Otevřít
Spravovať ⇒ Spravovat
Príprava shaderov ⇒ Příprava shaderů
beží – výstup sa zapisuje ⇒ běží – výstup se zapisuje
riadkov z posledného spustenia ⇒ řádků z posledního spuštění
zatiaľ prázdny ⇒ zatím prázdný
Ďalšie porty ⇒ Další porty
Pripravujú sa shadery – priebeh je v konzole nižšie ⇒ Připravují se shadery – průběh je v konzoli níže
Kontrolujem aktualizácie… ⇒ Kontroluji aktualizace…
Nainštalované ⇒ Nainstalováno
Nainštalované · ⇒ Nainstalováno ·
· aktuálne ⇒ · aktuální
Nenainštalované · najnovšia ⇒ Nenainstalováno · nejnovější
Nenainštalované ⇒ Nenainstalováno
Pripravujú sa shadery… ⇒ Připravují se shadery…
Hrať ⇒ Hrát
Nainštalovať ⇒ Nainstalovat
Nedostupné ⇒ Nedostupné
Zastaviť ⇒ Zastavit
Nová verzia ⇒ Nová verze
Aktualizovať ⇒ Aktualizovat
Čeština je nainštalovaná a aktuálna ⇒ Čeština je nainstalovaná a aktuální
Aktualizovať češtinu ⇒ Aktualizovat češtinu
Nastavenia hry ⇒ Nastavení hry
Verzie ⇒ Verze
Vybrať verziu ⇒ Vybrat verzi
Skontrolovať ⇒ Zkontrolovat
Otvoriť vydania na GitHube ⇒ Otevřít vydání na GitHubu
Testeri ⇒ Testeři
Pády za hodinu ⇒ Pády za hodinu
Po inštalácii sa tu zobrazí výstup hry. ⇒ Po instalaci se tady zobrazí výstup hry.
Najviac FPS, obraz je o niečo menej ostrý. Pre slabšie počítače. ⇒ Nejvíc FPS, obraz je o něco méně ostrý. Pro slabší počítače.
Vyvážené ⇒ Vyvážené
Pekný obraz aj plynulý chod. Najlepšia voľba pre väčšinu hráčov. ⇒ Pěkný obraz i plynulý chod. Nejlepší volba pro většinu hráčů.
Krajší obraz ⇒ Hezčí obraz
Najostrejší a najbohatší obraz, menej FPS. Pre silné počítače. ⇒ Nejostřejší a nejbohatší obraz, méně FPS. Pro silné počítače.
Limit snímok (FPS) ⇒ Limit snímků (FPS)
40 je plynulé a stabilné. 60 potrebuje silný počítač. ⇒ 40 je plynulé a stabilní. 60 potřebuje silný počítač.
Zobrazenie hry ⇒ Zobrazení hry
Bez okraja = cez celú obrazovku, ale ľahko sa prepneš inam. ⇒ Bez okraje = přes celou obrazovku, ale snadno se přepneš jinam.
Rozlíšenie ⇒ Rozlišení
Zvyčajne rovnaké ako má tvoj monitor. ⇒ Obvykle stejné, jako má tvůj monitor.
Rozmazanie pri pohybe ⇒ Rozmazání při pohybu
Väčšina hráčov ho vypína – obraz je ostrejší. ⇒ Většina hráčů ho vypíná – obraz je ostřejší.
Ikony tlačidiel v hre ⇒ Ikony tlačítek ve hře
Podľa toho, na čom hráš. ⇒ Podle toho, na čem hraješ.
odporúčané ⇒ doporučené
✓ vybrané ⇒ ✓ vybrané
⚙  Nastavenia hry ⇒ ⚙  Nastavení hry
Vyber si, ako chceš hrať. Nastavenie sa prejaví pri ďalšom spustení hry. ⇒ Vyber si, jak chceš hrát. Nastavení se projeví při dalším spuštění hry.
Hra práve beží – nastavenia zmeníš po jej zastavení (alebo v hre klávesou F10). ⇒ Hra právě běží – nastavení změníš po jejím zastavení (nebo ve hře klávesou F10).
Tento build preberá spoločné nastavenia pre všetky porty – pred spustením hry prepíšu zmeny urobené tu. ⇒ Tento build přebírá společné nastavení pro všechny porty – před spuštěním hry přepíše změny provedené tady.
Ako chceš hrať? ⇒ Jak chceš hrát?
Základné nastavenia ⇒ Základní nastavení
Pokročilé nastavenia ⇒ Pokročilé nastavení
Pre skúsených – bežný hráč ich meniť nemusí. ⇒ Pro zkušené – běžný hráč je měnit nemusí.
neuloženú zmenu ⇒ neuloženou změnu
neuložené zmeny ⇒ neuložené změny
neuložených zmien ⇒ neuložených změn
Zrušiť ⇒ Zrušit
💾  Uložiť ⇒ 💾  Uložit
Výkon ⇒ Výkon
Zobrazenie ⇒ Zobrazení
Ovládač ⇒ Ovladač
Načítavam nastavenia… ⇒ Načítám nastavení…
Sťahujú sa z oficiálnych zdrojov skriptom portu, ktorý overí SHA-256. Chýbajúce odporúčané sa stiahnu aj samy pred prvou hrou. ⇒ Stahují se z oficiálních zdrojů skriptem portu, který ověří SHA-256. Chybějící doporučené se stáhnou i samy před první hrou.
chýba ⇒ chybí
voliteľné ⇒ volitelné
Stiahnuť ⇒ Stáhnout
Stiahnuť odporúčané ( ⇒ Stáhnout doporučené (
⚙  Pripraviť shadery vopred ⇒ ⚙  Připravit shadery předem
⬇  Hre ⇒ ⬇  Hře
pri prvom kliknutí na Hrať. ⇒ při prvním kliknutí na Hrát.
chýba 1 súčasť – stiahne sa sama ⇒ chybí 1 součást – stáhne se sama
– stiahnu sa samé ⇒ – stáhnou se samy
chýbajú ⇒ chybí
súčasti ⇒ součásti
súčastí ⇒ součástí
Stiahnuť teraz ⇒ Stáhnout teď
✓  Všetko potrebné na spustenie je pripravené. ⇒ ✓  Vše potřebné ke spuštění je připraveno.
Všetko, čo nastavuje launcher VODKA. Grafika sa dá meniť aj v hre klávesou F10. ⇒ Vše, co nastavuje launcher VODKA. Grafika se dá měnit i ve hře klávesou F10.
Uloženia a nastavenia: ⇒ Uložené hry a nastavení:
·  Cache shaderov: ⇒ ·  Cache shaderů:
·  Konfigurácia: ⇒ ·  Konfigurace:
Zapnuté ⇒ Zapnuto
Vypnuté ⇒ Vypnuto
· vytvorí sa pri uložení ⇒ · vytvoří se při uložení
Súbor nemá žiadne hodnoty. ⇒ Soubor nemá žádné hodnoty.
Hľadať nastavenie… ⇒ Hledat nastavení…
Tie isté nastavenia ako v launcheri portu a v menu F10. ⟳ = platí od ďalšieho spustenia hry. ⇒ Stejná nastavení jako v launcheru portu a v menu F10. ⟳ = platí od dalšího spuštění hry.
Všetky hodnoty zo súborov ( ⇒ Všechny hodnoty ze souborů (
Kvalita tieňov, textúr, dohľady a ďalšie hodnoty portu. ⇒ Kvalita stínů, textur, dohledu a další hodnoty portu.
Súbory: ⇒ Soubory:
· najnovšia ⇒ · nejnovější
Zoznam vydaní sa nepodarilo načítať: ⇒ Seznam vydání se nepodařilo načíst:
Pre tento port zatiaľ nie je vydanie. ⇒ Pro tento port zatím není vydání.
stránka vydania ⇒ stránka vydání
· vydané ⇒ · vydáno
· obsahuje len runtime, žiadne herné súbory · ⇒ · obsahuje jen runtime, žádné herní soubory ·
Bez zoznamu zmien. ⇒ Bez seznamu změn.
Nainštalovať ľubovoľnú verziu – uloženia a nastavenia sa prenesú zo staršej inštalácie. ⇒ Nainstalovat libovolnou verzi – uložené hry a nastavení se přenesou ze starší instalace.
Variant (grafická karta) ⇒ Varianta (grafická karta)
Verzia ⇒ Verze
Aktualizácia ⇒ Aktualizace
Staršia kópia – najnovšiu verziu máš nainštalovanú v „ ⇒ Starší kopie – nejnovější verzi máš nainstalovanou v „
“. Tento priečinok môžeš nechať alebo odstrániť. ⇒ “. Tuto složku můžeš nechat nebo odstranit.
Priečinok ⇒ Složka
Odstrániť ⇒ Odstranit
Zatiaľ žiadny build. Vyber port v menu Hrať → Porty alebo pridaj priečinok v Nastaveniach. ⇒ Zatím žádný build. Vyber port v menu Hrát → Porty nebo přidej složku v Nastavení.
Znova načítať zoznam ⇒ Znovu načíst seznam
Hotové uloženia ⇒ Hotové uložené hry
Uloženia hry v rôznych fázach príbehu. Inštalácia nimi nahradí uloženia vybraných buildov – tie súčasné sa predtým automaticky zálohujú a vrátiš ich tlačidlom Obnoviť nižšie. Zdroj: ⇒ Uložené hry v různých fázích příběhu. Instalace jimi nahradí uložené hry vybraných buildů – ty současné se předtím automaticky zálohují a vrátíš je tlačítkem Obnovit níže. Zdroj:
Inštalovať do: ⇒ Instalovat do:
Načítavam zoznam uložení… ⇒ Načítám seznam uložených her…
Zoznam uložení je prázdny. ⇒ Seznam uložených her je prázdný.
Znova načítať ⇒ Znovu načíst
Priečinky uložení ⇒ Složky uložených her
Otvoriť priečinok ⇒ Otevřít složku
Priečinok zatiaľ neexistuje – spusti hru v tomto porte aspoň raz, vytvorí sa sám. Inštalácia uloženia ho vytvorí tiež. ⇒ Složka zatím neexistuje – spusť hru v tomto portu aspoň jednou, vytvoří se sama. Instalace uložené hry ji vytvoří také.
Priečinok je prázdny – hra ešte neuložila. ⇒ Složka je prázdná – hra ještě neuložila.
súborov ⇒ souborů
· posledné uloženie ⇒ · poslední uložení
Žiadny build – najprv nainštaluj port. ⇒ Žádný build – nejdřív nainstaluj port.
Načítavam… ⇒ Načítám…
Aktuálne uloženia: ⇒ Aktuální uložené hry:
súborov · ⇒ souborů ·
posledné ⇒ poslední
Tento build zatiaľ nemá uloženia – vzniknú po prvom uložení v hre. ⇒ Tento build zatím nemá uložené hry – vzniknou po prvním uložení ve hře.
Zálohovať teraz ⇒ Zálohovat teď
Obnoviť ⇒ Obnovit
Zmazať ⇒ Smazat
Zatiaľ žiadna záloha. ⇒ Zatím žádná záloha.
Preniesť uloženia do iného buildu ⇒ Přenést uložené hry do jiného buildu
Všetky porty používajú rovnaký formát uložení. Uloženia cieľového buildu sa pred prenosom automaticky zálohujú. ⇒ Všechny porty používají stejný formát uložených her. Uložené hry cílového buildu se před přenosem automaticky zálohují.
Poďakovanie ⇒ Poděkování
Veľká vďaka patrí ⇒ Velký dík patří
, od ktorého pochádza základný súbor prekladu. Na jeho práci stavia celá táto lokalizácia, ktorú ďalej opravujeme a dopĺňame. ⇒ , od kterého pochází základní soubor překladu. Na jeho práci stojí celá tato lokalizace, kterou dále opravujeme a doplňujeme.
Adriandix na GitHube ⇒ Adriandix na GitHubu
pripravená ⇒ připravená
Celá hra je preložená; ručne opravených ⇒ Celá hra je přeložená; ručně opravených
textov ( ⇒ textů (
%), skontrolovaných ⇒ %), zkontrolovaných
kľúčov · ⇒ klíčů ·
Preinštalovať ⇒ Přeinstalovat
Vypnúť ⇒ Vypnout
Všetky ⇒ Všechny
· tvoja karta ⇒ · tvoje karta
Dá sa nainštalovať ⇒ Dá se nainstalovat
Skóre z hlásení testerov na portwatch-vi.xyz (referenčné PC RTX 4070 / Ryzen 7 7700X, 1440p). Zelený okraj = port máš nainštalovaný. Ukončené a zmazané porty sa nezobrazujú. ⇒ Skóre z hlášení testerů na portwatch-vi.xyz (referenční PC RTX 4070 / Ryzen 7 7700X, 1440p). Zelený okraj = port máš nainstalovaný. Ukončené a smazané porty se nezobrazují.
Aktualizované ⇒ Aktualizováno
Načítavam rebríček… ⇒ Načítám žebříček…
Žiadny port pre tento filter. ⇒ Žádný port pro tento filtr.
súkromný build ⇒ soukromý build
Pamäť ⇒ Paměť
Testeri · pády ⇒ Testeři · pády
Otvoriť port ⇒ Otevřít port
Launcher ho pridá automaticky, keď sa v rebríčku dostane vyššie. ⇒ Launcher ho přidá automaticky, až se v žebříčku dostane výš.
Súkromný build – nedá sa stiahnuť. ⇒ Soukromý build – nedá se stáhnout.
pridaný automaticky ⇒ přidán automaticky
pridaný – bez ZIP pre Windows ⇒ přidán – bez ZIP pro Windows
Zatiaľ tu nič nie je. ⇒ Zatím tu nic není.
Nastavenia uložené. ⇒ Nastavení uloženo.
: dostupná aktualizácia ⇒ : dostupná aktualizace
Nainštalovaná verzia ⇒ Nainstalovaná verze
) · aktualizácia je ⇒ ) · aktualizace je
. Uloženia aj nastavenia ostanú. ⇒ . Uložené hry i nastavení zůstanou.
Zobraziť port ⇒ Zobrazit port
Neskôr ⇒ Později
Kontrolujem nové verzie… ⇒ Kontroluji nové verze…
Dostupné aktualizácie: ⇒ Dostupné aktualizace:
Všetky buildy sú aktuálne. ⇒ Všechny buildy jsou aktuální.
Nemeniť ⇒ Neměnit
Profil konzoly ⇒ Profil konzole
Series X = väčšia dohľadnosť, tiene a svetlo. Series S = menej pamäte, pre slabšie karty. ⇒ Series X = větší dohlednost, stíny a světlo. Series S = méně paměti, pro slabší karty.
Tvoj monitor má ⇒ Tvůj monitor má
Predvolené hrou ⇒ Výchozí hry
Bez okraja ⇒ Bez okraje
Na AMD FSR alebo XeSS, DLSS len na NVIDIA RTX. ⇒ Na AMD FSR nebo XeSS, DLSS jen na NVIDIA RTX.
Kvalita upscalera ⇒ Kvalita upscaleru
Nižšia kvalita = viac FPS. ⇒ Nižší kvalita = více FPS.
Vyvážený ⇒ Vyvážený
Natívne ⇒ Nativní
Generovanie snímok ⇒ Generování snímků
Viac FPS, ale vyššia odozva. Ak hra padá, vypni ho. ⇒ Více FPS, ale vyšší odezva. Pokud hra padá, vypni ho.
Textúry ⇒ Textury
Nižšie textúry šetria pamäť grafiky (menej pádov). ⇒ Nižší textury šetří paměť grafiky (méně pádů).
O úroveň nižšie ⇒ O úroveň níž
O dve nižšie ⇒ O dvě níž
Dohľadnosť ⇒ Dohlednost
Menšia dohľadnosť = viac FPS (len VODKA porty). ⇒ Menší dohlednost = více FPS (jen porty VODKA).
Podľa toho, na čom hráš (len porty, ktoré to podporujú). ⇒ Podle toho, na čem hraješ (jen porty, které to podporují).
Nízka ⇒ Nízká
Výkon · textúry o 2 nižšie · dohľad 70 % ⇒ Výkon · textury o 2 níž · dohled 70 %
Stredná ⇒ Střední
Vyvážený · textúry o 1 nižšie ⇒ Vyvážený · textury o 1 níž
Vysoká ⇒ Vysoká
Kvalita · plné textúry ⇒ Kvalita · plné textury
Ultra kvalita · plné textúry ⇒ Ultra kvalita · plné textury
nastavenia sa nenačítali ⇒ nastavení se nenačetlo
Uložené. Zapíšu sa do každého buildu pred spustením hry. ⇒ Uloženo. Zapíše se do každého buildu před spuštěním hry.
Spoločné nastavenia uložené. ⇒ Společné nastavení uloženo.
: hra beží – preskočené ⇒ : hra běží – přeskočeno
Nastavenia zapísané do ⇒ Nastavení zapsáno do
Zapísané s chybami ( ⇒ Zapsáno s chybami (
Aktívna ⇒ Aktivní
Odporúčaná ⇒ Doporučená
Odomknutá ⇒ Odemčená
Zamknutá ⇒ Zamčená
Akýkoľvek hardvér ⇒ Jakýkoli hardware
Potrebuje ⇒ Potřebuje
Zisťujem hardvér… ⇒ Zjišťuji hardware…
Jedny nastavenia pre VODKA, vodka-rdna, LarpCity, larp-amd, VIctory aj ďalšie porty. Launcher ich preloží na súbory každého portu – nastavuješ raz, platí všade. ⇒ Jedno nastavení pro VODKA, vodka-rdna, LarpCity, larp-amd, VIctory i další porty. Launcher ho převede na soubory každého portu – nastavuješ jednou, platí všude.
Odomknuté ručne ⇒ Odemčeno ručně
Podľa hardvéru ⇒ Podle hardwaru
Vyššie stupne sa odomknú podľa VRAM a RAM tvojho PC. Zabráni to pádom pri nedostatku pamäte. ⇒ Vyšší stupně se odemknou podle VRAM a RAM tvého PC. Zabrání to pádům při nedostatku paměti.
Zamknúť podľa hardvéru ⇒ Zamknout podle hardwaru
Odomknúť všetko ⇒ Odemknout vše
„Nemeniť“ = každý port si nechá svoje ⇒ „Neměnit“ = každý port si nechá své
Používať tieto nastavenia pre všetky porty ⇒ Používat toto nastavení pro všechny porty
Pred každým spustením hry sa zapíšu do spúšťaného buildu. Zmeny na stránke portu sa vtedy prepíšu. ⇒ Před každým spuštěním hry se zapíše do spouštěného buildu. Změny na stránce portu se tehdy přepíšou.
Uložiť ⇒ Uložit
Uložiť a zapísať do všetkých buildov ( ⇒ Uložit a zapsat do všech buildů (
Máš neuložené zmeny. ⇒ Máš neuložené změny.
Nastavenia pre tvoju VRAM ⇒ Nastavení pro tvou VRAM
Používaš stupeň ⇒ Používáš stupeň
, ktorý potrebuje viac pamäte, než má tvoje PC. Odporúčame ⇒ , který potřebuje víc paměti, než má tvoje PC. Doporučujeme
Zodpovedá odporúčaniu pre ⇒ Odpovídá doporučení pro
Odporúčané pre ⇒ Doporučené pro
). Nastaví sa jedným klikom pre všetky porty. ⇒ ). Nastaví se jedním kliknutím pro všechny porty.
Použiť ⇒ Použít
Najlepšie porty pre ⇒ Nejlepší porty pro
Najlepší máš nainštalovaný. ⇒ Nejlepší máš nainstalovaný.
Odporúčané ⇒ Doporučené
Treba opraviť ⇒ Je třeba opravit
Všetko v poriadku ⇒ Vše v pořádku
Skontroluje PC kvôli najčastejším príčinám pádov a nízkych FPS a opraví ich jedným klikom. ⇒ Zkontroluje PC kvůli nejčastějším příčinám pádů a nízkých FPS a opraví je jedním kliknutím.
Niektoré opravy si raz vypýtajú povolenie správcu. Nič sa nezmení, kým nestlačíš tlačidlo. ⇒ Některé opravy si jednou vyžádají oprávnění správce. Nic se nezmění, dokud nestiskneš tlačítko.
Nič sa nezmení, kým nestlačíš tlačidlo. ⇒ Nic se nezmění, dokud nestiskneš tlačítko.
Skontrolovať znova ⇒ Zkontrolovat znovu
Opraviť odporúčané ( ⇒ Opravit doporučené (
Nie je čo opraviť ⇒ Není co opravit
Kontrolujem tvoje PC… ⇒ Kontroluji tvoje PC…
požiada o povolenie správcu ⇒ požádá o oprávnění správce
platí po reštarte ⇒ platí po restartu
Plná ⇒ Plná
Shadery aj všetky pipeline – trvá najdlhšie, hra potom beží najplynulejšie. ⇒ Shadery i všechny pipeline – trvá nejdéle, hra pak běží nejplynuleji.
Vyvážená ⇒ Vyvážená
Shadery a pipeline pre tvoje nastavenia grafiky – kratšia príprava, občas trhnutie. ⇒ Shadery a pipeline pro tvoje nastavení grafiky – kratší příprava, občas škubnutí.
Rýchla ⇒ Rychlá
Len shadery – najrýchlejšia príprava, pipeline sa dokompilujú počas hry. ⇒ Jen shadery – nejrychlejší příprava, pipeline se dokompilují během hry.
Príprava shaderov pre ⇒ Příprava shaderů pro
Ako dôkladne pripraviť shadery (rovnaká voľba ako v launcheri VODKA) ⇒ Jak důkladně připravit shadery (stejná volba jako v launcheru VODKA)
Kvalita prípravy shaderov – ⇒ Kvalita přípravy shaderů –
Najprv ukonči hru – launcher sa pri aktualizácii reštartuje. ⇒ Nejdřív ukonči hru – launcher se při aktualizaci restartuje.
Aktualizovať launcher na v ⇒ Aktualizovat launcher na v
. Nová verzia je ⇒ . Nová verze je
Launcher stiahne inštalačku ⇒ Launcher stáhne instalačku
, nainštaluje sa a znova sa otvorí. Nastavenia, buildy aj uloženia ostanú. ⇒ , nainstaluje se a znovu se otevře. Nastavení, buildy i uložené hry zůstanou.
Aktualizovať teraz ⇒ Aktualizovat teď
Dostupná nová verzia launchera v ⇒ Dostupná nová verze launcheru v
Kontrolujem aktualizácie launchera… ⇒ Kontroluji aktualizace launcheru…
Dostupná aktualizácia launchera v ⇒ Dostupná aktualizace launcheru v
Čo je nové ⇒ Co je nového
Aktualizovať launcher ⇒ Aktualizovat launcher
Stránka vydania ⇒ Stránka vydání
Inštalujem launcher v ⇒ Instaluji launcher v
Sťahujem launcher v ⇒ Stahuji launcher v
Launcher sa zavrie a po inštalácii sa znova otvorí. ⇒ Launcher se zavře a po instalaci se znovu otevře.
· aktuálna verzia ⇒ · aktuální verze
Skontrolované ⇒ Zkontrolováno
Aktualizácie sa začnú ponúkať po zverejnení na GitHube ( ⇒ Aktualizace se začnou nabízet po zveřejnění na GitHubu (
Skúsiť znova ⇒ Zkusit znovu
Hrá sa · ⇒ Hraje se ·
Kontrolujem ⇒ Kontroluji
· spoločné nastavenia ⇒ · společné nastavení
nie je nainštalovaný ⇒ není nainstalovaný
Hrá sa ⇒ Hraje se
problémy ⇒ problémy
Ktorý build spustiť ⇒ Který build spustit
Pripravujú sa… ⇒ Připravují se…
Pripraviť shadery ⇒ Připravit shadery
Pripraví shadery vopred bez spustenia hry – prvá hra potom nebude sekať. ⇒ Připraví shadery předem bez spuštění hry – první hra pak nebude sekat.
pripravuje shadery sám pri prvom spustení hry. ⇒ připravuje shadery sám při prvním spuštění hry.
Vybrať port ⇒ Vybrat port
Zastaviť prípravu ⇒ Zastavit přípravu
Vyber priečinok ⇒ Vyber složku
Knižnica ⇒ Knihovna
Viac ⇒ Více
Rýchla hra ⇒ Rychlá hra
Skontrolovať aktualizácie ⇒ Zkontrolovat aktualizace
▶  Hrať ⇒ ▶  Hrát
Odporúčané porty ⇒ Doporučené porty
Čas hrania ⇒ Čas hraní
Plánované novinky ⇒ Plánované novinky
Nainštaluj port, nastav ho a spusti vlastnú kópiu hry s češtinou. Launcher je zadarmo a vždy zadarmo ostane. ⇒ Nainstaluj port, nastav ho a spusť vlastní kopii hry s češtinou. Launcher je zdarma a vždy zdarma zůstane.
Všetky nainštalované buildy na jednom mieste. Nový port pridáš v sekcii ⇒ Všechny nainstalované buildy na jednom místě. Nový port přidáš v sekci
Hrať → Porty ⇒ Hrát → Porty
Každý build má vlastné uloženia. Pred aktualizáciou alebo pri skúšaní nového portu si ich zálohuj – obnova vráti stav jedným klikom. Uloženia môžeš aj preniesť do iného buildu – napríklad keď prejdeš z LarpCity na VODKA. ⇒ Každý build má vlastní uložené hry. Před aktualizací nebo při zkoušení nového portu si je zálohuj – obnova vrátí stav jedním kliknutím. Uložené hry můžeš i přenést do jiného buildu – například když přejdeš z LarpCity na VODKA.
Uloženia buildu ⇒ Uložené hry buildu
Nainštalovať do všetkých buildov ⇒ Nainstalovat do všech buildů
Otvoriť PortWatch ⇒ Otevřít PortWatch
Priečinok hry (s game_scarlett_master.exe) ⇒ Složka hry (s game_scarlett_master.exe)
Vybrať ⇒ Vybrat
Priečinok pre nové buildy (mimo priečinka hry) ⇒ Složka pro nové buildy (mimo složku hry)
Ďalšie priečinky s buildmi (jeden na riadok) ⇒ Další složky s buildy (jedna na řádek)
Vlastný zdroj češtiny (priečinok s lt_ui.bin; prázdne = čeština v launcheri) ⇒ Vlastní zdroj češtiny (složka s lt_ui.bin; prázdné = čeština v launcheru)
Ponúkať aj testovacie verzie (RC) ⇒ Nabízet i testovací verze (RC)
Do nového buildu hneď nainštalovať češtinu ⇒ Do nového buildu hned nainstalovat češtinu
Pred každým spustením hry skontrolovať aktualizáciu buildu ⇒ Před každým spuštěním hry zkontrolovat aktualizaci buildu
vlastný zdroj ⇒ vlastní zdroj
Najprv zavri hru. ⇒ Nejdřív zavři hru.
Balík češtiny sa nenašiel ( ⇒ Balíček češtiny se nenašel (
Čeština je nainštalovaná. Spusti hru. ⇒ Čeština je nainstalovaná. Spusť hru.
Inštalácia češtiny zlyhala: ⇒ Instalace češtiny selhala:
Čeština v tomto builde nie je zapnutá. ⇒ Čeština v tomto buildu není zapnutá.
Čeština je vypnutá. ⇒ Čeština je vypnutá.
Vypnutie zlyhalo: ⇒ Vypnutí selhalo:
Predvolené (hra) ⇒ Výchozí (hra)
Ultra výkon ⇒ Ultra výkon
Celá obrazovka ⇒ Celá obrazovka
Automaticky ⇒ Automaticky
O stupeň nižšie ⇒ O stupeň níž
O dva stupne nižšie ⇒ O dva stupně níž
Zapnuté + boost ⇒ Zapnuto + boost
Klávesnica ⇒ Klávesnice
Koľko snímok za sekundu hra cieli. ⇒ Kolik snímků za sekundu hra cílí.
Čím sa obraz zväčšuje: DLSS, FSR alebo vlastný upscaler hry (vypnuté). ⇒ Čím se obraz zvětšuje: DLSS, FSR nebo vlastní upscaler hry (vypnuto).
Režim upscalera ⇒ Režim upscaleru
Kvalita = ostrejší obraz, Výkon = viac FPS. ⇒ Kvalita = ostřejší obraz, Výkon = více FPS.
3.1 je rýchlejšia, 4 ostrejšia (len karty, ktoré ju podporujú). ⇒ 3.1 je rychlejší, 4 ostřejší (jen karty, které ji podporují).
Ostrenie ⇒ Ostření
Doostrenie obrazu po upscalingu. ⇒ Doostření obrazu po upscalingu.
Dopočítané snímky medzi skutočnými. Potrebuje DLSS alebo FSR. ⇒ Dopočítané snímky mezi skutečnými. Potřebuje DLSS nebo FSR.
Generátor snímok ⇒ Generátor snímků
Ktorá technológia snímky dopočítava. ⇒ Která technologie snímky dopočítává.
Nižšie oneskorenie vstupu (karty NVIDIA). ⇒ Nižší zpoždění vstupu (karty NVIDIA).
Nižšie oneskorenie vstupu (karty AMD). ⇒ Nižší zpoždění vstupu (karty AMD).
Synchronizácia s obnovovacou frekvenciou monitora (1 = každý obnovovací cyklus). ⇒ Synchronizace s obnovovací frekvencí monitoru (1 = každý obnovovací cyklus).
Sledovanie lúčov – výrazne zaťaží kartu. ⇒ Sledování paprsků – výrazně zatíží kartu.
Načítavanie textúr ⇒ Načítání textur
Kvalita priebežného načítavania textúr. ⇒ Kvalita průběžného načítání textur.
Veľkosť obrazu a okna hry. ⇒ Velikost obrazu a okna hry.
Režim okna ⇒ Režim okna
V okne, bez okraja alebo cez celú obrazovku. Alt+Enter prepína aj počas hry. ⇒ V okně, bez okraje nebo přes celou obrazovku. Alt+Enter přepíná i během hry.
Okno bez okraja ⇒ Okno bez okraje
Okno cez celú obrazovku bez rámu. ⇒ Okno přes celou obrazovku bez rámu.
Obraz, HUD a menu na širokouhlom monitore. ⇒ Obraz, HUD a menu na širokoúhlém monitoru.
Series S je ľahšia pre kartu, Series X má plný obraz. ⇒ Series S je lehčí pro kartu, Series X má plný obraz.
Jazyk menu portu ⇒ Jazyk menu portu
Jazyk výkonového panela a menu F10 (nie titulkov hry – tie sú v češtine). ⇒ Jazyk výkonového panelu a menu F10 (ne titulků hry – ty jsou v češtině).
Preskočiť úvodné videá ⇒ Přeskočit úvodní videa
Pohľad z prvej osoby ⇒ Pohled z první osoby
Stav na Discorde ⇒ Stav na Discordu
Zobrazí na Discorde, že hráš. ⇒ Zobrazí na Discordu, že hraješ.
Rozmazanie pohybu ⇒ Rozmazání pohybu
Expozícia (jas) ⇒ Expozice (jas)
Posun jasu obrazu v EV, platí hneď. ⇒ Posun jasu obrazu v EV, platí hned.
Detail textúr ⇒ Detail textur
Nižší detail šetrí pamäť grafiky. ⇒ Nižší detail šetří paměť grafiky.
Anizotropné filtrovanie ⇒ Anizotropní filtrování
Ostrosť textúr pod uhlom (cesty, chodníky). ⇒ Ostrost textur pod úhlem (silnice, chodníky).
Vyhladzovanie (TAA) ⇒ Vyhlazování (TAA)
Predvoľba kvality ⇒ Předvolba kvality
Celková predvoľba grafiky hry. ⇒ Celková předvolba grafiky hry.
Kvalita textúr ⇒ Kvalita textur
Tiene od slnka ⇒ Stíny od slunce
Tiene od svetiel ⇒ Stíny od světel
Odrazy ⇒ Odrazy
Globálne osvetlenie ⇒ Globální osvětlení
Osvetlenie ⇒ Osvětlení
Hmla a objemové efekty ⇒ Mlha a objemové efekty
Častice (dym, iskry) ⇒ Částice (kouř, jiskry)
Dohľad trávy ⇒ Dohled trávy
Násobok vzdialenosti, do ktorej sa kreslí tráva. ⇒ Násobek vzdálenosti, do které se kreslí tráva.
Dohľad objektov ⇒ Dohled objektů
Násobok vzdialenosti detailných objektov. ⇒ Násobek vzdálenosti detailních objektů.
Limit FPS pri štarte ⇒ Limit FPS při startu
Nastavuje spúšťač, má prednosť pred limitom FPS v menu F10. ⇒ Nastavuje spouštěč, má přednost před limitem FPS v menu F10.
Limit pamäte grafiky (MB) ⇒ Limit paměti grafiky (MB)
Menej MB = hra zníži detail textúr, aby sa zmestila do pamäte karty (Series X má 6236). ⇒ Méně MB = hra sníží detail textur, aby se vešla do paměti karty (Series X má 6236).
Verzia FSR generovania snímok ⇒ Verze FSR generování snímků
Verzia FSR ⇒ Verze FSR
Ak generovanie snímok na karte AMD robí problémy, skús 3.1. ⇒ Pokud generování snímků na kartě AMD dělá problémy, zkus 3.1.
Najnovšia od ovládača ⇒ Nejnovější od ovladače
Nižšie oneskorenie vstupu. „Podľa menu“ = rozhoduje voľba v F10. ⇒ Nižší zpoždění vstupu. „Podle menu“ = rozhoduje volba v F10.
Podľa menu F10 ⇒ Podle menu F10
Intel XeSS generovanie snímok ⇒ Intel XeSS generování snímků
Namiesto generovania z F10. Najlepšie na kartách s 12 GB a viac, raz stiahne SDK (77 MB). ⇒ Místo generování z F10. Nejlépe na kartách s 12 GB a více, jednou stáhne SDK (77 MB).
Ikony tlačidiel ⇒ Ikony tlačítek
Aké ikony tlačidiel hra ukazuje. Automaticky = podľa pripojeného ovládača. ⇒ Jaké ikony tlačítek hra ukazuje. Automaticky = podle připojeného ovladače.
Čakanie na shadery pri štarte ⇒ Čekání na shadery při startu
Všetky = dlhší štart, ale bez sekania počas hry. ⇒ Všechny = delší start, ale bez sekání během hry.
Všetky shadery ⇒ Všechny shadery
Len predtým použité (rýchlejší štart) ⇒ Jen dříve použité (rychlejší start)
Vlákna na prípravu shaderov ⇒ Vlákna pro přípravu shaderů
Ak hra padá pri príprave shaderov, skús „Predvolené“. ⇒ Pokud hra padá při přípravě shaderů, zkus „Výchozí“.
Predvolené (3/4) ⇒ Výchozí (3/4)
Jadrá procesora ⇒ Jádra procesoru
Rozmiestnenie Windowsom pomáha proti sekaniu na Intel procesoroch s E-jadrami. ⇒ Rozmístění Windowsem pomáhá proti sekání na procesorech Intel s E-jádry.
Rýchle jadrá ⇒ Rychlá jádra
Rozmiestni Windows ⇒ Rozmístí Windows
Podľa hry ⇒ Podle hry
TAA hry pri upscaleri ⇒ TAA hry při upscaleru
Automaticky = ostrejší obraz, Ponechať = menej blikania tenkých čiar. ⇒ Automaticky = ostřejší obraz, Ponechat = méně blikání tenkých čar.
Ponechať ⇒ Ponechat
Klávesnica a myš ⇒ Klávesnice a myš
Hranie na klávesnici a myši (klávesy upravíš v F10 → Controls). ⇒ Hraní na klávesnici a myši (klávesy upravíš v F10 → Controls).
Profil ovládania ⇒ Profil ovládání
Riadenie auta klávesnicou ⇒ Řízení auta klávesnicí
Port ešte nebežal, preto nastavenia grafiky zatiaľ nemá uložené. Hodnoty nižšie sú predvolené – launcher súbor vytvorí pri prvom uložení a hra ho prevezme pri štarte. ⇒ Port ještě neběžel, proto nastavení grafiky zatím nemá uložené. Hodnoty níže jsou výchozí – launcher soubor vytvoří při prvním uložení a hra ho převezme při startu.
Tento port nemá nastavenia v súboroch, ktoré launcher pozná. Nastavíš ho v hre cez F10 alebo v jeho vlastnom okne. ⇒ Tento port nemá nastavení v souborech, které launcher zná. Nastavíš ho ve hře přes F10 nebo v jeho vlastním okně.
Súbor ⇒ Soubor
nie je medzi nastaveniami portu. ⇒ není mezi nastaveními portu.
nesmie obsahovať koniec riadku. ⇒ nesmí obsahovat konec řádku.
Sťahovanie zlyhalo (HTTP ⇒ Stahování selhalo (HTTP
Sťahujem ⇒ Stahuji
Stiahnuté ⇒ Staženo
Overujem kontrolný súčet SHA-256… ⇒ Ověřuji kontrolní součet SHA-256…
Vydanie nemá kontrolný súčet SHA-256, z bezpečnosti ho neinštalujem. ⇒ Vydání nemá kontrolní součet SHA-256, z bezpečnosti ho neinstaluji.
Kontrolný súčet nesedí – súbor je poškodený alebo podvrhnutý. ⇒ Kontrolní součet nesedí – soubor je poškozený nebo podvržený.
Rozbaľujem… ⇒ Rozbaluji…
Pri prvom spustení nastav v launcheri VODKA priečinok hry. ⇒ Při prvním spuštění nastav v launcheru VODKA složku hry.
Nastavenia prevzaté z ⇒ Nastavení převzato z
Spusti configure.cmd a vyber priečinok hry. ⇒ Spusť configure.cmd a vyber složku hry.
Uloženia, nastavenia a cache skopírované z ⇒ Uložené hry, nastavení a cache zkopírovány z
Prenos z ⇒ Přenos z
sa nepodaril ( ⇒ se nepodařil (
Uloženia a nastavenia skopírované z ⇒ Uložené hry a nastavení zkopírovány z
V launcheri larp-amd stlač „Use the recommended settings for this PC“. Prvé spustenie zostaví shadery (10–30 min). ⇒ V launcheru larp-amd stiskni „Use the recommended settings for this PC“. První spuštění sestaví shadery (10–30 min).
V launcheri larp-amd vyber priečinok hry (Browse...). ⇒ V launcheru larp-amd vyber složku hry (Browse...).
Uloženia sú spoločné pre všetky verzie (%LOCALAPPDATA%\VIctoryBogdy). ⇒ Uložené hry jsou společné pro všechny verze (%LOCALAPPDATA%\VIctoryBogdy).
Na spustenie treba PowerShell 7: winget install --id Microsoft.PowerShell ⇒ Ke spuštění je potřeba PowerShell 7: winget install --id Microsoft.PowerShell
victory-bogdy potrebuje PowerShell 7 (pwsh). Nainštaluj ho príkazom „winget install --id Microsoft.PowerShell“ alebo z aka.ms/powershell a spusti launcher znova. ⇒ victory-bogdy potřebuje PowerShell 7 (pwsh). Nainstaluj ho příkazem „winget install --id Microsoft.PowerShell“ nebo z aka.ms/powershell a spusť launcher znovu.
Port bol pridaný automaticky z PortWatch – ak sa nespustí, skús jeho vlastný štartovací súbor cez Otvoriť. ⇒ Port byl přidán automaticky z PortWatch – pokud se nespustí, zkus jeho vlastní startovací soubor přes Otevřít.
V nastaveniach chýba priečinok pre buildy. ⇒ V nastavení chybí složka pro buildy.
Priečinok pre buildy nesmie byť vo vnútri priečinka hry. ⇒ Složka pro buildy nesmí být uvnitř složky hry.
Inštalujem build… ⇒ Instaluji build…
Čeština nainštalovaná. ⇒ Čeština nainstalována.
Hotovo ⇒ Hotovo
Nainštalované: ⇒ Nainstalováno:
Počkaj, kým dobehne príprava shaderov. ⇒ Počkej, až doběhne příprava shaderů.
Prepisujem súbory buildu… ⇒ Přepisuji soubory buildu…
Čeština ostala zapnutá. ⇒ Čeština zůstala zapnutá.
aktualizovaný na ⇒ aktualizován na
Tento build nespravuje launcher, odstráň ho ručne. ⇒ Tento build nespravuje launcher, odstraň ho ručně.
odstránený. ⇒ odstraněn.
Práve prebieha iná inštalácia, počkaj na jej koniec. ⇒ Právě probíhá jiná instalace, počkej na její konec.
Vydanie sa nenašlo, obnov zoznam. ⇒ Vydání se nenašlo, obnov seznam.
Build sa nenašiel. ⇒ Build se nenašel.
Build sa nenašiel: ⇒ Build se nenašel:
je aktuálny ( ⇒ je aktuální (
Pre tento build sa nenašlo vydanie. ⇒ Pro tento build se nenašlo vydání.
Naozaj odstrániť ⇒ Opravdu odstranit
Zmaže sa celý priečinok ⇒ Smaže se celá složka
vrátane uložení a cache v ňom. ⇒ včetně uložených her a cache v ní.
Zrušené. ⇒ Zrušeno.
Nenašiel sa žiadny build. ⇒ Nenašel se žádný build.
Čeština nainštalovaná do ⇒ Čeština nainstalována do
Najprv sa stiahnu chýbajúce runtime. ⇒ Nejdřív se stáhnou chybějící runtime.
Spúšťam ⇒ Spouštím
Chýba ⇒ Chybí
Neplatné nastavenia. ⇒ Neplatné nastavení.
Nastavenia uložené ( ⇒ Nastavení uloženo (
). Platia od ďalšieho spustenia hry. ⇒ ). Platí od dalšího spuštění hry.
Nie je čo sťahovať. ⇒ Není co stahovat.
– priebeh je v konzole. ⇒ – průběh je v konzoli.
Najprv zastav hru – port si nastavenia pri ukončení môže prepísať. ⇒ Nejdřív zastav hru – port si nastavení při ukončení může přepsat.
Príprava shaderov beží – priebeh je v konzole. ⇒ Příprava shaderů běží – průběh je v konzoli.
Najprv zastav hru. ⇒ Nejdřív zastav hru.
nemá samostatnú prípravu shaderov – pripraví ich sám pri prvom spustení hry. ⇒ nemá samostatnou přípravu shaderů – připraví je sám při prvním spuštění hry.
Príprava shaderov beží ( ⇒ Příprava shaderů běží (
) – priebeh je v konzole. ⇒ ) – průběh je v konzoli.
Príprava shaderov skončila. Ak skončila chybou, stlač Pripraviť shadery znova – pokračuje tam, kde prestala. ⇒ Příprava shaderů skončila. Pokud skončila chybou, stiskni Připravit shadery znovu – pokračuje tam, kde přestala.
Hral si ⇒ Hrál jsi
, spolu ⇒ , celkem
Spolu: ⇒ Celkem:
Obnoviť uloženia ⇒ Obnovit uložené hry
Nahradiť súčasné uloženia vybranou zálohou? ⇒ Nahradit současné uložené hry vybranou zálohou?
Súčasné uloženia sa pred obnovou automaticky zálohujú. ⇒ Současné uložené hry se před obnovou automaticky zálohují.
Preniesť ⇒ Přenést
Preniesť uloženia ⇒ Přenést uložené hry
Preniesť uloženia z ⇒ Přenést uložené hry z
Súčasné uloženia ⇒ Současné uložené hry
sa nahradia. Predtým sa automaticky zálohujú a vrátiš ich cez Obnoviť. ⇒ se nahradí. Předtím se automaticky zálohují a vrátíš je přes Obnovit.
zatiaľ nemá uloženia, nič sa neprepíše. ⇒ zatím nemá uložené hry, nic se nepřepíše.
Neplatná požiadavka. ⇒ Neplatný požadavek.
Vyber aspoň jeden build. ⇒ Vyber aspoň jeden build.
Nainštalovať uloženie ⇒ Nainstalovat uloženou hru
Nainštalovať uloženie „ ⇒ Nainstalovat uloženou hru „
Súčasné uloženia sa nahradia. Predtým sa automaticky zálohujú a vrátiš ich tlačidlom Obnoviť v zozname záloh. ⇒ Současné uložené hry se nahradí. Předtím se automaticky zálohují a vrátíš je tlačítkem Obnovit v seznamu záloh.
Uloženie obsahuje aj nastavenia hry (ovládanie, zvuk) autora uloženia. ⇒ Uložená hra obsahuje i nastavení hry (ovládání, zvuk) autora uložené hry.
Grafická karta ⇒ Grafická karta
Nenašla sa samostatná grafická karta AMD, NVIDIA ani Intel Arc. Porty GTA VI potrebujú kartu s DirectX 12. ⇒ Nenašla se samostatná grafická karta AMD, NVIDIA ani Intel Arc. Porty GTA VI potřebují kartu s DirectX 12.
Menej ako 8 GB VRAM – zvoľ nízku kvalitu a Series S, inak hra môže padať. ⇒ Méně než 8 GB VRAM – zvol nízkou kvalitu a Series S, jinak hra může padat.
Stiahnuť ovládač ⇒ Stáhnout ovladač
Ovládač grafiky ⇒ Ovladač grafiky
Verziu ovládača sa nepodarilo zistiť. Odporúčame najnovší ovládač. ⇒ Verzi ovladače se nepodařilo zjistit. Doporučujeme nejnovější ovladač.
je starší, než vyžaduje ⇒ je starší, než vyžaduje
a novší). Bez neho sa hra nemusí spustiť. ⇒ a novější). Bez něj se hra nemusí spustit.
(spĺňa požiadavku ⇒ (splňuje požadavek
vodka-rdna je robený pre AMD Radeon (testovaný na RX 7900 XTX). ⇒ vodka-rdna je dělaný pro AMD Radeon (testovaný na RX 7900 XTX).
Ak hra padá v ovládači NVIDIA, vypni generovanie snímok (Frame Gen). ⇒ Pokud hra padá v ovladači NVIDIA, vypni generování snímků (Frame Gen).
DLSS na AMD nefunguje – používaj FSR alebo XeSS. ⇒ DLSS na AMD nefunguje – používej FSR nebo XeSS.
Porty pre tvoju kartu ⇒ Porty pro tvou kartu
Tieto buildy nie sú robené pre ⇒ Tyto buildy nejsou dělané pro
. Môžu padať alebo bežať pomaly. ⇒ . Mohou padat nebo běžet pomalu.
Všetky nainštalované porty podporujú tvoju kartu ( ⇒ Všechny nainstalované porty podporují tvou kartu (
Zatiaľ nemáš nainštalovaný žiadny port. ⇒ Zatím nemáš nainstalovaný žádný port.
Operačná pamäť ⇒ Operační paměť
GB RAM – hra potrebuje aspoň 16 GB. Zavri programy na pozadí a nechaj pagefile spravovaný systémom. ⇒ GB RAM – hra potřebuje aspoň 16 GB. Zavři programy na pozadí a nech pagefile spravovaný systémem.
Nastaviť automaticky ⇒ Nastavit automaticky
Na disku ⇒ Na disku
GB voľného miesta – uvoľni aspoň 20 GB, aby mohol pagefile narásť (inak pády „os error 1455“). ⇒ GB volného místa – uvolni aspoň 20 GB, aby mohl pagefile narůst (jinak pády „os error 1455“).
Pagefile (virtuálna pamäť) ⇒ Pagefile (virtuální paměť)
Spravovaný systémom – Windows ho zväčší, keď hra potrebuje viac pamäte. ⇒ Spravovaný systémem – Windows ho zvětší, když hra potřebuje víc paměti.
Pagefile je vypnutý. Hra ho potrebuje, inak padá pri nedostatku pamäte. ⇒ Pagefile je vypnutý. Hra ho potřebuje, jinak padá při nedostatku paměti.
Pagefile má pevnú veľkosť ( ⇒ Pagefile má pevnou velikost (
). Porty odporúčajú „Spravované systémom“ – menej pádov pri kompilácii shaderov. ⇒ ). Porty doporučují „Spravováno systémem“ – méně pádů při kompilaci shaderů.
Miesto na disku pre buildy ⇒ Místo na disku pro buildy
GB voľných v ⇒ GB volných v
Len ⇒ Jen
. Build s cache shaderov má 2 – 6 GB, aktualizácie potrebujú miesto navyše. ⇒ . Build s cache shaderů má 2 – 6 GB, aktualizace potřebují místo navíc.
Výnimky Windows Defendera ⇒ Výjimky Windows Defenderu
Ochrana Defendera v reálnom čase je vypnutá (alebo používaš iný antivírus) – výnimky netreba. ⇒ Ochrana Defenderu v reálném čase je vypnutá (nebo používáš jiný antivirus) – výjimky nejsou potřeba.
Výnimky Windows Defendera pre cache ⇒ Výjimky Windows Defenderu pro cache
Defender kontroluje desaťtisíce súborov cache a spomaľuje prípravu shaderov aj hru. Pridať výnimky pre: ⇒ Defender kontroluje desetitisíce souborů cache a zpomaluje přípravu shaderů i hru. Přidat výjimky pro:
Cache shaderov je vo výnimkách Defendera. ⇒ Cache shaderů je ve výjimkách Defenderu.
Pridať výnimky ⇒ Přidat výjimky
Herný režim Windows ⇒ Herní režim Windows
Herný režim je vypnutý. Zapnutý dáva hre prednosť pred aktualizáciami a programami na pozadí. ⇒ Herní režim je vypnutý. Zapnutý dává hře přednost před aktualizacemi a programy na pozadí.
Zapnutý. ⇒ Zapnutý.
Zapnúť ⇒ Zapnout
Plán napájania ⇒ Plán napájení
Úsporný režim ( ⇒ Úsporný režim (
) brzdí procesor aj grafiku. Prepni na Vysoký výkon. ⇒ ) brzdí procesor i grafiku. Přepni na Vysoký výkon.
Nastavený. ⇒ Nastavený.
Prepnúť na Vysoký výkon ⇒ Přepnout na Vysoký výkon
VIctory Bogdy sa spúšťa cez PowerShell 7, ktorý na tomto PC chýba. Nainštaluje sa cez winget (Windows sa môže spýtať na povolenie). ⇒ VIctory Bogdy se spouští přes PowerShell 7, který na tomto PC chybí. Nainstaluje se přes winget (Windows se může zeptat na povolení).
Nie je čo opraviť. ⇒ Není co opravit.
niektoré opravy bez správcu zlyhali ⇒ některé opravy bez správce selhaly
Windows nepovolil zmeny, ktoré potrebujú správcu ⇒ Windows nepovolil změny, které potřebují správce
zmeny so správcom zlyhali ⇒ změny se správcem selhaly
Hotovo len čiastočne: ⇒ Hotovo jen částečně:
Opravené: ⇒ Opraveno:
Reštartuj Windows, aby sa zmena pagefile prejavila. ⇒ Restartuj Windows, aby se změna pagefile projevila.
neplatná odpoveď ⇒ neplatná odpověď
neočakávaný formát dát ⇒ neočekávaný formát dat
PortWatch nedostupný ( ⇒ PortWatch nedostupný (
), zobrazujem staršie dáta. ⇒ ), zobrazuji starší data.
neočakávaná odpoveď ⇒ neočekávaná odpověď
releases.atom bez vydaní ⇒ releases.atom bez vydání
: žiadne vydania ⇒ : žádná vydání
Port zatiaľ nemá verejné vydania na GitHube. ⇒ Port zatím nemá veřejná vydání na GitHubu.
Port vydáva len vlastnú inštalačku (.msi / .exe) – launcher ju z bezpečnosti nespúšťa. Stiahni ju zo stránky vydania. ⇒ Port vydává jen vlastní instalačku (.msi / .exe) – launcher ji z bezpečnosti nespouští. Stáhni ji ze stránky vydání.
Vydania portu nemajú ZIP pre Windows (napr. len Linux). ⇒ Vydání portu nemají ZIP pro Windows (např. jen Linux).
Vydania sa nepodarilo načítať ( ⇒ Vydání se nepodařilo načíst (
súbory hry: ⇒ soubory hry:
· nájdené shadery: ⇒ · nalezené shadery:
· pripravené: ⇒ · připravené:
Tento build už beží. ⇒ Tento build už běží.
Nie je čo spustiť. ⇒ Není co spustit.
Spustenie zlyhalo: ⇒ Spuštění selhalo:
skončil s chybou ⇒ skončil s chybou
– pokračujem. ⇒ – pokračuji.
(kód ⇒ (kód
s kódom ⇒ s kódem
Build nebeží – vstup sa nedá poslať. ⇒ Build neběží – vstup nelze poslat.
Odoslané. ⇒ Odesláno.
Zastavujem z launchera… ⇒ Zastavuji z launcheru…
Zastavené. ⇒ Zastaveno.
Hra zastavená. ⇒ Hra zastavena.
Zdrojový a cieľový build sú rovnaké. ⇒ Zdrojový a cílový build jsou stejné.
zatiaľ nemá uloženia. ⇒ zatím nemá uložené hry.
nemá žiadne uložené súbory. ⇒ nemá žádné uložené soubory.
sa nepodarilo zistiť priečinok s uloženiami. ⇒ se nepodařilo zjistit složku s uloženými hrami.
používajú ten istý priečinok s uloženiami – prenos netreba. ⇒ používají stejnou složku s uloženými hrami – přenos není potřeba.
Najprv zavri hru, potom prenášaj uloženia. ⇒ Nejdřív zavři hru, potom přenášej uložené hry.
Pôvodné uloženia ⇒ Původní uložené hry
sú v zálohe. ⇒ jsou v záloze.
Uloženia prenesené z ⇒ Uložené hry přeneseny z
súborov). ⇒ souborů).
Prenos zlyhal: ⇒ Přenos selhal:
zatiaľ nemá uloženia (hra ešte neuložila). ⇒ zatím nemá uložené hry (hra ještě neuložila).
ručná záloha ⇒ ruční záloha
Uloženia ⇒ Uložené hry
zálohované. ⇒ zálohovány.
Záloha zlyhala: ⇒ Záloha selhala:
Neplatná záloha. ⇒ Neplatná záloha.
Najprv zavri hru, potom obnov uloženia. ⇒ Nejdřív zavři hru, potom obnov uložené hry.
Záloha sa nenašla. ⇒ Záloha se nenašla.
Build zatiaľ nemá priečinok s uloženiami – spusti hru aspoň raz. ⇒ Build zatím nemá složku s uloženými hrami – spusť hru aspoň jednou.
Uloženia obnovené. Predošlý stav je v zálohe „automaticky pred obnovou“. ⇒ Uložené hry obnoveny. Předchozí stav je v záloze „automaticky pred obnovou“.
Obnova zlyhala: ⇒ Obnova selhala:
Záloha zmazaná. ⇒ Záloha smazána.
GitHub odpovedal HTTP ⇒ GitHub odpověděl HTTP
Zoznam uložení má neznámy formát. ⇒ Seznam uložených her má neznámý formát.
Zoznam uložení sa nepodarilo načítať: ⇒ Seznam uložených her se nepodařilo načíst:
Zobrazujem posledný načítaný. ⇒ Zobrazuji poslední načtený.
Súbor je podozrivo veľký, neinštalujem ho. ⇒ Soubor je podezřele velký, neinstaluji ho.
Stiahnutý súbor nie je ZIP. ⇒ Stažený soubor není ZIP.
ZIP obsahuje nebezpečnú cestu ( ⇒ ZIP obsahuje nebezpečnou cestu (
), neinštalujem ho. ⇒ ), neinstaluji ho.
ZIP neobsahuje žiadne uložené súbory. ⇒ ZIP neobsahuje žádné uložené soubory.
Neplatný názov uloženia. ⇒ Neplatný název uložené hry.
Najprv zavri hru, potom inštaluj uloženie. ⇒ Nejdřív zavři hru, potom instaluj uloženou hru.
Pre vybrané buildy sa nepodarilo zistiť priečinok s uloženiami. ⇒ Pro vybrané buildy se nepodařilo zjistit složku s uloženými hrami.
Uloženie „ ⇒ Uložená hra „
“ nainštalované do: ⇒ “ nainstalována do:
. Predošlé uloženia sú v zálohách – tlačidlo Obnoviť ich vráti. ⇒ . Předchozí uložené hry jsou v zálohách – tlačítko Obnovit je vrátí.
Inštalácia uloženia zlyhala: ⇒ Instalace uložené hry selhala:
Launcher zatiaľ nie je zverejnený na GitHube. ⇒ Launcher zatím není zveřejněný na GitHubu.
GitHub odpovedal chybou ⇒ GitHub odpověděl chybou
Vydanie nemá priloženú inštalačku (.exe) – stiahni ho zo stránky vydania. ⇒ Vydání nemá přiloženou instalačku (.exe) – stáhni ho ze stránky vydání.
Kontrola aktualizácie launchera zlyhala: ⇒ Kontrola aktualizace launcheru selhala:
sťahovanie zlyhalo (HTTP ⇒ stahování selhalo (HTTP
stiahnutý súbor má ⇒ stažený soubor má
B namiesto ⇒ B místo
kontrolný súčet SHA-256 nesedí – súbor je poškodený ⇒ kontrolní součet SHA-256 nesedí – soubor je poškozený
Žiadna aktualizácia launchera nie je dostupná. ⇒ Žádná aktualizace launcheru není dostupná.
Vydanie nemá inštalačku. ⇒ Vydání nemá instalačku.
Inštalačka stiahnutá (vývojový režim – nespúšťam): ⇒ Instalačka stažena (vývojový režim – nespouštím):
… Po dokončení sa sám znova otvorí. ⇒ … Po dokončení se sám znovu otevře.
Aktualizácia zlyhala: ⇒ Aktualizace selhala:
Aktualizácia launchera zlyhala: ⇒ Aktualizace launcheru selhala:
Predvolené ⇒ Výchozí
Výstupné rozlíšenie hry (okno a obraz). ⇒ Výstupní rozlišení hry (okno a obraz).
Predvolené (hry) ⇒ Výchozí (hry)
Hra začne rovno úvodnou obrazovkou. ⇒ Hra začne rovnou úvodní obrazovkou.
Rozlíšenie a rozhranie podľa monitora (VI-Ultrawide). ⇒ Rozlišení a rozhraní podle monitoru (VI-Ultrawide).
Povoliť trhanie obrazu ⇒ Povolit trhání obrazu
Nižšia odozva bez V-Sync; vypni, ak obraz trhá. ⇒ Nižší odezva bez V-Sync; vypni, pokud se obraz trhá.
Synchronizácia s obnovovacou frekvenciou monitora. ⇒ Synchronizace s obnovovací frekvencí monitoru.
Prehľad výkonu pri štarte ⇒ Přehled výkonu při startu
Panel FPS a pamäte hneď po spustení (inak klávesa F9). ⇒ Panel FPS a paměti hned po spuštění (jinak klávesa F9).
Ako dôkladne sa pripravia shadery (Plná = najplynulejšia hra). ⇒ Jak důkladně se připraví shadery (Plná = nejplynulejší hra).
Lenivá kompilácia pipeline ⇒ Líná kompilace pipeline
Rýchlejší štart, ale možné trhnutia pri prvej návšteve miesta. ⇒ Rychlejší start, ale možná škubnutí při první návštěvě místa.
Skryť ukazovateľ kompilácie ⇒ Skrýt ukazatel kompilace
Skryje pás s priebehom kompilácie pipeline. ⇒ Skryje pruh s průběhem kompilace pipeline.
Vlákna vykresľovania ⇒ Vlákna vykreslování
Počet pomocných vlákien vykresľovania. ⇒ Počet pomocných vláken vykreslování.
Asynchrónny výpočet ⇒ Asynchronní výpočet
Vypni, ak hra padá alebo bliká obraz. ⇒ Vypni, pokud hra padá nebo bliká obraz.
Limit pamäte grafiky ⇒ Limit paměti grafiky
Koľko VRAM môže hra použiť (menej = menej pádov na slabších kartách). ⇒ Kolik VRAM může hra použít (méně = méně pádů na slabších kartách).
Oprava počasia ⇒ Oprava počasí
Opravuje chyby počasia (Weather Fix). ⇒ Opravuje chyby počasí (Weather Fix).
Oprava dažďa ⇒ Oprava deště
Opravuje vykresľovanie dažďa (Rain Fix). ⇒ Opravuje vykreslování deště (Rain Fix).
PlayStation ovládač ⇒ Ovladač PlayStation
SDL pomáha pri ovládačoch, ktoré nereagujú (potrebuje runtime SDL3). ⇒ SDL pomáhá u ovladačů, které nereagují (potřebuje runtime SDL3).
Natívne (HID) ⇒ Nativní (HID)
Adaptívne spúšťače ⇒ Adaptivní spouště
Odpor spúšťačov DualSense. ⇒ Odpor spouští DualSense.
Sila spúšťačov ⇒ Síla spouští
Ako silno spúšťače kladú odpor. ⇒ Jak silně spouště kladou odpor.
Silná ⇒ Silná
Slabá ⇒ Slabá
Vypnutá ⇒ Vypnutá
Jemné vibrácie DualSense. ⇒ Jemné vibrace DualSense.
Zapni, ak vlastníš Ultimate Edition (obsah navyše). ⇒ Zapni, pokud vlastníš Ultimate Edition (obsah navíc).
Vice City balík ⇒ Balíček Vice City
Zapni, ak vlastníš balík Vice City. ⇒ Zapni, pokud vlastníš balíček Vice City.
Vypnúť natívne mody ⇒ Vypnout nativní mody
Pozor: vypne aj češtinu. ⇒ Pozor: vypne i češtinu.
Diagnostika pádov GPU ⇒ Diagnostika pádů GPU
Podrobnosti o páde grafiky do logu (spomaľuje). ⇒ Podrobnosti o pádu grafiky do logu (zpomaluje).
Okno bez okrajov alebo okno. ⇒ Okno bez okrajů nebo okno.
Bez okrajov ⇒ Bez okrajů
Len pre HDR monitory. ⇒ Jen pro HDR monitory.
Horná hranica snímok za sekundu. ⇒ Horní hranice snímků za sekundu.
DLSS len NVIDIA RTX; na AMD použi FSR alebo XeSS. ⇒ DLSS jen NVIDIA RTX; na AMD použij FSR nebo XeSS.
Natívne (AA) ⇒ Nativní (AA)
Viac FPS za cenu odozvy. ⇒ Více FPS za cenu odezvy.
Ktorá technológia generuje snímky. ⇒ Která technologie generuje snímky.
Nižšia odozva (len NVIDIA). ⇒ Nižší odezva (jen NVIDIA).
Veľkosť prehľadu výkonu ⇒ Velikost přehledu výkonu
Veľkosť panelu F9. ⇒ Velikost panelu F9.
Doostrenie ⇒ Doostření
Ostrosť obrazu po upscalingu. ⇒ Ostrost obrazu po upscalingu.
O úroveň nižší ⇒ O úroveň nižší
O dve úrovne nižší ⇒ O dvě úrovně nižší
Vzdialenosť vykresľovania. ⇒ Vzdálenost vykreslování.
Hustota chodcov ⇒ Hustota chodců
Menej chodcov = viac FPS. ⇒ Méně chodců = více FPS.
Hustota premávky ⇒ Hustota provozu
Menej áut = viac FPS. ⇒ Méně aut = více FPS.
Rozmazanie pohybom ⇒ Rozmazání pohybem
Hĺbka ostrosti ⇒ Hloubka ostrosti
Rozmazané pozadie v scénach. ⇒ Rozmazané pozadí ve scénách.
Vinetácia ⇒ Vinětace
Tmavšie rohy obrazu. ⇒ Tmavší rohy obrazu.
Vinetácia pri mierení ⇒ Vinětace při míření
Stmavenie okrajov pri mierení a rýchlej jazde. ⇒ Ztmavení okrajů při míření a rychlé jízdě.
Tmavé okraje obrazovky ⇒ Tmavé okraje obrazovky
Stmavenie okrajov obrazovky. ⇒ Ztmavení okrajů obrazovky.
Tepelný opar ⇒ Tepelný opar
Chvenie vzduchu nad horúcim povrchom. ⇒ Chvění vzduchu nad horkým povrchem.
Kamera z očí postavy. ⇒ Kamera z očí postavy.
Náhradné shadery (OG VODKA) ⇒ Náhradní shadery (OG VODKA)
SDL3 (PlayStation ovládače) ⇒ SDL3 (ovladače PlayStation)
Náhradné shadery – chýba priečinok shader-replace, preinštaluj build ⇒ Náhradní shadery – chybí složka shader-replace, přeinstaluj build
Sťahujem runtime: ⇒ Stahuji runtime:
V priečinku buildu chýba vodka.exe. ⇒ Ve složce buildu chybí vodka.exe.
Nenašiel som hru ( ⇒ Nenašel jsem hru (
). Nastav priečinok hry v Nastaveniach launchera. ⇒ ). Nastav složku hry v Nastavení launcheru.
). Nastav priečinok hry v Nastaveniach. ⇒ ). Nastav složku hry v Nastavení.
Pripravujem shadery (prvýkrát to trvá 10 – 60 minút)… ⇒ Připravuji shadery (poprvé to trvá 10 – 60 minut)…
Spúšťam hru priamo cez vodka.exe (bez launchera VODKA)… ⇒ Spouštím hru přímo přes vodka.exe (bez launcheru VODKA)…
posledné uloženie ⇒ poslední uložení
buildov ⇒ buildů
len ⇒ jen
tvoja karta ⇒ tvoje karta
verzia ⇒ verze
Česká lokalizácia ⇒ Česká lokalizace
V okne ⇒ V okně
Jazyk launchera ⇒ Jazyk launcheru
Jazyk sa zmení hneď po uložení. ⇒ Jazyk se změní hned po uložení.
Slovenčina ⇒ Slovenština
Čeština ⇒ Čeština
Kým hra beží, schovať launcher k hodinám ⇒ Dokud hra běží, schovat launcher k hodinám
– spustená mimo launchera alebo pred jeho otvorením. ⇒ – spuštěná mimo launcher nebo před jeho otevřením.
Hra už beží ⇒ Hra už běží
Výstup hry sa sem nezapisuje. Zastaviť ju ukončí. ⇒ Výstup hry se sem nezapisuje. Zastavit ji ukončí.
Hra skončila. ⇒ Hra skončila.
VIce-CZ/SK Launcher – hra beží ⇒ VIce-CZ/SK Launcher – hra běží
Otvoriť launcher ⇒ Otevřít launcher
Ukončiť launcher ⇒ Ukončit launcher
Launcher je pri hodinách ⇒ Launcher je u hodin
Kým hra beží, launcher čaká tu. Klikni na ikonu a otvoríš ho. ⇒ Dokud hra běží, launcher čeká tady. Klikni na ikonu a otevřeš ho.
Shadery pripravené ⇒ Shadery připravené
Shadery čiastočne ⇒ Shadery částečně
Shadery nepripravené ⇒ Shadery nepřipravené
Shadery treba pripraviť znova ⇒ Shadery je třeba připravit znovu
Pripraviť shadery znova ⇒ Připravit shadery znovu
Pripravujú sa shadery… ⇒ Připravují se shadery…
Príprava shaderov beží – priebeh je v konzole nižšie ⇒ Příprava shaderů běží – průběh je v konzoli níže
Klikni pre novú prípravu (hotová časť sa nepripravuje znova). ⇒ Klikni pro novou přípravu (hotová část se nepřipravuje znovu).
Build sa od poslednej prípravy aktualizoval – shadery treba pripraviť znova (inak sa pripravia pri štarte hry). ⇒ Build se od poslední přípravy aktualizoval – shadery je třeba připravit znovu (jinak se připraví při startu hry).
Shadery aj pipeline sú pripravené ⇒ Shadery i pipeline jsou připravené
Hra sa spustí bez dlhého čakania. ⇒ Hra se spustí bez dlouhého čekání.
Shadery sú preložené ⇒ Shadery jsou přeložené
, pipeline ešte nie – buď bola zvolená Rýchla príprava, alebo príprava nedobehla. Dokompilujú sa pri štarte hry, alebo stlač Pripraviť shadery (pokračuje tam, kde prestala). ⇒ , pipeline ještě ne – buď byla zvolena Rychlá příprava, nebo příprava nedoběhla. Dokompilují se při startu hry, nebo stiskni Připravit shadery (pokračuje tam, kde skončila).
Príprava začala, ale nedobehla. Stlač Pripraviť shadery – pokračuje tam, kde prestala. ⇒ Příprava začala, ale nedoběhla. Stiskni Připravit shadery – pokračuje tam, kde skončila.
Cache shaderov je prázdna. Prvý štart hry ich bude dlho pripravovať – lepšie je stlačiť Pripraviť shadery vopred. ⇒ Cache shaderů je prázdná. První start hry je bude dlouho připravovat – lepší je stisknout Připravit shadery předem.
Pripravené ⇒ Připraveno
 z cache, ⇒  z cache,
 nových). ⇒  nových).
 shaderov a pipeline ( ⇒  shaderů a pipeline (
Pripraví ich hra pri prvom spustení (desiatky minút) – nechaj ju dobehnúť. ⇒ Připraví je hra při prvním spuštění (desítky minut) – nech ji doběhnout.
Cache shaderov je prázdna. ⇒ Cache shaderů je prázdná.
Prvý štart hry ich bude dlho pripravovať – lepšie je stlačiť Pripraviť shadery vopred. ⇒ První start hry je bude dlouho připravovat – lepší je stisknout Připravit shadery předem.
, režim ⇒ , režim
Neskoršia príprava ⇒ Pozdější příprava
 nedobehla – hotová cache ostala platná. ⇒  nedoběhla – hotová cache zůstala platná.
Príprava ešte nikdy nedobehla do konca ⇒ Příprava ještě nikdy nedoběhla do konce
 (posledná ⇒  (poslední
. Stlač Pripraviť shadery – pokračuje tam, kde prestala. ⇒ . Stiskni Připravit shadery – pokračuje tam, kde skončila.
Shadery ešte neboli pripravené. Prvá príprava trvá okolo hodiny – spusti ju vopred tlačidlom Pripraviť shadery. ⇒ Shadery ještě nebyly připravené. První příprava trvá kolem hodiny – spusť ji předem tlačítkem Připravit shadery.
hľadám shadery v súboroch hry… ⇒ hledám shadery v souborech hry…
Opravená aktualizácia LarpCity: keď bol v UPDATE balíku vedľa priečinka Larp aj návod, nová verzia sa rozbalila do Larp-1.4\Larp a v hre ostala stará. Launcher takto pokazenú inštaláciu pri štarte sám opraví. ⇒ Opravená aktualizace LarpCity: když byl v UPDATE balíku vedle složky Larp i návod, nová verze se rozbalila do Larp-1.4\Larp a ve hře zůstala stará. Launcher takto rozbitou instalaci při startu sám opraví.
Pri aktualizácii LarpCity sa zmaže starý bin\shader-replace, ako káže návod k UPDATE. ⇒ Při aktualizaci LarpCity se smaže starý bin\shader-replace, jak velí návod k UPDATE.
Stav shaderov pri novej vodka-rdna (nový formát cache): po úspešnej príprave launcher správne ukáže „Shadery pripravené“ a po aktualizácii portu „treba znova“. ⇒ Stav shaderů u nové vodka-rdna (nový formát cache): po úspěšné přípravě launcher správně ukáže „Shadery připravené“ a po aktualizaci portu „je třeba znovu“.
Rýchlejší štart prípravy shaderov pri VODKA a vodka-rdna: veľké archívy bez shaderov (levels, audio, movies, navmeshes, anim) a data\ttdb sa už neprehľadávajú – namiesto 208 GB sa číta asi 35 GB. ⇒ Rychlejší start přípravy shaderů u VODKA a vodka-rdna: velké archivy bez shaderů (levels, audio, movies, navmeshes, anim) a data\ttdb se už neprohledávají – místo 208 GB se čte asi 35 GB.
Hneď po spustení prípravy shaderov sa v spodnej lište ukáže „hľadám shadery v súboroch hry…“, takže je jasné, že príprava beží. ⇒ Hned po spuštění přípravy shaderů se ve spodní liště ukáže „hledám shadery v souborech hry…“, takže je jasné, že příprava běží.
Opravená príprava shaderov pri VODKA a vodka-rdna: keď boli v priečinku hry aj iné porty, zálohy alebo cache, príprava ich celé prehľadávala a nikdy sa nerozbehla. Teraz dostane len súbory hry. ⇒ Opravená příprava shaderů u VODKA a vodka-rdna: když byly ve složce hry i jiné porty, zálohy nebo cache, příprava je celé prohledávala a nikdy se nerozběhla. Teď dostane jen soubory hry.
Priebeh prípravy shaderov VODKA vidno v spodnej lište (napr. 10 880 / 25 985, 41 %) a konzola sa nezahltí stovkami riadkov. ⇒ Průběh přípravy shaderů VODKA je vidět ve spodní liště (např. 10 880 / 25 985, 41 %) a konzole se nezahltí stovkami řádků.
Nová čeština: ručne opravených je už vyše 135 000 textov (24 %) – hlavne zlé významy viet, oslovenia postáv, slang a dlhé texty v telefóne a na internete. ⇒ Nová čeština: ručně opravených je už přes 135 000 textů (24 %) – hlavně špatné významy vět, oslovení postav, slang a dlouhé texty v telefonu a na internetu.
Jedny nastavenia hry pre všetky porty:nastavuješ ich len v menu Nastavenia hry a launcher ich pred každým spustením zapíše do portu, ktorý hráš. ⇒ Jedno nastavení hry pro všechny porty: nastavuješ ho jen v menu Nastavení hry a launcher ho před každým spuštěním zapíše do portu, který hraješ.
Launcher sám nájde, kde má ktorý port limit FPS, rozlíšenie, upscaler, textúry a ďalšie nastavenia – funguje to aj pri novom porte. ⇒ Launcher sám najde, kde má který port limit FPS, rozlišení, upscaler, textury a další nastavení – funguje to i u nového portu.
Na stránke portu je namiesto vlastných nastavení štítok, ktorý ukáže, koľko nastavení launchera port podporuje. ⇒ Na stránce portu je místo vlastního nastavení štítek, který ukáže, kolik nastavení launcheru port podporuje.
Nový stupeň grafiky „Automaticky podľa karty“: launcher vyberie nastavenia podľa VRAM a RAM tvojho PC a pri každom porte použije to, čo port vie (napr. FSR namiesto XeSS). ⇒ Nový stupeň grafiky „Automaticky podle karty“: launcher vybere nastavení podle VRAM a RAM tvého PC a u každého portu použije to, co port umí (např. FSR místo XeSS).
Pred každou aktualizáciou buildu launcher automaticky zálohuje uloženia. Nájdeš ich v Uloženia a zálohy, ostáva posledných 5 automatických záloh. ⇒ Před každou aktualizací buildu launcher automaticky zálohuje uložené hry. Najdeš je v Uložené hry a zálohy, zůstává posledních 5 automatických záloh.
Grafiku (rozlíšenie, upscaler XeSS/FSR, limit FPS) nastavíš v launcheri v menu Nastavenia hry – platia pre všetky porty, launcher VODKA netreba. Chýbajúci runtime sa stiahne sám pred prvou hrou. ⇒ Grafiku (rozlišení, upscaler XeSS/FSR, limit FPS) nastavíš v launcheru v menu Nastavení hry – platí pro všechny porty, launcher VODKA není potřeba. Chybějící runtime se stáhne sám před první hrou.
Nastavenia z menu Nastavenia hry launcher zapíše aj do tohto portu – sám nájde, kde ich má. Ak ich port má len vo vlastnom okne, spustí sa jeho okno. ⇒ Nastavení z menu Nastavení hry launcher zapíše i do tohoto portu – sám najde, kde je má. Pokud je port má jen ve vlastním okně, spustí se jeho okno.
 – nastavenia z menu Nastavenia hry ⇒  – nastavení z menu Nastavení hry
Podľa tvojej karty:  ⇒ Podle tvé karty: 
Podľa tvojej karty ⇒ Podle tvé karty
Launcher vyberie kvalitu podľa VRAM a RAM a pri každom porte použije to, čo port vie. ⇒ Launcher vybere kvalitu podle VRAM a RAM a u každého portu použije to, co port umí.
Pred každým spustením hry ich launcher zapíše do portu, ktorý spúšťaš. Sám nájde, kde ktorý port má limit FPS, rozlíšenie, upscaler a ďalšie nastavenia – aj pri novom porte. Čo port nemá, vynechá. ⇒ Před každým spuštěním hry je launcher zapíše do portu, který spouštíš. Sám najde, kde který port má limit FPS, rozlišení, upscaler a další nastavení – i u nového portu. Co port nemá, vynechá.
 · „Automaticky“ = vyberie launcher ⇒  · „Automaticky“ = vybere launcher
Uložené. Launcher ich zapíše do portu pred každým spustením hry. ⇒ Uloženo. Launcher je zapíše do portu před každým spuštěním hry.
 · port nemá:  ⇒  · port nemá: 
Launcher pred spustením nastaví:  ⇒ Launcher před spuštěním nastaví: 
Tento port nemá žiadne nastavenie, ktoré launcher pozná. ⇒ Tento port nemá žádné nastavení, které launcher zná.
Tento port nemá:  ⇒ Tento port nemá: 
Nastavenia sú spoločné pre všetky porty – klikni pre zmenu. ⇒ Nastavení jsou společná pro všechny porty – klikni pro změnu.
Automaticky podľa karty pre  ⇒ Automaticky podle karty pro 
Automaticky podľa karty ⇒ Automaticky podle karty
Predvoľba kvality ⇒ Předvolba kvality
Zálohujem uloženia… ⇒ Zálohuji uložené hry…
 Uloženia sú zálohované (Uloženia a zálohy). ⇒  Uložené hry jsou zálohované (Uložené hry a zálohy).
Automatická záloha uložení zlyhala, aktualizácia sa nespustila:  ⇒ Automatická záloha uložených her selhala, aktualizace se nespustila: 
automatická záloha pred aktualizáciou na  ⇒ automatická záloha před aktualizací na 
`;
