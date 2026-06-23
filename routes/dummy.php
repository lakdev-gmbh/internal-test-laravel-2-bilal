<?php

use App\Dummy\DummyExternalDrupalSimulatorController;
use Illuminate\Support\Facades\Route;

// Dummy external Drupal simulator (development helper)
Route::get('/dummy/drupal/emails', [DummyExternalDrupalSimulatorController::class, 'index'])
    ->name('dummy.drupal.emails.index');
Route::post('/dummy/drupal/emails/unsubscribe', [DummyExternalDrupalSimulatorController::class, 'unsubscribe'])
    ->name('dummy.drupal.emails.unsubscribe');
