<?php

namespace App\Http\Controllers;

use App\Models\Project;
use App\Models\ClientContact;
use App\Services\ContactSyncService;
use Illuminate\Http\Request;
use Illuminate\Http\RedirectResponse;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Redirect;
use Inertia\Inertia;
use Inertia\Response;

class ClientContactController extends Controller
{
    /**
     * Create a new controller instance.
     */
    public function __construct()
    {
        $this->middleware('auth');
    }
    
    /**
     * Display a listing of the client contacts for a project.
     */
    public function index(Project $project): Response
    {
        // Check if user can view this project
        $this->authorize('view', $project);
        
        $project->load('clientContacts');
        
        return Inertia::render('Projects/ClientContacts/Index', [
            'project' => $project,
            'client_contacts' => $project->clientContacts,
        ]);
    }

    /**
     * Show the form for creating a new client contact.
     */
    public function create(Project $project): Response
    {
        // Check if user can update this project
        $this->authorize('update', $project);
        
        return Inertia::render('Projects/ClientContacts/Create', [
            'project' => $project,
        ]);
    }

    /**
     * Store a newly created client contact in storage.
     */
    public function store(Request $request, Project $project): RedirectResponse
    {
        // Check if user can update this project
        $this->authorize('update', $project);
        
        $validated = $request->validate([
            'name' => 'required|string|max:255',
            'email' => 'nullable|email|max:255',
            'phone' => 'nullable|string|max:50',
            'slack_user_id' => 'nullable|string|max:255',
            'is_available_on_slack' => 'nullable|boolean',
            'position' => 'nullable|string|max:255',
            'notes' => 'nullable|string',
        ]);
        
        $contact = $project->clientContacts()->create($validated);
        
        // Trigger Microsoft 365 sync if enabled for the user
        $this->syncContactToMicrosoft($request->user(), $contact, 'created');
        
        return Redirect::route('projects.show', $project->id)
            ->with('success', 'Client contact created successfully.');
    }

    /**
     * Display the specified client contact.
     */
    public function show(Project $project, ClientContact $clientContact): Response
    {
        // Check if user can view this project
        $this->authorize('view', $project);
        
        // Check if the client contact belongs to the project
        if ($clientContact->project_id !== $project->id) {
            abort(404);
        }
        
        return Inertia::render('Projects/ClientContacts/Show', [
            'project' => $project,
            'client_contact' => $clientContact,
        ]);
    }

    /**
     * Show the form for editing the specified client contact.
     */
    public function edit(Project $project, ClientContact $clientContact): Response
    {
        // Check if user can update this project
        $this->authorize('update', $project);
        
        // Check if the client contact belongs to the project
        if ($clientContact->project_id !== $project->id) {
            abort(404);
        }
        
        return Inertia::render('Projects/ClientContacts/Edit', [
            'project' => $project,
            'client_contact' => $clientContact,
        ]);
    }

    /**
     * Update the specified client contact in storage.
     */
    public function update(Request $request, Project $project, ClientContact $clientContact): RedirectResponse
    {
        // Check if user can update this project
        $this->authorize('update', $project);
        
        // Check if the client contact belongs to the project
        if ($clientContact->project_id !== $project->id) {
            abort(404);
        }
        
        $validated = $request->validate([
            'name' => 'required|string|max:255',
            'email' => 'nullable|email|max:255',
            'phone' => 'nullable|string|max:50',
            'slack_user_id' => 'nullable|string|max:255',
            'is_available_on_slack' => 'nullable|boolean',
            'position' => 'nullable|string|max:255',
            'notes' => 'nullable|string',
        ]);
        
        $clientContact->update($validated);
        
        // Trigger Microsoft 365 sync if enabled for the user
        $this->syncContactToMicrosoft($request->user(), $clientContact, 'updated');
        
        return Redirect::route('projects.show', $project->id)
            ->with('success', 'Client contact updated successfully.');
    }

    /**
     * Remove the specified client contact from storage.
     */
    public function destroy(Project $project, ClientContact $clientContact): RedirectResponse
    {
        // Check if user can update this project
        $this->authorize('update', $project);
        
        // Check if the client contact belongs to the project
        if ($clientContact->project_id !== $project->id) {
            abort(404);
        }
        
        $clientContact->delete();
        
        return Redirect::route('projects.show', $project->id)
            ->with('success', 'Client contact deleted successfully.');
    }

    /**
     * Sync contact to Microsoft 365 if enabled.
     */
    private function syncContactToMicrosoft($user, ClientContact $contact, string $action): void
    {
        if (!$user->hasMicrosoftConnected() || !$user->microsoft_contact_sync_enabled) {
            return;
        }

        try {
            $syncService = new ContactSyncService($user);
            $syncService->syncContact($contact);
            
            Log::info("Contact {$action} and synced to Microsoft", [
                'user_id' => $user->id,
                'contact_id' => $contact->id,
                'contact_name' => $contact->name,
                'action' => $action
            ]);
        } catch (\Exception $e) {
            Log::error("Failed to sync contact to Microsoft after {$action}", [
                'user_id' => $user->id,
                'contact_id' => $contact->id,
                'contact_name' => $contact->name,
                'action' => $action,
                'error' => $e->getMessage()
            ]);
            // Don't throw - we don't want sync failures to break the main operation
        }
    }
}
