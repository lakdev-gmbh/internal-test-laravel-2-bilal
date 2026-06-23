<?php

namespace App\Contracts;

use App\Models\Website;

interface StatusDataProcessorInterface
{
    /**
     * Process status data for a specific website type and return standardized structure.
     *
     * @param Website $website
     * @return array
     */
    public function processStatusData(Website $website): array;

    /**
     * Check if this processor supports the given website type.
     *
     * @param string $websiteType
     * @return bool
     */
    public function supports(string $websiteType): bool;
}