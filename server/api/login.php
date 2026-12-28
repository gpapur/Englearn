<?php
declare(strict_types=1);
require __DIR__ . '/bootstrap.php';

englearn_method('POST');
englearn_require_csrf();
$body = englearn_body();

$email = strtolower(trim((string) ($body['email'] ?? '')));
$password = (string) ($body['password'] ?? '');

if ($email === '' || $password === '') {
    englearn_fail('E-posta ve şifre gerekli.');
}
if (strlen($email) > 190 || strlen($password) > 400) {
    englearn_fail('E-posta veya şifre hatalı.', 401);
}

try {
    $pdo = englearn_db();
    if (englearn_login_blocked($pdo, $email)) {
        header('Retry-After: ' . (ENGLEARN_LOGIN_WINDOW_MINUTES * 60));
        englearn_fail('Çok fazla başarısız giriş denemesi yapıldı. Lütfen 15 dakika sonra tekrar deneyin.', 429);
    }
    $stmt = $pdo->prepare('SELECT id, email, display_name, created_at, password_hash FROM users WHERE email = ? LIMIT 1');
    $stmt->execute([$email]);
    $user = $stmt->fetch();
    if (!$user || !password_verify($password, $user['password_hash'])) {
        englearn_login_record_failure($pdo, $email);
        englearn_fail('E-posta veya şifre hatalı.', 401);
    }
    englearn_login_clear($pdo, $email);
    englearn_issue_session($pdo, (int) $user['id']);
    unset($user['password_hash']);
    englearn_json(['ok' => true, 'user' => englearn_public_user($user)]);
} catch (Throwable $e) {
    englearn_fail('Giriş tamamlanamadı.', 500);
}
