<?php

use Illuminate\Foundation\Inspiring;
use Illuminate\Support\Facades\Artisan;
use Illuminate\Support\Facades\Schedule;

Artisan::command('inspire', function () {
    $this->comment(Inspiring::quote());
})->purpose('Display an inspiring quote');

// Update YouTrack ticket counts every 10 minutes
Schedule::command('tickets:update-counts')
    ->everyTenMinutes()
    ->name('ticket-count-update');

// Update website statuses daily and send critical alerts to project managers
Schedule::command('website:update-statuses --send-emails')
    ->dailyAt('06:00')
    ->name('website-status-update');

