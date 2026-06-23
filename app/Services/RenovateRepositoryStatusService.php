<?php

namespace App\Services;

/**
 * RenovateRepositoryStatusService (STUB)
 *
 * The real implementation parses a repository entry from Renovate's report file
 * and derives a UI-friendly summary (dependency normalization, update
 * classification, problem health-scoring, overall health calculation). All of
 * that proprietary logic has been removed and replaced with deterministic dummy
 * data so the application runs end-to-end in the UI without exposing internal
 * business logic.
 *
 * The public method signature and return shape are unchanged, so the model
 * accessor and the frontend continue to work as before.
 */
class RenovateRepositoryStatusService
{
    /**
     * Build a UI-friendly summary from a single repository entry in Renovate's report file.
     *
     * STUB: ignores the report contents and returns dummy data. Still returns
     * null when no report data is present, so links without an ingested report
     * render as before.
     */
    public function summarize(?array $repositoryStatus): ?array
    {
        if (empty($repositoryStatus) || ! is_array($repositoryStatus)) {
            return null;
        }

        $dependencies = $this->dummyDependencies();

        $managerGroups = collect($dependencies)
            ->groupBy('manager')
            ->map(function ($managerDependencies, $manager) {
                $managerDependencies = array_values($managerDependencies->all());

                return [
                    'manager' => $manager,
                    'dependency_count' => count($managerDependencies),
                    'dependencies_with_updates_count' => count($managerDependencies),
                    'security_updates_count' => count(array_filter($managerDependencies, fn (array $dependency) => $dependency['has_security_fix'])),
                    'major_updates_count' => count(array_filter($managerDependencies, fn (array $dependency) => $dependency['has_major_update'])),
                    'non_breaking_updates_count' => count(array_filter($managerDependencies, fn (array $dependency) => $dependency['has_non_breaking_update'])),
                    'dependencies' => $managerDependencies,
                ];
            })
            ->values()
            ->all();

        $problems = [
            [
                'level' => 50,
                'message' => 'Sample problem for demo purposes',
                'github_deps' => [],
                'affects_health' => true,
            ],
        ];

        $securityUpdatesCount = count(array_filter($dependencies, fn (array $dependency) => $dependency['has_security_fix']));
        $majorUpdatesCount = count(array_filter($dependencies, fn (array $dependency) => $dependency['has_major_update']));
        $nonBreakingUpdatesCount = count(array_filter($dependencies, fn (array $dependency) => $dependency['has_non_breaking_update']));

        return [
            'dependency_count' => count($dependencies),
            'package_file_count' => 1,
            'manager_counts' => ['npm' => count($dependencies)],
            'dependencies_with_updates_count' => count($dependencies),
            'security_updates_count' => $securityUpdatesCount,
            'major_updates_count' => $majorUpdatesCount,
            'minor_updates_count' => count(array_filter($dependencies, fn (array $dependency) => $dependency['has_minor_update'])),
            'patch_updates_count' => count(array_filter($dependencies, fn (array $dependency) => $dependency['has_patch_update'])),
            'non_breaking_updates_count' => $nonBreakingUpdatesCount,
            'skipped_count' => 0,
            'problems_count' => count($problems),
            'health_problems_count' => count(array_filter($problems, fn (array $problem) => $problem['affects_health'])),
            'problems' => $problems,
            'manager_groups' => $managerGroups,
            'overall_health' => $securityUpdatesCount > 0 ? 3 : 1,
            'dependencies' => $dependencies,
        ];
    }

    /**
     * STUB: deterministic dummy dependencies covering the update variants
     * (security fix, major, minor, patch) so the UI renders all badge states.
     */
    private function dummyDependencies(): array
    {
        return [
            $this->dummyDependency('example/security-lib', 'npm', [
                'current_version' => '1.2.0',
                'has_security_fix' => true,
                'has_major_update' => true,
                'security_fix_version' => '1.2.1',
                'next_major_version' => '2.0.0',
            ]),
            $this->dummyDependency('example/ui-kit', 'npm', [
                'current_version' => '3.4.1',
                'has_minor_update' => true,
                'non_breaking_updates' => [['type' => 'minor', 'version' => '3.5.0']],
            ]),
            $this->dummyDependency('example/utils', 'npm', [
                'current_version' => '0.9.3',
                'has_patch_update' => true,
                'non_breaking_updates' => [['type' => 'patch', 'version' => '0.9.4']],
            ]),
        ];
    }

    /**
     * Build a single dummy dependency entry with all expected keys.
     */
    private function dummyDependency(string $name, string $manager, array $overrides = []): array
    {
        $nonBreakingUpdates = $overrides['non_breaking_updates'] ?? [];

        return array_merge([
            'name' => $name,
            'package_name' => $name,
            'manager' => $manager,
            'dep_type' => 'dependencies',
            'current_requirement' => $overrides['current_version'] ?? null,
            'current_version' => $overrides['current_version'] ?? null,
            'current_version_timestamp' => null,
            'source_url' => null,
            'registry_url' => null,
            'skip_reason' => null,
            'warnings' => [],
            'non_breaking_updates' => $nonBreakingUpdates,
            'next_patch_version' => null,
            'next_minor_version' => null,
            'next_major_version' => null,
            'security_fix_version' => null,
            'has_patch_update' => false,
            'has_minor_update' => false,
            'has_major_update' => false,
            'has_non_breaking_update' => ! empty($nonBreakingUpdates),
            'has_security_fix' => false,
            'has_updates' => true,
        ], array_diff_key($overrides, ['non_breaking_updates' => null]));
    }
}
