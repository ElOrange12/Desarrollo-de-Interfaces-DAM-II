<?php
declare(strict_types=1);

require_once __DIR__ . '/DuckRepository.php';

/**
 * Controlador HTTP sin efectos globales: recibe la petición como datos y
 * devuelve [código de estado, cuerpo]. Así puede probarse sin servidor.
 *
 *   GET    api.php           → lista de patitos
 *   POST   api.php  (JSON)   → fabrica un patito
 *   DELETE api.php?id=XXXX   → saca un patito del estanque
 */
final class DuckApi
{
    public function __construct(private readonly DuckRepository $repository) {}

    /** @return array{0: int, 1: array} */
    public function handle(string $method, array $query = [], string $body = '', string $contentType = ''): array
    {
        try {
            return match (strtoupper($method)) {
                'GET' => $this->list(),
                'POST' => $this->create($body, $contentType),
                'DELETE' => $this->delete($query),
                default => [405, ['ok' => false, 'message' => 'Método no permitido.']],
            };
        } catch (StorageException $error) {
            return [500, ['ok' => false, 'message' => $error->getMessage()]];
        } catch (Throwable) {
            return [500, ['ok' => false, 'message' => 'Error inesperado en la fábrica.']];
        }
    }

    private function list(): array
    {
        $ducks = $this->repository->all();
        return [200, ['ok' => true, 'ducks' => $ducks, 'count' => count($ducks), 'max' => DuckCatalog::MAX_DUCKS]];
    }

    private function create(string $body, string $contentType): array
    {
        // Exigir JSON evita que un formulario de otra web pueda crear patitos (CSRF simple).
        if (!str_starts_with(strtolower(trim($contentType)), 'application/json')) {
            return [415, ['ok' => false, 'message' => 'La petición debe enviarse como JSON.']];
        }
        $input = json_decode($body, true);
        if (!is_array($input)) {
            return [400, ['ok' => false, 'message' => 'La petición no tiene un formato válido.']];
        }
        $check = DuckValidator::design($input);
        if (!$check['valid']) {
            return [422, ['ok' => false, 'message' => reset($check['errors']), 'errors' => $check['errors']]];
        }
        try {
            $duck = $this->repository->add($check['design']);
        } catch (CollectionFullException $error) {
            return [409, ['ok' => false, 'message' => $error->getMessage()]];
        }
        return [201, ['ok' => true, 'duck' => $duck, 'count' => $this->repository->count()]];
    }

    private function delete(array $query): array
    {
        $id = $query['id'] ?? '';
        if (!is_string($id) || !preg_match('/^[\w-]{1,64}$/', $id)) {
            return [400, ['ok' => false, 'message' => 'Falta un identificador de patito válido.']];
        }
        if (!$this->repository->remove($id)) {
            return [404, ['ok' => false, 'message' => 'Ese patito ya no estaba en el estanque.']];
        }
        return [200, ['ok' => true, 'count' => $this->repository->count()]];
    }
}
