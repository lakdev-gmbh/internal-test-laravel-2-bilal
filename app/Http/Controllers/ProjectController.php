<?php

namespace App\Http\Controllers;

use App\Models\Project;
use App\Models\User;
use App\Models\Website;
use App\Models\QuickLink;
use App\Services\YouTrackService;
use Illuminate\Foundation\Auth\Access\AuthorizesRequests;
use Illuminate\Foundation\Bus\DispatchesJobs;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Redirect;
use Illuminate\Validation\Rule;
use Inertia\Inertia;
use Inertia\Response;

class ProjectController extends Controller
{
    use AuthorizesRequests, DispatchesJobs;

    /**
     * Create a new controller instance.
     */
    public function __construct()
    {
        $this->middleware('auth');
    }

    /**
     * Display a listing of the resource.
     * Redirects to dashboard as all project viewing is now done there.
     */
    public function index(): RedirectResponse
    {
        return redirect()->route('dashboard');
    }

    /**
     * Show the form for creating a new resource.
     */
    public function create(): Response
    {
        // Only admins and project managers can create projects
        $this->authorize('create', Project::class);

        $projectManagers = User::whereHas('role', function ($query) {
            $query->where('name', 'Project Manager')->orWhere('name', 'Admin');
        })->get(['id', 'name', 'email']);

        $teamMembers = User::whereHas('role', function ($query) {
            $query->where('name', 'Developer')->orWhere('name', 'Project Manager')->orWhere('name', 'Admin');
        })->get(['id', 'name', 'email']);

        return Inertia::render('Projects/Create', [
            'projectManagers' => $projectManagers,
            'developers' => $teamMembers,
            'backupFtpsHostConfigured' => !empty(config('backup.ftps.host')),
        ]);
    }

    /**
     * Store a newly created resource in storage.
     */
    public function store(Request $request): RedirectResponse
    {
        // Only admins and project managers can create projects
        $this->authorize('create', Project::class);

        $validated = $request->validate([
            'name' => 'required|string|max:255',
            'description' => 'nullable|string',
            'ticket_system_id' => [
                'nullable',
                'string',
                'max:10',
                'regex:/^[A-Z0-9]*$/',
                $request->boolean('clockodo_sync_enabled') ? 'required' : 'nullable'
            ],
            'clockodo_sync_enabled' => 'nullable|boolean',
            'clockodo_rounding_minutes' => 'nullable|integer|min:1',
            'backup_slug' => [
                'nullable',
                'string',
                'max:255',
                'regex:/^[a-z0-9-]+$/',
                Rule::unique('projects', 'backup_slug'),
            ],
            'backup_ftps_user' => 'nullable|string|max:255',
            'backup_ftps_password' => 'nullable|string',
            'project_managers' => 'required|array|min:1',
            'project_managers.*' => 'exists:users,id',
            'team_members' => 'nullable|array',
            'team_members.*' => 'exists:users,id',
            'websites' => 'nullable|array',
            'websites.*.name' => 'required|string|max:255',
            'websites.*.url' => 'required|url|max:255',
            'websites.*.type' => 'required|string|max:255',
            'quick_links' => 'nullable|array',
            'quick_links.*.name' => 'required|string|max:255',
            'quick_links.*.url' => 'required|url|max:255',
            'quick_links.*.type' => 'required|string|max:255',
            'client_contacts' => 'nullable|array',
            'client_contacts.*.name' => 'required|string|max:255',
            'client_contacts.*.email' => 'nullable|email|max:255',
            'client_contacts.*.phone' => 'nullable|string|max:50',
            'client_contacts.*.slack_username' => 'nullable|string|max:255',
            'client_contacts.*.is_available_on_slack' => 'nullable|boolean',
            'client_contacts.*.position' => 'nullable|string|max:255',
            'client_contacts.*.notes' => 'nullable|string',
        ]);

        $backupSlug = $validated['backup_slug'] ?? null;
        $backupSlug = $backupSlug ? strtolower($backupSlug) : null;

        $project = Project::create([
            'name' => $validated['name'],
            'description' => $validated['description'],
            'ticket_system_id' => $validated['ticket_system_id'] ?? null,
            'clockodo_sync_enabled' => $validated['clockodo_sync_enabled'] ?? false,
            'clockodo_rounding_minutes' => $validated['clockodo_rounding_minutes'] ?? null,
            'backup_slug' => $backupSlug,
            'backup_ftps_user' => $validated['backup_ftps_user'] ?? null,
            'backup_ftps_password' => $validated['backup_ftps_password'] ?? null,
        ]);

        // Attach project managers
        foreach ($validated['project_managers'] as $userId) {
            $project->users()->attach($userId, ['is_project_manager' => true]);
        }

        // Attach team members
        if (isset($validated['team_members'])) {
            foreach ($validated['team_members'] as $userId) {
                // Make sure we don't add the same user twice
                if (!in_array($userId, $validated['project_managers'])) {
                    $project->users()->attach($userId, ['is_project_manager' => false]);
                }
            }
        }

        // Create websites
        if (isset($validated['websites']) && is_array($validated['websites'])) {
            foreach ($validated['websites'] as $websiteData) {
                Website::create([
                    'name' => $websiteData['name'],
                    'url' => $websiteData['url'],
                    'type' => $websiteData['type'],
                    'project_id' => $project->id,
                    'status_data' => ['status' => 'grey', 'availability' => false], // Default to grey status
                ]);
            }
        }

        // Create quick links
        if (isset($validated['quick_links']) && is_array($validated['quick_links'])) {
            foreach ($validated['quick_links'] as $linkData) {
                QuickLink::create([
                    'name' => $linkData['name'],
                    'url' => $linkData['url'],
                    'type' => $linkData['type'],
                    'project_id' => $project->id,
                ]);
            }
        }

        // Create client contacts
        if (isset($validated['client_contacts']) && is_array($validated['client_contacts'])) {
            foreach ($validated['client_contacts'] as $contactData) {
                $project->clientContacts()->create([
                    'name' => $contactData['name'],
                    'email' => $contactData['email'] ?? null,
                    'phone' => $contactData['phone'] ?? null,
                    'slack_username' => $contactData['slack_username'] ?? null,
                    'is_available_on_slack' => $contactData['is_available_on_slack'] ?? false,
                    'position' => $contactData['position'] ?? null,
                    'notes' => $contactData['notes'] ?? null,
                ]);
            }
        }

        return Redirect::route('dashboard')->with('success', 'Project created successfully.');
    }

