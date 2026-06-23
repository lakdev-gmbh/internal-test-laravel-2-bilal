<?php

return [

    /*
    |--------------------------------------------------------------------------
    | Third Party Services
    |--------------------------------------------------------------------------
    |
    | This file is for storing the credentials for third party services such
    | as Mailgun, Postmark, AWS and more. This file provides the de facto
    | location for this type of information, allowing packages to have
    | a conventional file to locate the various service credentials.
    |
    */

    'postmark' => [
        'token' => env('POSTMARK_TOKEN'),
    ],

    'ses' => [
        'key' => env('AWS_ACCESS_KEY_ID'),
        'secret' => env('AWS_SECRET_ACCESS_KEY'),
        'region' => env('AWS_DEFAULT_REGION', 'us-east-1'),
    ],

    'resend' => [
        'key' => env('RESEND_KEY'),
    ],

    'slack' => [
        'notifications' => [
            'bot_user_oauth_token' => env('SLACK_BOT_USER_OAUTH_TOKEN'),
            'channel' => env('SLACK_BOT_USER_DEFAULT_CHANNEL'),
        ],
    ],

    'microsoft' => [
        'client_id' => env('MS_CLIENT_ID'),
        'client_secret' => env('MS_CLIENT_SECRET'),
        'tenant_id' => env('MS_TENANT_ID', 'common'),
        'scopes' => env('MS_GRAPH_USER_SCOPES', 'https://graph.microsoft.com/User.Read https://graph.microsoft.com/Contacts.Read'),
        'redirect_uri' => env('APP_URL') . '/profile/microsoft/callback',
    ],

    'sync' => [
        'username' => env('SYNC_USERNAME', 'sync'),
        'password' => env('SYNC_PASSWORD', 'password'),
    ],

    'renovate' => [
        'username' => env('RENOVATE_SYNC_USERNAME'),
        'password' => env('RENOVATE_SYNC_PASSWORD'),
    ],

    'youtrack' => [
        'base_url' => env('YOUTRACK_BASE_URL'),
        'api_token' => env('YOUTRACK_API_TOKEN'),
    ],

    'clockodo' => [
        'api_token' => env('CLOCKODO_API_TOKEN'),
        'user_email' => env('CLOCKODO_USER_MAIL'),
        'base_url' => env('CLOCKODO_BASE_URL', 'https://my.clockodo.com/api'),
    ],

];
