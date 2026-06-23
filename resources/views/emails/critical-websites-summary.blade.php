<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Critical Website Status Alert</title>
    <style>
        body {
            font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif;
            line-height: 1.6;
            color: #333;
            background-color: #f5f5f5;
            margin: 0;
            padding: 0;
        }
        .container {
            max-width: 800px;
            margin: 20px auto;
            background-color: #ffffff;
            border-radius: 8px;
            box-shadow: 0 2px 4px rgba(0, 0, 0, 0.1);
        }
        .header {
            background-color: #dc2626;
            color: #ffffff;
            padding: 30px;
            border-radius: 8px 8px 0 0;
        }
        .header h1 {
            margin: 0;
            font-size: 24px;
            font-weight: 600;
        }
        .header p {
            margin: 10px 0 0 0;
            opacity: 0.9;
        }
        .content {
            padding: 30px;
        }
        .greeting {
            font-size: 16px;
            margin-bottom: 20px;
        }
        .summary {
            background-color: #fef2f2;
            border-left: 4px solid #dc2626;
            padding: 15px;
            margin-bottom: 30px;
            border-radius: 4px;
        }
        .project {
            margin-bottom: 40px;
            border: 1px solid #e5e7eb;
            border-radius: 8px;
            overflow: hidden;
        }
        .project-header {
            background-color: #f9fafb;
            padding: 15px 20px;
            border-bottom: 1px solid #e5e7eb;
        }
        .project-name {
            font-size: 18px;
            font-weight: 600;
            color: #111827;
            margin: 0;
        }
        .website {
            padding: 20px;
            border-bottom: 1px solid #f3f4f6;
        }
        .website:last-child {
            border-bottom: none;
        }
        .website-header {
            display: flex;
            align-items: center;
            justify-content: space-between;
            margin-bottom: 15px;
        }
        .website-name {
            font-size: 16px;
            font-weight: 600;
            color: #1f2937;
            margin: 0;
        }
        .website-url {
            color: #6b7280;
            font-size: 14px;
            margin-top: 5px;
            text-decoration: none;
        }
        .website-url a {
            color: #2563eb;
            text-decoration: none;
        }
        .website-url a:hover {
            text-decoration: underline;
        }
        .status-badge {
            display: inline-block;
            padding: 4px 12px;
            border-radius: 12px;
            font-size: 12px;
            font-weight: 600;
            background-color: #dc2626;
            color: #ffffff;
            text-transform: uppercase;
        }
        .section {
            margin-top: 15px;
        }
        .section-title {
            font-size: 14px;
            font-weight: 600;
            color: #374151;
            margin-bottom: 10px;
        }
        .error-item, .module-item {
            background-color: #fef2f2;
            border-left: 3px solid #dc2626;
            padding: 12px;
            margin-bottom: 8px;
            border-radius: 4px;
        }
        .module-item {
            background-color: #fef2f2;
        }
        .error-title, .module-name {
            font-weight: 600;
            color: #991b1b;
            margin-bottom: 4px;
        }
        .error-description, .module-version {
            font-size: 13px;
            color: #6b7280;
        }
        .footer {
            background-color: #f9fafb;
            padding: 20px 30px;
            border-top: 1px solid #e5e7eb;
            text-align: center;
            color: #6b7280;
            font-size: 13px;
        }
        .action-required {
            margin-top: 20px;
            padding: 15px;
            background-color: #fffbeb;
            border-left: 4px solid #f59e0b;
            border-radius: 4px;
        }
    </style>
</head>
<body>
    <div class="container">
        <div class="header">
            <h1>Critical Website Status Alert</h1>
            <p>Immediate attention required for your managed projects</p>
        </div>

        <div class="content">
            <div class="greeting">
                Hello {{ $projectManager->name }},
            </div>

            <div class="summary">
                <strong>Alert Summary:</strong>
                This email contains critical status information for websites in your managed projects.
                The following websites have critical health issues that require immediate attention.
            </div>

            @foreach($criticalProjects as $project)
                <div class="project">
                    <div class="project-header">
                        <h2 class="project-name">{{ $project->name }}</h2>
                    </div>

                    @foreach($project->criticalWebsites as $website)
                        @php
                            $statusData = $website->processed_status_data;
                        @endphp
                        <div class="website">
                            <div class="website-header">
                                <div>
                                    <h3 class="website-name">{{ $website->name }}</h3>
                                    <div class="website-url">
                                        <a href="{{ $website->url }}" target="_blank">{{ $website->url }}</a>
                                    </div>
                                </div>
                                <span class="status-badge">Critical</span>
                            </div>

                            @if(!empty($statusData['errors']) && $statusData['errors_count'] > 0)
                                <div class="section">
                                    <div class="section-title">
                                        Errors ({{ $statusData['errors_count'] }})
                                    </div>
                                    @foreach($statusData['errors'] as $error)
                                        <div class="error-item">
                                            <div class="error-title">{{ $error['title'] }}</div>
                                            @if(!empty($error['description']))
                                                <div class="error-description">{{ strip_tags($error['description']) }}</div>
                                            @endif
                                        </div>
                                    @endforeach
                                </div>
                            @endif

                            @if(!empty($statusData['outdated_modules']))
                                @php
                                    // Filter only modules with security issues (status === 3)
                                    $securityModules = collect($statusData['outdated_modules'])->filter(function($module) {
                                        return isset($module['status']) && $module['status'] === 3;
                                    });
                                @endphp

                                @if($securityModules->isNotEmpty())
                                    <div class="section">
                                        <div class="section-title">
                                            Modules with Security Issues ({{ $securityModules->count() }})
                                        </div>
                                        @foreach($securityModules as $module)
                                            <div class="module-item">
                                                <div class="module-name">{{ $module['name'] }}</div>
                                                <div class="module-version">
                                                    Current: {{ $module['current_version'] ?? 'Unknown' }}
                                                    → Latest: {{ $module['latest_version'] ?? 'Unknown' }}
                                                </div>
                                            </div>
                                        @endforeach
                                    </div>
                                @endif
                            @endif

                            <div class="action-required">
                                <strong>Action Required:</strong>
                                Please review and address these critical issues as soon as possible to ensure website security and stability.
                            </div>
                        </div>
                    @endforeach
                </div>
            @endforeach
        </div>

        <div class="footer">
            <p>This is an automated alert from {{ config('app.name') }}.</p>
            <p>You received this email because you are listed as a project manager for one or more projects with critical website issues.</p>
        </div>
    </div>
</body>
</html>
