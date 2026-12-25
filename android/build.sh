#!/usr/bin/env bash
# Linux x86-64, Bash, Python 3, unzip, curl, sha256sum, JDK 17/21.
# Android SDK terms: https://developer.android.com/studio/terms
set -euo pipefail
umask 077
cd "$(dirname "$0")"
root="$(cd .. && pwd -P)"
cache="${BEN10_SDK_CACHE:-$root/qa/sdk}"
keys="${BEN10_SIGNING_DIR:-$(dirname "$root")/.ben10-android-signing}"
output="$root/Ben10-HD-v5.3-Experimental.apk"
mkdir -p "$cache"
work=$(mktemp -d "$cache/build.XXXXXXXX")
trap 'rm -rf -- "$work"' EXIT
tool="$work/android-15"
api="$work/android-35/android.jar"

# Cache only checked distributions. No SDK files go in the APK.
fetch() {
  local name="$1" sha="$2" file="$cache/$1"
  if [[ ! -f "$file" ]]; then
    curl --fail --show-error --silent --location --retry 3 --proto '=https' \
      -o "$work/$name" "https://dl.google.com/android/repository/$name"
    printf '%s  %s\n' "$sha" "$work/$name" | sha256sum -c --quiet -
    mv "$work/$name" "$file"
  fi
  printf '%s  %s\n' "$sha" "$file" | sha256sum -c -
}
fetch build-tools_r35.0.1_linux.zip 5993499f3229a021b89f87088c57242aeefaa62316bf3d69da7de40bfd5350f1
fetch platform-35_r02.zip 0988cacad01b38a18a47bac14a0695f246bc76c1b06c0eeb8eb0dc825ab0c8e0
unzip -q "$cache/build-tools_r35.0.1_linux.zip" -d "$work" \
  android-15/{aapt2,core-lambda-stubs.jar,zipalign,lib64/libc++.so,d8,apksigner,lib/d8.jar,lib/apksigner.jar}
unzip -q "$cache/platform-35_r02.zip" -d "$work" android-35/android.jar

mkdir -p "$work"/{generated,classes,dex}
"$tool/aapt2" compile --dir res -o "$work/res.zip"
"$tool/aapt2" link -I "$api" --manifest AndroidManifest.xml \
  --min-sdk-version 26 --target-sdk-version 35 --java "$work/generated" \
  -o "$work/resources.apk" "$work/res.zip"

# Invoke the JDK module so a separate javac launcher is unnecessary.
mapfile -d '' sources < <(find src "$work/generated" -name '*.java' -type f -print0 | sort -z)
java -m jdk.compiler/com.sun.tools.javac.Main -encoding UTF-8 -proc:none \
  -source 8 -target 8 -Xlint:-options -bootclasspath "$api:$tool/core-lambda-stubs.jar" \
  -d "$work/classes" "${sources[@]}"
mapfile -d '' classes < <(find "$work/classes" -name '*.class' -type f -print0 | sort -z)
"$tool/d8" --release --min-api 26 --lib "$api" --output "$work/dex" "${classes[@]}"
python3 package_game.py pack "$work/resources.apk" "$root/game" "$work/dex"
"$tool/zipalign" -f -P 16 4 "$work/resources.apk" "$work/aligned.apk"

# Keep the test certificate and password outside the game source. Future
# versions of this package must use the same signing key to update in place.
mkdir -p "$keys"
cert="$keys/experimental.p12"
pw="$keys/experimental.pass"
if [[ ! -f "$cert" && ! -f "$pw" ]]; then
  python3 -c 'import secrets; print(secrets.token_hex(32))' > "$pw"
  keytool -genkeypair -storetype PKCS12 -keystore "$cert" -storepass:file "$pw" \
    -alias experimental -keyalg RSA -keysize 3072 -validity 10000 \
    -dname 'CN=Savage Pursuit HD Experimental' -noprompt
fi
test -s "$cert" && test -s "$pw" || { echo "Incomplete key directory: $keys" >&2; exit 1; }
"$tool/apksigner" sign --ks "$cert" --ks-key-alias experimental --ks-pass "file:$pw" \
  --v1-signing-enabled false --v2-signing-enabled true --v3-signing-enabled true \
  --v4-signing-enabled false --out "$work/signed.apk" "$work/aligned.apk"
"$tool/apksigner" verify --verbose --print-certs "$work/signed.apk" | grep -E '^(Verif|Signer #1 certificate SHA-256)'
"$tool/zipalign" -c -P 16 4 "$work/signed.apk"
"$tool/aapt2" dump badging "$work/signed.apk" > "$work/manifest.txt"
grep -E '^(package:|minSdkVersion:|targetSdkVersion:|launchable-activity:|uses-permission:)' "$work/manifest.txt"
grep -q "^package: name='br.com.savagepursuit.hd'" "$work/manifest.txt"
grep -q "^minSdkVersion:'26'" "$work/manifest.txt"
grep -q "^targetSdkVersion:'35'" "$work/manifest.txt"
grep -q '^launchable-activity:' "$work/manifest.txt"
python3 package_game.py verify "$work/signed.apk" "$root/game"
mv "$work/signed.apk" "$output"
sha256sum "$output"
