import { useState, useEffect } from 'react';
import { Head, Link, router, usePage } from '@inertiajs/react';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import { PencilIcon, TrashIcon, ArrowLeftIcon, PauseIcon, ArrowPathIcon, InformationCircleIcon } from '@heroicons/react/24/outline';
import { getStatusColor, getStatusText } from '@/utils/statusUtils';
import axios from 'axios';

export default function Show({ auth, project, website }) {
    const [isRefreshing, setIsRefreshing] = useState(false);
    const [isTriggering, setIsTriggering] = useState(false);
    const [backupStatus, setBackupStatus] = useState(null);
    const { flash } = usePage().props;

    // Determine if user can edit website
    const canEdit = auth.user.role?.name === 'Admin' ||
                   (auth.user.role?.name === 'Project Manager' &&
                    project.project_managers.some(pm => pm.id === auth.user.id));

    // Fetch backup status on mount if backup is enabled
    useEffect(() => {
        if (website.backup_enabled && canEdit) {
            axios.get(route('projects.websites.backup-status', [project.id, website.id]))
                .then(res => setBackupStatus(res.data))
                .catch(() => {});
        }
    }, []);

    const activeBackups = backupStatus?.backups?.filter(b => ['pending', 'zipping', 'uploading'].includes(b.status)) || [];

    const handleRefreshStatus = () => {
        setIsRefreshing(true);
        router.post(route('projects.websites.update-status', [project.id, website.id]), {}, {
            preserveState: false,
            onFinish: () => setIsRefreshing(false),
        });
    };

    const handleTriggerBackup = () => {
        if (!confirm('This queues a full backup (files + DB). On large sites this can take hours. If a nightly backup is already in progress, this may cause conflicts.\n\nContinue?')) {
            return;
        }
        setIsTriggering(true);
        router.post(route('projects.websites.trigger-backup', [project.id, website.id]), {}, {
            preserveState: false,
            onFinish: () => setIsTriggering(false),
        });
    };

    return (
        <AuthenticatedLayout
            user={auth.user}
            header={
                <div className="flex justify-between items-center">
                    <h2 className="font-semibold text-xl text-gray-800 leading-tight">
                        {website.name}
                    </h2>
                    {canEdit && (
                        <div className="flex gap-2">
                            <Link
                                href={route('projects.websites.edit', [project.id, website.id])}
                                className="inline-flex items-center px-3 py-2 bg-indigo-600 border border-transparent rounded-md font-semibold text-xs text-white uppercase tracking-widest hover:bg-indigo-700"
                            >
                                <PencilIcon className="h-4 w-4 mr-1" />
                                Edit
                            </Link>
                            <Link
                                href={route('projects.websites.destroy', [project.id, website.id])}
                                method="delete"
                                as="button"
                                className="inline-flex items-center px-3 py-2 bg-red-600 border border-transparent rounded-md font-semibold text-xs text-white uppercase tracking-widest hover:bg-red-700"
                            >
                                <TrashIcon className="h-4 w-4 mr-1" />
                                Delete
                            </Link>
                        </div>
                    )}
                </div>
            }
        >
            <Head title={website.name} />

            <div className="py-12">
                <div className="max-w-7xl mx-auto sm:px-6 lg:px-8">
                    {/* Flash Messages */}
                    {flash?.success && (
                        <div className="mb-6 bg-green-100 border border-green-400 text-green-700 px-4 py-3 rounded">
                            {flash.success}
                        </div>
                    )}
                    {flash?.error && (
                        <div className="mb-6 bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded">
                            {flash.error}
                        </div>
                    )}
                    <div className="mb-6">
                        <Link
                            href={route('projects.show', project.id)}
                            className="inline-flex items-center px-4 py-2 bg-gray-200 border border-transparent rounded-md font-semibold text-xs text-gray-700 uppercase tracking-widest hover:bg-gray-300 active:bg-gray-400 focus:outline-none focus:border-gray-900 focus:ring focus:ring-gray-300"
                        >
                            <ArrowLeftIcon className="h-4 w-4 mr-1" />
                            Back to Project
                        </Link>
                    </div>

                    {/* Website Basic Info */}
                    <div className="bg-white overflow-hidden shadow-sm sm:rounded-lg mb-6">
                        <div className="p-6">
                            <h3 className="text-lg font-semibold mb-4">Website Information</h3>
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                <div>
                                    <div className="mb-4">
                                        <h4 className="text-sm font-semibold text-gray-500 uppercase tracking-wider mb-2">Name</h4>
                                        <p className="text-gray-700">{website.name}</p>
                                    </div>
                                    <div className="mb-4">
                                        <h4 className="text-sm font-semibold text-gray-500 uppercase tracking-wider mb-2">Type</h4>
                                        <span className="px-2 py-1 text-xs rounded-full bg-gray-100">
                                            {website.type}
                                        </span>
                                    </div>
                                </div>
                                <div>
                                    <div className="mb-4">
                                        <h4 className="text-sm font-semibold text-gray-500 uppercase tracking-wider mb-2">URL</h4>
                                        <a
                                            href={website.url}
                                            target="_blank"
                                            rel="noopener noreferrer"
                                            className="text-indigo-600 hover:text-indigo-800 break-all"
                                        >
                                            {website.url}
                                        </a>
                                    </div>
                                    <div>
                                        <h4 className="text-sm font-semibold text-gray-500 uppercase tracking-wider mb-2">Overall Health</h4>
                                        <div className="flex items-center">
                                            {isRefreshing ? (
                                                <ArrowPathIcon className="h-4 w-4 mr-2 text-gray-500 animate-spin" />
                                            ) : website.processed_status_data?.overall_health === -1 ? (
                                                <PauseIcon className="h-4 w-4 mr-2 text-blue-500" />
                                            ) : (
                                                <div className={`h-3 w-3 rounded-full mr-2 ${getStatusColor(website.processed_status_data?.overall_health)}`}></div>
                                            )}
                                            <span className={isRefreshing ? 'text-gray-500' : ''}>
                                                {isRefreshing ? 'Refreshing...' : getStatusText(website.processed_status_data?.overall_health)}
                                            </span>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>

                    {/* Backup Settings */}
                    {canEdit && (
                        <div className="bg-white overflow-hidden shadow-sm sm:rounded-lg mb-6">
                            <div className="p-6">
                                <div className="flex justify-between items-center mb-4">
                                    <h3 className="text-lg font-semibold">Backup Settings</h3>
                                    {website.backup_enabled && (
                                        <div className="flex items-center gap-3">
                                            {activeBackups.length > 0 ? (
                                                <span className="text-xs text-amber-600">Backup in progress</span>
                                            ) : (
                                                <span className="text-xs text-gray-400">Can take hours on large sites</span>
                                            )}
                                        <button
                                            onClick={handleTriggerBackup}
                                            disabled={isTriggering || activeBackups.length > 0}
                                            className="inline-flex items-center px-3 py-2 bg-green-600 border border-transparent rounded-md font-semibold text-xs text-white uppercase tracking-widest hover:bg-green-700 disabled:opacity-50 disabled:cursor-not-allowed"
                                        >
                                            <ArrowPathIcon className={`h-4 w-4 mr-1 ${isTriggering ? 'animate-spin' : ''}`} />
                                            {isTriggering ? 'Triggering...' : 'Trigger Backup'}
                                        </button>
                                        </div>
                                    )}
                                </div>
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                    <div>
                                        <h4 className="text-sm font-semibold text-gray-500 uppercase tracking-wider mb-2">Status</h4>
                                        {website.backup_enabled ? (
                                            <span className="inline-flex items-center px-3 py-1 bg-green-100 text-green-800 text-sm font-medium rounded-full">
                                                Enabled
                                            </span>
                                        ) : (
                                            <span className="inline-flex items-center px-3 py-1 bg-gray-100 text-gray-600 text-sm font-medium rounded-full">
                                                Disabled
                                            </span>
                                        )}

                                        <div className="mt-4">
                                            <h4 className="text-sm font-semibold text-gray-500 uppercase tracking-wider mb-2">Retention</h4>
                                            <div className="text-sm text-gray-700">
                                                {website.backup_daily_count ?? 14} daily /
                                                {' '}{website.backup_weekly_count ?? 8} weekly /
                                                {' '}{website.backup_monthly_count ?? 12} monthly
                                            </div>
                                        </div>
                                    </div>
                                </div>

                                {activeBackups.length > 0 && (
                                    <div className="mt-4 border-t pt-4">
                                        <h4 className="text-sm font-semibold text-gray-500 uppercase tracking-wider mb-2">Backup In Progress</h4>
                                        {activeBackups.map((backup) => (
                                            <div key={backup.backup_id} className="flex items-center gap-3 text-sm">
                                                <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-blue-100 text-blue-800">
                                                    {backup.status === 'pending' && 'Queued'}
                                                    {backup.status === 'zipping' && `Zipping ${backup.progress}%`}
                                                    {backup.status === 'uploading' && 'Uploading'}
                                                </span>
                                                {backup.status === 'zipping' && (
                                                    <div className="flex-1 max-w-xs bg-gray-200 rounded-full h-2">
                                                        <div
                                                            className="bg-blue-500 h-2 rounded-full transition-all"
                                                            style={{ width: `${backup.progress}%` }}
                                                        />
                                                    </div>
                                                )}
                                                <span className="text-gray-400 text-xs">
                                                    {backup.files_done}/{backup.files_total} files
                                                </span>
                                            </div>
                                        ))}
                                        <p className="text-xs text-gray-400 mt-1">Status is fetched once on page load. Reload to update.</p>
                                    </div>
                                )}
                            </div>
                        </div>
                    )}

                    {/* Empty Status Data Info */}
                    {website.status_checking_enabled && (!website.status_data || Object.keys(website.status_data).length === 0) && (
                        <div className="bg-blue-50 border border-blue-200 rounded-lg p-6 mb-6">
                            <div className="flex items-start">
                                <InformationCircleIcon className="h-6 w-6 text-blue-500 mr-3 mt-0.5 flex-shrink-0" />
                                <div>
                                    <h3 className="text-lg font-semibold text-blue-800">No Status Data Available</h3>
                                    <p className="text-blue-600 mt-1">
                                        This website doesn't have any status data yet. Click "Refresh Status" to fetch the latest information from the website.
                                    </p>
                                    <div className="mt-4">
                                        <button
                                            onClick={handleRefreshStatus}
                                            disabled={isRefreshing}
                                            className="inline-flex items-center px-4 py-2 bg-blue-600 border border-transparent rounded-md font-semibold text-xs text-white uppercase tracking-widest hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed"
                                        >
                                            <ArrowPathIcon className={`h-4 w-4 mr-1 ${isRefreshing ? 'animate-spin' : ''}`} />
                                            {isRefreshing ? 'Fetching...' : 'Fetch Status Data'}
                                        </button>
                                    </div>
                                </div>
                            </div>
                        </div>
                    )}

                    {/* Status Details */}
                    {website.processed_status_data && website.status_checking_enabled && website.status_data && Object.keys(website.status_data).length > 0 && (
                        <div className="bg-white overflow-hidden shadow-sm sm:rounded-lg mb-6">
                            <div className="p-6">
                                <div className="flex justify-between items-center mb-4">
                                    <h3 className="text-lg font-semibold">Status Details</h3>
                                    {website.status_checking_enabled && (
                                        <button
                                            onClick={handleRefreshStatus}
                                            disabled={isRefreshing}
                                            className="inline-flex items-center px-3 py-2 bg-green-600 border border-transparent rounded-md font-semibold text-xs text-white uppercase tracking-widest hover:bg-green-700 disabled:opacity-50 disabled:cursor-not-allowed"
                                        >
                                            <ArrowPathIcon className={`h-4 w-4 mr-1 ${isRefreshing ? 'animate-spin' : ''}`} />
                                            {isRefreshing ? 'Refreshing...' : 'Refresh Status'}
                                        </button>
                                    )}
                                </div>

                                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-6">
                                    <div className={`bg-gray-50 p-4 rounded-lg ${isRefreshing ? 'opacity-50' : ''}`}>
                                        <h4 className="text-sm font-semibold text-gray-500 uppercase tracking-wider mb-2">Core Status</h4>
                                        <div className="flex items-center">
                                            {isRefreshing ? (
                                                <ArrowPathIcon className="h-3 w-3 mr-2 text-gray-500 animate-spin" />
                                            ) : (
                                                <div className={`h-3 w-3 rounded-full mr-2 ${getStatusColor(website.processed_status_data?.core_status)}`}></div>
                                            )}
                                            <span className={isRefreshing ? 'text-gray-500' : ''}>
                                                {isRefreshing ? 'Loading...' : getStatusText(website.processed_status_data?.core_status)}
                                            </span>
                                        </div>
                                    </div>

                                    <div className={`bg-gray-50 p-4 rounded-lg ${isRefreshing ? 'opacity-50' : ''}`}>
                                        <h4 className="text-sm font-semibold text-gray-500 uppercase tracking-wider mb-2">Contrib Status</h4>
                                        <div className="flex items-center">
                                            {isRefreshing ? (
                                                <ArrowPathIcon className="h-3 w-3 mr-2 text-gray-500 animate-spin" />
                                            ) : (
                                                <div className={`h-3 w-3 rounded-full mr-2 ${getStatusColor(website.processed_status_data?.contrib_status)}`}></div>
                                            )}
                                            <span className={isRefreshing ? 'text-gray-500' : ''}>
                                                {isRefreshing ? 'Loading...' : (
                                                    <>
                                                        {getStatusText(website.processed_status_data?.contrib_status)}&nbsp;
                                                        ({website.processed_status_data?.outdated_modules_count || 0} Outdated)
                                                    </>
                                                )}
                                            </span>
                                        </div>
                                    </div>

                                    <div className={`bg-gray-50 p-4 rounded-lg ${isRefreshing ? 'opacity-50' : ''}`}>
                                        <h4 className="text-sm font-semibold text-gray-500 uppercase tracking-wider mb-2">Errors</h4>
                                        <div className="flex items-center">
                                            {isRefreshing ? (
                                                <ArrowPathIcon className="h-3 w-3 mr-2 text-gray-500 animate-spin" />
                                            ) : (
                                                <div className={`h-3 w-3 rounded-full mr-2 ${website.processed_status_data?.errors_count > 0 ? 'bg-red-500' : 'bg-green-500'}`}></div>
                                            )}
                                            <span className={isRefreshing ? 'text-gray-500' : ''}>
                                                {isRefreshing ? 'Loading...' : `${website.processed_status_data?.errors_count || 0} Errors`}
                                            </span>
                                        </div>
                                    </div>

                                    <div className={`bg-gray-50 p-4 rounded-lg ${isRefreshing ? 'opacity-50' : ''}`}>
                                        <h4 className="text-sm font-semibold text-gray-500 uppercase tracking-wider mb-2">Warnings</h4>
                                        <div className="flex items-center">
                                            {isRefreshing ? (
                                                <ArrowPathIcon className="h-3 w-3 mr-2 text-gray-500 animate-spin" />
                                            ) : (
                                                <div className={`h-3 w-3 rounded-full mr-2 ${website.processed_status_data?.warnings_count > 0 ? 'bg-yellow-500' : 'bg-green-500'}`}></div>
                                            )}
                                            <span className={isRefreshing ? 'text-gray-500' : ''}>
                                                {isRefreshing ? 'Loading...' : `${website.processed_status_data?.warnings_count || 0} Warnings`}
                                            </span>
                                        </div>
                                    </div>
                                </div>

                                <div className={`space-y-4 ${isRefreshing ? 'opacity-50' : ''}`}>
                                    {isRefreshing && (
                                        <div className="text-center py-8">
                                            <ArrowPathIcon className="h-8 w-8 text-gray-500 animate-spin mx-auto mb-2" />
                                            <p className="text-gray-500">Loading detailed status information...</p>
                                        </div>
                                    )}

                                    {!isRefreshing && website.processed_status_data?.errors && website.processed_status_data.errors.length > 0 && (
                                        <div>
                                            <h4 className="text-sm font-semibold  uppercase tracking-wider mb-2">Errors ({website.processed_status_data.errors_count})</h4>
                                            <ul className="list-disc list-inside space-y-1 text-red-700">
                                                {website.processed_status_data.errors.map((error, index) => (
                                                    <li key={index}>
                                                        {error.title}
                                                        <div className="text-sm text-gray-500">{error.description}</div>
                                                    </li>
                                                ))}
                                            </ul>
                                        </div>
                                    )}

                                    {!isRefreshing && website.processed_status_data?.warnings && website.processed_status_data.warnings.length > 0 && (
                                        <div>
                                            <h4 className="text-sm font-semibold  uppercase tracking-wider mb-2">Warnings ({website.processed_status_data.warnings_count})</h4>
                                            <ul className="list-disc list-inside space-y-1 text-yellow-700">
                                                {website.processed_status_data.warnings.map((warning, index) => (
                                                    <li key={index}>
                                                        {warning.title}
                                                        <div className="text-sm text-gray-500">{warning.description}</div>
                                                    </li>
                                                ))}
                                            </ul>
                                        </div>
                                    )}

                                    {!isRefreshing && website.processed_status_data?.outdated_modules && website.processed_status_data.outdated_modules.length > 0 && (
                                        <div>
                                            <h4 className="text-sm font-semibold uppercase tracking-wider mb-2">Outdated Components ({website.processed_status_data.outdated_modules_count})</h4>
                                            <div className="overflow-x-auto">
                                                <table className="min-w-full divide-y divide-gray-200">
                                                    <thead className="bg-gray-50">
                                                        <tr>
                                                            <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Name</th>
                                                            <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Current Version</th>
                                                            <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Latest Version</th>
                                                            <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Status</th>
                                                        </tr>
                                                    </thead>
                                                    <tbody>
                                                        {website.processed_status_data.outdated_modules.map((module, index) => (
                                                            <tr key={index} className={index % 2 === 0 ? 'bg-white' : 'bg-gray-50'}>
                                                                <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                                                                    {module.link ? (
                                                                        <a href={module.link} target="_blank" rel="noopener noreferrer" className="hover:underline text-indigo-600">
                                                                        {module.name}
                                                                        </a>
                                                                    ) : (
                                                                        module.name
                                                                    )}
                                                                </td>
                                                                <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{module.current_version}</td>
                                                                <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{module.latest_version}</td>
                                                                <td className="px-6 py-4 whitespace-nowrap">
                                                                    <div className="flex items-center">
                                                                        <div className={`h-3 w-3 rounded-full mr-2 ${getStatusColor(module.status)}`}></div>
                                                                        <span>{getStatusText(module.status)}</span>
                                                                    </div>
                                                                </td>
                                                            </tr>
                                                        ))}
                                                    </tbody>
                                                </table>
                                            </div>
                                        </div>
                                    )}
                                </div>
                            </div>
                        </div>
                    )}

                    {/* Status Checking Disabled Notice */}
                    {!website.status_checking_enabled && (
                        <div className="bg-blue-50 border border-blue-200 rounded-lg p-6">
                            <div className="flex items-center">
                                <PauseIcon className="h-8 w-8 text-blue-500 mr-3" />
                                <div>
                                    <h3 className="text-lg font-semibold text-blue-800">Status Checking Disabled</h3>
                                    <p className="text-blue-600 mt-1">
                                        Status checking is currently disabled for this website. 
                                        {canEdit && (
                                            <>
                                                {' '}You can enable it in the{' '}
                                                <Link 
                                                    href={route('projects.websites.edit', [project.id, website.id])}
                                                    className="underline hover:no-underline"
                                                >
                                                    website settings
                                                </Link>.
                                            </>
                                        )}
                                    </p>
                                </div>
                            </div>
                        </div>
                    )}
                </div>
            </div>
        </AuthenticatedLayout>
    );
}
