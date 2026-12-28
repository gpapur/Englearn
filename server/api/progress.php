<?php
declare(strict_types=1);
require __DIR__ . '/bootstrap.php';

function englearn_read_progress(PDO $pdo, int $userId): array
{
    $stmt = $pdo->prepare(
        'SELECT unit_id, learned_words_json, best_score, updated_at
         FROM unit_progress WHERE user_id = ? ORDER BY unit_id'
    );
    $stmt->execute([$userId]);
    $units = [];
    foreach ($stmt->fetchAll() as $row) {
        $decoded = json_decode((string) $row['learned_words_json'], true);
        $units[] = [
            'unit_id' => $row['unit_id'],
            'learned_words' => is_array($decoded) ? $decoded : [],
            'best_score' => (int) $row['best_score'],
            'updated_at' => $row['updated_at'],
        ];
    }
    $attempts = $pdo->prepare(
        'SELECT id, unit_id, score, total_questions, created_at
         FROM exercise_attempts WHERE user_id = ? ORDER BY id'
    );
    $attempts->execute([$userId]);
    $rows = [];
    foreach ($attempts->fetchAll() as $row) {
        $rows[] = [
            'id' => (int) $row['id'],
            'unit_id' => $row['unit_id'],
            'score' => (int) $row['score'],
            'total_questions' => (int) $row['total_questions'],
            'created_at' => $row['created_at'],
        ];
    }
    return ['units' => $units, 'attempts' => $rows];
}

function englearn_valid_unit(string $unitId): bool
{
    return (bool) preg_match('/^[a-zA-Z0-9_-]{1,32}$/', $unitId);
}

$method = strtoupper($_SERVER['REQUEST_METHOD'] ?? '');
if ($method !== 'GET' && $method !== 'POST') {
    header('Allow: GET, POST');
    englearn_fail('Bu istek yöntemi desteklenmiyor.', 405);
}

try {
    $pdo = englearn_db();
    $user = englearn_require_user($pdo);
    $userId = (int) $user['id'];

    if ($method === 'GET') {
        $data = englearn_read_progress($pdo, $userId);
        englearn_json(['ok' => true, 'progress' => $data]);
    }

    englearn_require_csrf();
    $body = englearn_body();
    $replace = !empty($body['replace']);

    if ($replace) {
        $del = $pdo->prepare('DELETE FROM unit_progress WHERE user_id = ?');
        $del->execute([$userId]);
    }

    $units = $body['units'] ?? [];
    if (!is_array($units)) {
        englearn_fail('units alanı liste olmalı.');
    }
    if (count($units) > 50) {
        englearn_fail('Çok fazla ünite gönderildi.');
    }

    $upsert = $pdo->prepare(
        'INSERT INTO unit_progress (user_id, unit_id, learned_words_json, best_score, updated_at)
         VALUES (?, ?, ?, ?, UTC_TIMESTAMP())
         ON DUPLICATE KEY UPDATE
            learned_words_json = VALUES(learned_words_json),
            best_score = GREATEST(best_score, VALUES(best_score)),
            updated_at = UTC_TIMESTAMP()'
    );

    foreach ($units as $unit) {
        if (!is_array($unit)) {
            englearn_fail('Ünite kaydı geçersiz.');
        }
        $unitId = (string) ($unit['unit_id'] ?? '');
        if (!englearn_valid_unit($unitId)) {
            englearn_fail('Geçersiz ünite kimliği.');
        }
        $learned = $unit['learned_words'] ?? [];
        if (!is_array($learned)) {
            englearn_fail('learned_words alanı geçersiz.');
        }
        $json = json_encode($learned, JSON_UNESCAPED_UNICODE);
        if ($json === false || strlen($json) > 200000) {
            englearn_fail('İlerleme verisi kaydedilemedi.');
        }
        $best = (int) ($unit['best_score'] ?? 0);
        if ($best < 0) {
            $best = 0;
        }
        if ($best > 1000) {
            $best = 1000;
        }
        $upsert->execute([$userId, $unitId, $json, $best]);
    }

    if (isset($body['attempt']) && is_array($body['attempt'])) {
        $attempt = $body['attempt'];
        $unitId = (string) ($attempt['unit_id'] ?? '');
        if (!englearn_valid_unit($unitId)) {
            englearn_fail('Geçersiz deneme ünitesi.');
        }
        $score = (int) ($attempt['score'] ?? 0);
        $total = (int) ($attempt['total_questions'] ?? 0);
        if ($score < 0 || $total < 0 || $score > 1000 || $total > 1000) {
            englearn_fail('Deneme puanı geçersiz.');
        }
        $ins = $pdo->prepare(
            'INSERT INTO exercise_attempts (user_id, unit_id, score, total_questions) VALUES (?, ?, ?, ?)'
        );
        $ins->execute([$userId, $unitId, $score, $total]);
    }

    $data = englearn_read_progress($pdo, $userId);
    englearn_json(['ok' => true, 'progress' => $data]);
} catch (Throwable $e) {
    englearn_fail('İlerleme işlemi tamamlanamadı.', 500);
}
