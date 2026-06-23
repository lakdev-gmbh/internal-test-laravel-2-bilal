import { useState } from 'react';
import { Head, useForm, router } from '@inertiajs/react';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import InputLabel from '@/Components/InputLabel';
import TextInput from '@/Components/TextInput';
import InputError from '@/Components/InputError';
import PrimaryButton from '@/Components/PrimaryButton';
import { CheckIcon, XMarkIcon, PlusIcon, TrashIcon, ArrowPathIcon } from '@heroicons/react/24/outline';

export default function ClockodoSettings({ auth, settings, envStatus, clockodoProjects, clockodoEnabledProjects, projectsCacheUpdatedAt }) {
    const { data, setData, patch, processing, errors } = useForm({
        log_clockodo_ids: settings.log_clockodo_ids || false,
        enforced_clockodo_projects: settings.enforced_clockodo_projects || [],
        ignored_clockodo_projects: settings.ignored_clockodo_projects || [],
        default_rounding_minutes: settings.default_rounding_minutes || 15,
        backup_email: settings.backup_email || '',
        start_hour: settings.start_hour || 2,
        end_hour: settings.end_hour || 26,
        timezone: settings.timezone || 'Europe/Berlin',
    });

    const [activeTab, setActiveTab] = useState('projects');
    const [newEnforcedProject, setNewEnforcedProject] = useState('');
    const [newIgnoredProject, setNewIgnoredProject] = useState('');
    const [enforcedProjectSearch, setEnforcedProjectSearch] = useState('');
    const [ignoredProjectSearch, setIgnoredProjectSearch] = useState('');
    const [showEnforcedDropdown, setShowEnforcedDropdown] = useState(false);
    const [showIgnoredDropdown, setShowIgnoredDropdown] = useState(false);

    const tabs = [
        { id: 'general', name: 'General', icon: '⚙️' },
        { id: 'projects', name: 'Projects', icon: '📁' },
        { id: 'timerange', name: 'Time Range', icon: '🕐' },
        { id: 'notifications', name: 'Notifications', icon: '📧' },
        { id: 'environment', name: 'Environment', icon: '🔐' },
    ];

    const handleSubmit = (e) => {
        e.preventDefault();
        patch(route('settings.clockodo.update'));
    };

    const refreshProjects = () => {
        router.post(route('settings.clockodo.refresh-projects'));
    };

    // Filter projects based on search
    const getFilteredProjects = (search, excludeIds = []) => {
        if (!clockodoProjects || !Array.isArray(clockodoProjects)) return [];

        return clockodoProjects.filter(project => {
            const matchesSearch = !search ||
                project.name?.toLowerCase().includes(search.toLowerCase()) ||
                project.id?.toString().includes(search);
            const notExcluded = !excludeIds.includes(project.id);
            return matchesSearch && notExcluded;
        });
    };

    // Get project name by ID
    const getProjectName = (projectId) => {
        if (!clockodoProjects || !Array.isArray(clockodoProjects)) return `ID: ${projectId}`;
        const project = clockodoProjects.find(p => p.id === projectId);
        return project ? `${project.name} (ID: ${project.id})` : `ID: ${projectId}`;
    };

    const addEnforcedProject = (projectId) => {
        const id = parseInt(projectId);
        if (id && !data.enforced_clockodo_projects.includes(id)) {
            setData('enforced_clockodo_projects', [...data.enforced_clockodo_projects, id]);
            setNewEnforcedProject('');
            setEnforcedProjectSearch('');
            setShowEnforcedDropdown(false);
        }
    };

    const removeEnforcedProject = (index) => {
        const updated = [...data.enforced_clockodo_projects];
        updated.splice(index, 1);
        setData('enforced_clockodo_projects', updated);
    };

    const addIgnoredProject = (projectId) => {
        const id = parseInt(projectId);
        if (id && !data.ignored_clockodo_projects.includes(id)) {
            setData('ignored_clockodo_projects', [...data.ignored_clockodo_projects, id]);
            setNewIgnoredProject('');
            setIgnoredProjectSearch('');
            setShowIgnoredDropdown(false);
        }
    };

    const removeIgnoredProject = (index) => {
        const updated = [...data.ignored_clockodo_projects];
        updated.splice(index, 1);
        setData('ignored_clockodo_projects', updated);
    };

    const StatusIndicator = ({ status }) => (
        <span className={`inline-flex items-center px-2 py-1 rounded-full text-xs font-medium ${
            status ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'
        }`}>
            {status ? (
                <>
                    <CheckIcon className="w-3 h-3 mr-1" />
                    Set
                </>
            ) : (
                <>
                    <XMarkIcon className="w-3 h-3 mr-1" />
                    Missing
                </>
            )}
        </span>
    );

    return (
        <AuthenticatedLayout
            user={auth.user}
            header={
                <h2 className="font-semibold text-xl text-gray-800 leading-tight">Clockodo Settings</h2>
            }
        >
            <Head title="Clockodo Settings" />

            <div className="py-12">
                <div className="max-w-7xl mx-auto sm:px-6 lg:px-8">
                    <div className="bg-white overflow-hidden shadow-sm sm:rounded-lg">
                        <div className="border-b border-gray-200">
                            <nav className="-mb-px flex space-x-8 px-6">
                                {tabs.map((tab) => (
                                    <button
                                        key={tab.id}
                                        type="button"
                                        onClick={() => setActiveTab(tab.id)}
                                        className={`${
                                            activeTab === tab.id
                                                ? 'border-indigo-500 text-indigo-600'
                                                : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                                        } whitespace-nowrap py-4 px-1 border-b-2 font-medium text-sm flex items-center`}
                                    >
                                        <span className="mr-2">{tab.icon}</span>
                                        {tab.name}
                                    </button>
                                ))}
                            </nav>
                        </div>
                        <div className="p-6 text-gray-900">
                            <form onSubmit={handleSubmit} className="space-y-6">
                                {/* General Tab */}
                                {activeTab === 'general' && (
                                    <div className="space-y-6">
                                        <div className="flex items-center">
                                            <input
                                                id="log_clockodo_ids"
                                                type="checkbox"
                                                checked={data.log_clockodo_ids}
                                                onChange={(e) => setData('log_clockodo_ids', e.target.checked)}
                                                className="rounded border-gray-300 text-indigo-600 shadow-sm focus:ring-indigo-500"
                                            />
                                            <label htmlFor="log_clockodo_ids" className="ml-2 text-sm font-medium text-gray-700">
                                                Log Clockodo IDs in YouTrack descriptions
                                            </label>
                                        </div>
                                        <p className="text-sm text-gray-600">
                                            When enabled, Clockodo entry IDs will be appended to YouTrack work item descriptions (e.g., "Description (C-IDs: 123456)")
                                        </p>
                                        <InputError message={errors.log_clockodo_ids} className="mt-2" />

                                        <div>
                                            <InputLabel htmlFor="default_rounding_minutes" value="Default Rounding Minutes" />
                                            <TextInput
                                                id="default_rounding_minutes"
                                                type="number"
                                                value={data.default_rounding_minutes}
                                                className="mt-1 block w-full"
                                                onChange={(e) => setData('default_rounding_minutes', parseInt(e.target.value))}
                                                min="1"
                                                required
                                            />
                                            <p className="mt-1 text-sm text-gray-600">
                                                Default time rounding for all projects (in minutes)
                                            </p>
                                            <InputError message={errors.default_rounding_minutes} className="mt-2" />
                                        </div>

                                        <div>
                                            <InputLabel htmlFor="timezone" value="Timezone" />
                                            <select
                                                id="timezone"
                                                value={data.timezone}
                                                className="mt-1 block w-full border-gray-300 focus:border-indigo-500 focus:ring-indigo-500 rounded-md shadow-sm"
                                                onChange={(e) => setData('timezone', e.target.value)}
                                                required
                                            >
                                                <option value="Europe/Berlin">Europe/Berlin</option>
                                                <option value="Europe/Vienna">Europe/Vienna</option>
                                                <option value="Europe/Zurich">Europe/Zurich</option>
                                                <option value="UTC">UTC</option>
                                            </select>
                                            <p className="mt-1 text-sm text-gray-600">
                                                Timezone for time entry processing
                                            </p>
                                            <InputError message={errors.timezone} className="mt-2" />
                                        </div>
                                    </div>
                                )}

                                {/* Projects Tab */}
                                {activeTab === 'projects' && (
                                    <div className="space-y-6">
                                        {/* Project Cache Status */}
                                        <div className="bg-blue-50 border border-blue-200 rounded-md p-4">
                                            <div className="flex items-center justify-between">
                                                <div>
                                                    <h4 className="text-sm font-medium text-blue-800">Clockodo Projects Cache</h4>
                                                    <p className="text-sm text-blue-600">
                                                        {clockodoProjects && clockodoProjects.length > 0
                                                            ? `${clockodoProjects.length} projects cached`
                                                            : 'No projects cached'
                                                        }
                                                        {projectsCacheUpdatedAt && (
                                                            <span className="ml-2">
                                                                • Last updated: {new Date(projectsCacheUpdatedAt).toLocaleString()}
                                                            </span>
                                                        )}
                                                    </p>
                                                </div>
                                                <button
                                                    type="button"
                                                    onClick={refreshProjects}
                                                    className="inline-flex items-center px-3 py-2 border border-blue-300 text-sm leading-4 font-medium rounded-md text-blue-700 bg-blue-100 hover:bg-blue-200"
                                                >
                                                    <ArrowPathIcon className="h-4 w-4 mr-2" />
                                                    Refresh Projects
                                                </button>
                                            </div>
                                        </div>

                                        {/* Clockodo-Enabled Projects */}
                                        <div>
                                            <h3 className="text-lg font-medium text-gray-900 mb-4">Projects with Clockodo Sync Enabled</h3>
                                            <p className="text-sm text-gray-600 mb-4">
                                                Internal projects that have clockodo synchronization enabled.
                                            </p>

                                            {clockodoEnabledProjects && clockodoEnabledProjects.length > 0 ? (
                                                <div className="bg-gray-50 p-4 rounded-md">
                                                    <div className="space-y-2">
                                                        {clockodoEnabledProjects.map((project) => (
                                                            <div key={project.id} className="flex items-center justify-between p-3 border rounded-md bg-white">
                                                                <div className="flex-1">
                                                                    <div className="font-medium text-gray-900">
                                                                        <a
                                                                            href={route('projects.show', project.id)}
                                                                            className="text-indigo-600 hover:text-indigo-800 hover:underline"
                                                                        >
                                                                            {project.name}
                                                                            {project.ticket_system_id && (
                                                                                <span className="text-gray-500 font-normal"> ({project.ticket_system_id})</span>
                                                                            )}
                                                                        </a>
                                                                    </div>
                                                                    <div className="text-sm text-gray-500">
                                                                        Rounding: {project.clockodo_rounding_minutes || 'Default'} minutes
                                                                    </div>
                                                                </div>
                                                                <a
                                                                    href={route('projects.edit', project.id)}
                                                                    className="inline-flex items-center px-3 py-1 border border-gray-300 text-sm leading-4 font-medium rounded-md text-gray-700 bg-white hover:bg-gray-50"
                                                                >
                                                                    Edit Project
                                                                </a>
                                                            </div>
                                                        ))}
                                                    </div>
                                                </div>
                                            ) : (
                                                <div className="bg-gray-50 p-4 rounded-md">
                                                    <p className="text-gray-500 text-sm">
                                                        No projects currently have clockodo sync enabled. Enable it in individual project settings.
                                                    </p>
                                                </div>
                                            )}
                                        </div>

                                        <div>
                                            <h3 className="text-lg font-medium text-gray-900 mb-4">Enforced Clockodo Projects</h3>
                                            <p className="text-sm text-gray-600 mb-4">
                                                Projects that require valid YouTrack ticket IDs. Users will receive email notifications for entries without valid tickets.
                                            </p>

                                            {data.enforced_clockodo_projects.length > 0 && (
                                                <div className="mb-4">
                                                    <div className="bg-gray-50 p-3 rounded-md">
                                                        {data.enforced_clockodo_projects.map((projectId, index) => (
                                                            <div key={index} className="flex items-center justify-between mb-2 p-2 border rounded-md bg-white">
                                                                <span className="font-medium">{getProjectName(projectId)}</span>
                                                                <button
                                                                    type="button"
                                                                    onClick={() => removeEnforcedProject(index)}
                                                                    className="text-red-500 hover:text-red-700"
                                                                >
                                                                    <TrashIcon className="h-5 w-5" />
                                                                </button>
                                                            </div>
                                                        ))}
                                                    </div>
                                                </div>
                                            )}

                                            {/* Searchable Project Selector */}
                                            <div className="relative">
                                                <div className="flex gap-2">
                                                    <div className="flex-1 relative">
                                                        <TextInput
                                                            type="text"
                                                            value={enforcedProjectSearch}
                                                            className="w-full"
                                                            onChange={(e) => {
                                                                setEnforcedProjectSearch(e.target.value);
                                                                setShowEnforcedDropdown(true);
                                                            }}
                                                            onFocus={() => setShowEnforcedDropdown(true)}
                                                            placeholder={clockodoProjects?.length ? "Search projects by name or ID..." : "Enter Project ID manually"}
                                                        />

                                                        {/* Dropdown for project selection */}
                                                        {showEnforcedDropdown && clockodoProjects?.length > 0 && (
                                                            <div className="absolute z-10 mt-1 w-full bg-white border border-gray-300 rounded-md shadow-lg max-h-60 overflow-auto">
                                                                {getFilteredProjects(enforcedProjectSearch, data.enforced_clockodo_projects).map(project => (
                                                                    <button
                                                                        key={project.id}
                                                                        type="button"
                                                                        onClick={() => addEnforcedProject(project.id)}
                                                                        className="w-full text-left px-3 py-2 hover:bg-gray-100 border-b border-gray-100 last:border-b-0"
                                                                    >
                                                                        <div className="font-medium">{project.name}</div>
                                                                        <div className="text-sm text-gray-500">ID: {project.id}</div>
                                                                    </button>
                                                                ))}
                                                                {getFilteredProjects(enforcedProjectSearch, data.enforced_clockodo_projects).length === 0 && (
                                                                    <div className="px-3 py-2 text-gray-500 text-sm">No projects found</div>
                                                                )}
                                                            </div>
                                                        )}
                                                    </div>
                                                    <button
                                                        type="button"
                                                        onClick={() => {
                                                            if (clockodoProjects?.length > 0) {
                                                                setShowEnforcedDropdown(false);
                                                            } else {
                                                                // Fallback to manual ID entry
                                                                addEnforcedProject(enforcedProjectSearch);
                                                            }
                                                        }}
                                                        className="inline-flex items-center px-3 py-2 border border-gray-300 text-sm leading-4 font-medium rounded-md text-gray-700 bg-white hover:bg-gray-50"
                                                    >
                                                        {clockodoProjects?.length > 0 ? (
                                                            <XMarkIcon className="h-4 w-4 mr-2" />
                                                        ) : (
                                                            <PlusIcon className="h-4 w-4 mr-2" />
                                                        )}
                                                        {clockodoProjects?.length > 0 ? 'Close' : 'Add ID'}
                                                    </button>
                                                </div>
                                            </div>
                                            <InputError message={errors.enforced_clockodo_projects} className="mt-2" />
                                        </div>

                                        <div>
                                            <h3 className="text-lg font-medium text-gray-900 mb-4">Ignored Clockodo Projects</h3>
                                            <p className="text-sm text-gray-600 mb-4">
                                                Project entries that should be completely ignored during synchronization.
                                            </p>

                                            {data.ignored_clockodo_projects.length > 0 && (
                                                <div className="mb-4">
                                                    <div className="bg-gray-50 p-3 rounded-md">
                                                        {data.ignored_clockodo_projects.map((projectId, index) => (
                                                            <div key={index} className="flex items-center justify-between mb-2 p-2 border rounded-md bg-white">
                                                                <span className="font-medium">{getProjectName(projectId)}</span>
                                                                <button
                                                                    type="button"
                                                                    onClick={() => removeIgnoredProject(index)}
                                                                    className="text-red-500 hover:text-red-700"
                                                                >
                                                                    <TrashIcon className="h-5 w-5" />
                                                                </button>
                                                            </div>
                                                        ))}
                                                    </div>
                                                </div>
                                            )}

                                            {/* Searchable Project Selector */}
                                            <div className="relative">
                                                <div className="flex gap-2">
                                                    <div className="flex-1 relative">
                                                        <TextInput
                                                            type="text"
                                                            value={ignoredProjectSearch}
                                                            className="w-full"
                                                            onChange={(e) => {
                                                                setIgnoredProjectSearch(e.target.value);
                                                                setShowIgnoredDropdown(true);
                                                            }}
                                                            onFocus={() => setShowIgnoredDropdown(true)}
                                                            placeholder={clockodoProjects?.length ? "Search projects by name or ID..." : "Enter Project ID manually"}
                                                        />

                                                        {/* Dropdown for project selection */}
                                                        {showIgnoredDropdown && clockodoProjects?.length > 0 && (
                                                            <div className="absolute z-10 mt-1 w-full bg-white border border-gray-300 rounded-md shadow-lg max-h-60 overflow-auto">
                                                                {getFilteredProjects(ignoredProjectSearch, data.ignored_clockodo_projects).map(project => (
                                                                    <button
                                                                        key={project.id}
                                                                        type="button"
                                                                        onClick={() => addIgnoredProject(project.id)}
                                                                        className="w-full text-left px-3 py-2 hover:bg-gray-100 border-b border-gray-100 last:border-b-0"
                                                                    >
                                                                        <div className="font-medium">{project.name}</div>
                                                                        <div className="text-sm text-gray-500">ID: {project.id}</div>
                                                                    </button>
                                                                ))}
                                                                {getFilteredProjects(ignoredProjectSearch, data.ignored_clockodo_projects).length === 0 && (
                                                                    <div className="px-3 py-2 text-gray-500 text-sm">No projects found</div>
                                                                )}
                                                            </div>
                                                        )}
                                                    </div>
                                                    <button
                                                        type="button"
                                                        onClick={() => {
                                                            if (clockodoProjects?.length > 0) {
                                                                setShowIgnoredDropdown(false);
                                                            } else {
                                                                // Fallback to manual ID entry
                                                                addIgnoredProject(ignoredProjectSearch);
                                                            }
                                                        }}
                                                        className="inline-flex items-center px-3 py-2 border border-gray-300 text-sm leading-4 font-medium rounded-md text-gray-700 bg-white hover:bg-gray-50"
                                                    >
                                                        {clockodoProjects?.length > 0 ? (
                                                            <XMarkIcon className="h-4 w-4 mr-2" />
                                                        ) : (
                                                            <PlusIcon className="h-4 w-4 mr-2" />
                                                        )}
                                                        {clockodoProjects?.length > 0 ? 'Close' : 'Add ID'}
                                                    </button>
                                                </div>
                                            </div>
                                            <InputError message={errors.ignored_clockodo_projects} className="mt-2" />
                                        </div>
                                    </div>
                                )}

                                {/* Time Range Tab */}
                                {activeTab === 'timerange' && (
                                    <div className="space-y-6">
                                        <div>
                                            <InputLabel htmlFor="start_hour" value="Start Hour" />
                                            <TextInput
                                                id="start_hour"
                                                type="number"
                                                value={data.start_hour}
                                                className="mt-1 block w-full"
                                                onChange={(e) => setData('start_hour', parseInt(e.target.value))}
                                                min="0"
                                                max="23"
                                                required
                                            />
                                            <p className="mt-1 text-sm text-gray-600">
                                                Hour to start fetching time entries from (0-23)
                                            </p>
                                            <InputError message={errors.start_hour} className="mt-2" />
                                        </div>

                                        <div>
                                            <InputLabel htmlFor="end_hour" value="End Hour" />
                                            <TextInput
                                                id="end_hour"
                                                type="number"
                                                value={data.end_hour}
                                                className="mt-1 block w-full"
                                                onChange={(e) => setData('end_hour', parseInt(e.target.value))}
                                                min="1"
                                                max="48"
                                                required
                                            />
                                            <p className="mt-1 text-sm text-gray-600">
                                                Hour to stop fetching time entries (can exceed 24 for next day, e.g., 26 = 2:00 AM next day)
                                            </p>
                                            <InputError message={errors.end_hour} className="mt-2" />
                                        </div>
                                    </div>
                                )}

                                {/* Notifications Tab */}
                                {activeTab === 'notifications' && (
                                    <div className="space-y-6">
                                        <div>
                                            <InputLabel htmlFor="backup_email" value="Backup Email Address" />
                                            <TextInput
                                                id="backup_email"
                                                type="email"
                                                value={data.backup_email}
                                                className="mt-1 block w-full"
                                                onChange={(e) => setData('backup_email', e.target.value)}
                                                placeholder="backup@example.com"
                                            />
                                            <p className="mt-1 text-sm text-gray-600">
                                                Optional backup email address to receive error reports and notifications when user mapping fails
                                            </p>
                                            <InputError message={errors.backup_email} className="mt-2" />
                                        </div>
                                    </div>
                                )}

                                {/* Environment Tab */}
                                {activeTab === 'environment' && (
                                    <div className="space-y-6">
                                        <h3 className="text-lg font-medium text-gray-900">Environment Variables Status</h3>
                                        <p className="text-sm text-gray-600">
                                            These variables must be set in your .env file for Clockodo integration to work.
                                        </p>

                                        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                            <div className="space-y-4">
                                                <h4 className="font-medium text-gray-900">Clockodo Configuration</h4>
                                                <div className="space-y-2">
                                                    <div className="flex items-center justify-between">
                                                        <span className="text-sm font-medium">CLOCKODO_API_TOKEN</span>
                                                        <StatusIndicator status={envStatus.clockodo_api_token} />
                                                    </div>
                                                    <div className="flex items-center justify-between">
                                                        <span className="text-sm font-medium">CLOCKODO_USER_MAIL</span>
                                                        <StatusIndicator status={envStatus.clockodo_user_mail} />
                                                    </div>
                                                </div>
                                            </div>

                                            <div className="space-y-4">
                                                <h4 className="font-medium text-gray-900">YouTrack Configuration</h4>
                                                <div className="space-y-2">
                                                    <div className="flex items-center justify-between">
                                                        <span className="text-sm font-medium">YOUTRACK_BASE_URL</span>
                                                        <StatusIndicator status={envStatus.youtrack_base_url} />
                                                    </div>
                                                    <div className="flex items-center justify-between">
                                                        <span className="text-sm font-medium">YOUTRACK_API_TOKEN</span>
                                                        <StatusIndicator status={envStatus.youtrack_api_token} />
                                                    </div>
                                                </div>
                                            </div>
                                        </div>

                                        <div className="bg-yellow-50 border border-yellow-200 rounded-md p-4">
                                            <p className="text-sm text-yellow-800">
                                                <strong>Note:</strong> Environment variables are read-only from this interface.
                                                Update your .env file to configure these values.
                                            </p>
                                        </div>
                                    </div>
                                )}

                                <div className="flex items-center justify-end pt-6 border-t border-gray-200">
                                    <PrimaryButton disabled={processing}>
                                        Save Settings
                                    </PrimaryButton>
                                </div>
                            </form>
                        </div>
                    </div>
                </div>
            </div>
        </AuthenticatedLayout>
    );
}
