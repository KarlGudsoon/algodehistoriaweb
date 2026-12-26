<?php

function rateLimitIp(): string
{
    $ip = $_SERVER['REMOTE_ADDR'] ?? 'unknown';
    $ip = trim((string) $ip);
    if ($ip === '' || strlen($ip) > 45) {
        $ip = 'unknown';
    }
    return $ip;
}

function rateLimitClave(string ...$partes): string
{
    $normalizadas = [];
    foreach ($partes as $parte) {
        $normalizadas[] = strtolower(trim((string) $parte));
    }
    return hash('sha256', implode('|', $normalizadas));
}

function rateLimitAsegurarTabla(PDO $pdo): void
{
    static $tablaLista = false;
    if ($tablaLista) {
        return;
    }
    // La tabla se crea mediante sql/rate_limits.sql. Esta comprobación evita
    // un fallo duro si la migración aún no se aplicó.
    $pdo->query('SELECT 1 FROM rate_limits LIMIT 1');
    $tablaLista = true;
}

function rateLimitResponder(DateTimeImmutable $bloqueadoHasta): void
{
    $segundos = max(1, $bloqueadoHasta->getTimestamp() - time());
    http_response_code(429);
    header('Content-Type: application/json; charset=utf-8');
    header('Retry-After: ' . (string) $segundos);
    die(json_encode(['error' => 'Demasiados intentos. Inténtalo más tarde.']));
}

function rateLimitVerificar(PDO $pdo, string $accion, string $clave, int $maxIntentos, int $ventanaSegundos, int $bloqueoSegundos): void
{
    rateLimitAsegurarTabla($pdo);

    $stmt = $pdo->prepare('SELECT intentos, ventana_inicio, bloqueado_hasta FROM rate_limits WHERE accion = ? AND clave = ? LIMIT 1');
    $stmt->execute([$accion, $clave]);
    $fila = $stmt->fetch();

    if (!$fila) {
        return;
    }

    $ahora = new DateTimeImmutable('now');

    if (!empty($fila['bloqueado_hasta'])) {
        $bloqueadoHasta = new DateTimeImmutable($fila['bloqueado_hasta']);
        if ($bloqueadoHasta > $ahora) {
            rateLimitResponder($bloqueadoHasta);
        }
    }

    $ventanaInicio = new DateTimeImmutable($fila['ventana_inicio']);
    $segundosTranscurridos = $ahora->getTimestamp() - $ventanaInicio->getTimestamp();
    if ($segundosTranscurridos > $ventanaSegundos) {
        return;
    }

    if ((int) $fila['intentos'] >= $maxIntentos) {
        $nuevoBloqueo = $ahora->modify('+' . $bloqueoSegundos . ' seconds');
        $upd = $pdo->prepare('UPDATE rate_limits SET bloqueado_hasta = ?, actualizado_en = NOW() WHERE accion = ? AND clave = ?');
        $upd->execute([$nuevoBloqueo->format('Y-m-d H:i:s'), $accion, $clave]);
        rateLimitResponder($nuevoBloqueo);
    }
}

function rateLimitRegistrarFallo(PDO $pdo, string $accion, string $clave, int $maxIntentos, int $ventanaSegundos, int $bloqueoSegundos): void
{
    rateLimitAsegurarTabla($pdo);

    $ahora = new DateTimeImmutable('now');
    $ahoraSql = $ahora->format('Y-m-d H:i:s');

    $pdo->beginTransaction();
    try {
        $stmt = $pdo->prepare('SELECT id, intentos, ventana_inicio, bloqueado_hasta FROM rate_limits WHERE accion = ? AND clave = ? LIMIT 1 FOR UPDATE');
        $stmt->execute([$accion, $clave]);
        $fila = $stmt->fetch();

        if (!$fila) {
            $ins = $pdo->prepare('INSERT INTO rate_limits (clave, accion, intentos, ventana_inicio, bloqueado_hasta) VALUES (?, ?, 1, ?, NULL)');
            $ins->execute([$clave, $accion, $ahoraSql]);
            $pdo->commit();
            return;
        }

        $ventanaInicio = new DateTimeImmutable($fila['ventana_inicio']);
        $bloqueadoHasta = !empty($fila['bloqueado_hasta']) ? new DateTimeImmutable($fila['bloqueado_hasta']) : null;
        $ventanaVencida = ($ahora->getTimestamp() - $ventanaInicio->getTimestamp()) > $ventanaSegundos;
        $bloqueoVencido = $bloqueadoHasta !== null && $bloqueadoHasta <= $ahora;

        if ($ventanaVencida || $bloqueoVencido) {
            $upd = $pdo->prepare('UPDATE rate_limits SET intentos = 1, ventana_inicio = ?, bloqueado_hasta = NULL, actualizado_en = NOW() WHERE id = ?');
            $upd->execute([$ahoraSql, $fila['id']]);
            $pdo->commit();
            return;
        }

        $nuevosIntentos = ((int) $fila['intentos']) + 1;
        $nuevoBloqueo = null;
        if ($nuevosIntentos >= $maxIntentos) {
            $nuevoBloqueo = $ahora->modify('+' . $bloqueoSegundos . ' seconds')->format('Y-m-d H:i:s');
        }

        $upd = $pdo->prepare('UPDATE rate_limits SET intentos = ?, bloqueado_hasta = ?, actualizado_en = NOW() WHERE id = ?');
        $upd->execute([$nuevosIntentos, $nuevoBloqueo, $fila['id']]);
        $pdo->commit();

        if ($nuevoBloqueo !== null) {
            rateLimitResponder(new DateTimeImmutable($nuevoBloqueo));
        }
    } catch (Throwable $e) {
        if ($pdo->inTransaction()) {
            $pdo->rollBack();
        }
        throw $e;
    }
}

function rateLimitLimpiar(PDO $pdo, string $accion, string $clave): void
{
    rateLimitAsegurarTabla($pdo);
    $stmt = $pdo->prepare('DELETE FROM rate_limits WHERE accion = ? AND clave = ?');
    $stmt->execute([$accion, $clave]);
}
