<?php
/**
 * WhatsApp Business Cloud API Webhook Endpoint
 *
 * GET  - Meta webhook verification (hub.mode, hub.verify_token, hub.challenge)
 * POST - Event delivery acknowledgement
 */

$config = require __DIR__ . '/config.php';

$verifyToken = (string)($config['whatsapp_verify_token'] ?? getenv('WHATSAPP_VERIFY_TOKEN') ?: '');

if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    header('Content-Type: text/plain; charset=utf-8');
    http_response_code(200);
    echo 'OK';
    exit;
}

header('Content-Type: text/plain; charset=utf-8');

$mode = $_GET['hub_mode'] ?? $_GET['hub.mode'] ?? '';
$challenge = $_GET['hub_challenge'] ?? $_GET['hub.challenge'] ?? '';
$token = $_GET['hub_verify_token'] ?? $_GET['hub.verify_token'] ?? '';

if ($mode === 'subscribe' && $verifyToken !== '' && hash_equals($verifyToken, (string)$token)) {
    echo $challenge;
    exit;
}

http_response_code(403);
echo 'Invalid verification token';
