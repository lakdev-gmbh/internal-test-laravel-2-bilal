<?php

namespace Tests\Feature;

use App\Models\Project;
use App\Models\QuickLink;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class RenovateReportImportTest extends TestCase
{
    use RefreshDatabase;

    public function test_it_imports_a_gitlab_renovate_report_into_matching_quick_links(): void
    {
        config()->set('services.renovate.username', 'renovate-sync');
        config()->set('services.renovate.password', 'password');

        $project = Project::create([
            'name' => 'Project Cockpit',
            'description' => 'Test project',
        ]);

        $quickLink = QuickLink::create([
            'name' => 'Repository',
            'url' => 'https://git.lakdev.de/lakdev/project-cockpit',
            'type' => 'GitLab',
            'project_id' => $project->id,
        ]);

        $payload = [
            'repositories' => [
                'lakdev/project-cockpit' => [
                    'problems' => [
                        [
                            'level' => 40,
                            'msg' => 'GitHub token is required for some dependencies',
                            'githubDeps' => ['php'],
                        ],
                    ],
                    'branches' => [],
                    'packageFiles' => [
                        'composer' => [[
                            'deps' => [
                                [
                                    'depName' => 'vendor/package-a',
                                    'packageName' => 'vendor/package-a',
                                    'depType' => 'require',
                                    'currentValue' => '^1.2',
                                    'lockedVersion' => '1.2.3',
                                    'currentVersion' => '1.2.3',
                                    'updates' => [
                                        [
                                            'updateType' => 'patch',
                                            'newVersion' => '1.2.4',
                                            'branchName' => 'renovate/vendor-package-a',
                                        ],
                                        [
                                            'updateType' => 'minor',
                                            'newVersion' => '1.3.0',
                                            'branchName' => 'renovate/vendor-package-a-minor',
                                        ],
                                        [
                                            'updateType' => 'major',
                                            'newVersion' => '2.0.0',
                                            'branchName' => 'renovate/vendor-package-a-major',
                                        ],
                                        [
                                            'updateType' => 'patch',
                                            'newVersion' => '1.2.5',
                                            'branchName' => 'renovate/vendor-package-a-vulnerability',
                                        ],
                                    ],
                                ],
                                [
                                    'depName' => 'php',
                                    'packageName' => 'containerbase/php-prebuild',
                                    'depType' => 'require',
                                    'currentValue' => '^8.2',
                                    'skipReason' => 'github-token-required',
                                    'updates' => [],
                                ],
                            ],
                        ]],
                    ],
                ],
            ],
        ];

        $authHeader = 'Basic '.base64_encode('renovate-sync:password');

        $response = $this->call(
            'POST',
            route('sync.renovate.report', ['platform' => 'gitlab']),
            [],
            [],
            [],
            [
                'CONTENT_TYPE' => 'application/json',
                'HTTP_ACCEPT' => 'application/json',
                'HTTP_AUTHORIZATION' => $authHeader,
                'PHP_AUTH_USER' => 'renovate-sync',
                'PHP_AUTH_PW' => 'password',
            ],
            json_encode($payload, JSON_THROW_ON_ERROR),
        );

        $response->assertOk()
            ->assertJson([
                'success' => true,
                'matched_repositories' => ['lakdev/project-cockpit'],
                'unmatched_repositories' => [],
                'updated_quick_links' => 1,
            ]);

        $quickLink->refresh();

        $this->assertSame('lakdev/project-cockpit', $quickLink->repository_path);
        $this->assertNotNull($quickLink->repo_status_updated_at);
        $this->assertSame(
            'GitHub token is required for some dependencies',
            $quickLink->repo_status_data['problems'][0]['msg'],
        );

        $processed = $quickLink->processed_repo_status_data;

        $this->assertSame(2, $processed['dependency_count']);
        $this->assertSame(1, $processed['dependencies_with_updates_count']);
        $this->assertSame(1, $processed['security_updates_count']);
        $this->assertSame(1, $processed['major_updates_count']);
        $this->assertSame(1, $processed['minor_updates_count']);
        $this->assertSame(1, $processed['patch_updates_count']);
        $this->assertSame(1, $processed['non_breaking_updates_count']);
        $this->assertSame(1, $processed['problems_count']);
        $this->assertSame(0, $processed['health_problems_count']);
        $this->assertSame(3, $processed['overall_health']);
        $this->assertCount(1, $processed['dependencies']);
        $this->assertCount(1, $processed['manager_groups']);
        $this->assertSame('composer', $processed['manager_groups'][0]['manager']);
        $this->assertSame(1, $processed['manager_groups'][0]['dependencies_with_updates_count']);
        $this->assertSame('1.2.5', $processed['dependencies'][0]['security_fix_version']);
        $this->assertCount(2, $processed['dependencies'][0]['non_breaking_updates']);
    }

    public function test_it_rejects_requests_without_valid_basic_auth(): void
    {
        config()->set('services.renovate.username', 'renovate-sync');
        config()->set('services.renovate.password', 'password');

        $response = $this->postJson(route('sync.renovate.report'), [
            'repositories' => [],
        ]);

        $response->assertUnauthorized();
    }

    public function test_it_requires_explicit_renovate_credentials_configuration(): void
    {
        config()->set('services.renovate.username', null);
        config()->set('services.renovate.password', null);

        $response = $this->postJson(route('sync.renovate.report', ['platform' => 'gitlab']), [
            'repositories' => [],
        ]);

        $response->assertStatus(503)
            ->assertJson([
                'error' => 'Renovate import credentials are not configured.',
            ]);
    }

    public function test_non_health_renovate_warnings_do_not_degrade_repository_health(): void
    {
        $project = Project::create([
            'name' => 'Warnings Only',
            'description' => 'Test project',
        ]);

        $quickLink = QuickLink::create([
            'name' => 'Repository',
            'url' => 'https://git.lakdev.de/lakdev/warnings-only',
            'type' => 'GitLab',
            'project_id' => $project->id,
            'repo_status_data' => [
                'problems' => [
                    [
                        'level' => 40,
                        'msg' => 'GitHub token is required for some dependencies',
                        'githubDeps' => ['php'],
                    ],
                ],
                'packageFiles' => [
                    'composer' => [[
                        'deps' => [
                            [
                                'depName' => 'php',
                                'packageName' => 'containerbase/php-prebuild',
                                'depType' => 'require',
                                'currentValue' => '^8.2',
                                'skipReason' => 'github-token-required',
                                'updates' => [],
                            ],
                        ],
                    ]],
                ],
            ],
        ]);

        $processed = $quickLink->processed_repo_status_data;

        $this->assertSame(1, $processed['problems_count']);
        $this->assertSame(0, $processed['health_problems_count']);
        $this->assertSame(1, $processed['overall_health']);
    }

    public function test_non_security_updates_do_not_degrade_repository_health(): void
    {
        $project = Project::create([
            'name' => 'Non Security Updates',
            'description' => 'Test project',
        ]);

        $quickLink = QuickLink::create([
            'name' => 'Repository',
            'url' => 'https://git.lakdev.de/lakdev/non-breaking-only',
            'type' => 'GitLab',
            'project_id' => $project->id,
            'repo_status_data' => [
                'problems' => [],
                'packageFiles' => [
                    'npm' => [[
                        'deps' => [
                            [
                                'depName' => 'example/package',
                                'packageName' => 'example/package',
                                'depType' => 'dependencies',
                                'currentValue' => '^1.2.0',
                                'lockedVersion' => '1.2.3',
                                'currentVersion' => '1.2.3',
                                'updates' => [
                                    [
                                        'updateType' => 'patch',
                                        'newVersion' => '1.2.4',
                                        'branchName' => 'renovate/example-package',
                                    ],
                                    [
                                        'updateType' => 'minor',
                                        'newVersion' => '1.3.0',
                                        'branchName' => 'renovate/example-package-minor',
                                    ],
                                    [
                                        'updateType' => 'major',
                                        'newVersion' => '2.0.0',
                                        'branchName' => 'renovate/example-package-major',
                                    ],
                                ],
                            ],
                        ],
                    ]],
                ],
            ],
        ]);

        $processed = $quickLink->processed_repo_status_data;

        $this->assertSame(1, $processed['non_breaking_updates_count']);
        $this->assertSame(1, $processed['major_updates_count']);
        $this->assertSame(0, $processed['security_updates_count']);
        $this->assertSame(0, $processed['health_problems_count']);
        $this->assertSame(1, $processed['overall_health']);
    }

    public function test_gitlab_repository_matching_ignores_non_repository_gitlab_urls(): void
    {
        config()->set('services.renovate.username', 'renovate-sync');
        config()->set('services.renovate.password', 'password');

        $project = Project::create([
            'name' => 'Non Repository Link',
            'description' => 'Test project',
        ]);

        QuickLink::create([
            'name' => 'Repository Tree Link',
            'url' => 'https://git.lakdev.de/lakdev/project-cockpit/-/tree/main',
            'type' => 'GitLab',
            'project_id' => $project->id,
        ]);

        $authHeader = 'Basic '.base64_encode('renovate-sync:password');

        $response = $this->call(
            'POST',
            route('sync.renovate.report', ['platform' => 'gitlab']),
            [],
            [],
            [],
            [
                'CONTENT_TYPE' => 'application/json',
                'HTTP_ACCEPT' => 'application/json',
                'HTTP_AUTHORIZATION' => $authHeader,
                'PHP_AUTH_USER' => 'renovate-sync',
                'PHP_AUTH_PW' => 'password',
            ],
            json_encode([
                'repositories' => [
                    'lakdev/project-cockpit' => [
                        'packageFiles' => [],
                    ],
                ],
            ], JSON_THROW_ON_ERROR),
        );

        $response->assertOk()
            ->assertJson([
                'matched_repositories' => [],
                'unmatched_repositories' => ['lakdev/project-cockpit'],
                'updated_quick_links' => 0,
            ]);
    }
}
