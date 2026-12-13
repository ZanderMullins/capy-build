# Capy Build for phones

The mobile app is a Capacitor shell around the web client. It loads the deployed
client from `https://build.failure.fail` (see `capacitor.config.json`), which means
every deploy is an app update — no store review in the loop — while the native shell
keeps the icon, splash, status bar, back gesture and offline page.

## Build

```bash
cd mobile
npm install
node resources/generate.mjs     # icons + splash from web/public/brand
npx cap sync android            # copy www/, apply plugins
cd android && ./gradlew assembleDebug
```

`assembleDebug` produces `android/app/build/outputs/apk/debug/app-debug.apk`.
For a store build, set up a signing key in `android/key.properties`, then
`./gradlew bundleRelease` for the Play Store `.aab`.

CI does the debug APK on every push that touches `mobile/`
(`.github/workflows/mobile.yml`).

## iOS

```bash
npx cap add ios
npx cap open ios        # Xcode, needs a Mac and a signing team
```

## Offline

`www/index.html` is the fallback page: it shows a retry button and jumps back to the
live client the moment the network returns. Capacitor serves it when the remote URL
is unreachable.

## Local mode

The client's local/offline mode (localStorage engine) works unchanged in the shell —
turn it on from the login screen and the app runs with seeded data and no network.
