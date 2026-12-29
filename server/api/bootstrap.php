<?php
declare(strict_types=1);

header('Content-Type: application/json; charset=utf-8');
header('X-Content-Type-Options: nosniff');
header('Cache-Control: no-store');
header('Referrer-Policy: no-referrer');

ini_set('display_errors', '0');
ini_set('log_errors', '0');

// bootstrap.php yalnızca diğer API dosyaları tarafından dahil edilir.
if (isset($_SERVER['SCRIPT_FILENAME']) && realpath((string) $_SERVER['SCRIPT_FILENAME']) === realpath(__FILE__)) {
    http_response_code(403);
    echo json_encode(['ok' => false, 'error' => 'Erişim reddedildi.']);
    exit;
}

$config = dirname(__DIR__, 3) . '/englearn-config/db.php';
if (!is_file($config)) {
    http_response_code(500);
    echo json_encode(['ok' => false, 'error' => 'Sunucu yapılandırması eksik.']);
    exit;
}
require_once $config;

const ENGLEARN_COOKIE = 'englearn_session';
const ENGLEARN_CSRF_COOKIE = 'englearn_csrf';
const ENGLEARN_COOKIE_PATH = '/6dil/';
const ENGLEARN_SESSION_DAYS = 30;
const ENGLEARN_ALLOWED_ORIGIN = 'https://gurcanhoca.com';
const ENGLEARN_LOGIN_WINDOW_MINUTES = 15;
const ENGLEARN_LOGIN_MAX_PAIR = 5;
const ENGLEARN_LOGIN_MAX_IP = 15;

function englearn_json(array $payload, int $status = 200): void
{
    http_response_code($status);
    echo json_encode($payload, JSON_UNESCAPED_UNICODE);
    exit;
}

function englearn_fail(string $message, int $status = 400): void
{
    englearn_json(['ok' => false, 'error' => $message], $status);
}

function englearn_method(string $method): void
{
    if (strtoupper($_SERVER['REQUEST_METHOD'] ?? '') !== $method) {
        header('Allow: ' . $method);
        englearn_fail('Bu istek yöntemi desteklenmiyor.', 405);
    }
}

function englearn_body(): array
{
    $raw = file_get_contents('php://input');
    if ($raw === false || trim($raw) === '') {
        return $_POST;
    }
    $data = json_decode($raw, true);
    if (!is_array($data)) {
        englearn_fail('Geçersiz JSON gövdesi.', 400);
    }
    return $data;
}

/**
 * Origin (yoksa Referer) başlığı varsa https://gurcanhoca.com ile eşleşmeli.
 */
function englearn_same_origin(): void
{
    $origin = trim((string) ($_SERVER['HTTP_ORIGIN'] ?? ''));
    if ($origin !== '') {
        if (strtolower(rtrim($origin, '/')) !== ENGLEARN_ALLOWED_ORIGIN) {
            englearn_fail('İstek kaynağı kabul edilmedi.', 403);
        }
        return;
    }
    $referer = trim((string) ($_SERVER['HTTP_REFERER'] ?? ''));
    if ($referer !== '') {
        $scheme = strtolower((string) parse_url($referer, PHP_URL_SCHEME));
        $host = strtolower((string) parse_url($referer, PHP_URL_HOST));
        $port = parse_url($referer, PHP_URL_PORT);
        $refOrigin = $scheme . '://' . $host . ($port ? ':' . $port : '');
        if ($refOrigin !== ENGLEARN_ALLOWED_ORIGIN) {
            englearn_fail('İstek kaynağı kabul edilmedi.', 403);
        }
    }
}

function englearn_csrf_cookie(string $token, int $expires): void
{
    setcookie(ENGLEARN_CSRF_COOKIE, $token, [
        'expires' => $expires,
        'path' => ENGLEARN_COOKIE_PATH,
        'secure' => true,
        'httponly' => true,
        'samesite' => 'Lax',
    ]);
}

function englearn_csrf_token(): string
{
    $existing = $_COOKIE[ENGLEARN_CSRF_COOKIE] ?? '';
    if (is_string($existing) && preg_match('/^[a-f0-9]{64}$/', $existing)) {
        return $existing;
    }
    return bin2hex(random_bytes(32));
}

/**
 * Durum değiştiren isteklerde CSRF koruması: kaynak kontrolü + çift gönderim
 * (X-CSRF-Token başlığı, englearn_csrf çereziyle hash_equals ile karşılaştırılır).
 */
function englearn_require_csrf(): void
{
    englearn_same_origin();
    $cookie = $_COOKIE[ENGLEARN_CSRF_COOKIE] ?? '';
    $header = $_SERVER['HTTP_X_CSRF_TOKEN'] ?? '';
    if (
        !is_string($cookie) || !is_string($header)
        || !preg_match('/^[a-f0-9]{64}$/', $cookie)
        || !preg_match('/^[a-f0-9]{64}$/', $header)
        || !hash_equals($cookie, $header)
    ) {
        englearn_fail('Güvenlik doğrulaması başarısız. Sayfayı yenileyip tekrar deneyin.', 403);
    }
}

function englearn_set_cookie(string $token, int $expires): void
{
    setcookie(ENGLEARN_COOKIE, $token, [
        'expires' => $expires,
        'path' => ENGLEARN_COOKIE_PATH,
        'secure' => true,
        'httponly' => true,
        'samesite' => 'Lax',
    ]);
}

function englearn_clear_cookie(): void
{
    setcookie(ENGLEARN_COOKIE, '', [
        'expires' => time() - 3600,
        'path' => ENGLEARN_COOKIE_PATH,
        'secure' => true,
        'httponly' => true,
        'samesite' => 'Lax',
    ]);
}

