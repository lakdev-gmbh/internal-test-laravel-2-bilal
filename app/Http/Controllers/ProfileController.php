<?php

namespace App\Http\Controllers;

use App\Http\Requests\ProfileUpdateRequest;
use App\Services\ContactSyncService;
use App\TokenStore\WebGraphHelper;
use Illuminate\Contracts\Auth\MustVerifyEmail;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Redirect;
use Illuminate\Support\Str;
use Inertia\Inertia;
use Inertia\Response;

class ProfileController extends Controller
{
    /**
     * Display the user's profile form.
     */
    public function edit(Request $request): Response
    {
        $user = $request->user();

        return Inertia::render('Profile/Edit', [
            'mustVerifyEmail' => $user instanceof MustVerifyEmail,
            'status' => session('status'),
            'microsoft_connected' => $user->hasMicrosoftConnected(),
            'microsoft_display_name' => $user->microsoft_display_name,
            'microsoft_email' => $user->microsoft_email,
            'contact_sync_enabled' => $user->microsoft_contact_sync_enabled,
        ]);
    }

    /**
     * Update the user's profile information.
     */
    public function update(ProfileUpdateRequest $request): RedirectResponse
    {
        $request->user()->fill($request->validated());

        if ($request->user()->isDirty('email')) {
            $request->user()->email_verified_at = null;
        }

        $request->user()->save();

        return Redirect::route('profile.edit');
    }

    /**
     * Delete the user's account.
     */
    public function destroy(Request $request): RedirectResponse
    {
        $request->validate([
            'password' => ['required', 'current_password'],
        ]);

        $user = $request->user();

        Auth::logout();

        $user->delete();

        $request->session()->invalidate();
        $request->session()->regenerateToken();

        return Redirect::to('/');
    }

    /**
     * Initiate Microsoft 365 OAuth connection.
     */
    public function connectMicrosoft(Request $request)
    {
        $user = $request->user();

        try {
            WebGraphHelper::initializeGraphForUserAuth($user);

            $redirectUri = route('profile.microsoft.callback');
            $state = Str::random(32);

            // Store state in session for verification
            $request->session()->put('microsoft_oauth_state', $state);

            $authorizationUrl = WebGraphHelper::getAuthorizationUrl($redirectUri, $state);

            return Inertia::location($authorizationUrl);

        } catch (\Exception $e) {
            Log::error('Microsoft OAuth initialization failed', [
                'user_id' => $user->id,
                'error' => $e->getMessage()
            ]);

            return Redirect::route('profile.edit')->with('status', 'Failed to initialize Microsoft 365 connection. Please try again.');
        }
    }

    /**
     * Handle Microsoft 365 OAuth callback.
     */
    public function microsoftCallback(Request $request): RedirectResponse
    {
        $user = $request->user();

        try {
            // Verify state parameter
            $storedState = $request->session()->get('microsoft_oauth_state');
            $receivedState = $request->get('state');

            if (!$storedState || $storedState !== $receivedState) {
                throw new \Exception('Invalid state parameter');
            }

            // Check for error response
            if ($request->has('error')) {
                $error = $request->get('error');
                $errorDescription = $request->get('error_description', 'Unknown error');
                throw new \Exception("OAuth error: {$error} - {$errorDescription}");
            }

            // Get authorization code
            $code = $request->get('code');
            if (!$code) {
                throw new \Exception('No authorization code received');
            }

            WebGraphHelper::initializeGraphForUserAuth($user);
            $redirectUri = route('profile.microsoft.callback');

            // Exchange code for tokens
            $tokenData = WebGraphHelper::handleCallback($code, $redirectUri);

            // Get user info from Microsoft
            $microsoftUser = WebGraphHelper::getUser();

            // Clean up session
            $request->session()->forget('microsoft_oauth_state');

            Log::info('Microsoft 365 connected successfully', [
                'user_id' => $user->id,
                'microsoft_user_id' => $user->microsoft_id
            ]);

            // Trigger initial contact sync if sync is enabled
            $statusMessage = 'Microsoft 365 account connected successfully!';
            /*if ($user->microsoft_contact_sync_enabled) {
                try {
                    $syncService = new ContactSyncService($user);
                    $syncResult = $syncService->syncAllContacts();

                    if ($syncResult['success']) {
                        $statusMessage .= " Synced {$syncResult['synced']} contacts to Microsoft 365.";
                        if ($syncResult['errors'] > 0) {
                            $statusMessage .= " ({$syncResult['errors']} contacts failed to sync)";
                        }
                    }
                } catch (\Exception $e) {
                    Log::error('Initial contact sync failed after Microsoft connection', [
                        'user_id' => $user->id,
                        'error' => $e->getMessage()
                    ]);
                    $statusMessage .= ' Contact sync encountered errors - check logs for details.';
                }
            }*/

            return Redirect::route('profile.edit')
                ->with('status', $statusMessage)
                ->with('tab', 'synced-accounts');

        } catch (\Exception $e) {
            Log::error('Microsoft OAuth callback failed', [
                'user_id' => $user->id,
                'error' => $e->getMessage(),
                'request_params' => $request->all()
            ]);

            // Clean up session
            $request->session()->forget('microsoft_oauth_state');

            return Redirect::route('profile.edit')
                ->with('status', 'Microsoft 365 connection failed: ' . $e->getMessage())
                ->with('tab', 'synced-accounts');
        }
    }

    /**
     * Disconnect Microsoft 365 account.
     */
    public function disconnectMicrosoft(Request $request): RedirectResponse
    {
        $user = $request->user();

        try {
            if ($user->hasMicrosoftConnected()) {
                WebGraphHelper::initializeGraphForUserAuth($user);
                WebGraphHelper::disconnectUser();

                Log::info('Microsoft 365 disconnected', ['user_id' => $user->id]);
            }

            return Redirect::route('profile.edit')
                ->with('status', 'Microsoft 365 account disconnected successfully.')
                ->with('tab', 'synced-accounts');

        } catch (\Exception $e) {
            Log::error('Microsoft disconnect failed', [
                'user_id' => $user->id,
                'error' => $e->getMessage()
            ]);

            return Redirect::route('profile.edit')->with('status', 'Failed to disconnect Microsoft 365. Please try again.');
        }
    }

    /**
     * Toggle contact syncing.
     */
    public function toggleContactSync(Request $request): RedirectResponse
    {
        $request->validate([
            'enable_contact_sync' => 'required|boolean',
        ]);

        $user = $request->user();
        $enabled = $request->boolean('enable_contact_sync');


        if (!$user->hasMicrosoftConnected()) {
            return Redirect::route('profile.edit')->with('status', 'Microsoft 365 must be connected to enable contact syncing.');
        }

        try {
            $user->update(['microsoft_contact_sync_enabled' => $enabled]);

            $status = $enabled ? 'enabled' : 'disabled';

            Log::info('Contact sync toggled', [
                'user_id' => $user->id,
                'enabled' => $enabled
            ]);

            return Redirect::route('profile.edit')
                ->with('status', "Contact syncing {$status} successfully.")
                ->with('tab', 'synced-accounts');

        } catch (\Exception $e) {
            Log::error('Contact sync toggle failed', [
                'user_id' => $user->id,
                'error' => $e->getMessage()
            ]);

            return Redirect::route('profile.edit')->with('status', 'Failed to update contact sync setting. Please try again.');
        }
    }
}
