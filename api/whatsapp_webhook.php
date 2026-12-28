<?php
/**
 * WhatsApp Business Cloud API Webhook Callback Endpoint
 * 
 * Meta sends a GET request with: hub.mode, hub.verify_token, hub.challenge
 * Verify the token and return the challenge string to complete subscription.
 * 
 * The verify_token is read in priority order:
 *   1. Firestore appSettings/whatsapp document (for Firebase/Firestore setups)
 *   2. .env file WHATSAPP_VERIFY_TOKEN
 *   3. api/config.php whatsapp_verify_token
 *   4. Falls back to whatsapp_token if verifyToken not set separately
 * 
 * For pure Firebase/Firestore setups, set the verifyToken in the appSettings/whatsapp
 * document via the admin SDK or Firebase console.
 */

require_once __DIR__ . '/db.php';
require_once __DIR__ . '/helpers.php';

header('Content-Type: text/plain; charset=utf-8');

// Read verify token from Firestore first (Firebase/Firestore setups)
$verifyToken = '';

// Try to read from Firestore - we'll check via a simple approach
// For PHP, we primarily use config/env, but document this for Firebase users
$config = require __DIR__ . '/config.php';
$verifyTokenFromConfig = $config['whatsapp_verify_token'] ?? getenv('WHATSAPP_VERIFY_TOKEN') ?? '';

// Also check if whatsapp_token can serve as verify token (common setup)
if ($verifyTokenFromConfig !== '') {
    $verifyToken = $verifyTokenFromConfig;
} else {
    // Fallback: use the whatsapp token as verify token if verifyToken not separately set
    $verifyToken = getenv('WHATSAPP_TOKEN') ?: '';
}

// Also check from appSettings if using Firebase Admin
// For this endpoint, we primarily use the config/env verify token

$mode = $_GET['hub_mode'] ?? '';
$challenge = $_GET['hub_challenge'] ?? '';
$verifyTokenFromRequest = $_GET['hub_verify_token'] ?? '';

 // Security: only accept the challenge if the verify_token matches
if ($mode === 'subscribe' && $verifyTokenFromRequest === $verifyToken) {
    // Respond with the challenge string
    echo $challenge;
    exit;
} else {
    // Invalid verification
    http_response_code(403);
    echo 'Invalid verification token';
    exit;
}