<?php

return [

    /*
    |--------------------------------------------------------------------------
    | X25519 Encryption Keys
    |--------------------------------------------------------------------------
    |
    | These keys are used for decrypting data from external APIs that use
    | X25519 encryption. The keys should be base64 encoded.
    |
    */

    'x25519_private_key' => env('X25519_PRIVATE_KEY'),
    'x25519_public_key' => env('X25519_PUBLIC_KEY'),

];