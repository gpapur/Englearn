<?php
declare(strict_types=1);
require __DIR__ . '/bootstrap.php';

englearn_method('GET');
englearn_same_origin();

$token = englearn_csrf_token();
englearn_csrf_cookie($token, time() + 12 * 3600);
englearn_json(['ok' => true, 'csrf_token' => $token]);
