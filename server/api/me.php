<?php
declare(strict_types=1);
require __DIR__ . '/bootstrap.php';

englearn_method('GET');

try {
    $pdo = englearn_db();
    $user = englearn_current_user($pdo);
    englearn_json(['ok' => true, 'user' => $user ? englearn_public_user($user) : null]);
} catch (Throwable $e) {
    englearn_fail('Oturum bilgisi alınamadı.', 500);
}
