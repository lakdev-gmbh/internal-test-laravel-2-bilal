<?php

namespace App\Models;

use App\Contracts\StatusDataProcessorInterface;
use App\Services\DrupalStatusDataService;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class Website extends Model
{
    use HasFactory;

    /**
     * The attributes that are mass assignable.
     *
     * @var array<int, string>
     */
    protected $fillable = [
        'name',
        'url',
        'type',
        'project_id',
        'status_data',
        'status_checking_enabled',
        'status_password',
        'backup_enabled',
        'backup_daily_count',
        'backup_weekly_count',
        'backup_monthly_count',
    ];

    /**
     * The attributes that should be cast.
     *
     * @var array<string, string>
     */
    protected $casts = [
        'status_data' => 'array',
        'status_checking_enabled' => 'boolean',
        'backup_enabled' => 'boolean',
        'backup_daily_count' => 'integer',
        'backup_weekly_count' => 'integer',
        'backup_monthly_count' => 'integer',
    ];

    /**
     * The accessors to append to the model's array form.
     *
     * @var array
     */
    protected $appends = [
        'processed_status_data',
    ];

    /**
     * Get the project that owns the website.
     */
    public function project(): BelongsTo
    {
        return $this->belongsTo(Project::class);
    }

    /**
     * Scope: All backup-ready websites (enabled + project has backup_slug configured).
     */
    public function scopeBackupReady(Builder $query): Builder
    {
        return $query->where('backup_enabled', true)
            ->whereHas('project', fn (Builder $q) => $q->whereNotNull('backup_slug'))
            ->with('project');
    }

    /**
     * Get the site ID derived from the URL.
     * E.g., "https://www.science-on-stage.de" -> "science-on-stage-de"
     */
    public function getSiteIdAttribute(): string
    {
        $host = parse_url($this->url, PHP_URL_HOST) ?: $this->url;
        $host = preg_replace('/^www\./', '', $host);

        return str_replace('.', '-', $host);
    }

    /**
     * Get the upload path for this website's backups.
     * Path relative to FTPS connection root: /upload/{slug}/{site_id}/
     */
    public function getUploadPathAttribute(): string
    {
        if (!$this->project || !$this->project->backup_slug) {
            return '';
        }

        return "/upload/{$this->project->backup_slug}/{$this->site_id}/";
    }

    /**
     * Get the final backup path for this website's backups.
     * Path relative to FTPS connection root: /backups/{slug}/{site_id}/
     */
    public function getBackupPathAttribute(): string
    {
        if (!$this->project || !$this->project->backup_slug) {
            return '';
        }

        return "/backups/{$this->project->backup_slug}/{$this->site_id}/";
    }

    /**
     * Get processed status data with standardized structure.
     *
     * @return array
     */
    public function getProcessedStatusDataAttribute(): array
    {
        // If status checking is disabled, return paused status
        if (!$this->status_checking_enabled) {
            return [
                'core_status' => -1, // Special code for paused
                'contrib_status' => -1,
                'outdated_modules' => [],
                'outdated_modules_count' => 0,
                'errors' => [],
                'errors_count' => 0,
                'warnings' => [],
                'warnings_count' => 0,
                'overall_health' => -1, // Special code for paused
            ];
        }

        $processor = $this->getStatusDataProcessor();

        if ($processor) {
            return $processor->processStatusData($this);
        }

        // Default for unsupported website types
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
     * Get the appropriate status data processor for this website type.
     *
     * @return StatusDataProcessorInterface|null
     */
    private function getStatusDataProcessor(): ?StatusDataProcessorInterface
    {
        $processors = [
            new DrupalStatusDataService(),
            // Add more processors here as needed (Laravel, WordPress, etc.)
        ];

        foreach ($processors as $processor) {
            if ($processor->supports($this->type)) {
                return $processor;
            }
        }

        return null;
    }
}
