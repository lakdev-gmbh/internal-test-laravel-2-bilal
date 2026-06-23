<?php

namespace App\Models;

// use Illuminate\Contracts\Auth\MustVerifyEmail;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Foundation\Auth\User as Authenticatable;
use Illuminate\Notifications\Notifiable;

class User extends Authenticatable
{
    /** @use HasFactory<\Database\Factories\UserFactory> */
    use HasFactory, Notifiable;

    /**
     * The attributes that are mass assignable.
     *
     * @var list<string>
     */
    protected $fillable = [
        'name',
        'email',
        'password',
        'role_id',
        'microsoft_id',
        'microsoft_access_token',
        'microsoft_refresh_token',
        'microsoft_token_expires_at',
        'microsoft_email',
        'microsoft_display_name',
        'microsoft_contact_sync_enabled',
        'microsoft_connected_at',
    ];

    /**
     * The attributes that should be hidden for serialization.
     *
     * @var list<string>
     */
    protected $hidden = [
        'password',
        'remember_token',
        'microsoft_access_token',
        'microsoft_refresh_token',
    ];

    /**
     * Get the attributes that should be cast.
     *
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'email_verified_at' => 'datetime',
            'password' => 'hashed',
            'microsoft_token_expires_at' => 'datetime',
            'microsoft_connected_at' => 'datetime',
            'microsoft_contact_sync_enabled' => 'boolean',
        ];
    }

    /**
     * Get the role that the user belongs to.
     */
    public function role(): BelongsTo
    {
        return $this->belongsTo(Role::class);
    }

    /**
     * Get all projects that the user is part of.
     */
    public function projects(): BelongsToMany
    {
        return $this->belongsToMany(Project::class)
            ->withPivot('is_project_manager')
            ->withTimestamps();
    }

    /**
     * Get all projects where the user is a project manager.
     */
    public function managedProjects(): BelongsToMany
    {
        return $this->belongsToMany(Project::class)
            ->withPivot('is_project_manager')
            ->wherePivot('is_project_manager', true)
            ->withTimestamps();
    }

    /**
     * Check if the user has a specific role.
     */
    public function hasRole(string $roleName): bool
    {
        return $this->role && $this->role->name === $roleName;
    }

    /**
     * Check if the user is an admin.
     */
    public function isAdmin(): bool
    {
        return $this->hasRole('Admin');
    }

    /**
     * Check if the user is a project manager (has the PM role).
     */
    public function isProjectManager(): bool
    {
        return $this->hasRole('Project Manager');
    }

    /**
     * Check if the user is a developer.
     */
    public function isDeveloper(): bool
    {
        return $this->hasRole('Developer');
    }

    /**
     * Check if the user has Microsoft 365 connected.
     */
    public function hasMicrosoftConnected(): bool
    {
        return !empty($this->microsoft_access_token) && !empty($this->microsoft_refresh_token);
    }

    /**
     * Check if Microsoft token is valid (not expired).
     */
    public function hasMicrosoftTokenValid(): bool
    {
        if (!$this->hasMicrosoftConnected() || !$this->microsoft_token_expires_at) {
            return false;
        }

        return $this->microsoft_token_expires_at->gt(now()->addMinutes(5));
    }

    /**
     * Disconnect Microsoft 365 integration.
     */
    public function disconnectMicrosoft(): void
    {
        // Delete all Microsoft contact sync records for this user
        $this->microsoftContacts()->delete();
        
        // Clear user's Microsoft integration data
        $this->update([
            'microsoft_id' => null,
            'microsoft_access_token' => null,
            'microsoft_refresh_token' => null,
            'microsoft_token_expires_at' => null,
            'microsoft_email' => null,
            'microsoft_display_name' => null,
            'microsoft_contact_sync_enabled' => false,
            'microsoft_connected_at' => null,
        ]);
    }

    /**
     * Get all Microsoft contact sync records for this user.
     */
    public function microsoftContacts(): HasMany
    {
        return $this->hasMany(UserMicrosoftContact::class);
    }

    /**
     * Get the Microsoft contact sync record for a specific client contact.
     */
    public function microsoftContactFor(ClientContact $contact): ?UserMicrosoftContact
    {
        return $this->microsoftContacts()
            ->where('client_contact_id', $contact->id)
            ->first();
    }
}
