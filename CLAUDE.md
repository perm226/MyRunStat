# RunLocal

Offline Android running journal. One Java activity hosts a WebView; all UI and logic is plain HTML/JS in `assets/`. No Gradle, no bundler, no backend, no network. UI text is Thai.

Personal app: one user (the owner), sideloaded on their own phone, not published to any store. Don't add accounts, multi-user support, localisation, analytics or store-release work. Keep changes simple and fitted to the owner's own runs and devices.

## Commands

- Build: `npm run build` (= `bash build.sh`) → `build/unsigned.apk`. Defaults to Android Studio's JDK 25 and `~/Library/Android/sdk` with Build Tools 36.1.0 / android-36 (see README "Setup").
- Test: `npm test` (= `node android-test.cjs`). ~10 s, needs Google Chrome. Run after any change to `assets/`.
- Signed build: only when the user asks. `npm run build:signed` → `build/RunLocal-1.7.apk`, using `signing/`.
- Install on phone: `adb install -r build/RunLocal-1.7.apk` (only when asked).

## Layout

- `Main.java` — activity, WebView setup, file picker, SQLite. Exposes `window.Device` to JS: `load()` → JSON array string, `save(json)` → bool (replaces the whole `journal` table), `exportFile(data, isJson)`.
- `assets/index.html` — markup, all CSS inline, strict CSP (no inline scripts, no remote anything). Loads `tesseract.min.js`, `ocr.js`, `analytics.js`, `app.js` as classic scripts sharing globals. Three tabs (`#stat`, `#home`, `#data`) toggled by the fixed `#tabs` bar; the header and period select are shared.
- `assets/app.js` — form fields (`definitions`), journal list, save/edit/import/export, period filter, `render()`.
- `assets/analytics.js` — `measure()`, charts (SVG strings), period comparison, Efficiency adjustments (temp/feels-like/Riegel).
- `assets/ocr.js` — `scan(file, missingKeys, mode)` crops screenshot regions and runs Tesseract.
- Vendored, do not edit: `tesseract*.js`, `worker.min.js`, `eng.traineddata.gz`. `sw.js` is not loaded anywhere (leftover from a PWA version).

## Data

A run is a flat object of strings: `id, date (YYYY-MM-DD), time (HH:MM), km, duration (HH:MM:SS), hr, max, temp, feels, cal, active, steps, cadence, stride, speed`. Field keys come from `definitions` in `app.js`; keep old saved JSON importable when changing them (older backups may carry a `runType`, which is ignored).

## Tests

`android-test.cjs` runs the real `assets/` in Chrome via Playwright: it serves them at `https://appassets.androidplatform.net/`, blocks every other host, and fakes `window.Device` with `localStorage`. Images are drawn on canvas; there is no device or emulator. Add an assertion there for each new behaviour.

## Style

- Match the existing terse style: one-space indent in JS, short arrow functions, template/string-built HTML, no frameworks, no dependencies, no build step for assets.
- Keep the app offline: no remote URLs, no new permissions in `AndroidManifest.xml`.
- Bump `versionCode` in `AndroidManifest.xml` (and `versionName` plus the output name in `build.sh`) only for a release.

## Never

- Commit or read `signing/` (keystore and password) or anything matched by `.gitignore`.
