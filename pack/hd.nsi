Target amd64-unicode
Unicode True
!include "LogicLib.nsh"
Name "Ben 10 — Savage Pursuit HD 3.0 Experimental"
Caption "Ben 10 — Savage Pursuit HD 3.0 Experimental"
OutFile "vendor/OutputHD.exe"
RequestExecutionLevel user
ManifestDPIAware true
Icon "Ben10.ico"
VIProductVersion "3.0.0.0"
VIAddVersionKey "FileVersion" "3.0.0"
VIAddVersionKey "ProductVersion" "3.0.0"
VIAddVersionKey "FileDescription" "Ben 10 — Savage Pursuit HD 3.0 Experimental"
VIAddVersionKey "ProductName" "Ben 10 — Savage Pursuit HD 3.0 Experimental"
VIAddVersionKey "LegalCopyright" "Edição de fã • Electron"
!ifdef QUICK
SetCompressor zlib
!else
SetCompressor lzma
SetCompressorDictSize 16
!endif
AutoCloseWindow true
ShowInstDetails nevershow
BrandingText "Savage Pursuit   /   Experimental"
LoadLanguageFile "${NSISDIR}/Contrib/Language files/PortugueseBR.nlf"
Page instfiles
SubCaption 3 " "
InstProgressFlags smooth
SpaceTexts none
CompletedText "Jogo pronto"

Section
  InitPluginsDir
  SetDetailsPrint textonly
  DetailPrint "Preparando o jogo…"
  SetDetailsPrint none
  SetOutPath "$PLUGINSDIR\Ben10"
  File "bundle/*"
  SetOutPath "$PLUGINSDIR\Ben10\locales"
  File "bundle/locales/en-US.pak"
  File "bundle/locales/pt-BR.pak"
  File "bundle/locales/pt-PT.pak"
  SetOutPath "$PLUGINSDIR\Ben10\resources"
  File "bundle/resources/app.asar"
  SetOutPath "$PLUGINSDIR\Ben10"
  SetDetailsPrint textonly
  DetailPrint "Abrindo o jogo…"
  HideWindow
  ClearErrors
  ExecWait '"$PLUGINSDIR\Ben10\Ben10.exe"' $0
  ${If} ${Errors}
    MessageBox MB_OK|MB_ICONSTOP "Não foi possível iniciar o jogo. Use o Windows 10 ou 11 de 64 bits."
    SetErrorLevel 1
  ${Else}
    SetErrorLevel $0
  ${EndIf}
  SetOutPath "$TEMP"
SectionEnd
