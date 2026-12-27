<?php
require __DIR__ . '/../includes/sesion.php';
require __DIR__ . '/../config/db.php';
require __DIR__ . '/../config/csrf.php';
require __DIR__ . '/../includes/rate_limit.php';

header('Content-Type: application/json; charset=utf-8');

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    http_response_code(405);
    die(json_encode(['error' => 'Método no permitido']));
}

$data = json_decode(file_get_contents('php://input'), true);

$email = trim((string) ($data['email'] ?? ''));
$password = (string) ($data['password'] ?? '');

$ip = rateLimitIp();
$claveIp = rateLimitClave('login', 'ip', $ip);
rateLimitVerificar($pdo, 'login', $claveIp, 10, 600, 900);

$claveEmail = null;
if ($email !== '') {
    $claveEmail = rateLimitClave('login', 'email', strtolower($email));
    rateLimitVerificar($pdo, 'login_email', $claveEmail, 5, 900, 900);
}

if ($email === '' || $password === '') {
    http_response_code(400);
    die(json_encode(['error' => 'Correo y contraseña son obligatorios']));
}

if (strlen($password) > 72) {
    http_response_code(400);
    die(json_encode(['error' => 'La contraseña no puede superar 72 caracteres']));
}

$stmt = $pdo->prepare('SELECT * FROM usuarios WHERE email = ?');
$stmt->execute([$email]);
$user = $stmt->fetch();

if (!$user || !password_verify($password, $user['password_hash'])) {
    rateLimitRegistrarFallo($pdo, 'login', $claveIp, 10, 600, 900);
    if ($claveEmail !== null) {
        rateLimitRegistrarFallo($pdo, 'login_email', $claveEmail, 5, 900, 900);
    }
    http_response_code(401);
    die(json_encode(['error' => 'Correo o contraseña incorrectos']));
}

session_regenerate_id(true);

$_SESSION['user_id'] = $user['id'];
$_SESSION['email'] = $user['email'];
$_SESSION['name'] = $user['name'];
$_SESSION['created_at'] = $user['created_at'];

rateLimitLimpiar($pdo, 'login', $claveIp);
if ($claveEmail !== null) {
    rateLimitLimpiar($pdo, 'login_email', $claveEmail);
}

$csrfToken = generarCSRFToken();

echo json_encode([
    'message' => 'Sesión iniciada correctamente',
    'csrf_token' => $csrfToken,
    'user' => [
        'id' => $user['id'],
        'email' => $user['email'],
        'name' => $user['name'],
        'created_at' => $user['created_at'],
    ]
]);
