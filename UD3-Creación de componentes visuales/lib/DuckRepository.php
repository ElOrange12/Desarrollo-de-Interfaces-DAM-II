<?php
declare(strict_types=1);

require_once __DIR__ . '/DuckValidator.php';

/** No se pudo leer o escribir el almacén. */
final class StorageException extends RuntimeException {}

/** El estanque ya tiene el máximo de patitos. */
final class CollectionFullException extends RuntimeException {}

/**
 * Colección persistida en un archivo JSON.
 * Las escrituras son atómicas respecto a otras peticiones gracias a flock().
 */
final class DuckRepository
{
    public function __construct(
        private readonly string $file,
        private readonly int $maxDucks = DuckCatalog::MAX_DUCKS,
    ) {
        if ($maxDucks < 1) {
            throw new InvalidArgumentException('maxDucks debe ser al menos 1.');
        }
    }

    /** @return list<array> patitos normalizados, el más reciente primero. */
    public function all(): array
    {
        if (!is_file($this->file)) {
            return [];
        }
        $handle = @fopen($this->file, 'rb');
        if ($handle === false) {
            throw new StorageException('No se pudo leer la colección.');
        }
        try {
            flock($handle, LOCK_SH);
            return $this->decode(stream_get_contents($handle) ?: '');
        } finally {
            flock($handle, LOCK_UN);
            fclose($handle);
        }
    }

    public function count(): int
    {
        return count($this->all());
    }

    /**
     * Guarda un diseño YA VALIDADO como patito nuevo.
     * @throws CollectionFullException|StorageException
     */
    public function add(array $design, ?DateTimeInterface $now = null): array
    {
        return $this->mutate(function (array $ducks) use ($design, $now): array {
            if (count($ducks) >= $this->maxDucks) {
                throw new CollectionFullException(sprintf('El estanque está lleno (%d patitos). Saca alguno antes de fabricar otro.', $this->maxDucks));
            }
            $duck = [
                'id' => bin2hex(random_bytes(5)),
                'name' => $design['name'],
                'bodyColor' => $design['bodyColor'],
                'beakColor' => $design['beakColor'],
                'accessory' => $design['accessory'],
                'expression' => $design['expression'],
                'createdAt' => ($now ?? new DateTimeImmutable())->format(DATE_ATOM),
            ];
            array_unshift($ducks, $duck);
            return [$ducks, $duck];
        });
    }

    /**
     * @return bool false si no existía.
     * @throws StorageException
     */
    public function remove(string $id): bool
    {
        return $this->mutate(function (array $ducks) use ($id): array {
            $remaining = array_values(array_filter($ducks, static fn (array $duck): bool => $duck['id'] !== $id));
            return [$remaining, count($remaining) !== count($ducks)];
        });
    }

    /** @param callable(array): array{0: array, 1: mixed} $change */
    private function mutate(callable $change): mixed
    {
        $directory = dirname($this->file);
        if (!is_dir($directory) && !@mkdir($directory, 0775, true) && !is_dir($directory)) {
            throw new StorageException('No se pudo crear la carpeta de datos. Revisa los permisos de data/.');
        }
        $handle = @fopen($this->file, 'c+b');
        if ($handle === false) {
            throw new StorageException('No se pudo guardar la colección. Revisa los permisos de escritura de data/.');
        }
        try {
            if (!flock($handle, LOCK_EX)) {
                throw new StorageException('La colección está ocupada. Inténtalo de nuevo.');
            }
            [$ducks, $result] = $change($this->decode(stream_get_contents($handle) ?: ''));
            $json = json_encode($ducks, JSON_PRETTY_PRINT | JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES | JSON_THROW_ON_ERROR);
            if (!ftruncate($handle, 0) || !rewind($handle) || fwrite($handle, $json) !== strlen($json) || !fflush($handle)) {
                throw new StorageException('No se pudo escribir la colección. Revisa el espacio y los permisos de data/.');
            }
            return $result;
        } finally {
            flock($handle, LOCK_UN);
            fclose($handle);
        }
    }

    /** Un archivo corrupto o con entradas inválidas no rompe la aplicación. */
    private function decode(string $json): array
    {
        $data = json_decode($json, true);
        if (!is_array($data)) {
            return [];
        }
        $seen = [];
        $ducks = [];
        foreach ($data as $raw) {
            $duck = DuckValidator::storedDuck($raw);
            if ($duck !== null && !isset($seen[$duck['id']])) {
                $seen[$duck['id']] = true;
                $ducks[] = $duck;
            }
        }
        return $ducks;
    }
}
