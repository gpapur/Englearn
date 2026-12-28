<?php
declare(strict_types=1);
require __DIR__ . '/bootstrap.php';

englearn_method('POST');
englearn_require_csrf();

try {
    $pdo = englearn_db();
    $token = $_COOKIE[ENGLEARN_COOKIE] ?? '';
    if (is_string($token) && preg_match('/^[a-f0-9]{64}$/', $token)) {
        $stmt = $pdo->prepare('DELETE FROM sessions WHERE token_hash = ?');
        $stmt->execute([hash('sha256', $token)]);
    }
    englearn_clear_cookie();
    englearn_json(['ok' => true]);
} catch (Throwable $e) {
    englearn_clear_cookie();
    englearn_fail('Çıkış tamamlanamadı.', 500);
}
