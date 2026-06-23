<?php

namespace App\Http\Controllers;

use App\Services\RenovateReportImportService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class RenovateReportController extends Controller
{
    /**
     * Import a Renovate report file via Basic Auth.
     */
    public function store(Request $request, RenovateReportImportService $importService): JsonResponse
    {
        $username = config('services.renovate.username');
        $password = config('services.renovate.password');

        if (! is_string($username) || $username === '' || ! is_string($password) || $password === '') {
            return response()->json([
                'error' => 'Renovate import credentials are not configured.',
            ], 503);
        }

        $platform = $request->string('platform')->lower()->toString();
        if ($platform !== '' && $platform !== 'gitlab') {
            return response()->json([
                'error' => 'Unsupported platform. Only gitlab is accepted.',
            ], 422);
        }

        [$providedUsername, $providedPassword] = $this->extractBasicAuthCredentials($request);

        if (! $providedUsername || ! $providedPassword ||
            ! hash_equals($username, $providedUsername) ||
            ! hash_equals($password, $providedPassword)) {
            return response()->json(['error' => 'Unauthorized'], 401)
                ->header('WWW-Authenticate', 'Basic realm="Renovate Import API"');
        }

        $payload = $request->json()->all();

        if (! is_array($payload) || ! is_array($payload['repositories'] ?? null)) {
            return response()->json([
                'error' => 'Invalid Renovate payload. Expected a JSON object with a repositories map.',
            ], 422);
        }

        $result = $importService->import($payload);

        return response()->json([
            'success' => true,
            'imported_at' => now()->toISOString(),
            ...$result,
        ]);
    }

    /**
     * Extract Basic Auth credentials from either server auth vars or a raw Authorization header.
     *
     * @return array{0: string|null, 1: string|null}
     */
    private function extractBasicAuthCredentials(Request $request): array
    {
        if ($request->getUser() && $request->getPassword()) {
            return [$request->getUser(), $request->getPassword()];
        }

        if ($request->server('PHP_AUTH_USER') && $request->server('PHP_AUTH_PW')) {
            return [$request->server('PHP_AUTH_USER'), $request->server('PHP_AUTH_PW')];
        }

        $authorizationHeader = $request->header(
            'Authorization',
            $request->server('HTTP_AUTHORIZATION', $request->server('REDIRECT_HTTP_AUTHORIZATION', '')),
        );

        if (! str_starts_with($authorizationHeader, 'Basic ')) {
            return [null, null];
        }

        $decoded = base64_decode(substr($authorizationHeader, 6), true);

        if ($decoded === false || ! str_contains($decoded, ':')) {
            return [null, null];
        }

        return explode(':', $decoded, 2);
    }
}
