<?php
require_once __DIR__ . '/helpers.php';
cors_headers();
if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') { http_response_code(204); exit; }

$method = $_SERVER['REQUEST_METHOD'];
$pdo = db();
$user = require_auth();
require_module($pdo, $user, 'carpet');
$tid = tenant_id_for($user);
$pdo->prepare('INSERT IGNORE INTO carpet_settings (tenant_id) VALUES (?)')->execute([$tid]);

function read_carpet_settings(PDO $pdo, int $tid): array {
    $stmt = $pdo->prepare('SELECT * FROM carpet_settings WHERE tenant_id = ? LIMIT 1');
    $stmt->execute([$tid]);
    $s = $stmt->fetch();
    if (!$s) return [];
    return [
        'tenantId' => (int)$s['tenant_id'],
        'washName' => $s['wash_name'],
        'washAddress' => $s['wash_address'] ?: '',
        'washLat' => $s['wash_lat'] !== null ? (float)$s['wash_lat'] : null,
        'washLng' => $s['wash_lng'] !== null ? (float)$s['wash_lng'] : null,
        'feePerKm' => (float)$s['fee_per_km'],
        'feePerSqm' => (float)$s['fee_per_sqm'],
        'baseFee' => (float)$s['base_fee'],
        'minFee' => (float)$s['min_fee'],
        'maxRadiusKm' => (float)$s['max_radius_km'],
        'emailEnabled' => (int)$s['email_enabled'] === 1,
        'smsEnabled' => (int)$s['sms_enabled'] === 1,
        'whatsappEnabled' => (int)$s['whatsapp_enabled'] === 1,
        'dryRun' => (int)$s['dry_run'] === 1,
        'updatedBy' => $s['updated_by'],
        'updatedAt' => $s['updated_at'],
    ];
}

if ($method === 'GET') {
    require_permission('carpet.view');
    respond(['ok' => true, 'settings' => read_carpet_settings($pdo, $tid)]);
}

if ($method === 'PUT' || $method === 'POST') {
    $user = require_permission('carpet.settings');
    $in = json_input();
    $lat = array_key_exists('washLat', $in) ? ($in['washLat'] === '' || $in['washLat'] === null ? null : (float)$in['washLat']) : null;
    $lng = array_key_exists('washLng', $in) ? ($in['washLng'] === '' || $in['washLng'] === null ? null : (float)$in['washLng']) : null;
    if (($lat === null) !== ($lng === null)) fail('Provide both wash latitude and longitude');
    if ($lat !== null && ($lat < -90 || $lat > 90 || $lng < -180 || $lng > 180)) fail('Invalid wash coordinates');
    $feePerKm = max(0, (float)($in['feePerKm'] ?? 50));
    $feePerSqm = max(0, (float)($in['feePerSqm'] ?? 120));
    $baseFee = max(0, (float)($in['baseFee'] ?? 100));
    $minFee = max(0, (float)($in['minFee'] ?? 100));
    $maxRadius = max(1, (float)($in['maxRadiusKm'] ?? 100));

    $stmt = $pdo->prepare(
        'UPDATE carpet_settings SET wash_name=?, wash_address=?, wash_lat=?, wash_lng=?, fee_per_km=?, fee_per_sqm=?, base_fee=?, min_fee=?, max_radius_km=?, email_enabled=?, sms_enabled=?, whatsapp_enabled=?, dry_run=?, updated_by=? WHERE tenant_id=?'
    );
    $stmt->execute([
        trim((string)($in['washName'] ?? 'CarWash Yard')),
        trim((string)($in['washAddress'] ?? '')),
        $lat, $lng, $feePerKm, $feePerSqm, $baseFee, $minFee, $maxRadius,
        isset($in['emailEnabled']) ? ((bool)$in['emailEnabled'] ? 1 : 0) : 1,
        isset($in['smsEnabled']) ? ((bool)$in['smsEnabled'] ? 1 : 0) : 1,
        isset($in['whatsappEnabled']) ? ((bool)$in['whatsappEnabled'] ? 1 : 0) : 1,
        isset($in['dryRun']) ? ((bool)$in['dryRun'] ? 1 : 0) : 1,
        $user['username'],
        $tid,
    ]);
    audit_log_action($user, 'carpet.settings.update', ['tenantId' => $tid, 'feePerKm' => $feePerKm, 'feePerSqm' => $feePerSqm, 'washLat' => $lat, 'washLng' => $lng]);
    respond(['ok' => true, 'settings' => read_carpet_settings($pdo, $tid)]);
}

fail('Method not allowed', 405);