function englearn_issue_session(PDO $pdo, int $userId): void
{
    $token = bin2hex(random_bytes(32));
    $hash = hash('sha256', $token);
    $expires = time() + (ENGLEARN_SESSION_DAYS * 86400);
    $stmt = $pdo->prepare('INSERT INTO sessions (user_id, token_hash, expires_at) VALUES (?, ?, ?)');
    $stmt->execute([$userId, $hash, gmdate('Y-m-d H:i:s', $expires)]);
    englearn_set_cookie($token, $expires);
}

function englearn_current_user(PDO $pdo): ?array
{
    $token = $_COOKIE[ENGLEARN_COOKIE] ?? '';
    if (!is_string($token) || !preg_match('/^[a-f0-9]{64}$/', $token)) {
        return null;
    }
    $hash = hash('sha256', $token);
    $stmt = $pdo->prepare(
        'SELECT u.id, u.email, u.display_name, u.created_at
         FROM sessions s
         INNER JOIN users u ON u.id = s.user_id
         WHERE s.token_hash = ? AND s.expires_at > UTC_TIMESTAMP()
         LIMIT 1'
    );
    $stmt->execute([$hash]);
    $user = $stmt->fetch();
    return $user ?: null;
}

function englearn_require_user(PDO $pdo): array
{
    $user = englearn_current_user($pdo);
    if ($user === null) {
        englearn_fail('Oturum gerekli.', 401);
    }
    return $user;
}

function englearn_public_user(array $user): array
{
    return [
        'id' => (int) $user['id'],
        'email' => $user['email'],
        'display_name' => $user['display_name'],
        'created_at' => $user['created_at'],
    ];
}

/**
 * Şifre politikası: en az 8 karakter, en az bir harf ve en az bir rakam.
 */
function englearn_password_error(string $password): ?string
{
    $length = mb_strlen($password, 'UTF-8');
    if ($length < 8) {
        return 'Şifre en az 8 karakter olmalı.';
    }
    if ($length > 200 || strlen($password) > 400) {
        return 'Şifre en fazla 200 karakter olabilir.';
    }
    if (!preg_match('/\p{L}/u', $password) || !preg_match('/\p{N}/u', $password)) {
        return 'Şifre en az bir harf ve bir rakam içermeli.';
    }
    return null;
}

function englearn_client_ip(): string
{
    $ip = (string) ($_SERVER['REMOTE_ADDR'] ?? '');
    return $ip !== '' ? $ip : 'unknown';
}

function englearn_login_hashes(string $email): array
{
    return [
        hash('sha256', englearn_client_ip()),
        hash('sha256', strtolower(trim($email))),
    ];
}

/**
 * 15 dakika içinde aynı IP+e-posta için 5, aynı IP için 15 başarısız denemeden
 * sonra true döner.
 */
function englearn_login_blocked(PDO $pdo, string $email): bool
{
    [$ipHash, $emailHash] = englearn_login_hashes($email);
    // Aynı e-posta için IP'den bağımsız sayım: site bir vekil/çıkış ağı arkasındaysa
    // REMOTE_ADDR istekten isteğe değişebilir; bu durumda IP+e-posta sayımı tek başına yetmez.
    $byEmail = $pdo->prepare(
        'SELECT COUNT(*) FROM login_attempts
         WHERE email_hash = ?
           AND attempted_at > (UTC_TIMESTAMP() - INTERVAL ' . ENGLEARN_LOGIN_WINDOW_MINUTES . ' MINUTE)'
    );
    $byEmail->execute([$emailHash]);
    if ((int) $byEmail->fetchColumn() >= ENGLEARN_LOGIN_MAX_PAIR) {
        return true;
    }
    $pair = $pdo->prepare(
        'SELECT COUNT(*) FROM login_attempts
         WHERE ip_hash = ? AND email_hash = ?
           AND attempted_at > (UTC_TIMESTAMP() - INTERVAL ' . ENGLEARN_LOGIN_WINDOW_MINUTES . ' MINUTE)'
    );
    $pair->execute([$ipHash, $emailHash]);
    if ((int) $pair->fetchColumn() >= ENGLEARN_LOGIN_MAX_PAIR) {
        return true;
    }
    $byIp = $pdo->prepare(
        'SELECT COUNT(*) FROM login_attempts
         WHERE ip_hash = ?
           AND attempted_at > (UTC_TIMESTAMP() - INTERVAL ' . ENGLEARN_LOGIN_WINDOW_MINUTES . ' MINUTE)'
    );
    $byIp->execute([$ipHash]);
    return (int) $byIp->fetchColumn() >= ENGLEARN_LOGIN_MAX_IP;
}

function englearn_login_record_failure(PDO $pdo, string $email): void
{
    [$ipHash, $emailHash] = englearn_login_hashes($email);
    $stmt = $pdo->prepare('INSERT INTO login_attempts (ip_hash, email_hash, attempted_at) VALUES (?, ?, UTC_TIMESTAMP())');
    $stmt->execute([$ipHash, $emailHash]);
    // Eski kayıtları ara sıra temizle
    if (random_int(1, 20) === 1) {
        $pdo->exec('DELETE FROM login_attempts WHERE attempted_at < (UTC_TIMESTAMP() - INTERVAL 1 DAY)');
    }
}

function englearn_login_clear(PDO $pdo, string $email): void
{
    [$ipHash, $emailHash] = englearn_login_hashes($email);
    $stmt = $pdo->prepare('DELETE FROM login_attempts WHERE email_hash = ? OR (ip_hash = ? AND email_hash = ?)');
    $stmt->execute([$emailHash, $ipHash, $emailHash]);
}

set_exception_handler(static function (Throwable $e): void {
    englearn_fail('Beklenmeyen bir sunucu hatası oluştu.', 500);
});
