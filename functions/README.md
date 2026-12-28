# CarWash notification delivery

All app data and auth stay in Firebase. Notifications are queued in Firestore `carpetNotifications` and delivered by either:

1. **Cloud Function `onCarpetNotificationCreated`** (`index.js`) — requires Firebase Blaze plan.
   - Set env/secrets: `SMTP_HOST`, `SMTP_PORT`, `SMTP_SECURE`, `SMTP_USER`, `SMTP_PASS`, `SMTP_FROM`,
     `WHATSAPP_BUSINESS_PHONE`, `WHATSAPP_TOKEN`, `WHATSAPP_PHONE_NUMBER_ID`, `APP_URL`.
   - Deploy: `npm install && firebase deploy --only functions`.
2. **`smtpWorker.js` (works on Firebase Spark)** — watches `carpetNotifications` with the Firebase Admin SDK and sends via cPanel SMTP, FCM (tokens in `users/{uid}/fcmTokens`), and WhatsApp Cloud API when configured.
   - Copy `.env.example` to `.env` and fill in the values.
   - Provide `serviceAccountKey.json` (Firebase Console → Project Settings → Service accounts → Generate new private key) or set `GOOGLE_APPLICATION_CREDENTIALS` to the JSON path. Both `.env` and `serviceAccountKey.json` are gitignored.
   - Run locally: `npm install && node smtpWorker.js`, or deploy `render.yaml` as a Render Background Worker with the same env vars and the service-account JSON content in `GOOGLE_APPLICATION_CREDENTIALS`.

Verified cPanel SMTP: `mail.wayrus.co.ke:465` (SSL/TLS), user `webmaster@wayrus.co.ke`.
WhatsApp Business number: `254108316608` (Meta Cloud API also needs `WHATSAPP_TOKEN` and `WHATSAPP_PHONE_NUMBER_ID`).
