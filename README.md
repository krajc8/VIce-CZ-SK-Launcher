<div align="center">

<img src="src/renderer/assets/logo.png" alt="VIce-CZ/SK Launcher" width="260">

# VIce-CZ/SK Launcher

**Jeden launcher pre všetky PC porty GTA VI – s češtinou na jedno kliknutie.**

[![Najnovšie vydanie](https://img.shields.io/github/v/release/krajc8/VIce-CZ-SK-Launcher?label=vydanie&color=ff4fa3)](https://github.com/krajc8/VIce-CZ-SK-Launcher/releases/latest)
[![Stiahnutia](https://img.shields.io/github/downloads/krajc8/VIce-CZ-SK-Launcher/total?label=stiahnutia&color=26c6da)](https://github.com/krajc8/VIce-CZ-SK-Launcher/releases)
![Windows 10/11 x64](https://img.shields.io/badge/Windows-10%20%7C%2011%20x64-0078d4?logo=windows)
![Electron + TypeScript](https://img.shields.io/badge/Electron-TypeScript-3178c6?logo=typescript&logoColor=white)
[![Licencia MIT](https://img.shields.io/badge/licencia-MIT-green)](LICENSE)

[**⬇ Stiahnuť launcher**](https://github.com/krajc8/VIce-CZ-SK-Launcher/releases/latest) · [Novinky](#novinky-a-aktualizácie) · [Podporované porty](#podporované-porty) · [Vývoj](docs/DEVELOPMENT.md) · [☕ Podpor projekt](#-podpor-projekt)

<img src="docs/screenshots/home.png" alt="Domovská obrazovka launchera" width="860">

</div>

---

## Čo launcher vie

| | |
|---|---|
| 🎮 **Všetky porty na jednom mieste** | Nájde nainštalované buildy VODKA, vodka-rdna, VIctory, larp-amd aj LarpCity. Ľubovoľnú verziu stiahne a nainštaluje z oficiálnych vydaní a existujúci build aktualizuje na mieste. Uloženia, cache aj nastavenia ostanú. |
| 🇨🇿 **Čeština jedným kliknutím** | Preklad celej hry (vyše 556 000 textov) nainštaluje do jedného buildu alebo naraz do všetkých. Ručne opravený preklad sa aktualizuje cez launcher. |
| ⚡ **Hrať bez zbytočných krokov** | VODKA a vodka-rdna spustí priamo v režime Series X/S, bez ich vlastného launchera. Pred hrou overí aktualizácie portu. |
| 🧩 **Príprava shaderov** | Tlačidlo Pripraviť shadery s voľbou kvality **Plná / Vyvážená / Rýchla**. Priebeh vidno v konzole priamo v launcheri. |
| ⚙️ **Nastavenia hry po slovensky** | Grafika, výkon, obraz aj ovládač pre každý port. Kvalitu Nízka až Ultra odporučí podľa tvojej VRAM a RAM. |
| ✅ **Kontrola PC** | Skontroluje grafickú kartu, ovládač, RAM, pagefile, voľné miesto aj výnimky Defendera pre cache shaderov. Opravy spraví naraz s jednou výzvou UAC. |
| 💾 **Uloženia a zálohy** | 11 hotových uložení v rôznych fázach príbehu, zálohy jedným klikom a prenos uložení medzi buildmi. |
| 📊 **Stav portov (PortWatch)** | Skóre hrateľnosti, FPS, počet testerov aj pády za hodinu z komunity [portwatch-vi.xyz](https://portwatch-vi.xyz). Ukazuje, ktorý port je najlepší pre tvoju kartu. |
| 🔄 **Automatické aktualizácie** | Launcher sa aktualizuje sám z GitHub Releases. Každý stiahnutý balík overí cez SHA-256. |

## Snímky obrazovky

<table>
  <tr>
    <td><img src="docs/screenshots/czech.png" alt="Čeština"><p align="center"><b>Čeština</b> – stav prekladu a inštalácia do všetkých buildov</p></td>
    <td><img src="docs/screenshots/saves.png" alt="Uloženia a zálohy"><p align="center"><b>Uloženia a zálohy</b> – hotové uloženia a priečinky buildov</p></td>
  </tr>
  <tr>
    <td colspan="2"><img src="docs/screenshots/portwatch.png" alt="Stav portov"><p align="center"><b>Stav portov</b> – rebríček portov z PortWatch</p></td>
  </tr>
</table>

## Inštalácia

1. Stiahni **`VIce-CZ-SK-Launcher-Setup-<verzia>.exe`** z [najnovšieho vydania](https://github.com/krajc8/VIce-CZ-SK-Launcher/releases/latest).
2. Spusti inštalačku. Inštalačka nie je digitálne podpísaná, preto Windows SmartScreen môže zobraziť varovanie. Klikni na **Ďalšie informácie → Spustiť aj tak**.
3. V launcheri otvor **Kontrola PC** a oprav, čo ti odporučí.
4. Vyber port, nainštaluj **Češtinu** a stlač **Hrať**.

**Požiadavky:** Windows 10 alebo 11 (x64) a vlastná kópia hry. Pre VIctory potrebuješ aj PowerShell 7, launcher ti s ním pomôže v Kontrole PC.

## Podporované porty

| Port | Rodina | Zdroj |
|---|---|---|
| **VODKA** | VODKA based | [skuza-oss/vodka](https://github.com/skuza-oss/vodka) |
| **vodka-rdna** (VODKA pre AMD) | VODKA based | [VGLALALA/vodka-rdna](https://github.com/VGLALALA/vodka-rdna) |
| **victory-bogdy** | VODKA based | [ByBogdy/victory-bogdy](https://github.com/ByBogdy/victory-bogdy) |
| **larp-amd** | Larp based | [iceboerg00/larp-amd](https://github.com/iceboerg00/larp-amd) |
| **LarpCity** (AMD / NVIDIA / Intel Arc) | Larp based | [git.larpcity.xyz/larpcity/larp](https://git.larpcity.xyz/larpcity/larp) |

Launcher porty len sťahuje z ich oficiálnych zdrojov a spúšťa ich. Za samotné porty zodpovedajú ich autori.

## Novinky a aktualizácie

Zoznam zmien každej verzie nájdeš v [Releases](https://github.com/krajc8/VIce-CZ-SK-Launcher/releases) a v launcheri na stránke **Novinky**.
Keď vyjde nová verzia, v spodnej lište launchera sa ukáže **Dostupná aktualizácia launchera**. Na jej inštaláciu stačí jedno kliknutie.

## Poďakovanie

- **[Adriandix](https://github.com/Adriandix)**: od neho pochádza základný súbor prekladu. Česká lokalizácia v launcheri na jeho práci stavia a ďalej ju opravujeme a dopĺňame.
- Autorom portov **VODKA**, **vodka-rdna**, **VIctory**, **larp-amd** a **LarpCity** za ich prácu.
- Komunite **[PortWatch](https://portwatch-vi.xyz)** za hodnotenia portov a projektu **[Americas Launcher](https://github.com/isaac-btw/AmericasLauncher)** za hotové uloženia a inšpiráciu.

## ☕ Podpor projekt

Ak ti launcher alebo čeština ušetrili čas, môžeš mi kúpiť kávu v kryptomene **Solana (SOL)**:

[![Kúp mi kávu – Solana](https://img.shields.io/badge/%E2%98%95%20K%C3%BAp%20mi%20k%C3%A1vu-Solana-9945FF?style=for-the-badge&logo=solana&logoColor=white)](https://solscan.io/account/GEjLNPtfMZmH9NPcKMcRESFksKtEKmqAa7mL3rNG1asU)

```text
GEjLNPtfMZmH9NPcKMcRESFksKtEKmqAa7mL3rNG1asU
```

Adresu skopíruješ aj priamo v launcheri tlačidlom **☕ Kúp mi kávu** vľavo hore. Pomôže aj ⭐ hviezdička na GitHube.

## Vývoj

```powershell
npm install
npm start          # zostaví a spustí launcher
npm run typecheck  # striktná kontrola typov
npm run dist       # inštalačka do release\
```

Architektúra, zoznam funkcií do detailu a postup vydania sú v [docs/DEVELOPMENT.md](docs/DEVELOPMENT.md).

## Upozornenie

Ide o neoficiálny komunitný projekt. Nie je spojený s Rockstar Games ani Take-Two Interactive a nimi nie je podporovaný.
*Grand Theft Auto* a *GTA* sú ochranné známky ich vlastníkov. Launcher neobsahuje žiadne súbory hry.

## Licencia

[MIT](LICENSE) © krajc8
