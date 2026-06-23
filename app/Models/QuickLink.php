<?php

namespace App\Models;

use App\Services\RenovateRepositoryStatusService;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class QuickLink extends Model
{
    use HasFactory;

    private const GITLAB_NON_REPOSITORY_MARKERS = [
        '/-/',
        '/tree/',
        '/blob/',
        '/commits/',
        '/compare/',
        '/releases/',
        '/tags/',
    ];

    /**
     * The attributes that are mass assignable.
     *
     * @var array<int, string>
     */
    protected $fillable = [
        'name',
        'url',
        'type',
        'repo_status_data',
        'repo_status_updated_at',
        'project_id',
    ];

    /**
     * The attributes that should be cast.
     *
     * @var array<string, string>
     */
    protected $casts = [
        'repo_status_data' => 'array',
        'repo_status_updated_at' => 'datetime',
    ];

    /**
     * The accessors to append to the model's array form.
     *
     * @var array<int, string>
     */
    protected $appends = [
        'repository_path',
        'processed_repo_status_data',
    ];

    /**
     * Get the project that owns the quick link.
     */
    public function project(): BelongsTo
    {
        return $this->belongsTo(Project::class);
    }

    /**
     * Get the repository path for GitLab quick links.
     */
    public function getRepositoryPathAttribute(): ?string
    {
        return $this->type === 'GitLab'
            ? static::extractGitLabRepositoryPath($this->url)
            : null;
    }

    /**
     * Get processed repo status data for UI rendering.
     */
    public function getProcessedRepoStatusDataAttribute(): ?array
    {
        if ($this->type !== 'GitLab') {
            return null;
        }

        return app(RenovateRepositoryStatusService::class)->summarize($this->repo_status_data);
    }

    public static function extractGitLabRepositoryPath(?string $url): ?string
    {
        if (! is_string($url) || $url === '') {
            return null;
        }

        $path = trim((string) parse_url($url, PHP_URL_PATH), '/');

        if ($path === '') {
            return null;
        }

        foreach (self::GITLAB_NON_REPOSITORY_MARKERS as $marker) {
            if (str_contains($path, $marker)) {
                return null;
            }
        }

        $segments = array_values(array_filter(explode('/', $path)));
        if (count($segments) < 2) {
            return null;
        }

        return rtrim(preg_replace('/\.git$/', '', $path) ?? $path, '/');
    }
}
