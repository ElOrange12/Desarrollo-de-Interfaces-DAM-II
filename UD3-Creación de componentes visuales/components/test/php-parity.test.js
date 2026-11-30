/**
 * Comprueba que el catálogo y la validación del servidor PHP coinciden con los del núcleo JS.
 * Se omite (sin fallar) si `php` no está disponible.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { ACCESSORIES, BEAK_COLORS, BODY_COLORS, EXPRESSIONS, NAME_MAX_LENGTH, validateName } from '../src/core/duck-model.js';

const lib = fileURLToPath(new URL('../../lib/DuckValidator.php', import.meta.url));
const names = ['A', '', '   ', 'Sir   Cuac', 'x'.repeat(24), 'x'.repeat(25), '🦆'.repeat(24), 'ñ'.repeat(25), '<b>', 'Pa\u0000to', ' Pato\tLoco '];

let php = null;
try {
  const script = `require '${lib.replace(/'/g, "\\'")}';
    $names = json_decode(stream_get_contents(STDIN), true);
    echo json_encode([
      'accessories' => DuckCatalog::ACCESSORIES, 'expressions' => DuckCatalog::EXPRESSIONS,
      'body' => DuckCatalog::DEFAULT_BODY_COLOR, 'beak' => DuckCatalog::DEFAULT_BEAK_COLOR,
      'max' => DuckCatalog::NAME_MAX_LENGTH,
      'names' => array_map(fn ($n) => DuckValidator::name($n), $names),
    ], JSON_UNESCAPED_UNICODE);`;
  php = JSON.parse(execFileSync('php', ['-r', script], { input: JSON.stringify(names), encoding: 'utf8' }));
} catch {
  php = null;
}

test('catálogo PHP = catálogo JS', { skip: php ? false : 'php no disponible' }, () => {
  assert.deepEqual(php.accessories, ACCESSORIES.map((o) => o.value));
  assert.deepEqual(php.expressions, EXPRESSIONS.map((o) => o.value));
  assert.equal(php.body, BODY_COLORS[0].value);
  assert.equal(php.beak, BEAK_COLORS[0].value);
  assert.equal(php.max, NAME_MAX_LENGTH);
});

test('validación de nombres PHP = JS (mismos casos límite)', { skip: php ? false : 'php no disponible' }, () => {
  names.forEach((name, index) => {
    const js = validateName(name);
    assert.equal(php.names[index].valid, js.valid, `validez de ${JSON.stringify(name)}`);
    assert.equal(php.names[index].value, js.value, `normalización de ${JSON.stringify(name)}`);
  });
});
