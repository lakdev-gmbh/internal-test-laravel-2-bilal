<?php

namespace App\TokenStore;

use App\Models\User;
use App\TokenStore\OAuthTokenProvider;
use Carbon\Carbon;
use Microsoft\Graph\Generated\Models;
use Microsoft\Graph\Generated\Users\Item\UserItemRequestBuilderGetQueryParameters;
use Microsoft\Graph\Generated\Users\Item\UserItemRequestBuilderGetRequestConfiguration;
use Microsoft\Graph\GraphRequestAdapter;
use Microsoft\Graph\GraphServiceClient;
use Microsoft\Kiota\Abstractions\Authentication\BaseBearerTokenAuthenticationProvider;

class WebGraphHelper
{
    private static string $clientId;
    private static string $clientSecret;
    private static string $tenantId;
    private static string $graphUserScopes;
    private static ?User $user = null;
    private static ?OAuthTokenProvider $tokenProvider = null;
    private static ?GraphServiceClient $userClient = null;

    public static function initializeGraphForUserAuth(User $user): void
    {
        self::$clientId = config('services.microsoft.client_id');
        self::$clientSecret = config('services.microsoft.client_secret');
        self::$tenantId = config('services.microsoft.tenant_id');
        self::$graphUserScopes = config('services.microsoft.scopes');
        self::$user = $user;

        self::$tokenProvider = new OAuthTokenProvider(
            self::$clientId,
            self::$clientSecret,
            self::$tenantId,
            self::$graphUserScopes,
            $user
        );

        $authProvider = new BaseBearerTokenAuthenticationProvider(self::$tokenProvider);
        $adapter = new GraphRequestAdapter($authProvider);
        self::$userClient = GraphServiceClient::createWithRequestAdapter($adapter);
    }

    public static function getAuthorizationUrl(string $redirectUri, string $state = null): string
    {
        if (!self::$tokenProvider) {
            throw new \Exception('GraphHelper not initialized. Call initializeGraphForUserAuth first.');
        }

        return self::$tokenProvider->getAuthorizationUrl($redirectUri, $state);
    }

    public static function handleCallback(string $code, string $redirectUri): array
    {
        if (!self::$tokenProvider) {
            throw new \Exception('GraphHelper not initialized. Call initializeGraphForUserAuth first.');
        }

        $tokenData = self::$tokenProvider->exchangeCodeForToken($code, $redirectUri);

        // Store tokens in the user model
        self::$user->update([
            'microsoft_access_token' => $tokenData['access_token'],
            'microsoft_refresh_token' => $tokenData['refresh_token'] ?? null,
            'microsoft_token_expires_at' => Carbon::now()->addSeconds($tokenData['expires_in']),
            'microsoft_connected_at' => now(),
        ]);

        return $tokenData;
    }

    public static function getUser(): ?Models\User
    {
        if (!self::$userClient || !self::$user->hasMicrosoftTokenValid()) {
            return null;
        }

        try {
            $configuration = new UserItemRequestBuilderGetRequestConfiguration();
            $configuration->queryParameters = new UserItemRequestBuilderGetQueryParameters();
            $configuration->queryParameters->select = ['id', 'displayName', 'mail', 'userPrincipalName'];
            
            $microsoftUser = self::$userClient->me()->get($configuration)->wait();
            
            // Update user with Microsoft info
            self::$user->update([
                'microsoft_id' => $microsoftUser->getId(),
                'microsoft_display_name' => $microsoftUser->getDisplayName(),
                'microsoft_email' => $microsoftUser->getMail() ?: $microsoftUser->getUserPrincipalName(),
            ]);

            return $microsoftUser;
        } catch (\Exception $e) {
            // Token might be invalid, clear it
            if (str_contains($e->getMessage(), 'unauthorized') || str_contains($e->getMessage(), 'invalid_token')) {
                self::$user->disconnectMicrosoft();
            }
            throw $e;
        }
    }

    public static function getUserToken(): ?string
    {
        if (!self::$tokenProvider || !self::$user->hasMicrosoftConnected()) {
            return null;
        }

        try {
            return self::$tokenProvider
                ->getAuthorizationTokenAsync('https://graph.microsoft.com')->wait();
        } catch (\Exception $e) {
            return null;
        }
    }

    public static function isUserAuthenticated(): bool
    {
        return self::$user && self::$user->hasMicrosoftTokenValid();
    }

    public static function getContacts(int $limit = 100): ?array
    {
        if (!self::$userClient || !self::$user->hasMicrosoftTokenValid()) {
            return null;
        }

        try {
            $contacts = self::$userClient->me()
                ->contacts()
                ->get()
                ->wait();

            return $contacts->getValue() ?? [];
        } catch (\Exception $e) {
            // Handle token expiry or other auth errors
            if (str_contains($e->getMessage(), 'unauthorized') || str_contains($e->getMessage(), 'invalid_token')) {
                self::$user->disconnectMicrosoft();
            }
            throw $e;
        }
    }

    public static function createContact($contact): ?\Microsoft\Graph\Generated\Models\Contact
    {
        if (!self::$userClient || !self::$user->hasMicrosoftTokenValid()) {
            return null;
        }

        try {
            return self::$userClient->me()
                ->contacts()
                ->post($contact)
                ->wait();
        } catch (\Exception $e) {
            if (str_contains($e->getMessage(), 'unauthorized') || str_contains($e->getMessage(), 'invalid_token')) {
                self::$user->disconnectMicrosoft();
            }
            throw $e;
        }
    }

    public static function updateContact(string $contactId, $contact): ?\Microsoft\Graph\Generated\Models\Contact
    {
        if (!self::$userClient || !self::$user->hasMicrosoftTokenValid()) {
            return null;
        }

        try {
            return self::$userClient->me()
                ->contacts()
                ->byContactId($contactId)
                ->patch($contact)
                ->wait();
        } catch (\Exception $e) {
            if (str_contains($e->getMessage(), 'unauthorized') || str_contains($e->getMessage(), 'invalid_token')) {
                self::$user->disconnectMicrosoft();
            }
            throw $e;
        }
    }

    public static function searchContactByName(string $name): ?\Microsoft\Graph\Generated\Models\Contact
    {
        if (!self::$userClient || !self::$user->hasMicrosoftTokenValid()) {
            return null;
        }

        try {
            $contacts = self::$userClient->me()
                ->contacts()
                ->get()
                ->wait();

            $allContacts = $contacts->getValue() ?? [];
            
            // Search for contact with matching display name
            foreach ($allContacts as $contact) {
                if (strcasecmp($contact->getDisplayName() ?? '', $name) === 0) {
                    return $contact;
                }
            }
            
            return null;
        } catch (\Exception $e) {
            if (str_contains($e->getMessage(), 'unauthorized') || str_contains($e->getMessage(), 'invalid_token')) {
                self::$user->disconnectMicrosoft();
            }
            throw $e;
        }
    }

    public static function disconnectUser(): void
    {
        if (self::$user) {
            self::$user->disconnectMicrosoft();
        }
        
        self::$user = null;
        self::$tokenProvider = null;
        self::$userClient = null;
    }
}