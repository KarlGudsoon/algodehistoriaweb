<?php
require __DIR__ . '/../includes/sesion.php';
require __DIR__ . '/../config/db.php';
require __DIR__ . '/../config/csrf.php';
require __DIR__ . '/../middlewares/auth_check.php';
require __DIR__ . '/../includes/rate_limit.php';

header('Content-Type: application/json; charset=utf-8');

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    http_response_code(405);
    die(json_encode(['error' => 'Método no permitido']));
}

validarCSRFToken();

$data = json_decode(file_get_contents('php://input'), true);
$password = (string) ($data['password'] ?? '');
$confirmacion = trim((string) ($data['confirmacion'] ?? ''));

$userId = (int) $_SESSION['user_id'];
$clave = rateLimitClave('eliminar_cuenta', 'usuario', (string) $userId);
rateLimitVerificar($pdo, 'eliminar_cuenta', $clave, 5, 900, 900);

if ($password === '') {
    http_response_code(400);
    die(json_encode(['error' => 'La contraseña es obligatoria']));
}

if (strlen($password) > 72) {
    http_response_code(400);
    die(json_encode(['error' => 'La contraseña no puede superar 72 caracteres']));
}

if (strtoupper($confirmacion) !== 'ELIMINAR') {
    http_response_code(400);
    die(json_encode(['error' => 'Confirmación inválida. Escribe ELIMINAR para continuar.']));
}

$stmt = $pdo->prepare('SELECT password_hash FROM usuarios WHERE id = ?');
$stmt->execute([$userId]);
$usuario = $stmt->fetch();

if (!$usuario || !password_verify($password, $usuario['password_hash'])) {
    rateLimitRegistrarFallo($pdo, 'eliminar_cuenta', $clave, 5, 900, 900);
    http_response_code(403);
    die(json_encode(['error' => 'La contraseña no es correcta']));
}

rateLimitLimpiar($pdo, 'eliminar_cuenta', $clave);

try {
    $pdo->beginTransaction();

    $stmt = $pdo->prepare('DELETE FROM xp_historial WHERE user_id = ?');
    $stmt->execute([$userId]);

    $stmt = $pdo->prepare('DELETE FROM articulo_completado WHERE user_id = ?');
    $stmt->execute([$userId]);

    $stmt = $pdo->prepare('DELETE FROM usuario_cartas WHERE user_id = ?');
    $stmt->execute([$userId]);

    $stmt = $pdo->prepare('DELETE FROM usuario_paises WHERE user_id = ?');
    $stmt->execute([$userId]);

    $stmt = $pdo->prepare('DELETE FROM usuario_experiencia WHERE user_id = ?');
    $stmt->execute([$userId]);

    $stmt = $pdo->prepare('DELETE FROM usuarios WHERE id = ?');
    $stmt->execute([$userId]);

    $pdo->commit();
} catch (Throwable $e) {
    if ($pdo->inTransaction()) {
        $pdo->rollBack();
    }
    http_response_code(500);
    die(json_encode(['error' => 'No se pudo eliminar la cuenta']));
}

$_SESSION = [];

if (ini_get('session.use_cookies')) {
    $params = session_get_cookie_params();
    setcookie(session_name(), '', [
        'expires' => time() - 42000,
        'path' => $params['path'] ?? '/',
        'domain' => $params['domain'] ?? '',
        'secure' => (bool) ($params['secure'] ?? false),
        'httponly' => (bool) ($params['httponly'] ?? true),
        'samesite' => $params['samesite'] ?? 'Lax',
    ]);
}

session_destroy();

echo json_encode(['ok' => true, 'message' => 'Cuenta eliminada correctamente']);
