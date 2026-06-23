<?php

namespace App\Services;

use App\Models\QuickLink;

class RenovateReportImportService
{
    /**
     * Import a full Renovate report file and map repositories to matching repo quick links.
     */
    public function import(array $payload): array
    {
        $quickLinksByRepositoryPath = QuickLink::query()
            ->where('type', 'GitLab')
            ->get()
            ->filter(fn (QuickLink $quickLink) => ! empty($quickLink->repository_path))
            ->groupBy(fn (QuickLink $quickLink) => $quickLink->repository_path);

        $matchedRepositories = [];
        $unmatchedRepositories = [];
        $updatedQuickLinks = 0;

        foreach (($payload['repositories'] ?? []) as $repositoryPath => $repositoryStatus) {
            $matches = $quickLinksByRepositoryPath->get($repositoryPath, collect());

            if ($matches->isEmpty()) {
                $unmatchedRepositories[] = $repositoryPath;

                continue;
            }

            foreach ($matches as $quickLink) {
                $quickLink->update([
                    'repo_status_data' => $repositoryStatus,
                    'repo_status_updated_at' => now(),
                ]);

                $updatedQuickLinks++;
            }

            $matchedRepositories[] = $repositoryPath;
        }

        return [
            'matched_repositories' => $matchedRepositories,
            'unmatched_repositories' => $unmatchedRepositories,
            'updated_quick_links' => $updatedQuickLinks,
        ];
    }
}
