<?php

use App\Http\Controllers\ClientContactController;
use App\Http\Controllers\ClockodoSettingsController;
use App\Http\Controllers\CronController;
use App\Http\Controllers\DashboardController;
use App\Http\Controllers\ProfileController;
use App\Http\Controllers\ProjectController;
use App\Http\Controllers\QuickLinkController;
use App\Http\Controllers\RenovateReportController;
use App\Http\Controllers\UserController;
use App\Http\Controllers\WebsiteController;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\Route;

// Cron endpoint (public, uses Basic Auth)
Route::get('/cron/run', [CronController::class, 'runScheduler'])->name('cron.run');
Route::post('/sync/renovate/report', [RenovateReportController::class, 'store'])
    ->middleware('throttle:30,1')
    ->name('sync.renovate.report');

// Redirect root to dashboard for authenticated users, or login page for guests
Route::get('/', function () {
    if (Auth::check()) {
        return redirect()->route('dashboard');
    }
    return redirect()->route('login');
});

Route::middleware(['auth', 'verified'])->group(function () {
    Route::get('/dashboard', [DashboardController::class, 'index'])->name('dashboard');

    // Profile routes
    Route::get('/profile', [ProfileController::class, 'edit'])->name('profile.edit');
    Route::patch('/profile', [ProfileController::class, 'update'])->name('profile.update');
    Route::delete('/profile', [ProfileController::class, 'destroy'])->name('profile.destroy');

    // Microsoft 365 integration routes
    Route::post('/profile/microsoft/connect', [ProfileController::class, 'connectMicrosoft'])->name('profile.microsoft.connect');
    Route::get('/profile/microsoft/callback', [ProfileController::class, 'microsoftCallback'])->name('profile.microsoft.callback');
    Route::post('/profile/microsoft/disconnect', [ProfileController::class, 'disconnectMicrosoft'])->name('profile.microsoft.disconnect');
    Route::post('/profile/contact-sync/toggle', [ProfileController::class, 'toggleContactSync'])->name('profile.contact-sync.toggle');

    // Projects routes
    Route::resource('projects', ProjectController::class);
    Route::post('projects/{project}/tickets/search', [ProjectController::class, 'searchTickets'])->name('projects.tickets.search');

    // Nested Website routes
    Route::resource('projects.websites', WebsiteController::class);
    Route::post('projects/{project}/websites/{website}/update-status', [WebsiteController::class, 'updateStatus'])
        ->name('projects.websites.update-status');

    // Nested QuickLink routes
    Route::resource('projects.quick-links', QuickLinkController::class)->parameters([
        'quick-links' => 'quickLink'
    ]);

    // Nested ClientContact routes
    Route::resource('projects.client-contacts', ClientContactController::class)->parameters([
        'client-contacts' => 'clientContact'
    ]);

    // User management routes (admin only)
    Route::resource('users', UserController::class);

    // Settings routes (admin only)
    Route::prefix('settings')->name('settings.')->group(function () {
        Route::get('/clockodo', [ClockodoSettingsController::class, 'edit'])->name('clockodo.edit');
        Route::patch('/clockodo', [ClockodoSettingsController::class, 'update'])->name('clockodo.update');
        Route::post('/clockodo/refresh-projects', [ClockodoSettingsController::class, 'refreshProjects'])->name('clockodo.refresh-projects');
    });
});

require __DIR__.'/auth.php';
