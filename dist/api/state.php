<?php
require_once __DIR__ . '/helpers.php';
cors_headers();
if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') { http_response_code(204); exit; }

$method = $_SERVER['REQUEST_METHOD'];
$pdo = db();
$user = require_auth();
require_module($pdo, $user, 'carwash');
$tid = tenant_id_for($user);

function read_state(PDO $pdo, int $tid): array {
    // Users (no password hashes), scoped to tenant
    $users = [];
    $uStmt = $pdo->prepare('SELECT username, role, is_active FROM users WHERE tenant_id = ? ORDER BY username');
    $uStmt->execute([$tid]);
    foreach ($uStmt as $row) {
        if ((int)$row['is_active'] !== 1) continue;
        $users[$row['username']] = ['role' => normalize_role($row['role'], $row['username'])];
    }

    // Vehicles
    $vehicles = [];
    $stmt = $pdo->prepare('SELECT id, owner_username, plate_number, model, color, service_type, last_wash_date, payment_amount, payment_method, payment_reference, image_data, transaction_id, notes FROM vehicles WHERE tenant_id = ?');
    $stmt->execute([$tid]);
    foreach ($stmt as $r) {
        $vehicles[$r['id']] = [
            'id' => $r['id'],
            'owner' => $r['owner_username'] ?: 'admin',
            'model' => $r['model'],
            'type' => $r['model'],
            'plate' => $r['plate_number'],
            'color' => $r['color'] ?: '',
            'lastWash' => $r['last_wash_date'],
            'image' => $r['image_data'] ?: null,
            'payment' => (float)$r['payment_amount'],
            'paymentMethod' => $r['payment_method'] ?: 'Cash',
            'paymentReference' => $r['payment_reference'] ?: '',
            'service' => $r['service_type'] ?: 'Normal Wash',
            'transactionId' => $r['transaction_id'] ?: null,
            'notes' => $r['notes'] ?: '',
        ];
    }

    // Cashflow
    $transactions = [];
    $stmt = $pdo->prepare('SELECT id, tx_date, tx_type, amount, category, description, payment_method, payment_reference, vehicle_id FROM cashflow_transactions WHERE tenant_id = ? ORDER BY tx_date DESC, created_at DESC');
    $stmt->execute([$tid]);
    foreach ($stmt as $r) {
        $transactions[] = [
            'id' => $r['id'],
            'date' => $r['tx_date'],
            'type' => $r['tx_type'],
            'amount' => (float)$r['amount'],
            'category' => $r['category'] ?: 'Other',
            'description' => $r['description'] ?: '',
            'paymentMethod' => $r['payment_method'] ?: 'Cash',
            'paymentReference' => $r['payment_reference'] ?: '',
            'vehicleId' => $r['vehicle_id'] ?: null,
        ];
    }

    // Reports
    $reports = [];
    $stmt = $pdo->prepare('SELECT id, vehicle_id, note, image_data, captured_at FROM image_reports WHERE tenant_id = ? ORDER BY captured_at DESC');
    $stmt->execute([$tid]);
    foreach ($stmt as $r) {
        $reports[$r['id']] = [
            'id' => $r['id'],
            'vehicleId' => $r['vehicle_id'],
            'note' => $r['note'] ?: '',
            'image' => $r['image_data'] ?: null,
            'capturedAt' => date('c', strtotime($r['captured_at'])),
        ];
    }

    $updatedAt = 0;
    $stmt = $pdo->prepare("SELECT UNIX_TIMESTAMP(MAX(updated_at)) AS ts FROM (
        SELECT updated_at FROM vehicles WHERE tenant_id = ?
        UNION ALL SELECT updated_at FROM cashflow_transactions WHERE tenant_id = ?
        UNION ALL SELECT updated_at FROM image_reports WHERE tenant_id = ?
        UNION ALL SELECT updated_at FROM users WHERE tenant_id = ?
    ) t");
    $stmt->execute([$tid, $tid, $tid, $tid]);
    $row = $stmt->fetch();
    if ($row && $row['ts']) $updatedAt = ((int)$row['ts']) * 1000;

    return [
        'users' => $users,
        'vehicles' => $vehicles,
        'cashflow' => ['transactions' => $transactions],
        'imagesReports' => $reports,
        'updatedAt' => $updatedAt,
    ];
}