    /**
     * Display the specified resource.
     */
    public function show(Project $project): Response
    {
        // Check if user can view this project
        $this->authorize('view', $project);

        $project->load([
            'projectManagers:id,name,email',
            'teamMembers:id,name,email',
            'websites',
            'quickLinks',
            'clientContacts',
        ]);

        // Fetch tickets if project has ticket system ID
        $tickets = [];
        $ticketCount = 0;
        $openCount = 0;
        $planningTickets = [];
        $openTickets = [];
        $otherTickets = [];
        $planningCount = 0;
        $otherCount = 0;
        if ($project->ticket_system_id) {
            $youTrackService = new YouTrackService();
            $ticketData = $youTrackService->fetchProjectTickets($project->ticket_system_id);
            $tickets = $ticketData['tickets'] ?? [];
            $ticketCount = $ticketData['count'] ?? 0;
            $openCount = $ticketData['open_count'] ?? 0;
            $planningTickets = $ticketData['planning_tickets'] ?? [];
            $openTickets = $ticketData['open_tickets'] ?? [];
            $otherTickets = $ticketData['other_tickets'] ?? [];
            $planningCount = $ticketData['planning_count'] ?? 0;
            $otherCount = $ticketData['other_count'] ?? 0;
        }

        return Inertia::render('Projects/Show', [
            'project' => $project,
            'tickets' => $tickets,
            'ticketCount' => $ticketCount,
            'openCount' => $openCount,
            'planningTickets' => $planningTickets,
            'openTickets' => $openTickets,
            'otherTickets' => $otherTickets,
            'planningCount' => $planningCount,
            'otherCount' => $otherCount,
            'youTrackUrl' => $youTrackService?->getYouTrackUrl() ?? null,
        ]);
    }


    /**
     * Show the form for editing the specified resource.
     */
    public function edit(Project $project): Response
    {
        // Check if user can edit this project
        $this->authorize('update', $project);

        $project->load([
            'projectManagers:id,name,email',
            'teamMembers:id,name,email',
        ]);

        $projectManagers = User::whereHas('role', function ($query) {
            $query->where('name', 'Project Manager')->orWhere('name', 'Admin');
        })->get(['id', 'name', 'email']);

        $teamMembers = User::whereHas('role', function ($query) {
            $query->where('name', 'Developer')->orWhere('name', 'Project Manager')->orWhere('name', 'Admin');
        })->get(['id', 'name', 'email']);

        return Inertia::render('Projects/Edit', [
            'project' => $project,
            'projectManagers' => $projectManagers,
            'developers' => $teamMembers,
            'backupFtpsHostConfigured' => !empty(config('backup.ftps.host')),
        ]);
    }

