<?php
require_once __DIR__ . '/helpers.php';
cors_headers();
if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') { http_response_code(204); exit; }

$method = $_SERVER['REQUEST_METHOD'];
$pdo = db();
$user = require_auth();
require_module($pdo, $user, 'carpet');
$tid = tenant_id_for($user);
$isAdmin = role_can($user['role'], 'carpet.manage');

if ($method === 'GET') {
    $page = max(1, (int)($_GET['page'] ?? 1));
    $limit = min(100, max(1, (int)($_GET['limit'] ?? 20)));
    $offset = ($page - 1) * $limit;
    $where = [];
    $params = [];
    $where[] = 'tenant_id = ?';
    $params[] = $tid;
    if (!$isAdmin || !empty($_GET['mine'])) {
        $where[] = 'owner_username = ?';
        $params[] = $user['username'];
    }
    if (!empty($_GET['unread'])) { $where[] = 'is_read = 0'; }
    $whereSql = $where ? ('WHERE ' . implode(' AND ', $where)) : '';
    $countStmt = $pdo->prepare("SELECT COUNT(*) FROM carpet_inapp_notifications $whereSql");
    $countStmt->execute($params);
    $total = (int)$countStmt->fetchColumn();
    $stmt = $pdo->prepare("SELECT * FROM carpet_inapp_notifications $whereSql ORDER BY id DESC LIMIT $limit OFFSET $offset");
    $stmt->execute($params);
    $items = [];
    foreach ($stmt as $r) {
        $items[] = [
            'id' => (int)$r['id'],
            'jobId' => $r['job_id'],
            'ownerUsername' => $r['owner_username'],
            'event' => $r['event'],
            'title' => $r['title'],
            'message' => $r['message'],
            'fallbackFor' => $r['fallback_for'],
            'isRead' => (int)$r['is_read'] === 1,
            'createdAt' => $r['created_at'],
        ];
    }
    $unreadStmt = $pdo->prepare('SELECT COUNT(*) FROM carpet_inapp_notifications WHERE tenant_id = ? AND is_read = 0' . ($isAdmin && empty($_GET['mine']) ? '' : ' AND owner_username = ?'));
    if ($isAdmin && empty($_GET['mine'])) $unreadStmt->execute([$tid]);
    else $unreadStmt->execute([$tid, $user['username']]);
    respond([
        'ok' => true, 'items' => $items, 'total' => $total,
        'page' => $page, 'limit' => $limit,
        'totalPages' => max(1, (int)ceil($total / $limit)),
        'unread' => (int)$unreadStmt->fetchColumn(),
    ]);
}

if ($method === 'POST') {
    $in = json_input();
    $id = (int)($in['id'] ?? 0);
    $scope = $isAdmin && empty($in['mine']) ? '' : ' AND owner_username = ?';
    if (!empty($in['all'])) {
        $stmt = $pdo->prepare("UPDATE carpet_inapp_notifications SET is_read = 1 WHERE tenant_id = ? AND is_read = 0" . ($scope ? " AND owner_username = ?" : ''));
        if ($scope) $stmt->execute([$tid, $user['username']]); else $stmt->execute([$tid]);
    } else {
        if ($id <= 0) fail('Notification id required');
        $stmt = $pdo->prepare("UPDATE carpet_inapp_notifications SET is_read = 1 WHERE tenant_id = ? AND id = ?" . $scope);
        if ($scope) $stmt->execute([$tid, $id, $user['username']]); else $stmt->execute([$tid, $id]);
    }
    respond(['ok' => true]);
}

fail('Method not allowed', 405);
