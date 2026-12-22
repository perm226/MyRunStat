# RunLocal 1.4

Offline Android app (Java WebView + SQLite, HTML/CSS/JS, SVG, local Tesseract.js OCR). No Gradle or backend.

- Main.java: Android activity, local assets, file picker, SQLite and JS bridge.
- assets/index.html, app.js, analytics.js, ocr.js: UI, journal, charts and OCR.
- AndroidManifest.xml and res/: Android configuration and icon.

## Build

Use Bash, zip, JDK 17 on PATH, Android SDK platform 34 and Build Tools 34.0.0. Set ANDROID_HOME to the SDK directory, or set BUILD_TOOLS and ANDROID_JAR explicitly. Run bash build.sh for build/unsigned.apk. The bundled OCR assets do not require npm to build.

For an installable build, set RUNLOCAL_KEYSTORE and RUNLOCAL_PASS_FILE to absolute paths outside the repository before building. The password file contains the keystore password on the first line. The signed result is build/RunLocal-1.4.apk. Updates require the original signing key and an increased versionCode in AndroidManifest.xml. Never commit signing files.

## Tests

With Node.js and Google Chrome installed, run npm ci and node android-test.cjs. The tests use Chrome, a simulated Android bridge and synthetic images, not an Android device.