    /**
     * Update the specified resource in storage.
     */
    public function update(Request $request, Project $project): RedirectResponse
    {
        // Check if user can edit this project
        $this->authorize('update', $project);

        $validated = $request->validate([
            'name' => 'required|string|max:255',
            'description' => 'nullable|string',
            'ticket_system_id' => [
                'nullable',
                'string',
                'max:10',
                'regex:/^[A-Z0-9]*$/',
                $request->boolean('clockodo_sync_enabled') ? 'required' : 'nullable'
            ],
            'clockodo_sync_enabled' => 'nullable|boolean',
            'clockodo_rounding_minutes' => 'nullable|integer|min:1',
            'backup_slug' => [
                'nullable',
                'string',
                'max:255',
                'regex:/^[a-z0-9-]+$/',
                Rule::unique('projects', 'backup_slug')->ignore($project->id),
                function ($attribute, $value, $fail) use ($project) {
                    if ($project->backup_slug && $value && $value !== $project->backup_slug) {
                        $fail('Backup slug cannot be changed once set.');
                    }
                },
            ],
            'backup_ftps_user' => 'nullable|string|max:255',
            'backup_ftps_password' => 'nullable|string',
            'project_managers' => 'required|array|min:1',
            'project_managers.*' => 'exists:users,id',
            'team_members' => 'nullable|array',
            'team_members.*' => 'exists:users,id',
        ]);

        $backupSlug = $validated['backup_slug'] ?? null;
        $backupSlug = $backupSlug ? strtolower($backupSlug) : null;

        $updateData = [
            'name' => $validated['name'],
            'description' => $validated['description'],
            'ticket_system_id' => $validated['ticket_system_id'] ?? null,
            'clockodo_sync_enabled' => $validated['clockodo_sync_enabled'] ?? false,
            'clockodo_rounding_minutes' => $validated['clockodo_rounding_minutes'] ?? null,
        ];

        if ($backupSlug !== null) {
            $updateData['backup_slug'] = $backupSlug;
        }

        if (array_key_exists('backup_ftps_user', $validated)) {
            $updateData['backup_ftps_user'] = $validated['backup_ftps_user'] ?: null;
        }

        if (!empty($validated['backup_ftps_password'] ?? null)) {
            $updateData['backup_ftps_password'] = $validated['backup_ftps_password'];
        }

        $project->update($updateData);

        // Detach all existing users
        $project->users()->detach();

        // Attach project managers
        foreach ($validated['project_managers'] as $userId) {
            $project->users()->attach($userId, ['is_project_manager' => true]);
        }

        // Attach team members
        if (isset($validated['team_members'])) {
            foreach ($validated['team_members'] as $userId) {
                // Make sure we don't add the same user twice
                if (!in_array($userId, $validated['project_managers'])) {
                    $project->users()->attach($userId, ['is_project_manager' => false]);
                }
            }
        }

        return Redirect::route('projects.show', $project)->with('success', 'Project updated successfully.');
    }

    /**
     * Remove the specified resource from storage.
     */
    public function destroy(Project $project): RedirectResponse
    {
        // Check if user can delete this project
        $this->authorize('delete', $project);

        $project->delete();

        return Redirect::route('dashboard')->with('success', 'Project deleted successfully.');
    }

    /**
     * Search tickets with custom query
     */
    public function searchTickets(Request $request, Project $project)
    {
        // Check if user can view this project
        $this->authorize('view', $project);

        if (!$project->ticket_system_id) {
            return response()->json([
                'success' => false,
                'error' => 'No ticket system ID configured for this project',
                'tickets' => [],
                'count' => 0
            ]);
        }

        $customQuery = $request->input('query', '');

        $youTrackService = new YouTrackService();
        $ticketData = $youTrackService->fetchProjectTickets($project->ticket_system_id, $customQuery);

        return response()->json([
            'success' => $ticketData['success'] ?? false,
            'tickets' => $ticketData['tickets'] ?? [],
            'count' => $ticketData['count'] ?? 0,
            'open_count' => $ticketData['open_count'] ?? 0,
            'planning_tickets' => $ticketData['planning_tickets'] ?? [],
            'open_tickets' => $ticketData['open_tickets'] ?? [],
            'other_tickets' => $ticketData['other_tickets'] ?? [],
            'planning_count' => $ticketData['planning_count'] ?? 0,
            'other_count' => $ticketData['other_count'] ?? 0,
            'query' => $ticketData['query'] ?? '',
            'error' => $ticketData['error'] ?? null,
            'fetched_at' => $ticketData['fetched_at'] ?? now()->toISOString(),
            'youTrackUrl' => $youTrackService->getYouTrackUrl(),
        ]);
    }
}
