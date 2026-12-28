<?php
declare(strict_types=1);
require __DIR__ . '/bootstrap.php';

englearn_method('POST');
englearn_require_csrf();
$body = englearn_body();

$email = strtolower(trim((string) ($body['email'] ?? '')));
$password = (string) ($body['password'] ?? '');
$display = trim((string) ($body['display_name'] ?? ''));

if ($email === '' || !filter_var($email, FILTER_VALIDATE_EMAIL) || strlen($email) > 190) {
    englearn_fail('Geçerli bir e-posta adresi girin.');
}
$passwordError = englearn_password_error($password);
if ($passwordError !== null) {
    englearn_fail($passwordError);
}
if ($display === '' || mb_strlen($display) > 80) {
    englearn_fail('Görünen ad 1 ile 80 karakter arasında olmalı.');
}

try {
    $pdo = englearn_db();
    $check = $pdo->prepare('SELECT id FROM users WHERE email = ? LIMIT 1');
    $check->execute([$email]);
    if ($check->fetch()) {
        englearn_fail('Bu e-posta ile kayıt zaten var.', 409);
    }
    $hash = password_hash($password, PASSWORD_DEFAULT);
    $insert = $pdo->prepare('INSERT INTO users (email, password_hash, display_name) VALUES (?, ?, ?)');
    $insert->execute([$email, $hash, $display]);
    $id = (int) $pdo->lastInsertId();
    englearn_issue_session($pdo, $id);
    $stmt = $pdo->prepare('SELECT id, email, display_name, created_at FROM users WHERE id = ?');
    $stmt->execute([$id]);
    $user = $stmt->fetch();
    englearn_json(['ok' => true, 'user' => englearn_public_user($user)], 201);
} catch (PDOException $e) {
    if ((int) ($e->errorInfo[1] ?? 0) === 1062) {
        englearn_fail('Bu e-posta ile kayıt zaten var.', 409);
    }
    englearn_fail('Kayıt tamamlanamadı.', 500);
}
