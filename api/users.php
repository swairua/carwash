<?php
require_once __DIR__ . '/helpers.php';
cors_headers();
if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') { http_response_code(204); exit; }

$method = $_SERVER['REQUEST_METHOD'];
$actor = require_permission('users.manage');
$pdo = db();
$tid = tenant_id_for($actor);
$platform = is_platform_admin($actor);

function list_users(PDO $pdo, int $tid, bool $all): array {
    $rows = [];
    $sql = 'SELECT username, role, tenant_id, is_active, created_at, updated_at FROM users';
    if (!$all) $sql .= ' WHERE tenant_id = ?';
    $sql .= ' ORDER BY tenant_id, username';
    $stmt = $pdo->prepare($sql);
    if (!$all) $stmt->execute([$tid]); else $stmt->execute();
    foreach ($stmt as $r) {
        $rows[] = [
            'username' => $r['username'],
            'role' => normalize_role($r['role'], $r['username']),
            'tenantId' => (int)$r['tenant_id'],
            'isActive' => (int)$r['is_active'] === 1,
            'createdAt' => $r['created_at'],
            'updatedAt' => $r['updated_at'],
        ];
    }
    return $rows;
}

if ($method === 'GET') {
    // Platform super admin sees all users; tenant-scoped admins see only their own tenant
    $all = $platform && !($_SERVER['HTTP_X_CARWASH_TENANT'] ?? 0);
    respond(['ok' => true, 'users' => list_users($pdo, $tid, $all)]);
}

if ($method === 'POST') {
    $input = json_input();
    $username = trim((string)($input['username'] ?? ''));
    $password = (string)($input['password'] ?? '');
    $role = normalize_role((string)($input['role'] ?? 'user'), $username);
    $targetTenant = $platform && !empty($input['tenantId']) ? (int)$input['tenantId'] : $tid;
    if ($username === '' || $password === '') fail('Username and password required');
    if (strlen($username) < 2 || strlen($username) > 50) fail('Username must be 2-50 chars');
    if (!tenant_row($pdo, $targetTenant)) fail('Tenant not found', 404);
    if ($role === 'super_admin' && !$platform) fail('Cannot create platform super admin', 403);
    $stmt = $pdo->prepare('SELECT id FROM users WHERE username = ? LIMIT 1');
    $stmt->execute([$username]);
    if ($stmt->fetch()) fail('User already exists', 409);
    $pdo->prepare('INSERT INTO users (username, password_hash, role, tenant_id, is_active) VALUES (?, ?, ?, ?, 1)')
        ->execute([$username, password_hash($password, PASSWORD_DEFAULT), $role, $targetTenant]);
    audit_log_action($actor, 'user.create', ['username' => $username, 'role' => $role, 'tenantId' => $targetTenant]);
    respond(['ok' => true, 'users' => list_users($pdo, $tid, $platform)]);
}

if ($method === 'PUT') {
    $input = json_input();
    $username = trim((string)($input['username'] ?? ''));
    if ($username === '') fail('Username required');
    $stmt = $pdo->prepare('SELECT username, role, tenant_id FROM users WHERE username = ? LIMIT 1');
    $stmt->execute([$username]);
    $target = $stmt->fetch();
    if (!$target) fail('User not found', 404);
    if (!$platform && (int)$target['tenant_id'] !== $tid) fail('Forbidden: user belongs to another tenant', 403);

    $newRole = isset($input['role']) ? normalize_role((string)$input['role'], $username) : normalize_role($target['role'], $username);
    if ($newRole === 'super_admin' && !$platform) fail('Cannot assign platform super admin', 403);
    $newPassword = isset($input['password']) ? (string)$input['password'] : null;

    if (normalize_role($target['role'], $username) === 'super_admin' && $newRole !== 'super_admin') {
        $count = (int)$pdo->query("SELECT COUNT(*) FROM users WHERE role = 'super_admin' AND is_active=1")->fetchColumn();
        if ($count <= 1) fail('Cannot demote the last super admin', 400);
    }

    if ($newPassword !== null && $newPassword !== '') {
        $pdo->prepare('UPDATE users SET role = ?, password_hash = ? WHERE username = ?')
            ->execute([$newRole, password_hash($newPassword, PASSWORD_DEFAULT), $username]);
    } else {
        $pdo->prepare('UPDATE users SET role = ? WHERE username = ?')->execute([$newRole, $username]);
    }
    audit_log_action($actor, 'user.update', ['username' => $username, 'role' => $newRole, 'passwordChanged' => ($newPassword !== null && $newPassword !== '')]);
    respond(['ok' => true, 'users' => list_users($pdo, $tid, $platform)]);
}

if ($method === 'DELETE') {
    $input = json_input();
    $username = trim((string)($input['username'] ?? ($_GET['username'] ?? '')));
    if ($username === '') fail('Username required');
    $stmt = $pdo->prepare('SELECT username, role, tenant_id FROM users WHERE username = ? LIMIT 1');
    $stmt->execute([$username]);
    $target = $stmt->fetch();
    if (!$target) fail('User not found', 404);
    if (!$platform && (int)$target['tenant_id'] !== $tid) fail('Forbidden: user belongs to another tenant', 403);
    if ($username === $actor['username']) fail('Cannot delete your own account', 400);
    if (normalize_role($target['role'], $username) === 'super_admin') {
        $count = (int)$pdo->query("SELECT COUNT(*) FROM users WHERE role = 'super_admin' AND is_active=1")->fetchColumn();
        if ($count <= 1) fail('Cannot delete the last super admin', 400);
    }
    $pdo->prepare('DELETE FROM users WHERE username = ?')->execute([$username]);
    audit_log_action($actor, 'user.delete', ['username' => $username]);
    respond(['ok' => true, 'users' => list_users($pdo, $tid, $platform)]);
}

fail('Method not allowed', 405);
