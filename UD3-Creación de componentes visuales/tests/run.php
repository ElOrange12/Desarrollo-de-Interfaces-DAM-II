<?php
declare(strict_types=1);

/**
 * Pruebas del backend sin dependencias externas:  php tests/run.php
 * (No hay Composer/PHPUnit en el entorno; este runner da el mismo tipo de resultado.)
 */
require_once __DIR__ . '/../lib/DuckApi.php';

$results = ['pass' => 0, 'fail' => 0];
$current = '';

function test(string $name, callable $fn): void
{
    global $results;
    try {
        $fn();
        $results['pass']++;
        echo "  ✔ $name\n";
    } catch (Throwable $error) {
        $results['fail']++;
        echo "  ✘ $name\n    → {$error->getMessage()} (" . basename($error->getFile()) . ":{$error->getLine()})\n";
    }
}

function section(string $name): void { echo "\n$name\n"; }

function assertSame(mixed $expected, mixed $actual, string $message = ''): void
{
    if ($expected !== $actual) {
        throw new RuntimeException(($message ? "$message: " : '') . 'esperado ' . var_export($expected, true) . ', obtenido ' . var_export($actual, true));
    }
}

function assertTrue(bool $condition, string $message = 'se esperaba true'): void
{
    if (!$condition) throw new RuntimeException($message);
}

function assertThrows(string $class, callable $fn): void
{
    try {
        $fn();
    } catch (Throwable $error) {
        if ($error instanceof $class) return;
        throw new RuntimeException("Se esperaba $class y se lanzó " . get_class($error));
    }
    throw new RuntimeException("Se esperaba $class y no se lanzó nada");
}

function tempStore(?string $contents = null): string
{
    $dir = sys_get_temp_dir() . '/odf-tests-' . bin2hex(random_bytes(4));
    mkdir($dir);
    $file = "$dir/ducks.json";
    if ($contents !== null) file_put_contents($file, $contents);
    register_shutdown_function(static function () use ($dir): void {
        array_map('unlink', glob("$dir/*") ?: []);
        @rmdir($dir);
    });
    return $file;
}

$design = ['name' => 'Capitán Pico', 'bodyColor' => '#FF7B68', 'beakColor' => '#f17e36', 'accessory' => 'hat', 'expression' => 'wink'];

// ------------------------------------------------------------------
section('DuckValidator');

test('acepta un diseño válido y normaliza el color', function () use ($design) {
    $result = DuckValidator::design($design);
    assertTrue($result['valid']);
    assertSame('#ff7b68', $result['design']['bodyColor']);
});

test('límites del nombre: 1 y 24 caracteres sí; 0 y 25 no', function () {
    assertTrue(DuckValidator::name('A')['valid']);
    assertTrue(DuckValidator::name(str_repeat('x', 24))['valid']);
    assertTrue(!DuckValidator::name('')['valid']);
    assertTrue(!DuckValidator::name('   ')['valid']);
    assertTrue(!DuckValidator::name(str_repeat('x', 25))['valid']);
});

test('cuenta caracteres multibyte (emojis, eñes) como uno', function () {
    assertTrue(DuckValidator::name(str_repeat('🦆', 24))['valid']);
    assertTrue(DuckValidator::name(str_repeat('ñ', 24))['valid']);
    assertTrue(!DuckValidator::name(str_repeat('ñ', 25))['valid']);
});

test('recorta y colapsa espacios', function () {
    assertSame('Sir Cuac', DuckValidator::name("  Sir \t  Cuac \n")['value']);
});

test('rechaza HTML, caracteres de control, UTF-8 inválido y no-textos', function () {
    assertTrue(!DuckValidator::name('<b>Pato</b>')['valid']);
    assertTrue(!DuckValidator::name("Pa\x00to")['valid']);
    assertTrue(!DuckValidator::name("\xff\xfe")['valid']);
    assertTrue(!DuckValidator::name(42)['valid']);
    assertTrue(!DuckValidator::name(null)['valid']);
});

test('informa de cada campo inválido', function () {
    $result = DuckValidator::design(['name' => '', 'bodyColor' => 'red', 'beakColor' => '#abc', 'accessory' => 'cape', 'expression' => 'angry']);
    assertTrue(!$result['valid']);
    $keys = array_keys($result['errors']);
    sort($keys);
    assertSame(['accessory', 'beakColor', 'bodyColor', 'expression', 'name'], $keys);
});

test('rechaza listas y valores que no son objetos', function () {
    assertTrue(!DuckValidator::design([1, 2])['valid']);
    assertTrue(!DuckValidator::design('pato')['valid']);
    assertTrue(!DuckValidator::design(null)['valid']);
});

test('storedDuck convierte el formato antiguo y descarta registros rotos', function () {
    $duck = DuckValidator::storedDuck(['id' => '6cab548076', 'name' => 'Viejo', 'color' => '#7DC9BD', 'accessory' => 'glasses', 'createdAt' => '2026-11-26T11:35:54+00:00']);
    assertSame('#7dc9bd', $duck['bodyColor']);
    assertSame('happy', $duck['expression']);
    assertSame(null, DuckValidator::storedDuck(['name' => 'Sin id']));
    assertSame(null, DuckValidator::storedDuck(['id' => '../x', 'name' => 'Ruta']));
    assertSame(null, DuckValidator::storedDuck('texto'));
});

// ------------------------------------------------------------------
section('DuckRepository');

test('sin archivo, la colección está vacía', function () {
    assertSame([], (new DuckRepository(tempStore()))->all());
});

