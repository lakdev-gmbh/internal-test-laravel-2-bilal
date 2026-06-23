<?php

namespace App\Dummy;

use App\Http\Controllers\Controller;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

/**
 * Dummy controller that simulates an external Drupal site exposing a list of
 * subscribed e-mail addresses. The addresses are stored in a flat text file
 * (one address per line) so the behaviour is easy to inspect during development.
 */
class DummyExternalDrupalSimulatorController extends Controller
{
    /**
     * Absolute path to the backing text file.
     */
    private function storagePath(): string
    {
        return __DIR__.'/emails.txt';
    }

    /**
     * Read all e-mail addresses from the text file.
     *
     * @return list<string>
     */
    private function readEmails(): array
    {
        $path = $this->storagePath();

        if (! is_file($path)) {
            return [];
        }

        $lines = file($path, FILE_IGNORE_NEW_LINES | FILE_SKIP_EMPTY_LINES);

        if ($lines === false) {
            return [];
        }

        return array_values(array_filter(array_map('trim', $lines), fn (string $line) => $line !== ''));
    }

    /**
     * Persist the given e-mail addresses back to the text file.
     *
     * @param  list<string>  $emails
     */
    private function writeEmails(array $emails): void
    {
        $contents = $emails === [] ? '' : implode("\n", $emails)."\n";

        file_put_contents($this->storagePath(), $contents, LOCK_EX);
    }

    /**
     * List all e-mail addresses currently stored.
     */
    public function index(): JsonResponse
    {
        $emails = $this->readEmails();

        return response()->json([
            'count' => count($emails),
            'emails' => $emails,
        ]);
    }

    /**
     * Remove the given e-mail address from the text file.
     */
    public function unsubscribe(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'email' => ['required', 'email'],
        ]);

        $email = strtolower(trim($validated['email']));
        $emails = $this->readEmails();

        $remaining = array_values(array_filter(
            $emails,
            fn (string $existing) => strtolower($existing) !== $email,
        ));

        $removed = count($remaining) !== count($emails);

        if ($removed) {
            $this->writeEmails($remaining);
        }

        return response()->json([
            'removed' => $removed,
            'email' => $email,
            'count' => count($remaining),
            'emails' => $remaining,
        ], $removed ? 200 : 404);
    }
}
