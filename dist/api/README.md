# CarWash PHP API (MySQL)

This API lets the React app persist data to MySQL (XAMPP/local server).

## Setup (XAMPP)

1. Start **Apache** and **MySQL** in XAMPP.
2. Create/import the schema:
   - Open phpMyAdmin or MySQL client
   - Run: `database/mysql-schema.sql`
3. Check DB config in `api/config.php`.

**Current local defaults (this repo):**
- MySQL: `127.0.0.1:3308`
- DB name: `carwash`
- User: `root`
- Password: *(empty)*
- Apache URL example: `http://localhost:8082/carwash`

## Endpoints

- `POST /api/login.php` — body: `{ "username": "admin", "password": "1234" }`
  - returns `{ token, user }`
- `GET /api/state.php` — requires `Authorization: Bearer <token>`
  - returns saved app state
- `POST /api/state.php` — requires `Authorization: Bearer <token>`
  - body: `{ "state": { ... } }` (same shape the React app uses)

## Frontend (API mode)

Create `.env` in project root:

```env
REACT_APP_API_BASE=http://localhost:8082/carwash
```

Then restart `npm start`. The app will login via API and sync state to MySQL.

If `REACT_APP_API_BASE` is not set, the app keeps the original localStorage + MantleDB demo sync behavior.
