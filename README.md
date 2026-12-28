# CarWash

CarWash is a web app for managing car wash and carpet cleaning operations. It includes a React frontend, PHP API endpoints, Firebase integration, and a Flutter mobile client.

## Project structure

- `src/` - React frontend
- `api/` - PHP API endpoints
- `api-node/` - Node webhook service (WhatsApp webhook)
- `functions/` - Firebase Functions / notification worker
- `carwash_flutter/` - Flutter mobile app
- `database/` - MySQL schema

## Prerequisites

- Node.js 20+
- npm
- PHP 8+ (for `/api` endpoints)
- MySQL (for PHP/MySQL-backed flows)
- Firebase project (Auth/Firestore)

## Setup

1. Install dependencies:
   ```bash
   npm ci
   ```
2. Copy environment template and fill in values:
   ```bash
   cp .env.example .env
   ```
3. Set the required `REACT_APP_FIREBASE_*` variables in `.env`.

## Run (web)

```bash
npm start
```

## Build (web)

```bash
npm run build
```

The build generates `public/firebase-public-config.js` from `REACT_APP_FIREBASE_*` environment variables before bundling.

## Tests

```bash
npm test
```

## Lint

```bash
npm run lint
```

## Flutter app

```bash
cd carwash_flutter
flutter pub get
flutter analyze
flutter test
```

## API / database

- MySQL schema: `database/mysql-schema.sql`
- PHP config template: `api/config.php` (reads from environment variables)

## Environment

See `.env.example` for the full list of supported variables (Firebase, WhatsApp/Meta, SMTP/notifications, server settings).
