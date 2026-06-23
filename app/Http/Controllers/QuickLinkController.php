<?php

namespace App\Http\Controllers;

use App\Models\Project;
use App\Models\QuickLink;
use Illuminate\Foundation\Auth\Access\AuthorizesRequests;
use Illuminate\Foundation\Bus\DispatchesJobs;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Redirect;
use Inertia\Inertia;
use Inertia\Response;

class QuickLinkController extends Controller
{
    use AuthorizesRequests, DispatchesJobs;

    private const LINK_TYPES = [
        'Documentation',
        'Agile Board',
        'Figma',
        'GitHub',
        'GitLab',
        'Bitbucket',
        'Other',
    ];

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

        $quickLinks = $project->quickLinks;

        return Inertia::render('QuickLinks/Index', [
            'project' => $project,
            'quickLinks' => $quickLinks,
        ]);
    }

    /**
     * Show the form for creating a new resource.
     */
    public function create(Project $project): Response
    {
        // Check if user can update this project
        $this->authorize('update', $project);

        return Inertia::render('QuickLinks/Create', [
            'project' => $project,
            'linkTypes' => self::LINK_TYPES,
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
            'url' => [
                'required',
                'url',
                'max:255',
                ...$this->gitLabRepositoryUrlRules($request),
            ],
            'type' => 'required|string|max:255',
        ]);

        $project->quickLinks()->create($validated);

        return Redirect::route('projects.show', $project)
            ->with('success', 'Quick link added successfully.');
    }

    /**
     * Display the specified resource.
     */
    public function show(Project $project, QuickLink $quickLink): Response
    {
        // Check if quick link belongs to project
        if ($quickLink->project_id !== $project->id) {
            abort(404);
        }

        // Check if user can view this project
        $this->authorize('view', $project);

        return Inertia::render('QuickLinks/Show', [
            'project' => $project,
            'quickLink' => $quickLink,
        ]);
    }

    /**
     * Show the form for editing the specified resource.
     */
    public function edit(Project $project, QuickLink $quickLink): Response
    {
        // Check if quick link belongs to project
        if ($quickLink->project_id !== $project->id) {
            abort(404);
        }

        // Check if user can update this project
        $this->authorize('update', $project);

        return Inertia::render('QuickLinks/Edit', [
            'project' => $project,
            'quickLink' => $quickLink,
            'linkTypes' => self::LINK_TYPES,
        ]);
    }

    /**
     * Update the specified resource in storage.
     */
    public function update(Request $request, Project $project, QuickLink $quickLink): RedirectResponse
    {
        // Check if quick link belongs to project
        if ($quickLink->project_id !== $project->id) {
            abort(404);
        }

        // Check if user can update this project
        $this->authorize('update', $project);

        $validated = $request->validate([
            'name' => 'required|string|max:255',
            'url' => [
                'required',
                'url',
                'max:255',
                ...$this->gitLabRepositoryUrlRules($request),
            ],
            'type' => 'required|string|max:255',
        ]);

        $quickLink->update($validated);

        return Redirect::route('projects.show', $project)
            ->with('success', 'Quick link updated successfully.');
    }

    /**
     * Remove the specified resource from storage.
     */
    public function destroy(Project $project, QuickLink $quickLink): RedirectResponse
    {
        // Check if quick link belongs to project
        if ($quickLink->project_id !== $project->id) {
            abort(404);
        }

        // Check if user can update this project
        $this->authorize('update', $project);

        $quickLink->delete();

        return Redirect::route('projects.show', $project)
            ->with('success', 'Quick link deleted successfully.');
    }

    private function gitLabRepositoryUrlRules(Request $request): array
    {
        return [
            function (string $attribute, mixed $value, \Closure $fail) use ($request) {
                if ($request->input('type') !== 'GitLab') {
                    return;
                }

                if (QuickLink::extractGitLabRepositoryPath((string) $value) === null) {
                    $fail('GitLab quick links must point to the root repository URL.');
                }
            },
        ];
    }
}
