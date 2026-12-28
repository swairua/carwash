<?php
require_once __DIR__ . '/helpers.php';

function carpet_config(): array {
    $config = require __DIR__ . '/config.php';
    return [
        'smtp_from' => getenv('CARWASH_SMTP_FROM') ?: ($config['smtp_from'] ?? ''),
        'sms_username' => getenv('CARWASH_SMS_USERNAME') ?: ($config['sms_username'] ?? ''),
        'sms_api_key' => getenv('CARWASH_SMS_API_KEY') ?: ($config['sms_api_key'] ?? ''),
        'whatsapp_token' => getenv('CARWASH_WHATSAPP_TOKEN') ?: ($config['whatsapp_token'] ?? ''),
        'whatsapp_phone_id' => getenv('CARWASH_WHATSAPP_PHONE_ID') ?: ($config['whatsapp_phone_id'] ?? ''),
    ];
}

function carpet_phone(?string $phone): string {
    $p = preg_replace('/[^0-9+]/', '', (string)$phone);
    if (str_starts_with($p, '+')) return ltrim($p, '+');
    if (str_starts_with($p, '0') && strlen($p) === 10) return '254' . substr($p, 1);
    return $p;
}

function carpet_message(array $settings, array $job, string $event): string {
    $wash = $settings['wash_name'] ?: 'CarWash Yard';
    $name = $job['owner_name'] ?: $job['owner_username'];
    $statusText = $event === 'picked_up'
        ? 'has been picked up and is now with us for cleaning'
        : 'is READY for collection';
    $fee = number_format((float)$job['total_fee'], 2);
    $addr = $settings['wash_address'] ? " Collection point: {$settings['wash_address']}." : '';
    return "Hello {$name}, your carpet ({$job['carpet_type']}, Ref {$job['id']}) {$statusText}. Total fee: Ksh {$fee}.{$addr} Thank you - {$wash}";
}

function http_post_json(string $url, array $payload, array $headers = []): array {
    if (!function_exists('curl_init')) return [false, 'cURL unavailable'];
    $ch = curl_init($url);
    $allHeaders = array_merge(['Content-Type: application/json'], $headers);
    curl_setopt_array($ch, [
        CURLOPT_POST => true,
        CURLOPT_POSTFIELDS => json_encode($payload),
        CURLOPT_HTTPHEADER => $allHeaders,
        CURLOPT_RETURNTRANSFER => true,
        CURLOPT_TIMEOUT => 15,
    ]);
    $body = curl_exec($ch);
    $code = (int)curl_getinfo($ch, CURLINFO_HTTP_CODE);
    $err = curl_error($ch);
    curl_close($ch);
    if ($body === false) return [false, $err ?: 'HTTP error'];
    return [$code >= 200 && $code < 300, substr((string)$body, 0, 500)];
}

