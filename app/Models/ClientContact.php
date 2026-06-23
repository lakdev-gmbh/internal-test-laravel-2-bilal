<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class ClientContact extends Model
{
    use HasFactory;

    /**
     * The attributes that are mass assignable.
     *
     * @var array<int, string>
     */
    protected $fillable = [
        'name',
        'email',
        'phone',
        'slack_user_id',
        'is_available_on_slack',
        'position',
        'notes',
        'project_id',
    ];

    /**
     * The attributes that should be cast.
     *
     * @var array<string, string>
     */
    protected $casts = [
        'is_available_on_slack' => 'boolean',
    ];

    /**
     * Get the project that owns the client contact.
     */
    public function project(): BelongsTo
    {
        return $this->belongsTo(Project::class);
    }

    /**
     * Get all Microsoft contact sync records for this client contact.
     */
    public function microsoftContacts(): HasMany
    {
        return $this->hasMany(UserMicrosoftContact::class);
    }

    /**
     * Get the Microsoft contact sync record for a specific user.
     */
    public function microsoftContactForUser(User $user): ?UserMicrosoftContact
    {
        return $this->microsoftContacts()
            ->where('user_id', $user->id)
            ->first();
    }

    /**
     * Check if this contact is synced to Microsoft for a specific user.
     */
    public function isSyncedForUser(User $user): bool
    {
        return $this->microsoftContactForUser($user) !== null;
    }
}
