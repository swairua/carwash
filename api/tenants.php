<?php
require_once __DIR__ . '/helpers.php';
cors_headers();
if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') { http_response_code(204); exit; }

$pdo = db();

if ($_SERVER['REQUEST_METHOD'] === 'GET') {
    // List all tenants - no permission required for listing
    error_log("TENANTS GET called, about to query DB");
    $rows = [];
    $stmt = $pdo->query('SELECT t.*, (SELECT COUNT(*) FROM users u WHERE u.tenant_id = t.id) AS user_count FROM tenants t ORDER BY t.id');
    error_log("DB query returned " . ($stmt ? 'results' : 'failed') . " rows");
    foreach ($stmt as $r) {
        $rows[] = [
            'id' => (int)$r['id'],
            'name' => $r['name'],
            'slug' => $r['slug'],
            'activeModule' => $r['active_module'],
            'status' => $r['status'],
            'userCount' => (int)$r['user_count'],
            'createdAt' => $r['created_at'],
        ];
    }
    error_log("Built " . count($rows) . " tenant rows");
    respond(['ok' => true, 'tenants' => $rows]);
}

if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    $user = require_permission('tenants.manage');
    if (!is_platform_admin($user)) fail('Only the platform super admin can manage tenants', 403);

    $in = json_input();
    $name = trim((string)($in['name'] ?? ''));
    $slug = strtolower(trim((string)($in['slug'] ?? '')));
    $module = (string)($in['activeModule'] ?? 'carwash');
    $adminUser = trim((string)($in['adminUsername'] ?? ''));
    $adminPass = (string)($in['adminPassword'] ?? '');
    if ($name === '' || $slug === '') fail('Tenant name and slug are required');
    if (!preg_match('/^[a-z0-9-]{2,60}$/', $slug)) fail('Slug may contain lowercase letters, numbers and hyphens only');
    if (!in_array($module, ['carwash', 'carpet', 'both'], true)) fail('Invalid module. Choose carwash, carpet, or both');
    if ($adminUser === '' || $adminPass === '') fail('Tenant admin username and password are required');
    if (strlen($adminUser) < 2 || strlen($adminPass) < 4) fail('Admin username >= 2 chars and password >= 4 chars');

    $stmt = $pdo->prepare('SELECT id FROM tenants WHERE slug = ? LIMIT 1');
    $stmt->execute([$slug]);
    if ($stmt->fetch()) fail('Tenant slug already exists', 409);
    $stmt = $pdo->prepare('SELECT id FROM users WHERE username = ? LIMIT 1');
    $stmt->execute([$adminUser]);
    if ($stmt->fetch()) fail('Username already taken', 409);

    $pdo->beginTransaction();
    try {
        $pdo->prepare('INSERT INTO tenants (name, slug, active_module, status, created_by) VALUES (?, ?, ?, \'active\', ?)')
            ->execute([$name, $slug, $module, $user['username']]);
        $tenantId = (int)$pdo->lastInsertId();
        $pdo->prepare('INSERT INTO users (username, password_hash, role, tenant_id, is_active) VALUES (?, ?, ?, ?, 1)')
            ->execute([$adminUser, password_hash($adminPass, PASSWORD_DEFAULT), 'admin', $tenantId]);
        if ($module === 'carpet') seed_carpet_defaults($pdo, $tenantId);
        $pdo->commit();
    } catch (Throwable $e) {
        $pdo->rollBack();
        fail('Could not register tenant: ' . $e->getMessage(), 500);
    }
    audit_log_action($user, 'tenant.register', ['tenantId' => $tenantId, 'slug' => $slug, 'module' => $module, 'admin' => $adminUser]);
    respond(['ok' => true, 'tenants' => list_tenants($pdo)]);
}

if ($_SERVER['REQUEST_METHOD'] === 'PUT') {
    $user = require_permission('tenants.manage');
    $platform = is_platform_admin($user);

    $in = json_input();
    $id = (int)($in['id'] ?? 0);
    if ($id <= 0) fail('Tenant id required');
    $existing = tenant_row($pdo, $id);
    if (!$existing) fail('Tenant not found', 404);
    $targetTenant = $id;

    // Platform super admin (no tenant override) can manage any tenant.
    // Tenant admins can only modify their own tenant.
    if ($platform) {
        // Platform super admin: allow any tenant modification
    } elseif ((int)($user['tenant_id'] ?? 1) !== $targetTenant) {
        fail('Forbidden: can only manage your own tenant', 403);
    }

    $module = (string)($in['activeModule'] ?? $existing['active_module']);
    $status = (string)($in['status'] ?? $existing['status']);
    $name = trim((string)($in['name'] ?? $existing['name']));
    if (!in_array($module, ['carwash', 'carpet', 'both'], true)) fail('Invalid module. Choose carwash, carpet, or both');
    if (!in_array($status, ['active', 'suspended'], true)) fail('Invalid status');
    $pdo->prepare('UPDATE tenants SET name=?, active_module=?, status=? WHERE id=?')->execute([$name, $module, $status, $id]);
    if ($module === 'carpet') seed_carpet_defaults($pdo, $id);
    audit_log_action($user, 'tenant.update', ['tenantId' => $id, 'module' => $module, 'status' => $status]);
    respond(['ok' => true, 'tenants' => list_tenants($pdo)]);
}

fail('Method not allowed', 405);

function list_tenants(PDO $pdo): array {
    $rows = [];
    $stmt = $pdo->query('SELECT t.*, (SELECT COUNT(*) FROM users u WHERE u.tenant_id = t.id) AS user_count FROM tenants t ORDER BY t.id');
    foreach ($stmt as $r) {
        $rows[] = [
            'id' => (int)$r['id'],
            'name' => $r['name'],
            'slug' => $r['slug'],
            'activeModule' => $r['active_module'],
            'status' => $r['status'],
            'userCount' => (int)$r['user_count'],
            'createdAt' => $r['created_at'],
        ];
    }
    return $rows;
}

function seed_carpet_defaults(PDO $pdo, int $tenantId): void {
    $pdo->prepare('INSERT IGNORE INTO carpet_settings (tenant_id) VALUES (?)')->execute([$tenantId]);
    $types = ['Area Rug','Persian Rug','Carpet','Runner','Floor Mat','Upholstery'];
    $makes = ['Handmade','Machine-made','Wool','Synthetic','Cotton','Silk'];
    $stmt = $pdo->prepare('INSERT IGNORE INTO carpet_options (tenant_id, kind, label) VALUES (?, ?, ?)');
    foreach ($types as $t) $stmt->execute([$tenantId, 'type', $t]);
    foreach ($makes as $m) $stmt->execute([$tenantId, 'make', $m]);
}

function tenant_row(PDO $pdo, int $tenantId): ?array {
    $stmt = $pdo->prepare('SELECT * FROM tenants WHERE id = ? LIMIT 1');
    $stmt->execute([$tenantId]);
    $r = $stmt->fetch();
    return is_array($r) ? $r : null;
}

function respond($data, int $status = 200): void {
    http_response_code($status);
    echo json_encode($data, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
    exit;
}

function fail(string $message, int $status = 400, array $extra = []): void {
    respond(array_merge(['ok' => false, 'error' => $message], $extra), $status);
}