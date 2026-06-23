<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class ClockodoSettings extends Model
{
    protected $fillable = [
        'log_clockodo_ids',
        'enforced_clockodo_projects',
        'ignored_clockodo_projects',
        'default_rounding_minutes',
        'backup_email',
        'start_hour',
        'end_hour',
        'timezone',
        'cached_clockodo_projects',
        'projects_cache_updated_at',
    ];

    protected $casts = [
        'log_clockodo_ids' => 'boolean',
        'enforced_clockodo_projects' => 'array',
        'ignored_clockodo_projects' => 'array',
        'default_rounding_minutes' => 'integer',
        'start_hour' => 'integer',
        'end_hour' => 'integer',
        'cached_clockodo_projects' => 'array',
        'projects_cache_updated_at' => 'datetime',
    ];

    protected $attributes = [
        'log_clockodo_ids' => true,
        'enforced_clockodo_projects' => '[]',
        'ignored_clockodo_projects' => '[]',
        'default_rounding_minutes' => 15,
        'start_hour' => 2,
        'end_hour' => 26,
        'timezone' => 'Europe/Berlin',
    ];

    public static function getInstance()
    {
        return static::firstOrCreate([]);
    }

    /**
     * Check if projects cache is stale (older than 1 hour)
     */
    public function isProjectsCacheStale(): bool
    {
        if (!$this->projects_cache_updated_at) {
            return true;
        }

        return $this->projects_cache_updated_at->diffInHours(now()) > 1;
    }

    /**
     * Get cached projects or empty array
     */
    public function getCachedProjects(): array
    {
        return $this->cached_clockodo_projects ?? [];
    }

    /**
     * Update projects cache
     */
    public function updateProjectsCache(array $projects): void
    {
        $this->update([
            'cached_clockodo_projects' => $projects,
            'projects_cache_updated_at' => now(),
        ]);
    }
}
