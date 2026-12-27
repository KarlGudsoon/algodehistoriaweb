<?php
require __DIR__ . '/../includes/sesion.php';
require __DIR__ . '/../config/db.php';
require __DIR__ . '/../config/csrf.php';

header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: no-store');

if (!isset($_SESSION['user_id'])) {
    http_response_code(401);
    die(json_encode(['error' => 'No hay sesión activa']));
}

$stmt = $pdo->prepare('SELECT id, email, name, created_at FROM usuarios WHERE id = ?');
$stmt->execute([$_SESSION['user_id']]);
$user = $stmt->fetch();

if (!$user) {
    http_response_code(401);
    die(json_encode(['error' => 'No hay sesión activa']));
}

$_SESSION['email'] = $user['email'];
$_SESSION['name'] = $user['name'];
$_SESSION['created_at'] = $user['created_at'];

$csrfToken = generarCSRFToken();

echo json_encode([
    'csrf_token' => $csrfToken,
    'user' => [
        'id' => (int) $user['id'],
        'email' => $user['email'],
        'name' => $user['name'],
        'created_at' => $user['created_at'],
    ]
]);
