# CarWash Demo - Android TWA

This folder contains the Bubblewrap TWA configuration for the CarWash Demo web app.

## Prerequisites
- Node.js
- Bubblewrap CLI: `npm install -g @bubblewrap/cli`
- JDK 17+
- Android SDK (Bubblewrap can install/manage it)

## Create / Update the Android project

From this folder:

```powershell
bubblewrap init --manifest=https://carwash-768y.onrender.com/manifest.webmanifest
```

Or use the included `twa-manifest.json`:

```powershell
bubblewrap update
```

## Build APK / AAB

```powershell
bubblewrap build
```

Outputs:
- APK (for testing/sideloading)
- AAB (for Play Store)

## Install on a connected Android device

```powershell
bubblewrap install
```

## Before release

1. Generate/use a release keystore (do **not** use debug for Play Store).
2. Update `public/.well-known/assetlinks.json` with your release SHA-256 fingerprint:
   ```powershell
   keytool -list -v -keystore android.keystore -alias android
   ```
3. Deploy the updated `assetlinks.json` to:
   `https://carwash-768y.onrender.com/.well-known/assetlinks.json`
4. Ensure package name matches: `com.carwash.demo`

## Notes
- The web app must be deployed with the updated PWA manifest/icons before building.
- TWA requires HTTPS and a valid Digital Asset Links association for full-screen trusted mode.