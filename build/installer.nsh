; Výber jazyka inštalačky: vždy ponúknuť slovenčinu aj češtinu (bez filtrovania podľa kódovej stránky).
!macro customHeader
  !define MUI_LANGDLL_ALLLANGUAGES
  !define MUI_LANGDLL_ALWAYSSHOW
  !define MUI_LANGDLL_WINDOWTITLE "Jazyk / Language"
  !define MUI_LANGDLL_INFO "Vyber jazyk inštalácie a launchera. / Vyber jazyk instalace a launcheru."
!macroend

; Jazyk zvolený v inštalačke odovzdá launcheru (LCID: 1029 = čeština, 1051 = slovenčina).
; Tichá inštalácia (automatická aktualizácia) súbor nemení, aby ostala voľba z Nastavení.
!macro customInstall
  IfSilent langDone
    FileOpen $0 "$INSTDIR\install-lang.txt" w
    FileWrite $0 "$LANGUAGE"
    FileClose $0
  langDone:
!macroend