function carpet_dispatch_one(array $settings, array $job, string $event, string $channel, string $message): array {
    $cfg = carpet_config();
    $recipient = $channel === 'email' ? (string)($job['owner_email'] ?? '') : carpet_phone((string)($job['owner_phone'] ?? ''));
    if ($recipient === '') return ['status' => 'failed', 'recipient' => '', 'response' => 'No recipient configured for this channel'];

    $enabledKey = $channel . '_enabled';
    if (!(int)($settings[$enabledKey] ?? 1)) return ['status' => 'failed', 'recipient' => $recipient, 'response' => 'Channel disabled in settings'];

    $dryRun = (int)($settings['dry_run'] ?? 1) === 1;
    if ($dryRun) return ['status' => 'simulated', 'recipient' => $recipient, 'response' => 'Dry-run mode (enable providers in api/config.php / env)'];

    if ($channel === 'email') {
        if ($cfg['smtp_from'] === '') return ['status' => 'failed', 'recipient' => $recipient, 'response' => 'SMTP not configured'];
        $subject = 'Carpet update: ' . ucfirst(str_replace('_', ' ', $event));
        $headers = 'From: ' . $cfg['smtp_from'] . "\r\n" . 'Content-Type: text/plain; charset=UTF-8';
        $ok = @mail($recipient, $subject, $message, $headers);
        return ['status' => $ok ? 'sent' : 'failed', 'recipient' => $recipient, 'response' => $ok ? 'Accepted by mail server' : 'mail() failed'];
    }

    if ($channel === 'sms') {
        if ($cfg['sms_username'] === '' || $cfg['sms_api_key'] === '') return ['status' => 'failed', 'recipient' => $recipient, 'response' => 'Africa\'s Talking credentials not configured'];
        [$ok, $resp] = http_post_json(
            'https://api.africastalking.com/version1/messaging',
            ['username' => $cfg['sms_username'], 'recipients' => $recipient, 'message' => $message],
            ['apiKey: ' . $cfg['sms_api_key']]
        );
        return ['status' => $ok ? 'sent' : 'failed', 'recipient' => $recipient, 'response' => $resp];
    }

    if ($channel === 'whatsapp') {
        if ($cfg['whatsapp_token'] === '' || $cfg['whatsapp_phone_id'] === '') return ['status' => 'failed', 'recipient' => $recipient, 'response' => 'Meta WhatsApp credentials not configured'];
        [$ok, $resp] = http_post_json(
            'https://graph.facebook.com/v20.0/' . $cfg['whatsapp_phone_id'] . '/messages',
            ['messaging_product' => 'whatsapp', 'to' => $recipient, 'type' => 'text', 'text' => ['preview_url' => false, 'body' => $message]],
            ['Authorization: Bearer ' . $cfg['whatsapp_token']]
        );
        return ['status' => $ok ? 'sent' : 'failed', 'recipient' => $recipient, 'response' => $resp];
    }

    return ['status' => 'failed', 'recipient' => $recipient, 'response' => 'Unknown channel'];
}

function carpet_inapp_notify(PDO $pdo, int $tid, array $job, string $event, string $message, ?string $fallbackFor = null): void {
    $title = $event === 'picked_up' ? 'Carpet picked up' : 'Carpet ready for collection';
    if ($fallbackFor) $title .= ' (in-app fallback)';
    $stmt = $pdo->prepare(
        'INSERT INTO carpet_inapp_notifications (tenant_id, job_id, owner_username, event, title, message, fallback_for, is_read) VALUES (?, ?, ?, ?, ?, ?, ?, 0)'
    );
    $stmt->execute([$tid, $job['id'], $job['owner_username'], $event, $title, $message, $fallbackFor]);
}

function carpet_notify(PDO $pdo, int $tid, array $settings, array $job, string $event): array {
    $message = carpet_message($settings, $job, $event);
    $records = [];
    $smsStatus = null;
    foreach (['email', 'sms', 'whatsapp'] as $channel) {
        $result = carpet_dispatch_one($settings, $job, $event, $channel, $message);
        if ($channel === 'sms') $smsStatus = $result['status'];
        $stmt = $pdo->prepare(
            'INSERT INTO carpet_notifications (tenant_id, job_id, event, channel, recipient, message, status, provider_response) VALUES (?, ?, ?, ?, ?, ?, ?, ?)'
        );
        $stmt->execute([$tid, $job['id'], $event, $channel, $result['recipient'], $message, $result['status'], $result['response']]);
        $records[] = [
            'channel' => $channel,
            'recipient' => $result['recipient'],
            'status' => $result['status'],
            'response' => $result['response'],
        ];
    }
    // Always deliver an in-app notification for the owner.
    carpet_inapp_notify($pdo, $tid, $job, $event, $message, null);
    $records[] = ['channel' => 'inapp', 'status' => 'delivered', 'response' => 'In-app inbox'];
    // If legacy SMS failed, was simulated, or missed, add a dedicated fallback alert.
    if ($smsStatus !== 'sent') {
        carpet_inapp_notify($pdo, $tid, $job, $event, "SMS delivery could not be confirmed ({$smsStatus}). " . $message, 'sms');
        $records[] = ['channel' => 'inapp_sms_fallback', 'status' => 'delivered', 'response' => 'SMS ' . ($smsStatus ?: 'missing') . ' - in-app fallback sent'];
    }
    return $records;
}
