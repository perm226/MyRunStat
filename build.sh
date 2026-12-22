#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")"
tools="${BUILD_TOOLS:-${ANDROID_HOME:-}/build-tools/34.0.0}"
platform="${ANDROID_JAR:-${ANDROID_HOME:-}/platforms/android-34/android.jar}"
mkdir -p build
stage=$(mktemp -d build/tmp.XXXXXXXX)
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
output=build/RunLocal-1.4.apk
java -jar "$tools/lib/apksigner.jar" sign --ks "$RUNLOCAL_KEYSTORE" --ks-pass "file:${RUNLOCAL_PASS_FILE:?}" --v4-signing-enabled false --out "$output" build/unsigned.apk
java -jar "$tools/lib/apksigner.jar" verify --verbose "$output"
"$tools/zipalign" -c 4 "$output"
