<?php
require_once __DIR__ . '/helpers.php';
require_once __DIR__ . '/carpet_notify.php';
cors_headers();
if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') { http_response_code(204); exit; }

$method = $_SERVER['REQUEST_METHOD'];
$pdo = db();
$user = require_auth();
require_module($pdo, $user, 'carpet');
$tid = tenant_id_for($user);

function haversine_km($lat1, $lng1, $lat2, $lng2): float {
    $R = 6371.0;
    $dLat = deg2rad((float)$lat2 - (float)$lat1);
    $dLng = deg2rad((float)$lng2 - (float)$lng1);
    $a = sin($dLat / 2) ** 2 + cos(deg2rad((float)$lat1)) * cos(deg2rad((float)$lat2)) * sin($dLng / 2) ** 2;
    return $R * 2 * atan2(sqrt($a), sqrt(1 - $a));
}

function compute_pickup_fee(array $settings, float $distanceKm): float {
    $billedKm = ceil($distanceKm);
    $fee = (float)$settings['base_fee'] + $billedKm * (float)$settings['fee_per_km'];
    return max((float)$settings['min_fee'], round($fee, 2));
}

function read_carpet_settings_simple(PDO $pdo, int $tid): array {
    $stmt = $pdo->prepare('SELECT * FROM carpet_settings WHERE tenant_id = ? LIMIT 1');
    $stmt->execute([$tid]);
    $s = $stmt->fetch();
    return is_array($s) ? $s : [];
}

function job_row(PDO $pdo, string $id, int $tid): ?array {
    $stmt = $pdo->prepare('SELECT * FROM carpet_jobs WHERE id = ? AND tenant_id = ? LIMIT 1');
    $stmt->execute([$id, $tid]);
    $r = $stmt->fetch();
    return is_array($r) ? $r : null;
}

function format_job(array $r): array {
    return [
        'id' => $r['id'],
        'ownerUsername' => $r['owner_username'],
        'ownerName' => $r['owner_name'] ?: $r['owner_username'],
        'ownerPhone' => $r['owner_phone'] ?: '',
        'ownerEmail' => $r['owner_email'] ?: '',
        'carpetType' => $r['carpet_type'],
        'carpetMake' => $r['carpet_make'] ?: '',
        'carpetSize' => $r['carpet_size'] ?: '',
        'lengthM' => $r['length_m'] !== null ? (float)$r['length_m'] : null,
        'widthM' => $r['width_m'] !== null ? (float)$r['width_m'] : null,
        'areaSqm' => (float)$r['area_sqm'],
        'stdCleaningFee' => (float)$r['std_cleaning_fee'],
        'notes' => $r['notes'] ?: '',
        'image' => $r['image_data'] ?: null,
        'deliveryMethod' => $r['delivery_method'],
        'pickupAddress' => $r['pickup_address'] ?: '',
        'pickupLat' => $r['pickup_lat'] !== null ? (float)$r['pickup_lat'] : null,
        'pickupLng' => $r['pickup_lng'] !== null ? (float)$r['pickup_lng'] : null,
        'distanceKm' => (float)$r['distance_km'],
        'pickupFee' => (float)$r['pickup_fee'],
        'cleaningFee' => (float)$r['cleaning_fee'],
        'totalFee' => (float)$r['total_fee'],
        'paymentMethod' => $r['payment_method'] ?: 'Cash',
        'paymentReference' => $r['payment_reference'] ?: '',
        'status' => $r['status'],
        'assignedTo' => $r['assigned_to'] ?: '',
        'createdAt' => $r['created_at'],
        'updatedAt' => $r['updated_at'],
    ];
}

function uuid_v4(): string {
    $b = random_bytes(16);
    $b[6] = chr((ord($b[6]) & 0x0f) | 0x40);
    $b[8] = chr((ord($b[8]) & 0x3f) | 0x80);
    return vsprintf('%s%s-%s-%s-%s-%s%s%s', str_split(bin2hex($b), 4));
}

if ($method === 'GET') {
    $user = require_permission('carpet.view');
    $page = max(1, (int)($_GET['page'] ?? 1));
    $limit = min(100, max(1, (int)($_GET['limit'] ?? 10)));
    $offset = ($page - 1) * $limit;
    $where = [];
    $params = [];
    $where[] = 'tenant_id = ?';
    $params[] = $tid;
    if (!role_can($user['role'], 'carpet.manage') || !empty($_GET['mine'])) {
        $where[] = 'owner_username = ?';
        $params[] = $user['username'];
    }
    $status = trim((string)($_GET['status'] ?? ''));
    if ($status !== '') { $where[] = 'status = ?'; $params[] = $status; }
    $q = trim((string)($_GET['q'] ?? ''));
    if ($q !== '') {
        $where[] = '(id LIKE ? OR owner_username LIKE ? OR owner_name LIKE ? OR carpet_type LIKE ? OR pickup_address LIKE ? OR owner_phone LIKE ?)';
        for ($i = 0; $i < 6; $i++) $params[] = "%$q%";
    }
    $whereSql = $where ? ('WHERE ' . implode(' AND ', $where)) : '';
    $countStmt = $pdo->prepare("SELECT COUNT(*) FROM carpet_jobs $whereSql");
    $countStmt->execute($params);
    $total = (int)$countStmt->fetchColumn();
    $stmt = $pdo->prepare("SELECT * FROM carpet_jobs $whereSql ORDER BY created_at DESC, id DESC LIMIT $limit OFFSET $offset");
    $stmt->execute($params);
    $items = [];
    foreach ($stmt as $r) $items[] = format_job($r);
    respond([
        'ok' => true,
        'items' => $items,
        'page' => $page,
        'limit' => $limit,
        'total' => $total,
        'totalPages' => max(1, (int)ceil($total / $limit)),
    ]);
}

