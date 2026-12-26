#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")"
# Defaults match this Mac (Android Studio JDK and SDK); override with JAVA_HOME, ANDROID_HOME, BUILD_TOOLS or ANDROID_JAR.
export JAVA_HOME="${JAVA_HOME:-/Applications/Android Studio.app/Contents/jbr/Contents/Home}"
export PATH="$JAVA_HOME/bin:$PATH"
sdk="${ANDROID_HOME:-$HOME/Library/Android/sdk}"
tools="${BUILD_TOOLS:-$sdk/build-tools/36.1.0}"
platform="${ANDROID_JAR:-$sdk/platforms/android-36/android.jar}"
mkdir -p build
stage=$(mktemp -d build/tmp.XXXXXXXX)
trap 'rm -rf "$stage"' EXIT
mkdir "$stage/classes"
javac -encoding UTF-8 --release 8 -cp "$platform" -d "$stage/classes" Main.java
java -cp "$tools/lib/d8.jar" com.android.tools.r8.D8 --min-api 26 --lib "$platform" --output "$stage" "$stage"/classes/app/runlocal/offline/*.class
"$tools/aapt2" compile --dir res -o "$stage/compiled.zip"
"$tools/aapt2" link -I "$platform" -A assets --manifest AndroidManifest.xml -o "$stage/base.apk" "$stage/compiled.zip"
zip -qj "$stage/base.apk" "$stage/classes.dex"
"$tools/zipalign" -f 4 "$stage/base.apk" build/unsigned.apk
if [[ -z "${RUNLOCAL_KEYSTORE:-}" ]]; then
  echo "Unsigned: build/unsigned.apk"
  exit 0
fi
output=build/RunLocal-1.6.apk
java -jar "$tools/lib/apksigner.jar" sign --ks "$RUNLOCAL_KEYSTORE" --ks-pass "file:${RUNLOCAL_PASS_FILE:?}" --v4-signing-enabled false --out "$output" build/unsigned.apk
java -jar "$tools/lib/apksigner.jar" verify --verbose "$output"
"$tools/zipalign" -c 4 "$output"
