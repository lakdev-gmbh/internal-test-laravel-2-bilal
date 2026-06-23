<?php

namespace App\Services;

use App\Contracts\StatusDataProcessorInterface;
use App\Models\Website;

class DrupalStatusDataService implements StatusDataProcessorInterface
{

    /**
     * Project is missing security update(s).
     */
    const NOT_SECURE = 1;

    /**
     * Current release has been unpublished and is no longer available.
     */
    const REVOKED = 2;

    /**
     * Current release is no longer supported by the project maintainer.
     */
    const NOT_SUPPORTED = 3;

    /**
     * Project has a new release available, but it is not a security release.
     */
    const NOT_CURRENT = 4;

    /**
     * Project is up to date.
     */
    const CURRENT = 5;

    /**
     * Process Drupal status data and return standardized structure.
     *
     * @param Website $website
     * @return array
     */
    public function processStatusData(Website $website): array
    {
        if (empty($website->status_data)) {
            return $this->getDefaultProcessedData();
        }

        $errors = $this->getErrors($website);
        $warnings = $this->getWarnings($website);
        $outdatedModules = $this->getOutdatedModules($website);

        $data = [
            'core_status' => $this->getCoreStatusLevel($website),
            'contrib_status' => $this->getContribStatusLevel($website),
            'outdated_modules' => $outdatedModules,
            'outdated_modules_count' => count($outdatedModules),
            'errors' => $errors,
            'errors_count' => count($errors),
            'warnings' => $warnings,
            'warnings_count' => count($warnings),
            'overall_health' => $this->getOverallHealthLevel($website),
        ];

        return $data;
    }

    /**
     * Check if this processor supports the given website type.
     *
     * @param string $websiteType
     * @return bool
     */
    public function supports(string $websiteType): bool
    {
        return strtolower($websiteType) === 'drupal';
    }

    /**
     * Get default processed data structure for Drupal websites with no status data.
     *
     * @return array
     */
    private function getDefaultProcessedData(): array
    {
        return [
            'core_status' => 0,
            'contrib_status' => 0,
            'outdated_modules' => [],
            'outdated_modules_count' => 0,
            'errors' => [],
            'errors_count' => 0,
            'warnings' => [],
            'warnings_count' => 0,
            'overall_health' => 0,
        ];
    }

    /**
     * Get errors from Drupal status data.
     *
     * @param Website $website
     * @return array
     */
    private function getErrors(Website $website): array {
        return $this->getMessage($website, 'error');
    }

    /**
     * Get warnings from Drupal status data.
     *
     * @param Website $website
     * @return array
     */
    private function getWarnings(Website $website): array {
        return $this->getMessage($website, 'warning');
    }

    private function getMessage(Website $website, string $type): array {
        $messages = $website->status_data['messages'][$type] ?? [];

        return array_map(function ($message) use ($type) {
            $desc = $message['value'] ?? '';
            if (empty($desc) && isset($message['description']) && is_string($message['description'])) {
                $desc = $message['description'];
            }
            return [
                'title' => $message['title'] ?? $type,
                'description' => $desc,
            ];
        }, $messages);
    }

    /**
     * Check if Drupal website is available.
     *
     * @param Website $website
     * @return bool
     */
    private function getAvailability(Website $website): bool
    {
        // If we have projects data, assume the site is available
        return isset($website->status_data['projects']) && !empty($website->status_data['projects']);
    }

    private function mapStatusToLevel(int $status): int
    {
        switch ($status) {
            case self::CURRENT:
                return 1; // Green
            case self::NOT_CURRENT:
            case self::REVOKED:
                return 2; // Yellow
            case self::NOT_SUPPORTED:
            case self::NOT_SECURE:
                return 3; // Red
            default:
                return 0; // Unknown
        }
    }

    /**
     * Get Drupal core status as numeric level (1=green, 2=yellow, 3=red).
     *
     * @param Website $website
     * @return int
     */
    private function getCoreStatusLevel(Website $website): int
    {
        if (!$this->getAvailability($website)) {
            return 0; // Unknown if no data
        }

        // Find drupal core project in projects array
        return $this->mapStatusToLevel($website->status_data['projects']['drupal']['status'] ?? 0); // Unknown if core not found
    }

    /**
     * Get Drupal contrib modules/themes status level (1=green, 2=yellow, 3=red).
     *
     * @param Website $website
     * @return int
     */
    private function getContribStatusLevel(Website $website): int
    {
        if (!isset($website->status_data['projects'])) {
            return 0;
        }

        $worstLevel = 1; // Start with good
        $hasContrib = false;

        foreach ($website->status_data['projects'] as $project) {
            // Skip core projects
            if (isset($project['project_type']) && $project['project_type'] === 'core') {
                continue;
            }

            $hasContrib = true;
            $status = $project['status'] ?? 0;

            $level = $this->mapStatusToLevel($status);
            if ($level > $worstLevel) {
                $worstLevel = $level; // Update to worst found
            }

            // If we found critical, no need to continue
            if ($worstLevel === 3) {
                break;
            }
        }

        return $hasContrib ? $worstLevel : 1; // If no contrib modules, status is good
    }

    /**
     * Get list of outdated Drupal modules.
     *
     * @param Website $website
     * @return array
     */
    private function getOutdatedModules(Website $website): array {
        if (!isset($website->status_data['projects'])) {
            return [];
        }

        $outdated = [];
        foreach ($website->status_data['projects'] as $project) {
            // Skip core projects
            if (isset($project['project_type']) && $project['project_type'] === 'core') {
                continue;
            }

            $status = $project['status'] ?? 0;
            $level = $this->mapStatusToLevel($status);

            if ($level > 1) { // Only consider yellow or red statuses
                $outdated[] = [
                    'name' => $project['name'] ?? 'Unknown',
                    'link' => $project['link'] ?? '',
                    'status' => $level,
                    'current_version	' => $project['existing_version'] ?? 'Unknown',
                    'latest_version' => $project['latest_version'] ?? 'Unknown',
                ];
            }
        }

        // Sort by status level (red first, then yellow)
        usort($outdated, function ($a, $b) {
            return $b['status'] <=> $a['status']; // Sort by status level descending
        });

        return $outdated;
    }

    /**
     * Get overall Drupal site health level (1=green, 2=yellow, 3=red).
     *
     * @param Website $website
     * @return int
     */
    private function getOverallHealthLevel(Website $website): int
    {
        if (!$this->getAvailability($website) || !empty($this->getErrors($website))) {
            return 3;
        }

        // Warnings ignored for overall health, since mostly informational.
        // Maybe we can think of a warning threshold, e. g. more than 5 warnings = yellow status?
        if (/*empty($this->getWarnings($website)) || */
            $this->getCoreStatusLevel($website) > 1 ||
            $this->getContribStatusLevel($website) > 1) {
            return 2;
        }

        return 1;
    }
}
