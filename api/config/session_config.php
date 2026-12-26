<?php
$esHttps = (!empty($_SERVER['HTTPS']) && $_SERVER['HTTPS'] !== 'off')
    || (($_SERVER['SERVER_PORT'] ?? null) == 443);

session_set_cookie_params([
    'lifetime' => 86400,       // duración: 1 día
    'path' => '/',             // válida en todo el dominio
    'domain' => '',            // vacío significa el dominio actual
    'secure' => $esHttps,      // solo por HTTPS cuando hay HTTPS
    'httponly' => true,        // JavaScript no puede leer esta cookie
    'samesite' => 'Lax',       // protección básica contra CSRF
]);