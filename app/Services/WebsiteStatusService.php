<?php

namespace App\Services;

use App\Models\Website;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Log;

class WebsiteStatusService
{
    /**
     * Update status data for all websites that support status checking.
     *
     * @return array Summary of update results
     */
    public function updateAllStatuses(): array
    {
        $websites = Website::all();
        $results = [
            'total' => 0,
            'successful' => 0,
            'failed' => 0,
            'skipped' => 0,
            'errors' => [],
        ];

        foreach ($websites as $website) {
            if (!$this->supportsStatusChecking($website)) {
                $results['skipped']++;
                continue;
            }

            $results['total']++;

            try {
                $this->updateStatus($website);
                $results['successful']++;
                Log::info('Successfully updated website status', [
                    'website_id' => $website->id,
                    'website_name' => $website->name,
                ]);
            } catch (\Exception $e) {
                $results['failed']++;
                $results['errors'][] = [
                    'website_id' => $website->id,
                    'website_name' => $website->name,
                    'error' => $e->getMessage(),
                ];
                Log::error('Failed to update website status', [
                    'website_id' => $website->id,
                    'website_name' => $website->name,
                    'error' => $e->getMessage(),
                ]);
            }
        }

        return $results;
    }

    /**
     * Update status data for a website.
     *
     * @param Website $website
     * @return bool
     * @throws \Exception
     */
    public function updateStatus(Website $website): bool
    {
        // Check if status checking is enabled
        if (!$website->status_checking_enabled) {
            throw new \Exception('Status checking is disabled for this website');
        }

        try {
            $statusData = null;

            switch (strtolower($website->type)) {
                case 'drupal':
                    $statusData = $this->fetchDrupalStatus($website);
                    break;
                default:
                    throw new \Exception('Unsupported website type: ' . $website->type);
            }

            // Update the website with the fetched status data
            $website->update(['status_data' => $statusData]);

            return true;
        } catch (\Exception $e) {
            // Clear status data on error
            $website->update(['status_data' => null]);
            throw $e;
        }
    }


    /**
     * Fetch status data from Drupal website using encrypted endpoint.
     *
     * @param Website $website
     * @return array
     * @throws \Exception
     */
    private function fetchDrupalStatus(Website $website): array
    {
        $url = rtrim($website->url, '/') . '/lakdev-api/maintenance/status';

        // Use POST with password if password is set, otherwise GET
        if (!empty($website->status_password)) {
            $response = Http::timeout(30)->post($url, [
                'password' => $website->status_password
            ]);
        } else {
            $response = Http::timeout(30)->get($url);
        }

        if (!$response->successful()) {
            $errorMsg = 'Failed to fetch status from Drupal endpoint: ' . $response->status();
            $json = $response->json();
            if (isset($json['message'])) {
                $errorMsg .= ' - ' . $json['message'];
            }
            throw new \Exception($errorMsg);
        }

        $data = $response->json();

        if (!isset($data['status']) || $data['status'] !== 'success') {
            throw new \Exception('Drupal endpoint returned error status');
        }

        return $this->decryptDrupalResponse($data);
    }

    /**
     * Decrypt the encrypted response from Drupal endpoint.
     *
     * @param array $response
     * @return array
     * @throws \Exception
     */
    private function decryptDrupalResponse(array $response): array
    {
        // Get encryption keys from config
        $privateKey = base64_decode(config('encryption.x25519_private_key'));
        $publicKey = base64_decode(config('encryption.x25519_public_key'));

        if (!$privateKey || !$publicKey) {
            throw new \Exception('X25519 encryption keys not configured');
        }

        // Validate required fields
        $requiredFields = ['b64_encrypted_data', 'b64_symmetric_key', 'b64_nonce'];
        foreach ($requiredFields as $field) {
            if (!isset($response[$field])) {
                throw new \Exception("Missing required field: {$field}");
            }
        }

        // Decode base64 values
        $encryptedData = base64_decode($response['b64_encrypted_data']);
        $encryptedSymmetricKey = base64_decode($response['b64_symmetric_key']);
        $nonce = base64_decode($response['b64_nonce']);

        if ($encryptedData === false || $encryptedSymmetricKey === false || $nonce === false) {
            throw new \Exception('Failed to decode base64 data');
        }

        // Decrypt the symmetric key using X25519 private key
        $recipientKeyPair = sodium_crypto_box_keypair_from_secretkey_and_publickey($privateKey, $publicKey);
        $symmetricKey = sodium_crypto_box_seal_open($encryptedSymmetricKey, $recipientKeyPair);

        if ($symmetricKey === false) {
            throw new \Exception('Failed to decrypt symmetric key');
        }

        // Decrypt the data using the symmetric key
        $decrypted = sodium_crypto_secretbox_open($encryptedData, $nonce, $symmetricKey);

        if ($decrypted === false) {
            throw new \Exception('Failed to decrypt status data');
        }

        $statusData = json_decode($decrypted, true);

        if (json_last_error() !== JSON_ERROR_NONE) {
            throw new \Exception('Failed to decode decrypted JSON data: ' . json_last_error_msg());
        }

        return $statusData;
    }

    /**
     * Check if a website supports status checking.
     *
     * @param Website $website
     * @return bool
     */
    private function supportsStatusChecking(Website $website): bool
    {
        // Check if status checking is enabled
        if (!$website->status_checking_enabled) {
            return false;
        }

        // Check if the website type is supported
        $supportedTypes = ['drupal'];
        return in_array(strtolower($website->type), $supportedTypes);
    }
}