test('add guarda al principio con id y fecha; remove lo quita', function () use ($design) {
    $repo = new DuckRepository(tempStore());
    $valid = DuckValidator::design($design)['design'];
    $first = $repo->add($valid, new DateTimeImmutable('2026-11-26T10:00:00+00:00'));
    $second = $repo->add($valid);
    assertTrue((bool) preg_match('/^[0-9a-f]{10}$/', $first['id']));
    assertSame('2026-11-26T10:00:00+00:00', $first['createdAt']);
    assertSame([$second['id'], $first['id']], array_column($repo->all(), 'id'));
    assertTrue($repo->remove($first['id']));
    assertTrue(!$repo->remove($first['id']), 'borrar dos veces devuelve false');
    assertSame(1, $repo->count());
});

test('lanza CollectionFullException al llegar al máximo (y no pierde datos)', function () use ($design) {
    $repo = new DuckRepository(tempStore(), 2);
    $valid = DuckValidator::design($design)['design'];
    $repo->add($valid);
    $repo->add($valid);
    assertThrows(CollectionFullException::class, fn () => $repo->add($valid));
    assertSame(2, $repo->count());
});

test('un JSON corrupto no rompe: se trata como colección vacía', function () {
    assertSame([], (new DuckRepository(tempStore('{esto no es json')))->all());
});

test('ignora entradas inválidas y duplicadas del archivo', function () {
    $file = tempStore(json_encode([
        ['id' => 'aaa', 'name' => 'Uno'], ['id' => 'aaa', 'name' => 'Repetido'], ['nombre' => 'raro'], 'texto',
    ]));
    assertSame(['aaa'], array_column((new DuckRepository($file))->all(), 'id'));
});

test('migra los datos antiguos del proyecto al reescribir', function () {
    $file = tempStore(json_encode([['id' => '6cab548076', 'name' => 'Capitán Pico', 'color' => '#ffb52e', 'accessory' => 'glasses', 'createdAt' => '2026-11-26T11:35:54+00:00']]));
    $repo = new DuckRepository($file);
    $repo->remove('no-existe');
    $stored = json_decode(file_get_contents($file), true)[0];
    assertSame('#ffb52e', $stored['bodyColor']);
    assertTrue(!isset($stored['color']));
});

test('maxDucks inválido lanza InvalidArgumentException', function () {
    assertThrows(InvalidArgumentException::class, fn () => new DuckRepository(tempStore(), 0));
});

test('si no se puede escribir lanza StorageException', function () use ($design) {
    if (function_exists('posix_geteuid') && posix_geteuid() === 0) {
        echo "    (omitida en parte: como root los permisos no se aplican)\n";
        return;
    }
    $file = tempStore();
    chmod(dirname($file), 0555);
    try {
        assertThrows(StorageException::class, fn () => (new DuckRepository($file))->add(DuckValidator::design($design)['design']));
    } finally {
        chmod(dirname($file), 0775);
    }
});

// ------------------------------------------------------------------
section('DuckApi');

$api = fn (?string $file = null, int $max = 60) => new DuckApi(new DuckRepository($file ?? tempStore(), $max));
$json = 'application/json; charset=utf-8';

test('GET lista los patitos', function () use ($api) {
    [$status, $body] = $api()->handle('GET');
    assertSame(200, $status);
    assertSame(['ok' => true, 'ducks' => [], 'count' => 0, 'max' => 60], $body);
});

test('POST válido crea (201) y devuelve el patito', function () use ($api, $design, $json) {
    [$status, $body] = $api()->handle('POST', [], json_encode($design), $json);
    assertSame(201, $status);
    assertSame('Capitán Pico', $body['duck']['name']);
    assertSame(1, $body['count']);
});

test('POST con datos inválidos → 422 con errores por campo', function () use ($api, $design, $json) {
    [$status, $body] = $api()->handle('POST', [], json_encode(['name' => str_repeat('x', 25)] + $design), $json);
    assertSame(422, $status);
    assertTrue(isset($body['errors']['name']));
});

test('POST con JSON roto → 400; sin Content-Type JSON → 415', function () use ($api, $design, $json) {
    assertSame(400, $api()->handle('POST', [], '{roto', $json)[0]);
    assertSame(415, $api()->handle('POST', [], json_encode($design), 'application/x-www-form-urlencoded')[0]);
});

test('POST con el estanque lleno → 409', function () use ($api, $design, $json) {
    $api = $api(null, 1);
    $api->handle('POST', [], json_encode($design), $json);
    [$status, $body] = $api->handle('POST', [], json_encode($design), $json);
    assertSame(409, $status);
    assertTrue(str_contains($body['message'], 'lleno'));
});

test('DELETE: 200 si existe, 404 si no, 400 si el id no es válido', function () use ($api, $design, $json) {
    $api = $api();
    $id = $api->handle('POST', [], json_encode($design), $json)[1]['duck']['id'];
    assertSame(200, $api->handle('DELETE', ['id' => $id])[0]);
    assertSame(404, $api->handle('DELETE', ['id' => $id])[0]);
    assertSame(400, $api->handle('DELETE', ['id' => '../../etc'])[0]);
    assertSame(400, $api->handle('DELETE', [])[0]);
    assertSame(400, $api->handle('DELETE', ['id' => ['array']])[0]);
});

test('método no soportado → 405', function () use ($api) {
    assertSame(405, $api()->handle('PATCH')[0]);
});

// ------------------------------------------------------------------
echo "\n# pass {$results['pass']}\n# fail {$results['fail']}\n";
exit($results['fail'] > 0 ? 1 : 0);
