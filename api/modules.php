<?php
require_once __DIR__ . '/helpers.php';
cors_headers();
if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') { http_response_code(204); exit; }

$pdo = db();

if ($_SERVER['REQUEST_METHOD'] === 'GET') {
    $user = require_auth();
    $tid = tenant_id_for($user);
    $tenant = tenant_row($pdo, $tid);
    respond([
        'ok' => true,
        'tenantId' => $tid,
        'activeModule' => $tenant ? $tenant['active_module'] : 'carwash',
    ]);
}

if ($_SERVER['REQUEST_METHOD'] === 'PUT' || $_SERVER['REQUEST_METHOD'] === 'POST') {
    $user = require_permission('modules.manage');
    $input = json_input();
    $module = (string)($input['activeModule'] ?? $input['active_module'] ?? '');
    if (!in_array($module, ['carwash', 'carpet', 'both'], true)) {
        fail('Invalid module. Choose carwash, carpet, or both');
    }
    $tid = tenant_id_for($user);
    $pdo->prepare('UPDATE tenants SET active_module = ? WHERE id = ?')->execute([$module, $tid]);
    if ($module === 'carpet') {
        $pdo->prepare('INSERT IGNORE INTO carpet_settings (tenant_id) VALUES (?)')->execute([$tid]);
    }
    audit_log_action($user, 'modules.switch', ['tenantId' => $tid, 'activeModule' => $module]);
    respond(['ok' => true, 'tenantId' => $tid, 'activeModule' => $module]);
}

fail('Method not allowed', 405);
