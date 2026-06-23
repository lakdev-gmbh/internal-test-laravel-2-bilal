<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class UserMicrosoftContact extends Model
{
    protected $fillable = [
        'user_id',
        'client_contact_id',
        'microsoft_contact_id',
        'microsoft_synced_at',
    ];

    protected $casts = [
        'microsoft_synced_at' => 'datetime',
    ];

    /**
     * Get the user that owns this Microsoft contact sync record.
     */
    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    /**
     * Get the client contact that this Microsoft sync record refers to.
     */
    public function clientContact(): BelongsTo
    {
        return $this->belongsTo(ClientContact::class);
    }
}
