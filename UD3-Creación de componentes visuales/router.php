<?php
/**
 * Enrutador para el servidor integrado de PHP:  php -S localhost:8000 router.php
 * Replica lo que hacen los .htaccess en Apache: no sirve datos ni código interno.
 */
$path = rawurldecode(parse_url($_SERVER['REQUEST_URI'] ?? '/', PHP_URL_PATH) ?: '/');
if (preg_match('#(^|/)(data|lib|tests|node_modules)(/|$)|(^|/)\.|/components/(test|package(-lock)?\.json)#', $path)) {
    http_response_code(404);
    header('Content-Type: text/plain; charset=utf-8');
    echo 'No encontrado';
    return true;
}
return false;
