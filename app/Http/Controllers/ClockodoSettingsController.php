<?php

namespace App\Http\Controllers;

use App\Models\ClockodoSettings;
use App\Models\Project;
use App\Models\Role;
use Illuminate\Foundation\Auth\Access\AuthorizesRequests;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\Redirect;
use Inertia\Inertia;
use Inertia\Response;

class ClockodoSettingsController extends Controller
{
    use AuthorizesRequests;

    public function __construct()
    {
        $this->middleware('auth');
    }

    public function edit(): Response
    {
        $this->authorizeAdmin();

        $settings = ClockodoSettings::getInstance();

        $clockodoProjects = [];
        if ($settings->isProjectsCacheStale() && !empty(config('services.clockodo.api_token')) && !empty(config('services.clockodo.user_email'))) {

            // NOT IMPLEMENTED / REMOVED
        } else {
            $clockodoProjects = $settings->getCachedProjects();
        }

        $envStatus = [
            'clockodo_api_token' => !empty(config('services.clockodo.api_token')),
            'clockodo_user_mail' => !empty(config('services.clockodo.user_email')),
            'youtrack_base_url' => !empty(config('services.youtrack.base_url')),
            'youtrack_api_token' => !empty(config('services.youtrack.api_token')),
        ];

        $clockodoEnabledProjects = Project::where('clockodo_sync_enabled', true)
            ->select('id', 'name', 'clockodo_rounding_minutes', 'ticket_system_id')
            ->orderBy('name')
            ->get();

        return Inertia::render('Settings/Clockodo', [
            'settings' => $settings,
            'envStatus' => $envStatus,
            'clockodoProjects' => $clockodoProjects,
            'clockodoEnabledProjects' => $clockodoEnabledProjects,
            'projectsCacheUpdatedAt' => $settings->projects_cache_updated_at?->toISOString(),
        ]);
    }

    public function update(Request $request): RedirectResponse
    {
        $this->authorizeAdmin();

        $validated = $request->validate([
            'log_clockodo_ids' => 'nullable|boolean',
            'enforced_clockodo_projects' => 'nullable|array',
            'enforced_clockodo_projects.*' => 'integer',
            'ignored_clockodo_projects' => 'nullable|array',
            'ignored_clockodo_projects.*' => 'integer',
            'default_rounding_minutes' => 'required|integer|min:1',
            'backup_email' => 'nullable|email',
            'start_hour' => 'required|integer|min:0|max:23',
            'end_hour' => 'required|integer|min:1|max:48',
            'timezone' => 'required|string|max:50',
        ]);

        $settings = ClockodoSettings::getInstance();
        $settings->update([
            'log_clockodo_ids' => $validated['log_clockodo_ids'] ?? false,
            'enforced_clockodo_projects' => $validated['enforced_clockodo_projects'] ?? [],
            'ignored_clockodo_projects' => $validated['ignored_clockodo_projects'] ?? [],
            'default_rounding_minutes' => $validated['default_rounding_minutes'],
            'backup_email' => $validated['backup_email'],
            'start_hour' => $validated['start_hour'],
            'end_hour' => $validated['end_hour'],
            'timezone' => $validated['timezone'],
        ]);

        return Redirect::route('settings.clockodo.edit')->with('success', 'Clockodo settings updated successfully.');
    }

    public function refreshProjects(): RedirectResponse
    {
        $this->authorizeAdmin();

        // NOT IMPLEMENTED / REMOVED
        return Redirect::route('settings.clockodo.edit')
            ->with('error', 'Failed to refresh projects: ');
    }

    private function authorizeAdmin(): void
    {
        $user = Auth::user();
        $adminRoleId = Role::where('name', 'Admin')->value('id');

        if ($user->role_id !== $adminRoleId) {
            abort(403, 'Only administrators can access Clockodo settings.');
        }
    }
}
