<?php
// Local XAMPP defaults. Override via environment variables in production.
return [
    'db_host' => getenv('CARWASH_DB_HOST') ?: '127.0.0.1',
    'db_port' => (int)(getenv('CARWASH_DB_PORT') ?: 3308),
    'db_name' => getenv('CARWASH_DB_NAME') ?: 'carwash',
    'db_user' => getenv('CARWASH_DB_USER') ?: 'root',
    'db_pass' => getenv('CARWASH_DB_PASS') ?: '',
    'db_charset' => 'utf8mb4',
    // Comma-separated origins allowed for CORS (use * for local dev only).
    'cors_origins' => getenv('CARWASH_CORS_ORIGINS') ?: '*',
    'token_ttl_hours' => (int)(getenv('CARWASH_TOKEN_TTL_HOURS') ?: 72),
    // Optional notification providers (carpet cleaning module).
    'smtp_from' => getenv('CARWASH_SMTP_FROM') ?: '',
    'sms_username' => getenv('CARWASH_SMS_USERNAME') ?: '',
    'sms_api_key' => getenv('CARWASH_SMS_API_KEY') ?: '',
    'whatsapp_token' => getenv('CARWASH_WHATSAPP_TOKEN') ?: '',
    'whatsapp_verify_token' => getenv('CARWASH_WHATSAPP_VERIFY_TOKEN') ?: '',
    'whatsapp_phone_id' => getenv('CARWASH_WHATSAPP_PHONE_ID') ?: '',
];
