<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;
use Illuminate\Database\Eloquent\Relations\HasMany;

class Project extends Model
{
    use HasFactory;

    /**
     * The attributes that are mass assignable.
     *
     * @var array<int, string>
     */
    protected $fillable = [
        'name',
        'description',
        'ticket_system_id',
        'clockodo_sync_enabled',
        'clockodo_rounding_minutes',
        'backup_slug',
        'backup_ftps_user',
        'backup_ftps_password',
    ];

    /**
     * The attributes that should be cast.
     *
     * @var array<string, string>
     */
    protected $casts = [
        'clockodo_sync_enabled' => 'boolean',
        'backup_ftps_password' => 'encrypted',
    ];

    /**
     * Attributes hidden from array/JSON output.
     *
     * @var array<int, string>
     */
    protected $hidden = [
        'backup_ftps_password',
    ];

    /**
     * Get all users that are part of this project.
     */
    public function users(): BelongsToMany
    {
        return $this->belongsToMany(User::class)
            ->withPivot('is_project_manager')
            ->withTimestamps();
    }

    /**
     * Get all project managers for this project.
     */
    public function projectManagers(): BelongsToMany
    {
        return $this->belongsToMany(User::class)
            ->withPivot('is_project_manager')
            ->wherePivot('is_project_manager', true)
            ->withTimestamps();
    }

    /**
     * Get all team members (non-project managers) for this project.
     */
    public function teamMembers(): BelongsToMany
    {
        return $this->belongsToMany(User::class)
            ->withPivot('is_project_manager')
            ->wherePivot('is_project_manager', false)
            ->withTimestamps();
    }

    /**
     * Get all websites associated with this project.
     */
    public function websites(): HasMany
    {
        return $this->hasMany(Website::class);
    }

    /**
     * Get all quick links associated with this project.
     */
    public function quickLinks(): HasMany
    {
        return $this->hasMany(QuickLink::class);
    }

    /**
     * Get all client contacts associated with this project.
     */
    public function clientContacts(): HasMany
    {
        return $this->hasMany(ClientContact::class);
    }
}
