<?php
require __DIR__ . '/../config/db.php';

header('Content-Type: application/json; charset=utf-8');

function mapPeriodoContenedor($periodoHistorico) {
    $valor = mb_strtolower(trim((string) $periodoHistorico), 'UTF-8');
    $mapa = [
        'prehistoria' => 'cardContainer1',
        'antigua' => 'cardContainer2',
        'edad antigua' => 'cardContainer2',
        'medieval' => 'cardContainer3',
        'edad media' => 'cardContainer3',
        'edad medieval' => 'cardContainer3',
        'moderna' => 'cardContainer4',
        'edad moderna' => 'cardContainer4',
        'contemporanea' => 'cardContainer5',
        'contemporánea' => 'cardContainer5',
        'edad contemporanea' => 'cardContainer5',
        'edad contemporánea' => 'cardContainer5',
    ];

    return $mapa[$valor] ?? null;
}

function mapContenedorAPeriodos($contenedor) {
    $mapa = [
        'cardContainer1' => ['prehistoria'],
        'cardContainer2' => ['antigua', 'edad antigua'],
        'cardContainer3' => ['medieval', 'edad media', 'edad medieval'],
        'cardContainer4' => ['moderna', 'edad moderna'],
        'cardContainer5' => ['contemporanea', 'contemporánea', 'edad contemporanea', 'edad contemporánea'],
    ];

    return $mapa[$contenedor] ?? null;
}

function normalizarArticuloFila($fila, $periodo = null) {
    return [
        'slug' => $fila['slug'] ?? '',
        'periodo' => $periodo,
        'url' => $fila['url'] ?? '',
        'titulo' => $fila['titulo'] ?? '',
        'descripcion' => $fila['descripcion'] ?? '',
        'fondo' => $fila['fondo'] ?? '',
        'personaje' => $fila['personaje'] ?? '',
        'fecha' => $fila['fecha_exacta'] ?? '',
    ];
}

function obtenerDestacados(PDO $pdo) {
    $stmt = $pdo->query('
        SELECT
            slug,
            titulo,
            descripcion,
            url,
            fecha_exacta,
            fondo,
            personaje,
            destacado,
            orden_destacado
        FROM articulos
        WHERE destacado = 1
        ORDER BY (orden_destacado IS NULL), orden_destacado ASC, id ASC
    ');
    $filas = $stmt->fetchAll(PDO::FETCH_ASSOC);
    $destacados = [];

    foreach ($filas as $fila) {
        $titulo = trim((string) ($fila['titulo'] ?? ''));
        $url = trim((string) ($fila['url'] ?? ''));
        if ($titulo === '' || $url === '') {
            continue;
        }

        $destacados[] = [
            'slug' => $fila['slug'] ?? '',
            'url' => $fila['url'] ?? '',
            'titulo' => $fila['titulo'] ?? '',
            'descripcion' => $fila['descripcion'] ?? '',
            'fondo' => $fila['fondo'] ?? '',
            'personaje' => $fila['personaje'] ?? '',
            'fecha' => $fila['fecha_exacta'] ?? '',
        ];
    }

    return $destacados;
}

$periodo = isset($_GET['periodo']) ? trim((string) $_GET['periodo']) : '';

if ($periodo !== '') {
    $esTodos = ($periodo === 'cardContainerAll');
    $periodos = $esTodos ? null : mapContenedorAPeriodos($periodo);
    if (!$esTodos && $periodos === null) {
        http_response_code(400);
        echo json_encode(['error' => 'Periodo no válido'], JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE);
        exit;
    }

    $page = isset($_GET['page']) ? (int) $_GET['page'] : 1;
    $limit = isset($_GET['limit']) ? (int) $_GET['limit'] : 8;
    $q = isset($_GET['q']) ? trim((string) $_GET['q']) : '';

    if ($page < 1) $page = 1;
    if ($limit < 1) $limit = 8;
    if ($limit > 8) $limit = 8;

    $where = "TRIM(COALESCE(titulo, '')) <> '' AND TRIM(COALESCE(url, '')) <> ''";
    $params = [];

    if (!$esTodos) {
        $placeholders = implode(',', array_fill(0, count($periodos), '?'));
        $where .= " AND LOWER(TRIM(periodo_historico)) IN ($placeholders)";
        $params = array_values($periodos);
    }

    if ($q !== '') {
        $where .= " AND LOWER(titulo) LIKE ?";
        $params[] = '%' . mb_strtolower($q, 'UTF-8') . '%';
    }

    $stmtCount = $pdo->prepare("SELECT COUNT(*) FROM articulos WHERE $where");
    $stmtCount->execute($params);
    $total = (int) $stmtCount->fetchColumn();

    $totalPages = max(1, (int) ceil($total / $limit));
    if ($page > $totalPages) $page = $totalPages;
    $offset = ($page - 1) * $limit;

    $orden = $esTodos
        ? "CASE
            WHEN LOWER(TRIM(periodo_historico)) = 'prehistoria' THEN 1
            WHEN LOWER(TRIM(periodo_historico)) IN ('antigua','edad antigua') THEN 2
            WHEN LOWER(TRIM(periodo_historico)) IN ('medieval','edad media','edad medieval') THEN 3
            WHEN LOWER(TRIM(periodo_historico)) IN ('moderna','edad moderna') THEN 4
            WHEN LOWER(TRIM(periodo_historico)) IN ('contemporanea','contemporánea','edad contemporanea','edad contemporánea') THEN 5
            ELSE 99
          END ASC, id ASC"
        : "id ASC";

    $sql = "
        SELECT slug, titulo, descripcion, url, periodo_historico, fecha_exacta, fondo, personaje
        FROM articulos
        WHERE $where
        ORDER BY $orden
        LIMIT $limit OFFSET $offset
    ";
    $stmt = $pdo->prepare($sql);
    $stmt->execute($params);
    $filas = $stmt->fetchAll(PDO::FETCH_ASSOC);

    $items = [];
    foreach ($filas as $fila) {
        $periodoItem = $esTodos ? mapPeriodoContenedor($fila['periodo_historico'] ?? '') : $periodo;
        $items[] = normalizarArticuloFila($fila, $periodoItem);
    }

    echo json_encode([
        'periodo' => $periodo,
        'page' => $page,
        'limit' => $limit,
        'total' => $total,
        'totalPages' => $totalPages,
        'items' => $items,
    ], JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE);
    exit;
}

// Modo sin "periodo": devolver destacados (y opcionalmente catálogo completo solo si se pide).
$incluirCatalogo = isset($_GET['incluir_catalogo']) && $_GET['incluir_catalogo'] === '1';

$respuesta = [
    'destacados' => obtenerDestacados($pdo),
];

if ($incluirCatalogo) {
    $stmt = $pdo->query('
        SELECT
            slug,
            titulo,
            descripcion,
            url,
            periodo_historico,
            fecha_exacta,
            fondo,
            personaje
        FROM articulos
        ORDER BY id
    ');
    $filas = $stmt->fetchAll(PDO::FETCH_ASSOC);

    $articulos = [];
    foreach ($filas as $fila) {
        $periodoContenedor = mapPeriodoContenedor($fila['periodo_historico'] ?? '');
        $item = normalizarArticuloFila($fila, $periodoContenedor);
        $tieneContenido = trim($item['titulo']) !== '' && trim($item['url']) !== '';
        if ($tieneContenido && $periodoContenedor !== null) {
            $articulos[] = $item;
        }
    }
    $respuesta['articulos'] = $articulos;
}

echo json_encode($respuesta, JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE);
