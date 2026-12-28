<?php
/**
 * Super admin endpoint to reset WhatsApp token/verify token.
 * Updates .env values when present. Runtime config reads env vars.
 */

require_once __DIR__ . '/db.php';
require_once __DIR__ . '/helpers.php';

$token = bearing_token();
if (!$token) fail('Missing authorization token', 401);

$user = require_auth();
if (!is_platform_admin($user)) {
    fail('Forbidden: super admin access required', 403);
}

$data = json_input();
$raw = file_get_contents('php://input');
if (!$raw) fail('No input data provided', 400);

$newToken = trim((string)($data['token'] ?? $_POST['token'] ?? ''));
$newVerifyToken = trim((string)($data['verify_token'] ?? $_POST['verify_token'] ?? ''));

if ($newToken === '') fail('Missing "token" parameter', 400);
if (!preg_match('/^[A-Za-z0-9._-]{10,}$/', $newToken)) fail('Invalid token format', 400);
if ($newVerifyToken !== '' && !preg_match('/^[A-Za-z0-9._-]{4,}$/', $newVerifyToken)) fail('Invalid verify token format', 400);

$envPath = __DIR__ . '/.env';
$envUpdated = false;
if (file_exists($envPath)) {
    $envContent = file_get_contents($envPath);
    $envContent = preg_replace('/^WHATSAPP_TOKEN=.*$/m', 'WHATSAPP_TOKEN=' . $newToken, $envContent, 1, $countToken);
    if ($countToken === 0) $envContent .= "\nWHATSAPP_TOKEN=" . $newToken;
    if ($newVerifyToken !== '') {
        $envContent = preg_replace('/^WHATSAPP_VERIFY_TOKEN=.*$/m', 'WHATSAPP_VERIFY_TOKEN=' . $newVerifyToken, $envContent, 1, $countVerify);
        if ($countVerify === 0) $envContent .= "\nWHATSAPP_VERIFY_TOKEN=" . $newVerifyToken;
    }
    file_put_contents($envPath, $envContent);
    $envUpdated = true;
}

ok([
    'message' => 'WhatsApp token updated. Update Render/Firebase env settings for deployed services as needed.',
    'envUpdated' => $envUpdated,
    'verifyTokenUpdated' => $newVerifyToken !== '',
]);
