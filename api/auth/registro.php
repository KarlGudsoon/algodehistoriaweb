<?php
require __DIR__ . '/../includes/sesion.php';
require __DIR__ . '/../config/db.php';
require __DIR__ . '/../config/csrf.php';
require __DIR__ . '/../includes/rate_limit.php';

header('Content-Type: application/json; charset=utf-8');

// Solo aceptar peticiones POST
if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    http_response_code(405);
    die(json_encode(['error' => 'Método no permitido']));
}

$ip = rateLimitIp();
$claveIp = rateLimitClave('registro', 'ip', $ip);
rateLimitVerificar($pdo, 'registro', $claveIp, 5, 3600, 3600);

// Leer los datos enviados en formato JSON
$data = json_decode(file_get_contents('php://input'), true);

$email = trim((string) ($data['email'] ?? ''));
$password = (string) ($data['password'] ?? '');
$name = trim((string) ($data['name'] ?? ''));

// Validaciones básicas
if (!filter_var($email, FILTER_VALIDATE_EMAIL)) {
    rateLimitRegistrarFallo($pdo, 'registro', $claveIp, 5, 3600, 3600);
    http_response_code(400);
    die(json_encode(['error' => 'El correo electrónico no es válido']));
}

if (strlen($password) < 8) {
    rateLimitRegistrarFallo($pdo, 'registro', $claveIp, 5, 3600, 3600);
    http_response_code(400);
    die(json_encode(['error' => 'La contraseña debe tener al menos 8 caracteres']));
}

if (strlen($password) > 72) {
    rateLimitRegistrarFallo($pdo, 'registro', $claveIp, 5, 3600, 3600);
    http_response_code(400);
    die(json_encode(['error' => 'La contraseña no puede superar 72 caracteres']));
}

if ($name === '') {
    rateLimitRegistrarFallo($pdo, 'registro', $claveIp, 5, 3600, 3600);
    http_response_code(400);
    die(json_encode(['error' => 'El nombre es obligatorio']));
}

if (mb_strlen($name) > 255) {
    rateLimitRegistrarFallo($pdo, 'registro', $claveIp, 5, 3600, 3600);
    http_response_code(400);
    die(json_encode(['error' => 'El nombre es demasiado largo']));
}

// Verificar si el correo ya existe
$stmt = $pdo->prepare('SELECT id FROM usuarios WHERE email = ?');
$stmt->execute([$email]);

if ($stmt->fetch()) {
    rateLimitRegistrarFallo($pdo, 'registro', $claveIp, 5, 3600, 3600);
    http_response_code(409);
    die(json_encode(['error' => 'Este correo ya está registrado']));
}

// Crear el hash seguro de la contraseña
$passwordHash = password_hash($password, PASSWORD_BCRYPT, ['cost' => 12]);

// Insertar el nuevo usuario
$stmt = $pdo->prepare('INSERT INTO usuarios (email, password_hash, name) VALUES (?, ?, ?)');
$stmt->execute([$email, $passwordHash, $name]);
$userId = $pdo->lastInsertId();

$stmt = $pdo->prepare('SELECT created_at FROM usuarios WHERE id = ?');
$stmt->execute([$userId]);
$createdAt = $stmt->fetchColumn();

// Iniciar sesión automáticamente después de registrarse
session_regenerate_id(true); // previene ataques de fijación de sesión

$_SESSION['user_id'] = $userId;
$_SESSION['email'] = $email;
$_SESSION['name'] = $name;
$_SESSION['created_at'] = $createdAt;

rateLimitLimpiar($pdo, 'registro', $claveIp);

$csrfToken = generarCSRFToken();

http_response_code(201);
echo json_encode([
    'message' => 'Cuenta creada exitosamente',
    'csrf_token' => $csrfToken,
    'user' => [
        'id' => (int) $userId,
        'email' => $email,
        'name' => $name,
        'created_at' => $createdAt,
    ]
]);
