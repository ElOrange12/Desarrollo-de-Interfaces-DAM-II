<?php
declare(strict_types=1);

/**
 * Catálogo del servidor. Debe coincidir con components/src/core/duck-model.js
 * (la prueba components/test/php-parity.test.js lo comprueba).
 */
final class DuckCatalog
{
    public const ACCESSORIES = ['none', 'glasses', 'hat', 'bow', 'float', 'crown', 'cap', 'flower', 'scarf'];
    public const EXPRESSIONS = ['happy', 'surprised', 'sleepy', 'wink', 'grumpy'];
    public const DEFAULT_BODY_COLOR = '#ffb52e';
    public const DEFAULT_BEAK_COLOR = '#f17e36';
    public const DEFAULT_ACCESSORY = 'none';
    public const DEFAULT_EXPRESSION = 'happy';
    public const NAME_MIN_LENGTH = 1;
    public const NAME_MAX_LENGTH = 24;
    public const MAX_DUCKS = 60;
}
