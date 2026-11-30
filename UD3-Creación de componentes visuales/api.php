<?php
declare(strict_types=1);

require_once __DIR__ . '/lib/DuckApi.php';
require_once __DIR__ . '/lib/config.php';

$api = new DuckApi(new DuckRepository(duck_store_path()));
[$status, $payload] = $api->handle(
    $_SERVER['REQUEST_METHOD'] ?? 'GET',
    $_GET,
    (string) file_get_contents('php://input'),
    $_SERVER['CONTENT_TYPE'] ?? '',
);

http_response_code($status);
header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: no-store');
header('X-Content-Type-Options: nosniff');
echo json_encode($payload, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
