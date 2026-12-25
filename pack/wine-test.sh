#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")"
file="${1:-../Ben10-HD-v5.5-Experimental.exe}"
test -r "$file" || { echo "Missing $file"; exit 1; }
if [[ ! -x vendor/wine12/opt/wine-devel/bin/wine ]]; then
  mkdir -p vendor
  (cd vendor
    for pkg in wine-devel-amd64 wine-devel; do
      curl -fsSL --retry 2 "https://dl.winehq.org/wine-builds/debian/pool/main/w/wine/${pkg}_12.0~rc3~trixie-1_amd64.deb" -o "$pkg.deb"
    done
    echo '9f5ccec67a6a76249d3e482b0e83c4904347260f0adafc2d287425529bc01af4  wine-devel-amd64.deb' | sha256sum -c
    echo '599640d270d1e26eac268f562a262892a91c42c2d94460a95eb4a8f2ea0db8d3  wine-devel.deb' | sha256sum -c
    dpkg-deb -x wine-devel-amd64.deb wine12
    dpkg-deb -x wine-devel.deb wine12
  )
fi
if [[ ! -x vendor/xvfb/usr/bin/Xvfb ]]; then bash setup.sh test; fi
export PATH="$PWD/vendor/xvfb/usr/bin:$PWD/vendor/wine12/opt/wine-devel/bin:$PATH"
export WINEPREFIX="$PWD/vendor/prefix12" WINEDLLOVERRIDES=mscoree,mshtml= WINEDEBUG=-all
export ELECTRON_ENABLE_LOGGING=true TMPDIR="$PWD/vendor"
xvfb-run -a -s "-screen 0 1440x900x24 -nolisten tcp" python3 wine-test.py "$(realpath "$file")"
