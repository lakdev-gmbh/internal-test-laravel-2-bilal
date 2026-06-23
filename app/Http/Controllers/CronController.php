<?php

namespace App\Http\Controllers;

use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Artisan;
use Illuminate\Support\Facades\Log;

class CronController extends Controller
{
    /**
     * Run the Laravel scheduler via HTTP request.
     *
     * This endpoint allows external cron services to trigger Laravel's scheduler
     * when direct server cron access is not available.
     *
     * @param Request $request
     * @return JsonResponse
     */
    public function runScheduler(Request $request): JsonResponse
    {
        // Check basic auth using existing SYNC credentials
        $username = config('services.sync.username');
        $password = config('services.sync.password');

        if (!$request->getUser() || !$request->getPassword() ||
            $request->getUser() !== $username ||
            $request->getPassword() !== $password) {

            return response()->json(['error' => 'Unauthorized'], 401)
                ->header('WWW-Authenticate', 'Basic realm="Cron API"');
        }

        try {
            // Run the scheduler.
            // AttentionL Artisan:call() won't work properly, since all-inkl may use wrong php version.
            //Artisan::call('schedule:run');
            // Go to project root and run scheduler
            exec('cd ' . base_path() . ' && php83 artisan schedule:run', $output, $returnVar);

            // Get the output
            $output = Artisan::output();

            // Do not spam log by empty outputs (or else we will have every minute logs)
            if (!empty($output)) {
                Log::info('Scheduler executed via HTTP cron endpoint', [
                    'output' => $output,
                    'timestamp' => now(),
                ]);
            }


            return response()->json([
                'success' => true,
                'message' => 'Scheduler executed successfully',
                'output' => $output,
                'timestamp' => now()->toISOString(),
            ]);
        } catch (\Exception $e) {
            Log::error('Failed to execute scheduler via HTTP cron endpoint', [
                'error' => $e->getMessage(),
                'timestamp' => now(),
            ]);

            return response()->json([
                'success' => false,
                'message' => 'Scheduler execution failed: ' . $e->getMessage(),
                'timestamp' => now()->toISOString(),
            ], 500);
        }
    }
}
