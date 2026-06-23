<?php

namespace App\TokenStore;

use App\Models\User;
use Carbon\Carbon;
use GuzzleHttp\Client;
use Http\Promise\FulfilledPromise;
use Http\Promise\Promise;
use Http\Promise\RejectedPromise;
use Microsoft\Kiota\Abstractions\Authentication\AccessTokenProvider;
use Microsoft\Kiota\Abstractions\Authentication\AllowedHostsValidator;
use Exception;

class OAuthTokenProvider implements AccessTokenProvider
{
    private string $clientId;
    private string $clientSecret;
    private string $tenantId;
    private string $scopes;
    private AllowedHostsValidator $allowedHostsValidator;
    private Client $tokenClient;
    private User $user;

    public function __construct(string $clientId, string $clientSecret, string $tenantId, string $scopes, User $user)
    {
        $this->clientId = $clientId;
        $this->clientSecret = $clientSecret;
        $this->tenantId = $tenantId;
        $this->scopes = $scopes;
        $this->user = $user;
        
        $this->allowedHostsValidator = new AllowedHostsValidator();
        $this->allowedHostsValidator->setAllowedHosts([
            "graph.microsoft.com",
            "graph.microsoft.us",
            "dod-graph.microsoft.us",
            "graph.microsoft.de",
            "microsoftgraph.chinacloudapi.cn"
        ]);
        $this->tokenClient = new Client();
    }

    public function getAuthorizationTokenAsync(string $url, array $additionalAuthenticationContext = []): Promise
    {
        $parsedUrl = parse_url($url);
        $scheme = $parsedUrl["scheme"] ?? null;

        if ($scheme !== 'https' || !$this->getAllowedHostsValidator()->isUrlHostValid($url)) {
            return new FulfilledPromise(null);
        }

        // Check if we have a valid token
        if ($this->user->microsoft_access_token && $this->user->microsoft_token_expires_at) {
            $expiresAt = Carbon::parse($this->user->microsoft_token_expires_at);
            
            // If token expires in more than 5 minutes, use it
            if ($expiresAt->gt(Carbon::now()->addMinutes(5))) {
                return new FulfilledPromise($this->user->microsoft_access_token);
            }
        }

        // Try to refresh the token if we have a refresh token
        if ($this->user->microsoft_refresh_token) {
            return $this->refreshToken();
        }

        return new RejectedPromise(new Exception('No valid access token available. User needs to re-authenticate.'));
    }

    private function refreshToken(): Promise
    {
        $tokenRequestUrl = 'https://login.microsoftonline.com/' . $this->tenantId . '/oauth2/v2.0/token';

        try {
            $response = $this->tokenClient->post($tokenRequestUrl, [
                'form_params' => [
                    'client_id' => $this->clientId,
                    'client_secret' => $this->clientSecret,
                    'grant_type' => 'refresh_token',
                    'refresh_token' => $this->user->microsoft_refresh_token,
                    'scope' => $this->scopes
                ],
                'http_errors' => false,
            ]);

            if ($response->getStatusCode() === 200) {
                $responseBody = json_decode($response->getBody()->getContents(), true);
                
                // Update user tokens
                $this->user->update([
                    'microsoft_access_token' => $responseBody['access_token'],
                    'microsoft_refresh_token' => $responseBody['refresh_token'] ?? $this->user->microsoft_refresh_token,
                    'microsoft_token_expires_at' => Carbon::now()->addSeconds($responseBody['expires_in'])
                ]);

                return new FulfilledPromise($responseBody['access_token']);
            } else {
                // Refresh token is invalid, clear stored tokens
                $this->user->update([
                    'microsoft_access_token' => null,
                    'microsoft_refresh_token' => null,
                    'microsoft_token_expires_at' => null,
                    'microsoft_connected_at' => null
                ]);

                return new RejectedPromise(new Exception('Refresh token is invalid. User needs to re-authenticate.'));
            }
        } catch (Exception $e) {
            return new RejectedPromise($e);
        }
    }

    public function getAllowedHostsValidator(): AllowedHostsValidator
    {
        return $this->allowedHostsValidator;
    }

    public function getAuthorizationUrl(string $redirectUri, string $state = null): string
    {
        $params = [
            'client_id' => $this->clientId,
            'response_type' => 'code',
            'redirect_uri' => $redirectUri,
            'scope' => $this->scopes,
            'response_mode' => 'query'
        ];

        if ($state) {
            $params['state'] = $state;
        }

        return 'https://login.microsoftonline.com/' . $this->tenantId . '/oauth2/v2.0/authorize?' . http_build_query($params);
    }

    public function exchangeCodeForToken(string $code, string $redirectUri): array
    {
        $tokenRequestUrl = 'https://login.microsoftonline.com/' . $this->tenantId . '/oauth2/v2.0/token';

        $response = $this->tokenClient->post($tokenRequestUrl, [
            'form_params' => [
                'client_id' => $this->clientId,
                'client_secret' => $this->clientSecret,
                'grant_type' => 'authorization_code',
                'code' => $code,
                'redirect_uri' => $redirectUri,
                'scope' => $this->scopes
            ],
            'http_errors' => false,
        ]);

        if ($response->getStatusCode() !== 200) {
            $error = json_decode($response->getBody()->getContents(), true);
            throw new Exception('Token exchange failed: ' . ($error['error_description'] ?? 'Unknown error'));
        }

        return json_decode($response->getBody()->getContents(), true);
    }
}