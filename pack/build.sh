#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")"
bash setup.sh
sourceDir="${1:-../game}"
if [[ ! -f "$sourceDir/remaster.js" ]]; then
  echo "Missing remaster.js in $sourceDir" >&2
  exit 1
fi
node hd-prepare.mjs "$sourceDir"
options=()
if [[ "${COMPRESSION:-quick}" == quick ]]; then options+=(-DQUICK); fi
NSISDIR="$PWD/vendor/nsis/usr/share/nsis" vendor/nsis/usr/bin/makensis "${options[@]}" -V3 hd.nsi
node verify.mjs vendor/OutputHD.exe "$sourceDir"
mv -f vendor/OutputHD.exe ../Ben10-HD-v5.3-Experimental.exe
sha256sum ../Ben10-HD-v5.3-Experimental.exe
