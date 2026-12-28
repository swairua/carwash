<?php
require_once __DIR__ . '/helpers.php';
cors_headers();
if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') { http_response_code(204); exit; }

$method = $_SERVER['REQUEST_METHOD'];
$pdo = db();
$user = require_auth();
require_module($pdo, $user, 'carpet');
$tid = tenant_id_for($user);

function read_options(PDO $pdo, int $tid): array {
    $out = ['type' => [], 'make' => []];
    $items = [];
    $stmt = $pdo->prepare('SELECT id, kind, label FROM carpet_options WHERE tenant_id = ? ORDER BY kind, label');
    $stmt->execute([$tid]);
    foreach ($stmt as $r) {
        $out[$r['kind']][] = $r['label'];
        $items[] = ['id' => (int)$r['id'], 'kind' => $r['kind'], 'label' => $r['label']];
    }
    return ['options' => $out, 'items' => $items];
}

if ($method === 'GET') {
    require_permission('carpet.view');
    respond(['ok' => true, ...read_options($pdo, $tid)]);
}

$user = require_permission('carpet.settings');
$in = json_input();

if ($method === 'POST' || $method === 'PUT') {
    $kind = (string)($in['kind'] ?? '');
    $label = trim((string)($in['label'] ?? ''));
    if (!in_array($kind, ['type', 'make'], true)) fail('kind must be type or make');
    if ($label === '' || strlen($label) > 100) fail('Invalid label');
    $pdo->prepare('INSERT IGNORE INTO carpet_options (tenant_id, kind, label) VALUES (?, ?, ?)')->execute([$tid, $kind, $label]);
    audit_log_action($user, 'carpet.options.add', ['tenantId' => $tid, 'kind' => $kind, 'label' => $label]);
    respond(array_merge(['ok' => true], read_options($pdo, $tid)));
}

if ($method === 'DELETE') {
    $id = (int)($in['id'] ?? ($_GET['id'] ?? 0));
    if ($id <= 0) fail('Option id required');
    $pdo->prepare('DELETE FROM carpet_options WHERE id = ? AND tenant_id = ?')->execute([$id, $tid]);
    audit_log_action($user, 'carpet.options.delete', ['tenantId' => $tid, 'id' => $id]);
    respond(array_merge(['ok' => true], read_options($pdo, $tid)));
}

fail('Method not allowed', 405);
