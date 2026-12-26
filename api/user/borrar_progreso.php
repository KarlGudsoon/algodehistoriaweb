<?php
require __DIR__ . '/../config/db.php';
require __DIR__ . '/../config/csrf.php';
require __DIR__ . '/../middlewares/auth_check.php';

header('Content-Type: application/json; charset=utf-8');

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    http_response_code(405);
    die(json_encode(['error' => 'Método no permitido']));
}

validarCSRFToken();

$data = json_decode(file_get_contents('php://input'), true);
$confirmacion = trim($data['confirmacion'] ?? '');

if (strtoupper($confirmacion) !== 'BORRAR') {
    http_response_code(400);
    die(json_encode(['error' => 'Confirmación inválida. Escribe BORRAR para continuar.']));
}

$userId = (int) $_SESSION['user_id'];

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

    $pdo->commit();
} catch (Throwable $e) {
    if ($pdo->inTransaction()) {
        $pdo->rollBack();
    }
    http_response_code(500);
    die(json_encode(['error' => 'No se pudo borrar el progreso']));
}

echo json_encode(['ok' => true, 'message' => 'Progreso borrado correctamente']);
