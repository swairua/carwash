<?php
require_once __DIR__ . '/db.php';

function cors_headers(): void {
    $config = require __DIR__ . '/config.php';
    $origin = $_SERVER['HTTP_ORIGIN'] ?? '';
    $allowed = array_map('trim', explode(',', $config['cors_origins']));
    if (in_array('*', $allowed, true)) {
        header('Access-Control-Allow-Origin: *');
    } elseif ($origin && in_array($origin, $allowed, true)) {
        header('Access-Control-Allow-Origin: ' . $origin);
        header('Vary: Origin');
    }
    header('Access-Control-Allow-Headers: Content-Type, Authorization, X-Carwash-Tenant');
    header('Access-Control-Allow-Methods: GET, POST, PUT, DELETE, OPTIONS');
    header('Cache-Control: no-store, no-cache, must-revalidate, max-age=0');
    header('Content-Type: application/json; charset=utf-8');
}

function json_input(): array {
    $raw = file_get_contents('php://input');
    if (!$raw) return [];
    $data = json_decode($raw, true);
    return is_array($data) ? $data : [];
}

function respond($data, int $status = 200): void {
    http_response_code($status);
    echo json_encode($data, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
    exit;
}

function fail(string $message, int $status = 400, array $extra = []): void {
    respond(array_merge(['ok' => false, 'error' => $message], $extra), $status);
}

function bearer_token(): ?string {
    $header = $_SERVER['HTTP_AUTHORIZATION'] ?? $_SERVER['REDIRECT_HTTP_AUTHORIZATION'] ?? '';
    if (preg_match('/^Bearer\s+(.+)$/i', $header, $m)) return trim($m[1]);
    return null;
}

function normalize_role(?string $role, ?string $username = null): string {
    $r = strtolower(trim((string)$role));
    if ($username === 'admin' || $r === 'admin' || $r === 'super_admin' || $r === 'superadmin') return 'super_admin';
    if ($r === 'cashier') return 'cashier';
    if ($r === 'home_owner' || $r === 'homeowner' || $r === 'owner') return 'home_owner';
    return 'user';
}

function role_can(string $role, string $permission): bool {
    $r = normalize_role($role);
    $all = [
        'dashboard.view','wash.use','vehicles.view','vehicles.manage','cashflow.view','cashflow.manage',
        'reports.view','reports.manage','receipts.view','cloud.sync','admin.view','users.view',
        'users.manage','roles.manage','data.export','data.import','data.reset',
        'modules.manage','carpet.view','carpet.create','carpet.manage','carpet.settings','carpet.notify',
        'tenants.manage',
    ];
    $map = [
        'super_admin' => $all,
        'admin' => $all,
        'cashier' => ['dashboard.view','wash.use','vehicles.view','vehicles.manage','cashflow.view','cashflow.manage','reports.view','reports.manage','receipts.view','cloud.sync','carpet.view','carpet.manage'],
        'home_owner' => ['carpet.view','carpet.create','carpet.notify'],
        'user' => ['dashboard.view','vehicles.view','cashflow.view','reports.view','receipts.view'],
    ];
    $perms = $map[$r] ?? $map['user'];
    return in_array($permission, $perms, true);
}

function tenant_id_for(array $user): int {
    $override = (int)($_SERVER['HTTP_X_CARWASH_TENANT'] ?? 0);
    if ($override > 0 && normalize_role($user['role'], $user['username'] ?? null) === 'super_admin') return $override;
    return (int)($user['tenant_id'] ?? 1);
}

function is_platform_admin(array $user): bool {
    return normalize_role($user['role'], $user['username'] ?? null) === 'super_admin'
        && (int)($_SERVER['HTTP_X_CARWASH_TENANT'] ?? 0) <= 0;
}

function tenant_row(PDO $pdo, int $tenantId): ?array {
    $stmt = $pdo->prepare('SELECT * FROM tenants WHERE id = ? LIMIT 1');
    $stmt->execute([$tenantId]);
    $r = $stmt->fetch();
    return is_array($r) ? $r : null;
}

function require_auth(): array {
    $token = bearer_token();
    if (!$token) fail('Missing authorization token', 401);
    $hash = hash('sha256', $token);
    $stmt = db()->prepare(
        'SELECT t.id AS token_id, t.user_id, t.expires_at, t.tenant_id, u.username, u.role, u.is_active,
                te.active_module AS tenant_module, te.status AS tenant_status
         FROM api_tokens t JOIN users u ON u.id = t.user_id
         LEFT JOIN tenants te ON te.id = t.tenant_id
         WHERE t.token_hash = ? LIMIT 1'
    );
    $stmt->execute([$hash]);
    $row = $stmt->fetch();
    if (!$row) fail('Invalid token', 401);
    if ((int)$row['is_active'] !== 1) fail('User inactive', 403);
    if (strtotime($row['expires_at']) < time()) fail('Token expired', 401);
    if ($row['tenant_status'] && $row['tenant_status'] !== 'active' && normalize_role($row['role'], $row['username']) !== 'super_admin') {
        fail('Tenant account suspended', 403);
    }
    db()->prepare('UPDATE api_tokens SET last_used_at = NOW() WHERE id = ?')->execute([$row['token_id']]);
    $row['role'] = normalize_role($row['role'], $row['username']);
    return $row;
}

function require_permission(string $permission): array {
    $user = require_auth();
    if (!role_can($user['role'], $permission)) fail('Forbidden: insufficient permissions', 403);
    return $user;
}

function active_module(PDO $pdo, array $user): string {
    $tid = tenant_id_for($user);
    $tenant = tenant_row($pdo, $tid);
    if ($tenant) return $tenant['active_module'];
    return is_platform_admin($user) ? 'both' : 'carwash';
}

function require_module(PDO $pdo, array $user, string $module): void {
    $active = active_module($pdo, $user);
    if ($active !== 'both' && $active !== $module) {
        fail("Module '$module' is not enabled for this tenant", 403);
    }
}

function audit_log_action(?array $user, string $action, $details = null): void {
    try {
        $stmt = db()->prepare('INSERT INTO audit_log (tenant_id, username, role, action, details, ip_address) VALUES (?, ?, ?, ?, ?, ?)');
        $stmt->execute([
            $user ? tenant_id_for($user) : 1,
            $user['username'] ?? null,
            $user['role'] ?? null,
            $action,
            is_string($details) ? $details : json_encode($details, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES),
            $_SERVER['REMOTE_ADDR'] ?? null,
        ]);
    } catch (Throwable $e) {
        // do not block main action on audit failure
    }
}

function now_iso(): string {
    return gmdate('c');
}
