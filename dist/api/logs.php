<?php
require_once __DIR__ . '/helpers.php';
cors_headers();
if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') { http_response_code(204); exit; }
if ($_SERVER['REQUEST_METHOD'] !== 'GET') fail('Method not allowed', 405);

$user = require_permission('admin.view');
$pdo = db();
$tid = tenant_id_for($user);
$platform = is_platform_admin($user);

$page = max(1, (int)($_GET['page'] ?? 1));
$limit = min(100, max(1, (int)($_GET['limit'] ?? 20)));
$offset = ($page - 1) * $limit;
$action = trim((string)($_GET['action'] ?? ''));
$q = trim((string)($_GET['q'] ?? ''));

$where = [];
$params = [];
if (!$platform) { $where[] = 'tenant_id = ?'; $params[] = $tid; }
if ($action !== '') { $where[] = 'action = ?'; $params[] = $action; }
if ($q !== '') { $where[] = '(username LIKE ? OR action LIKE ? OR details LIKE ?)'; $params[] = "%$q%"; $params[] = "%$q%"; $params[] = "%$q%"; }
$whereSql = $where ? ('WHERE ' . implode(' AND ', $where)) : '';

$countStmt = $pdo->prepare("SELECT COUNT(*) FROM audit_log $whereSql");
$countStmt->execute($params);
$total = (int)$countStmt->fetchColumn();

$stmt = $pdo->prepare("SELECT id, username, role, action, details, ip_address, created_at FROM audit_log $whereSql ORDER BY id DESC LIMIT $limit OFFSET $offset");
$stmt->execute($params);
$items = [];
foreach ($stmt as $r) {
    $items[] = [
        'id' => (int)$r['id'],
        'username' => $r['username'],
        'role' => $r['role'],
        'action' => $r['action'],
        'details' => $r['details'],
        'ip' => $r['ip_address'],
        'createdAt' => $r['created_at'],
    ];
}

respond(['ok' => true, 'items' => $items, 'page' => $page, 'limit' => $limit, 'total' => $total, 'totalPages' => max(1, (int)ceil($total / $limit))]);
