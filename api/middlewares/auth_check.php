<?php
require_once __DIR__ . '/../includes/sesion.php';

if (!isset($_SESSION['user_id'])) {
    http_response_code(401);
    header('Content-Type: application/json; charset=utf-8');
    die(json_encode(['error' => 'No autenticado']));
}
