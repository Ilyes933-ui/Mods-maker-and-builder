# Android APK

This repository builds an Android application with Capacitor. The website files are copied into `www/` and bundled into the APK; the existing website remains unchanged.

## Build automatically

1. Push changes to the `main` branch, or open GitHub Actions and run **Build Android APK** manually.
2. Open the completed workflow run.
3. Under **Artifacts**, download `Mods-Maker-and-Builder-APK`.
4. Extract the ZIP and install `app-debug.apk` on an Android device.

## Build locally

Requirements: Node.js 20, Java 17, and Android SDK.

```sh
npm install
npm run build:web
npx cap add android
npx cap sync android
cd android
./gradlew assembleDebug
```

APK output: `android/app/build/outputs/apk/debug/app-debug.apk`.

## Notes

- This is a debug APK for testing, not a signed release for public distribution.
- The app bundles the website UI. Online backend features still require an internet connection and correctly configured backend services.
- Keep API keys and provider secrets on the server; never put them in this repository or inside the APK.
