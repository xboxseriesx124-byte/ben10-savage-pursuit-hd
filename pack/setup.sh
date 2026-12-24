#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")"
mkdir -p vendor
if [[ ! -f node_modules/@electron/asar/package.json || package-lock.json -nt node_modules/.package-lock.json ]]; then
  npm ci --ignore-scripts --no-audit --no-fund
fi
download () {
  local file="vendor/$1"
  if ! [[ -f "$file" ]]; then
    curl -fLsS --retry 2 "$2/$1" -o "$file"
  fi
  echo "$3  $file" | sha256sum -c
}
extract_package () {
  if ! [[ -e "vendor/$2/.ready-$1" ]]; then
    dpkg-deb -x "vendor/$1" "vendor/$2"
    touch "vendor/$2/.ready-$1"
  fi
}
debian=https://deb.debian.org/debian/pool/main
electron=https://github.com/electron/electron/releases/download/v45.8.2
if [[ "${1:-}" == test ]]; then
  download electron-v45.8.2-linux-x64.zip "$electron" fac4e412c83c71d4fe78c098aba46486db84e76e7511bce28dfe914ee2c737a3
  [[ -x vendor/linux/electron ]] || unzip -oq vendor/electron-v45.8.2-linux-x64.zip -d vendor/linux
  download 'xvfb_21.1.16-1.3+deb13u4_amd64.deb' "$debian/x/xorg-server" 893d87bf159b6de077a929fc796a73c39f837d45310b2076e3eeebebb80552b6
  extract_package 'xvfb_21.1.16-1.3+deb13u4_amd64.deb' xvfb
  exit
fi
download electron-v45.8.2-win32-x64.zip "$electron" 995589212d0daceb6e37e828dcc565765c343aba9bf2b7acbc4f912c8b1be3b3
download nsis_3.11-1_amd64.deb "$debian/n/nsis" e6eb6ffb70f0df09e95dedb2d2cf55ad3c2679f7c2ae357d0c00cc4c83178690
download nsis-common_3.11-1_all.deb "$debian/n/nsis" 103a3284c1a5356efa0aba90fdfc391c3cde8e7df8726377cef0f98471584047
download '7zip_25.01+dfsg-1~deb13u2_amd64.deb' "$debian/7/7zip" b2cb210bee3be6a10230b38b8645d71846d19364b157f44fd08e1a54cae1652f
extract_package nsis_3.11-1_amd64.deb nsis
extract_package nsis-common_3.11-1_all.deb nsis
extract_package '7zip_25.01+dfsg-1~deb13u2_amd64.deb' seven
