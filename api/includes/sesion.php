<?php
require_once __DIR__ . '/../config/session_config.php';

if (session_status() === PHP_SESSION_NONE) {
    session_start();
}
