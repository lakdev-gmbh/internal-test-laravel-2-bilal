<?php

namespace App\Http\Controllers;

use App\Models\Project;
use App\Models\Website;
use App\Services\WebsiteStatusService;
use Illuminate\Foundation\Auth\Access\AuthorizesRequests;
use Illuminate\Foundation\Bus\DispatchesJobs;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Redirect;
use Inertia\Inertia;
use Inertia\Response;

class WebsiteController extends Controller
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
     */
    public function index(Project $project): Response
    {
        // Check if user can view this project
        $this->authorize('view', $project);

        $websites = $project->websites;

        return Inertia::render('Websites/Index', [
            'project' => $project,
            'websites' => $websites,
        ]);
    }

    /**
     * Show the form for creating a new resource.
     */
    public function create(Project $project): Response
    {
        // Check if user can update this project
        $this->authorize('update', $project);

        return Inertia::render('Websites/Create', [
            'project' => $project,
            'websiteTypes' => ['Drupal', 'Laravel', 'WordPress', 'Other'],
        ]);
    }

    /**
     * Store a newly created resource in storage.
     */
    public function store(Request $request, Project $project): RedirectResponse
    {
        // Check if user can update this project
        $this->authorize('update', $project);

        $validated = $request->validate([
            'name' => 'required|string|max:255',
            'url' => 'required|url|max:255',
            'type' => 'required|string|max:255',
            'status_checking_enabled' => 'boolean',
            'status_password' => 'nullable|string|max:255|required_if:backup_enabled,1',
            'backup_enabled' => 'boolean',
            'backup_daily_count' => 'required|integer|min:0',
            'backup_weekly_count' => 'required|integer|min:0',
            'backup_monthly_count' => 'required|integer|min:0',
        ]);

        $project->websites()->create($validated);

        return Redirect::route('projects.show', $project)
            ->with('success', 'Website added successfully.');
    }

    /**
     * Display the specified resource.
     */
    public function show(Project $project, Website $website): Response
    {
        // Check if website belongs to project
        if ($website->project_id !== $project->id) {
            abort(404);
        }

        // Check if user can view this project
        $this->authorize('view', $project);

        return Inertia::render('Websites/Show', [
            'project' => $project,
            'website' => $website,
        ]);
    }

    /**
     * Show the form for editing the specified resource.
     */
    public function edit(Project $project, Website $website): Response
    {
        // Check if website belongs to project
        if ($website->project_id !== $project->id) {
            abort(404);
        }

        // Check if user can update this project
        $this->authorize('update', $project);

        return Inertia::render('Websites/Edit', [
            'project' => $project,
            'website' => $website,
            'websiteTypes' => ['Drupal', 'Laravel', 'WordPress', 'Other'],
            'projectBackupReady' => !empty($project->backup_ftps_user) && !empty($project->backup_ftps_password),
        ]);
    }

    /**
     * Update the specified resource in storage.
     */
    public function update(Request $request, Project $project, Website $website): RedirectResponse
    {
        // Check if website belongs to project
        if ($website->project_id !== $project->id) {
            abort(404);
        }

        // Check if user can update this project
        $this->authorize('update', $project);

        $validated = $request->validate([
            'name' => 'required|string|max:255',
            'url' => 'required|url|max:255',
            'type' => 'required|string|max:255',
            'status_checking_enabled' => 'boolean',
            'status_password' => 'nullable|string|max:255|required_if:backup_enabled,1',
            'backup_enabled' => 'boolean',
            'backup_daily_count' => 'required|integer|min:0',
            'backup_weekly_count' => 'required|integer|min:0',
            'backup_monthly_count' => 'required|integer|min:0',
        ]);

        $website->update($validated);

        return Redirect::route('projects.websites.show', [$project, $website])
            ->with('success', 'Website updated successfully.');
    }

    /**
     * Remove the specified resource from storage.
     */
    public function destroy(Project $project, Website $website): RedirectResponse
    {
        // Check if website belongs to project
        if ($website->project_id !== $project->id) {
            abort(404);
        }

        // Check if user can update this project
        $this->authorize('update', $project);

        $website->delete();

        return Redirect::route('projects.show', $project)
            ->with('success', 'Website deleted successfully.');
    }

    /**
     * Update the website status from API.
     */
    public function updateStatus(Project $project, Website $website, WebsiteStatusService $statusService): RedirectResponse
    {
        // Check if website belongs to project
        if ($website->project_id !== $project->id) {
            abort(404);
        }

        // Check if user can view this project
        $this->authorize('view', $project);

        try {
            $statusService->updateStatus($website);

            return Redirect::route('projects.websites.show', [$project, $website])
                ->with('success', 'Website status updated successfully.');

        } catch (\Exception $e) {
            Log::error('Failed to update website status', [
                'website_id' => $website->id,
                'error' => $e->getMessage(),
            ]);

            return Redirect::route('projects.websites.show', [$project, $website])
                ->with('error', 'Failed to update website status: ' . $e->getMessage());
        }
    }
}
