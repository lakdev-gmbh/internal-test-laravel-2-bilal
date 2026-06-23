<?php
namespace Deployer;

require 'recipe/common.php';
require 'contrib/rsync.php';
require 'recipe/laravel.php';

host('prod')
  ->setHostname('w017b69c.kasserver.com')
  ->setRemoteUser('ssh-w017b69c')
  ->set('writable_mode', 'chmod')
  ->set('labels', ['env' => 'prod'])
  ->set('deploy_path', '/www/htdocs/w017b69c/websites/project-cockpit');

set('keep_releases', 5);

// add shared dirs
add('shared_dirs', [
  'keys',
]);

// Tasks

set('rsync_src', __DIR__);
set('rsync_dest','{{release_path}}');
set('rsync', [
  'exclude' => [
    '/.ddev',
    '/.claude',
    '.git',
    'deploy.php',
    '.gitlab-ci.yml',
    'auth.json',
    '.env',
    '/keys',

    // If composer install NOT in pipeline:
    /*
    '/vendor',
     */

    'node_modules',
  ],
  'exclude-file' => false,
  'include'      => [],
  'include-file' => false,
  'filter'       => [],
  'filter-file'  => false,
  'filter-perdir'=> false,
  'flags'        => 'rz', // Recursive, with compress
  'options'      => ['delete'],
  'timeout'      => 60,
]);

task('deploy:prepare', [
  'deploy:info',
  'deploy:setup',
  'deploy:lock',
  'deploy:release',
  'rsync', // instead of git: 'deploy:update_code',
  'deploy:env',
  'deploy:shared',
  'deploy:writable',
]);

// --- Deploy tasks ---

task('deploy', [
  // Use custom prepare to avoid git checkout on prod
  'deploy:prepare', // Checkout code, set dirs etc.
  //'deploy:vendors', // composer install on host
  'artisan:storage:link',
  'artisan:config:cache',
  'artisan:route:cache',
  'artisan:view:cache',
  'artisan:event:cache',
  'artisan:migrate',
  'deploy:publish',
]);


// --- Hooks ---
after('deploy:failed', 'deploy:unlock');

// --- Custom tasks ---

desc('Backup current release');
task('artisan:backup', artisan('backup:run'));
