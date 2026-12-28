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

if ($method === 'GET') {
    $user = require_permission('carpet.view');
    $page = max(1, (int)($_GET['page'] ?? 1));
    $limit = min(100, max(1, (int)($_GET['limit'] ?? 20)));
    $offset = ($page - 1) * $limit;
    $where = [];
    $params = [];
    $where[] = 'j.tenant_id = ?';
    $params[] = $tid;
    if (!role_can($user['role'], 'carpet.manage') || !empty($_GET['mine'])) {
        $where[] = 'j.owner_username = ?';
        $params[] = $user['username'];
    }
    $whereSql = $where ? ('WHERE ' . implode(' AND ', $where)) : '';
    $countStmt = $pdo->prepare("SELECT COUNT(*) FROM carpet_notifications n JOIN carpet_jobs j ON j.id = n.job_id $whereSql");
    $countStmt->execute($params);
    $total = (int)$countStmt->fetchColumn();
    $stmt = $pdo->prepare("SELECT n.*, j.owner_username FROM carpet_notifications n JOIN carpet_jobs j ON j.id = n.job_id $whereSql ORDER BY n.id DESC LIMIT $limit OFFSET $offset");
    $stmt->execute($params);
    $items = [];
    foreach ($stmt as $r) {
        $items[] = [
            'id' => (int)$r['id'],
            'jobId' => $r['job_id'],
            'ownerUsername' => $r['owner_username'],
            'event' => $r['event'],
            'channel' => $r['channel'],
            'recipient' => $r['recipient'],
            'message' => $r['message'],
            'status' => $r['status'],
            'response' => $r['provider_response'],
            'createdAt' => $r['created_at'],
        ];
    }
    respond(['ok' => true, 'items' => $items, 'page' => $page, 'limit' => $limit, 'total' => $total, 'totalPages' => max(1, (int)ceil($total / $limit))]);
}

if ($method === 'POST') {
    $user = require_permission('carpet.notify');
    $in = json_input();
    $id = trim((string)($in['id'] ?? ''));
    $stmt = $pdo->prepare('SELECT * FROM carpet_notifications WHERE id = ? AND tenant_id = ? LIMIT 1');
    $stmt->execute([$id, $tid]);
    $note = $stmt->fetch();
    if (!$note) fail('Notification not found', 404);
    $jobStmt = $pdo->prepare('SELECT * FROM carpet_jobs WHERE id = ? AND tenant_id = ? LIMIT 1');
    $jobStmt->execute([$note['job_id'], $tid]);
    $job = $jobStmt->fetch();
    if (!$job) fail('Job not found', 404);
    $setStmt = $pdo->prepare('SELECT * FROM carpet_settings WHERE tenant_id = ? LIMIT 1');
    $setStmt->execute([$tid]);
    $settings = $setStmt->fetch();
    $result = carpet_dispatch_one($settings, $job, $note['event'], $note['channel'], $note['message']);
    $pdo->prepare('UPDATE carpet_notifications SET status = ?, recipient = ?, provider_response = ? WHERE id = ?')
        ->execute([$result['status'], $result['recipient'], $result['response'], $id]);
    audit_log_action($user, 'carpet.notify.resend', ['notificationId' => (int)$id, 'channel' => $note['channel'], 'status' => $result['status']]);
    respond(['ok' => true, 'result' => $result]);
}

fail('Method not allowed', 405);
