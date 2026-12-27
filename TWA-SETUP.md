# TWA / Installable App Setup

This project is configured as an installable PWA and is ready to be wrapped as an Android Trusted Web Activity (TWA).

## What’s included

- `public/manifest.webmanifest` — Web app manifest (name, icons, standalone display, theme colors)
- `public/sw.js` — Service worker (offline shell + network-first navigation)
- `public/icon-*.png` — App icons (72–512) + maskable icon
- `public/.well-known/assetlinks.json` — Android Digital Asset Links (TWA trust)
- `twa-manifest.json` — Bubblewrap/TWA project config
- `public/index.html` — PWA meta tags (`theme-color`, `mobile-web-app-capable`, apple touch icon)

## Install as PWA (Android / Desktop)

1. Deploy the app over HTTPS (Render: `https://carwash-768y.onrender.com`).
2. Open the URL in Chrome.
3. Use **Install app** / **Add to Home screen**.
4. The app launches in standalone mode with offline support.

## Build Android TWA (Play Store / APK)

Prereqs: Node.js, JDK 17, Android SDK / Bubblewrap CLI.

```bash
npm install -g @bubblewrap/cli
bubblewrap init --manifest=https://carwash-768y.onrender.com/manifest.webmanifest
# or use the included twa-manifest.json:
bubblewrap build
```

### Before publishing the TWA

1. **Set the real signing fingerprint** in `public/.well-known/assetlinks.json`:
   - Replace `REPLACE_WITH_YOUR_RELEASE_KEY_SHA256_FINGERPRINT` with your release keystore SHA-256 fingerprint.
   - Get it with:
     ```bash
     keytool -list -v -keystore android.keystore -alias android
     ```
2. Deploy the updated `assetlinks.json` to:
   `https://carwash-768y.onrender.com/.well-known/assetlinks.json`
3. Verify it loads as raw JSON (no redirect, no HTML).
4. Confirm the package name matches: `com.carwash.demo` (change in both `twa-manifest.json` and `assetlinks.json` if needed).

## Render note

`assetlinks.json` is a real static file under `public/.well-known/`. Render serves existing static files directly; the SPA rewrite (`/* -> /index.html`) should not override it. Verify after deploy:

```bash
curl -i https://carwash-768y.onrender.com/.well-known/assetlinks.json
```

Expected: `200` with `application/json` (or `text/json`) content.