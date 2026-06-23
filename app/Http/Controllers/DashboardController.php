<?php

namespace App\Http\Controllers;

use App\Models\Project;
use App\Models\Role;
use App\Services\YouTrackService;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\DB;
use Inertia\Inertia;
use Inertia\Response;

class DashboardController extends Controller
{
    /**
     * Create a new controller instance.
     */
    public function __construct()
    {
        $this->middleware('auth');
    }

    /**
     * Display the dashboard.
     */
    public function index(): Response
    {
        $user = Auth::user();

        // Get admin and project manager role IDs
        $adminRoleId = Role::where('name', 'Admin')->value('id');
        $pmRoleId = Role::where('name', 'Project Manager')->value('id');

        // If admin or project manager, show all projects
        if ($user->role_id == $adminRoleId || $user->role_id == $pmRoleId) {
            // Get all projects with website status information
            $recentProjects = Project::with([
                'projectManagers:id,name,email',
                'teamMembers:id,name,email',
                'websites',
                'quickLinks'
            ])
            ->withCount('websites')
            ->withCount('quickLinks')
            ->get()
            ->map(function ($project) {
                $project->status = $this->getProjectStatus($project);
                // Add ticket count if project has ticket system ID
                $project->ticket_count = 0;
                if ($project->ticket_system_id) {
                    $youTrackService = new YouTrackService;
                    $project->ticket_count = $youTrackService->getCachedTicketCount($project->ticket_system_id);
                }

                return $project;
            })
            ->sortBy(function ($project) {
                // Sort by status priority: red (1), yellow (2), green (3), grey (4)
                $statusPriority = [
                    'red' => 1,
                    'yellow' => 2,
                    'green' => 3,
                    'grey' => 4
                ];
                return $statusPriority[$project->status];
            })
            ->values();
        } else {
            // If developer, only show projects they are part of
            $projectIds = DB::table('project_user')
                ->where('user_id', $user->id)
                ->pluck('project_id');

            $recentProjects = Project::whereIn('id', $projectIds)
                ->with([
                    'projectManagers:id,name,email',
                    'teamMembers:id,name,email',
                    'websites',
                    'quickLinks'
                ])
                ->withCount('websites')
                ->withCount('quickLinks')
                ->get()
                ->map(function ($project) {
                    $project->status = $this->getProjectStatus($project);

                    // Add ticket count if project has ticket system ID
                    $project->ticket_count = 0;
                    if ($project->ticket_system_id) {
                        $youTrackService = new YouTrackService;
                        $project->ticket_count = $youTrackService->getCachedTicketCount($project->ticket_system_id);
                    }

                    return $project;
                })
                ->sortBy(function ($project) {
                    // Sort by status priority: red (1), yellow (2), green (3), grey (4)
                    $statusPriority = [
                        'red' => 1,
                        'yellow' => 2,
                        'green' => 3,
                        'grey' => 4
                    ];
                    return $statusPriority[$project->status];
                })
                ->values();
        }

        return Inertia::render('Dashboard', [
            'recentProjects' => $recentProjects,
        ]);
    }

    private function getProjectStatus(Project $project): string
    {
        $worstLevel = 1;
        $hasKnownStatus = false;
        $hasMonitoredSources = false;
        $hasPausedWebsites = false;

        foreach ($project->websites as $website) {
            $websiteHealth = $website->processed_status_data['overall_health'] ?? 0;

            if ($websiteHealth === -1) {
                $hasPausedWebsites = true;

                continue;
            }

            $hasMonitoredSources = true;
            if ($websiteHealth > 0) {
                $hasKnownStatus = true;
                $worstLevel = max($worstLevel, $websiteHealth);
            }
        }

        foreach ($project->quickLinks->where('type', 'GitLab') as $quickLink) {
            $hasMonitoredSources = true;
            $repositoryHealth = $quickLink->processed_repo_status_data['overall_health'] ?? 0;
            if ($repositoryHealth > 0) {
                $hasKnownStatus = true;
                $worstLevel = max($worstLevel, $repositoryHealth);
            }
        }

        if (! $hasMonitoredSources && $hasPausedWebsites) {
            return 'grey';
        }

        if (! $hasMonitoredSources || ! $hasKnownStatus) {
            return 'grey';
        }

        return match ($worstLevel) {
            3 => 'red',
            2 => 'yellow',
            default => 'green',
        };
    }
}