if ($method === 'POST') {
    $user = require_permission('carpet.create');
    $in = json_input();
    $settings = read_carpet_settings_simple($pdo, $tid);
    $delivery = ($in['deliveryMethod'] ?? 'dropoff') === 'pickup' ? 'pickup' : 'dropoff';
    $distance = 0.0;
    $pickupFee = 0.0;
    // Standard cleaning fee is computed from admin-set fee per square meter.
    $lengthM = isset($in['lengthM']) && $in['lengthM'] !== '' ? max(0, (float)$in['lengthM']) : null;
    $widthM = isset($in['widthM']) && $in['widthM'] !== '' ? max(0, (float)$in['widthM']) : null;
    if ($lengthM !== null && $widthM !== null) {
        $areaSqm = round($lengthM * $widthM, 2);
    } else {
        $areaSqm = max(0, (float)($in['areaSqm'] ?? 0));
    }
    if ($areaSqm <= 0) fail('Carpet area in square meters is required');
    $stdCleaningFee = round($areaSqm * (float)$settings['fee_per_sqm'], 2);
    $cleaningFee = $stdCleaningFee;

    if ($delivery === 'pickup') {
        if ($settings['wash_lat'] === null || $settings['wash_lng'] === null) {
            fail('Admin has not set the wash area location yet', 400);
        }
        $lat = $in['pickupLat'] ?? null;
        $lng = $in['pickupLng'] ?? null;
        if ($lat === null || $lng === null || !is_numeric($lat) || !is_numeric($lng)) {
            fail('Pickup location coordinates are required for pickup service', 400);
        }
        $lat = (float)$lat; $lng = (float)$lng;
        if ($lat < -90 || $lat > 90 || $lng < -180 || $lng > 180) fail('Invalid pickup coordinates');
        $distance = round(haversine_km($settings['wash_lat'], $settings['wash_lng'], $lat, $lng), 2);
        if ($distance > (float)$settings['max_radius_km']) {
            fail('Pickup distance exceeds maximum service radius', 400);
        }
        $pickupFee = compute_pickup_fee($settings, $distance);
    }

    $id = uuid_v4();
    $image = $in['image'] ?? null;
    if ($image !== null && (!is_string($image) || strlen($image) > 3000000)) fail('Invalid image data');

    $stmt = $pdo->prepare(
        'INSERT INTO carpet_jobs (id, tenant_id, owner_username, owner_name, owner_phone, owner_email, carpet_type, carpet_make, carpet_size, length_m, width_m, area_sqm, notes, image_data, delivery_method, pickup_address, pickup_lat, pickup_lng, distance_km, pickup_fee, cleaning_fee, std_cleaning_fee, total_fee, payment_method, payment_reference, status)
         VALUES (:id,:tenant_id,:owner,:name,:phone,:email,:type,:make,:size,:length_m,:width_m,:area_sqm,:notes,:image,:delivery,:address,:lat,:lng,:distance,:pickup_fee,:cleaning_fee,:std_cleaning_fee,:total_fee,:method,:ref,:status)'
    );
    $stmt->execute([
        ':id' => $id,
        ':tenant_id' => $tid,
        ':owner' => $user['username'],
        ':name' => trim((string)($in['ownerName'] ?? $user['username'])),
        ':phone' => trim((string)($in['ownerPhone'] ?? '')),
        ':email' => trim((string)($in['ownerEmail'] ?? '')),
        ':type' => trim((string)($in['carpetType'] ?? 'Area Rug')) ?: 'Area Rug',
        ':make' => trim((string)($in['carpetMake'] ?? '')),
        ':size' => trim((string)($in['carpetSize'] ?? '')),
        ':length_m' => $lengthM,
        ':width_m' => $widthM,
        ':area_sqm' => $areaSqm,
        ':notes' => trim((string)($in['notes'] ?? '')),
        ':image' => $image,
        ':delivery' => $delivery,
        ':address' => trim((string)($in['pickupAddress'] ?? '')),
        ':lat' => $delivery === 'pickup' ? (float)$in['pickupLat'] : null,
        ':lng' => $delivery === 'pickup' ? (float)$in['pickupLng'] : null,
        ':distance' => $distance,
        ':pickup_fee' => $pickupFee,
        ':cleaning_fee' => $cleaningFee,
        ':std_cleaning_fee' => $stdCleaningFee,
        ':total_fee' => round($pickupFee + $cleaningFee, 2),
        ':method' => in_array((string)($in['paymentMethod'] ?? 'Cash'), ['Cash','M-Pesa','Bank'], true) ? (string)($in['paymentMethod'] ?? 'Cash') : 'Cash',
        ':ref' => trim((string)($in['paymentReference'] ?? '')),
        ':status' => 'requested',
    ]);
    audit_log_action($user, 'carpet.job.create', ['id' => $id, 'delivery' => $delivery, 'distanceKm' => $distance, 'pickupFee' => $pickupFee]);
    respond(['ok' => true, 'job' => format_job(job_row($pdo, $id, $tid))]);
}