function upsert_state(PDO $pdo, array $state, array $actor, int $tid): void {
    $pdo->beginTransaction();
    try {
        $pdo->exec('SET FOREIGN_KEY_CHECKS=0');
        $vehicles = is_array($state['vehicles'] ?? null) ? $state['vehicles'] : [];
        $transactions = is_array($state['cashflow']['transactions'] ?? null) ? $state['cashflow']['transactions'] : [];
        $reports = is_array($state['imagesReports'] ?? null) ? $state['imagesReports'] : [];

        // Upsert vehicles
        $vStmt = $pdo->prepare(
            'INSERT INTO vehicles (id, tenant_id, owner_username, plate_number, model, color, service_type, last_wash_date, payment_amount, payment_method, payment_reference, image_data, transaction_id, notes)
             VALUES (:id,:tenant_id,:owner,:plate,:model,:color,:service,:last_wash,:payment,:method,:ref,:image,:tx,:notes)
             ON DUPLICATE KEY UPDATE
                owner_username=VALUES(owner_username), plate_number=VALUES(plate_number), model=VALUES(model), color=VALUES(color),
                service_type=VALUES(service_type), last_wash_date=VALUES(last_wash_date), payment_amount=VALUES(payment_amount),
                payment_method=VALUES(payment_method), payment_reference=VALUES(payment_reference), image_data=VALUES(image_data),
                transaction_id=VALUES(transaction_id), notes=VALUES(notes)'
        );
        $seenVehicles = [];
        foreach ($vehicles as $v) {
            if (!is_array($v) || empty($v['id'])) continue;
            $id = (string)$v['id'];
            $seenVehicles[] = $id;
            $vStmt->execute([
                ':id' => $id,
                ':tenant_id' => $tid,
                ':owner' => $v['owner'] ?? $actor['username'],
                ':plate' => strtoupper(trim((string)($v['plate'] ?? ''))),
                ':model' => (string)($v['model'] ?? $v['type'] ?? ''),
                ':color' => (string)($v['color'] ?? ''),
                ':service' => (string)($v['service'] ?? 'Normal Wash'),
                ':last_wash' => (string)($v['lastWash'] ?? date('Y-m-d')),
                ':payment' => (float)($v['payment'] ?? 0),
                ':method' => (string)($v['paymentMethod'] ?? 'Cash'),
                ':ref' => (string)($v['paymentReference'] ?? ''),
                ':image' => $v['image'] ?? null,
                ':tx' => $v['transactionId'] ?? null,
                ':notes' => $v['notes'] ?? null,
            ]);
        }

        // Upsert cashflow transactions
        $tStmt = $pdo->prepare(
            'INSERT INTO cashflow_transactions (id, tenant_id, tx_date, tx_type, amount, category, description, payment_method, payment_reference, vehicle_id, created_by)
             VALUES (:id,:tenant_id,:date,:type,:amount,:category,:description,:method,:ref,:vehicle_id,:created_by)
             ON DUPLICATE KEY UPDATE
                tx_date=VALUES(tx_date), tx_type=VALUES(tx_type), amount=VALUES(amount), category=VALUES(category),
                description=VALUES(description), payment_method=VALUES(payment_method), payment_reference=VALUES(payment_reference),
                vehicle_id=VALUES(vehicle_id)'
        );
        $seenTx = [];
        foreach ($transactions as $t) {
            if (!is_array($t) || empty($t['id'])) continue;
            $id = (string)$t['id'];
            $seenTx[] = $id;
            $type = ($t['type'] ?? 'income') === 'expense' ? 'expense' : 'income';
            $tStmt->execute([
                ':id' => $id,
                ':tenant_id' => $tid,
                ':date' => (string)($t['date'] ?? date('Y-m-d')),
                ':type' => $type,
                ':amount' => abs((float)($t['amount'] ?? 0)),
                ':category' => (string)($t['category'] ?? ($type === 'expense' ? 'Other' : 'Other Income')),
                ':description' => (string)($t['description'] ?? ''),
                ':method' => (string)($t['paymentMethod'] ?? 'Cash'),
                ':ref' => (string)($t['paymentReference'] ?? ''),
                ':vehicle_id' => $t['vehicleId'] ?? null,
                ':created_by' => $actor['username'],
            ]);
        }

        // Upsert reports
        $rStmt = $pdo->prepare(
            'INSERT INTO image_reports (id, tenant_id, vehicle_id, note, image_data, captured_at)
             VALUES (:id,:tenant_id,:vehicle_id,:note,:image,:captured_at)
             ON DUPLICATE KEY UPDATE
                vehicle_id=VALUES(vehicle_id), note=VALUES(note), image_data=VALUES(image_data), captured_at=VALUES(captured_at)'
        );
        $seenReports = [];
        foreach ($reports as $r) {
            if (!is_array($r) || empty($r['id'])) continue;
            $id = (string)$r['id'];
            $seenReports[] = $id;
            $captured = $r['capturedAt'] ?? date('c');
            $rStmt->execute([
                ':id' => $id,
                ':tenant_id' => $tid,
                ':vehicle_id' => $r['vehicleId'] ?? null,
                ':note' => (string)($r['note'] ?? ''),
                ':image' => $r['image'] ?? null,
                ':captured_at' => date('Y-m-d H:i:s', strtotime($captured)),
            ]);
        }

        // Delete rows removed from client state (scoped to this tenant only)
        if (count($seenVehicles) > 0) {
            $in = implode(',', array_fill(0, count($seenVehicles), '?'));
            $stmt = $pdo->prepare("DELETE FROM vehicles WHERE tenant_id = ? AND id NOT IN ($in)");
            $stmt->execute(array_merge([$tid], $seenVehicles));
        } else {
            $pdo->prepare('DELETE FROM vehicles WHERE tenant_id = ?')->execute([$tid]);
        }
        if (count($seenTx) > 0) {
            $in = implode(',', array_fill(0, count($seenTx), '?'));
            $stmt = $pdo->prepare("DELETE FROM cashflow_transactions WHERE tenant_id = ? AND id NOT IN ($in)");
            $stmt->execute(array_merge([$tid], $seenTx));
        } else {
            $pdo->prepare('DELETE FROM cashflow_transactions WHERE tenant_id = ?')->execute([$tid]);
        }
        if (count($seenReports) > 0) {
            $in = implode(',', array_fill(0, count($seenReports), '?'));
            $stmt = $pdo->prepare("DELETE FROM image_reports WHERE tenant_id = ? AND id NOT IN ($in)");
            $stmt->execute(array_merge([$tid], $seenReports));
        } else {
            $pdo->prepare('DELETE FROM image_reports WHERE tenant_id = ?')->execute([$tid]);
        }

        $pdo->exec('SET FOREIGN_KEY_CHECKS=1');
        $pdo->commit();
    } catch (Throwable $e) {
        try { $pdo->exec('SET FOREIGN_KEY_CHECKS=1'); } catch (Throwable $ignored) {}
        $pdo->rollBack();
        throw $e;
    }
}

if ($method === 'GET') {
    require_permission('dashboard.view');
    respond(['ok' => true, 'state' => read_state($pdo, $tid)]);
}

if ($method === 'POST') {
    $user = require_permission('cloud.sync');
    $input = json_input();
    $state = is_array($input['state'] ?? null) ? $input['state'] : $input;
    if (!is_array($state)) fail('Invalid state payload');
    upsert_state($pdo, $state, $user, $tid);
    audit_log_action($user, 'state.sync', [
        'tenantId' => $tid,
        'vehicles' => is_array($state['vehicles'] ?? null) ? count($state['vehicles']) : 0,
        'transactions' => is_array($state['cashflow']['transactions'] ?? null) ? count($state['cashflow']['transactions']) : 0,
        'reports' => is_array($state['imagesReports'] ?? null) ? count($state['imagesReports']) : 0,
    ]);
    respond(['ok' => true, 'state' => read_state($pdo, $tid)]);
}

fail('Method not allowed', 405);
