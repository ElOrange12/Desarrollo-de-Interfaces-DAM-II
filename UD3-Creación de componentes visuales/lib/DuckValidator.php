<?php
declare(strict_types=1);

require_once __DIR__ . '/DuckCatalog.php';

/** Valida diseños recibidos del cliente. El servidor es la autoridad final. */
final class DuckValidator
{
    /** @return array{valid: bool, value: string, error: ?string} */
    public static function name(mixed $raw): array
    {
        if (!is_string($raw)) {
            return ['valid' => false, 'value' => '', 'error' => 'El nombre debe ser un texto.'];
        }
        if (!mb_check_encoding($raw, 'UTF-8')) {
            return ['valid' => false, 'value' => '', 'error' => 'El nombre contiene caracteres no válidos.'];
        }
        $value = (string) preg_replace('/\s+/u', ' ', (string) preg_replace('/^\s+|\s+$/u', '', $raw));
        $length = mb_strlen($value, 'UTF-8');
        if ($length < DuckCatalog::NAME_MIN_LENGTH) {
            return ['valid' => false, 'value' => $value, 'error' => 'Ponle un nombre a tu patito.'];
        }
        if ($length > DuckCatalog::NAME_MAX_LENGTH) {
            return ['valid' => false, 'value' => $value, 'error' => sprintf('El nombre puede tener como máximo %d caracteres (ahora tiene %d).', DuckCatalog::NAME_MAX_LENGTH, $length)];
        }
        if (preg_match('/[\x00-\x1F\x7F<>]/u', $value)) {
            return ['valid' => false, 'value' => $value, 'error' => 'El nombre no puede contener los símbolos < y >.'];
        }
        return ['valid' => true, 'value' => $value, 'error' => null];
    }

    public static function color(mixed $value): ?string
    {
        return is_string($value) && preg_match('/^#[0-9a-fA-F]{6}$/', $value) ? strtolower($value) : null;
    }

    /**
     * @param mixed $input
     * @return array{valid: bool, errors: array<string,string>, design: ?array}
     */
    public static function design(mixed $input): array
    {
        if (!is_array($input) || array_is_list($input) && $input !== []) {
            return ['valid' => false, 'errors' => ['design' => 'El diseño no es válido.'], 'design' => null];
        }
        $errors = [];
        $name = self::name($input['name'] ?? null);
        if (!$name['valid']) {
            $errors['name'] = $name['error'];
        }
        $body = self::color($input['bodyColor'] ?? null);
        if ($body === null) {
            $errors['bodyColor'] = 'El color del cuerpo debe tener el formato #rrggbb.';
        }
        $beak = self::color($input['beakColor'] ?? null);
        if ($beak === null) {
            $errors['beakColor'] = 'El color del pico debe tener el formato #rrggbb.';
        }
        $accessory = $input['accessory'] ?? null;
        if (!in_array($accessory, DuckCatalog::ACCESSORIES, true)) {
            $errors['accessory'] = 'Ese accesorio no existe en la fábrica.';
        }
        $expression = $input['expression'] ?? null;
        if (!in_array($expression, DuckCatalog::EXPRESSIONS, true)) {
            $errors['expression'] = 'Esa expresión no existe en la fábrica.';
        }
        if ($errors) {
            return ['valid' => false, 'errors' => $errors, 'design' => null];
        }
        return ['valid' => true, 'errors' => [], 'design' => [
            'name' => $name['value'],
            'bodyColor' => $body,
            'beakColor' => $beak,
            'accessory' => $accessory,
            'expression' => $expression,
        ]];
    }

    /**
     * Normaliza un patito guardado (admite el formato antiguo con "color").
     * @return ?array null si el registro no es aprovechable.
     */
    public static function storedDuck(mixed $raw): ?array
    {
        if (!is_array($raw)) {
            return null;
        }
        $id = is_string($raw['id'] ?? null) ? trim($raw['id']) : '';
        $name = self::name($raw['name'] ?? null);
        if (!preg_match('/^[\w-]{1,64}$/', $id) || !$name['valid']) {
            return null;
        }
        return [
            'id' => $id,
            'name' => $name['value'],
            'bodyColor' => self::color($raw['bodyColor'] ?? $raw['color'] ?? null) ?? DuckCatalog::DEFAULT_BODY_COLOR,
            'beakColor' => self::color($raw['beakColor'] ?? null) ?? DuckCatalog::DEFAULT_BEAK_COLOR,
            'accessory' => in_array($raw['accessory'] ?? null, DuckCatalog::ACCESSORIES, true) ? $raw['accessory'] : DuckCatalog::DEFAULT_ACCESSORY,
            'expression' => in_array($raw['expression'] ?? null, DuckCatalog::EXPRESSIONS, true) ? $raw['expression'] : DuckCatalog::DEFAULT_EXPRESSION,
            'createdAt' => is_string($raw['createdAt'] ?? null) && strtotime($raw['createdAt']) !== false ? $raw['createdAt'] : null,
        ];
    }
}