if ($method === 'PUT') {
    $in = json_input();
    $id = trim((string)($in['id'] ?? ''));
    if ($id === '') fail('Job id required');
    $job = job_row($pdo, $id, $tid);
    if (!$job) fail('Job not found', 404);

    // Owner may correct wrongly entered type/make/area while the job is still requested.
    if (!empty($in['ownerEdit'])) {
        $ownerUser = require_permission('carpet.create');
        if ($job['owner_username'] !== $ownerUser['username']) fail('Forbidden: not your job', 403);
        if (!in_array($job['status'], ['requested', 'picked_up'], true)) fail('Booking details can no longer be edited', 400);
        $settings = read_carpet_settings_simple($pdo, $tid);
        $type = trim((string)($in['carpetType'] ?? $job['carpet_type'])) ?: $job['carpet_type'];
        $make = trim((string)($in['carpetMake'] ?? ($job['carpet_make'] ?? '')));
        $lengthM = isset($in['lengthM']) && $in['lengthM'] !== '' ? max(0, (float)$in['lengthM']) : ($job['length_m'] !== null ? (float)$job['length_m'] : null);
        $widthM = isset($in['widthM']) && $in['widthM'] !== '' ? max(0, (float)$in['widthM']) : ($job['width_m'] !== null ? (float)$job['width_m'] : null);
        if ($lengthM !== null && $widthM !== null) $areaSqm = round($lengthM * $widthM, 2);
        else $areaSqm = max(0, (float)($in['areaSqm'] ?? $job['area_sqm']));
        if ($areaSqm <= 0) fail('Carpet area in square meters is required');
        $stdFee = round($areaSqm * (float)$settings['fee_per_sqm'], 2);
        $total = round((float)$job['pickup_fee'] + $stdFee, 2);
        $notes = trim((string)($in['notes'] ?? ($job['notes'] ?? '')));
        $image = array_key_exists('image', $in) ? $in['image'] : $job['image_data'];
        $pdo->prepare('UPDATE carpet_jobs SET carpet_type=?, carpet_make=?, length_m=?, width_m=?, area_sqm=?, notes=?, image_data=?, cleaning_fee=?, std_cleaning_fee=?, total_fee=? WHERE id=?')
            ->execute([$type, $make, $lengthM, $widthM, $areaSqm, $notes, $image, $stdFee, $stdFee, $total, $id]);
        audit_log_action($ownerUser, 'carpet.job.owner_edit', ['id' => $id, 'type' => $type, 'make' => $make, 'areaSqm' => $areaSqm, 'stdCleaningFee' => $stdFee]);
        respond(['ok' => true, 'job' => format_job(job_row($pdo, $id, $tid))]);
    }

    $user = require_permission('carpet.manage');
    $status = (string)($in['status'] ?? $job['status']);
    $valid = ['requested','picked_up','ready','completed','cancelled'];
    if (!in_array($status, $valid, true)) fail('Invalid status');
    $assigned = isset($in['assignedTo']) ? trim((string)$in['assignedTo']) : $job['assigned_to'];

    $pdo->prepare('UPDATE carpet_jobs SET status = ?, assigned_to = ? WHERE id = ? AND tenant_id = ?')->execute([$status, $assigned, $id, $tid]);
    $notifications = [];
    if ($status !== $job['status'] && in_array($status, ['picked_up','ready'], true)) {
        $updated = job_row($pdo, $id, $tid);
        $notifications = carpet_notify($pdo, $tid, read_carpet_settings_simple($pdo, $tid), $updated, $status);
    }
    audit_log_action($user, 'carpet.job.status', ['id' => $id, 'from' => $job['status'], 'to' => $status, 'notifications' => count($notifications)]);
    respond(['ok' => true, 'job' => format_job(job_row($pdo, $id, $tid)), 'notifications' => $notifications]);
}

if ($method === 'DELETE') {
    $user = require_permission('carpet.manage');
    $in = json_input();
    $id = trim((string)($in['id'] ?? ($_GET['id'] ?? '')));
    if ($id === '') fail('Job id required');
    if (!job_row($pdo, $id, $tid)) fail('Job not found', 404);
    $pdo->prepare('DELETE FROM carpet_jobs WHERE id = ? AND tenant_id = ?')->execute([$id, $tid]);
    audit_log_action($user, 'carpet.job.delete', ['id' => $id]);
    respond(['ok' => true]);
}

fail('Method not allowed', 405);
