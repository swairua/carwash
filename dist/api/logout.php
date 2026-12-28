<?php
require_once __DIR__ . '/helpers.php';
cors_headers();
if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') { http_response_code(204); exit; }
if ($_SERVER['REQUEST_METHOD'] !== 'POST') fail('Method not allowed', 405);

$user = require_auth();
$token = bearer_token();
if ($token) {
    $hash = hash('sha256', $token);
    db()->prepare('DELETE FROM api_tokens WHERE token_hash = ?')->execute([$hash]);
}
audit_log_action($user, 'auth.logout', null);
respond(['ok' => true]);
