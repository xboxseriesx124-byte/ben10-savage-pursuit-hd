Target amd64-unicode
Unicode True
!include "LogicLib.nsh"
Name "Ben 10 — Savage Pursuit HD 5.4 Experimental"
Caption "Ben 10 — Savage Pursuit HD 5.4 Experimental"
OutFile "vendor/OutputHD.exe"
RequestExecutionLevel user
ManifestDPIAware true
Icon "Ben10.ico"
VIProductVersion "5.4.0.0"
VIAddVersionKey /LANG=1033 "FileVersion" "5.4.0"
VIAddVersionKey /LANG=1033 "ProductVersion" "5.4.0"
VIAddVersionKey /LANG=1033 "FileDescription" "Ben 10 — Savage Pursuit HD 5.4 Experimental"
VIAddVersionKey /LANG=1033 "ProductName" "Ben 10 — Savage Pursuit HD 5.4 Experimental"
VIAddVersionKey /LANG=1033 "LegalCopyright" "Unofficial fan project • Electron"
!ifdef QUICK
SetCompressor zlib
!else
SetCompressor lzma
SetCompressorDictSize 16
!endif
AutoCloseWindow true
ShowInstDetails nevershow
BrandingText "Savage Pursuit   /   Experimental"
LoadLanguageFile "${NSISDIR}/Contrib/Language files/English.nlf"
Page instfiles
SubCaption 3 " "
InstProgressFlags smooth
SpaceTexts none
CompletedText "Game ready"

Section
  InitPluginsDir
  SetDetailsPrint textonly
  DetailPrint "Preparing game files…"
  SetDetailsPrint none
  SetOutPath "$PLUGINSDIR\Ben10"
  File "bundle/*"
  SetOutPath "$PLUGINSDIR\Ben10\locales"
  File "bundle/locales/en-US.pak"
  SetOutPath "$PLUGINSDIR\Ben10\resources"
  File "bundle/resources/app.asar"
  SetOutPath "$PLUGINSDIR\Ben10"
  SetDetailsPrint textonly
  DetailPrint "Starting the game…"
  HideWindow
  ClearErrors
  ExecWait '"$PLUGINSDIR\Ben10\Ben10.exe"' $0
  ${If} ${Errors}
    MessageBox MB_OK|MB_ICONSTOP "The game could not start. This build requires 64-bit Windows 10 or 11."
    SetErrorLevel 1
  ${Else}
    SetErrorLevel $0
  ${EndIf}
  SetOutPath "$TEMP"
SectionEnd
