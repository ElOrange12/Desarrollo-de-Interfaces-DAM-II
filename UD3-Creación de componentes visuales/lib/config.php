<?php
declare(strict_types=1);

/**
 * Ruta del archivo de la colección. Por defecto data/ducks.json; se puede cambiar
 * con la variable de entorno ODF_DATA_FILE (útil para pruebas o despliegues).
 */
function duck_store_path(): string
{
    $custom = getenv('ODF_DATA_FILE');
    return is_string($custom) && $custom !== '' ? $custom : dirname(__DIR__) . '/data/ducks.json';
}
