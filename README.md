# RunLocal 1.4

Offline Android app (Java WebView + SQLite, HTML/CSS/JS, SVG, local Tesseract.js OCR). No Gradle or backend.

- Main.java: Android activity, local assets, file picker, SQLite and JS bridge.
- assets/index.html, app.js, analytics.js, ocr.js: UI, journal, charts and OCR.
- AndroidManifest.xml and res/: Android configuration and icon.

## Setup (this Mac)

- JDK: the one bundled with Android Studio (`/Applications/Android Studio.app/Contents/jbr/Contents/Home`, JDK 25).
- Android SDK: `~/Library/Android/sdk`, Build Tools 36.1.0, platform android-36. The app still targets API 34 (`targetSdkVersion` in AndroidManifest.xml).
- `~/.zshrc` sets `JAVA_HOME`, `ANDROID_HOME` and puts `adb` on PATH.
- Node.js 24 and Google Chrome for the tests.

build.sh uses these paths by default. Override with `JAVA_HOME`, `ANDROID_HOME`, `BUILD_TOOLS` or `ANDROID_JAR` if they change.

## Build

- `npm run build` → `build/unsigned.apk`. The bundled OCR assets do not require npm to build.
- `npm run build:signed` → `build/RunLocal-1.4.apk`, signed with the keystore in `signing/` (`runlocal.p12`, password on the first line of `signing.pass`).

`signing/` is ignored by git. Keep a backup of it elsewhere: updates require the original signing key and an increased versionCode in AndroidManifest.xml. Never commit signing files.

Install on a connected phone: `adb install -r build/RunLocal-1.4.apk`.

## Tests

`npm ci` once, then `npm test`. The tests use Chrome, a simulated Android bridge and synthetic images, not an Android device.
