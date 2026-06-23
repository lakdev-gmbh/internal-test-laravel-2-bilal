import { useState, useEffect } from 'react';
import { Head, Link } from '@inertiajs/react';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import { PencilIcon, TrashIcon, PlusIcon, UserIcon, TicketIcon, MagnifyingGlassIcon, ArrowPathIcon } from '@heroicons/react/24/outline';
import { getStatusColor, getStatusText, getWebsiteHealthLevel } from '@/utils/statusUtils';
import axios from 'axios';

export default function Show({ auth, project, tickets = [], ticketCount = 0, openCount = 0, planningTickets = [], openTickets = [], otherTickets = [], planningCount = 0, otherCount = 0, youTrackUrl }) {
    // Read tab from URL parameter
    const urlParams = new URLSearchParams(window.location.search);
    const tabParam = urlParams.get('tab');
    const [activeTab, setActiveTab] = useState(
        tabParam === 'tickets' ? 'tickets' : tabParam === 'backups' ? 'backups' : 'general'
    );
    const [customQuery, setCustomQuery] = useState('');
    const [isSearching, setIsSearching] = useState(false);
    const [searchResults, setSearchResults] = useState(null);
    const [showQueryHelp, setShowQueryHelp] = useState(false);
    const [backupData, setBackupData] = useState(null);
    const [backupsLoading, setBackupsLoading] = useState(false);
    const [backupsError, setBackupsError] = useState(null);

    const canManage = auth.user.role?.name === 'Admin' ||
        (auth.user.role?.name === 'Project Manager' &&
            project.project_managers.some(pm => pm.id === auth.user.id));

    const formatFileSize = (bytes) => {
        if (bytes === null || bytes === undefined || Number.isNaN(Number(bytes))) {
            return '-';
        }

        const size = Number(bytes);
        if (size === 0) {
            return '0 B';
        }

        const units = ['B', 'KB', 'MB', 'GB', 'TB'];
        const unitIndex = Math.min(Math.floor(Math.log(size) / Math.log(1024)), units.length - 1);
        const value = size / Math.pow(1024, unitIndex);

        return `${value.toFixed(value >= 10 || unitIndex === 0 ? 0 : 1)} ${units[unitIndex]}`;
    };

    useEffect(() => {
        if (activeTab === 'backups' && backupData === null) {
            fetchBackups();
        }
    }, []);

    const fetchBackups = async () => {
        setBackupsLoading(true);
        setBackupsError(null);
        try {
            const response = await axios.get(route('projects.backups', project.id));
            setBackupData(response.data.websites);
            if (response.data.error) {
                setBackupsError(response.data.error);
            }
        } catch (error) {
            setBackupsError('Failed to load backup files.');
        } finally {
            setBackupsLoading(false);
        }
    };

    const handleTabChange = (tabId) => {
        setActiveTab(tabId);
        if (tabId === 'backups' && backupData === null) {
            fetchBackups();
        }
    };

    // Handle custom ticket search
    const handleTicketSearch = async (e) => {
        e.preventDefault();
        setIsSearching(true);

        try {
            const response = await axios.post(route('projects.tickets.search', project.id), {
                query: customQuery,
            });

            setSearchResults(response.data);
        } catch (error) {
            console.error('Error searching tickets:', error);
            setSearchResults({
                success: false,
                error: 'Failed to search tickets',
                tickets: [],
                count: 0
            });
        } finally {
            setIsSearching(false);
        }
    };

    // Reset search results
    const resetSearch = () => {
        setCustomQuery('');
        setSearchResults(null);
    };

    // Get badge color for ticket state
    const getStateBadgeColor = (state) => {
        // Planning statuses - grey
        const planningStatuses = ['Erfasst', 'Geschätzt', 'Open'];
        if (planningStatuses.includes(state)) {
            return 'bg-gray-200 text-gray-700';
        }

        // Blocked status - red
        if (state === 'Blocked') {
            return 'bg-red-100 text-red-800';
        }

        // Open statuses - yellow
        if (['Selected', 'Freigegeben'].includes(state)) {
            return 'bg-yellow-100 text-yellow-800';
        }

        // In progress statuses - orange
        if (['In Bearbeitung', 'In Progress', 'Internes Review'].includes(state)) {
            return 'bg-orange-100 text-orange-800';
        }

        // Other statuses - green
        return 'bg-green-100 text-green-800';
    };

    // Determine which tickets to display
    const displayedTickets = searchResults ? searchResults.tickets : tickets;
    const displayedCount = searchResults ? searchResults.count : ticketCount;
    const displayedOpenCount = searchResults ? searchResults.open_count : openCount;
    const displayedPlanningTickets = searchResults ? searchResults.planning_tickets : planningTickets;
    const displayedOpenTickets = searchResults ? searchResults.open_tickets : openTickets;
    const displayedOtherTickets = searchResults ? searchResults.other_tickets : otherTickets;
    const displayedPlanningCount = searchResults ? searchResults.planning_count : planningCount;

    const getUpdateBadgeClass = (type) => {
        switch (type) {
            case 'security':
                return 'bg-red-100 text-red-700';
            case 'minor':
                return 'bg-amber-100 text-amber-700';
            case 'patch':
                return 'bg-green-100 text-green-700';
            default:
                return 'bg-gray-100 text-gray-700';
        }
    };
    const displayedOtherCount = searchResults ? searchResults.other_count : otherCount;
    const currentQuery = searchResults ? searchResults.query : '';

    const hasBackups = project.backup_slug && project.websites?.some(w => w.backup_enabled);
    const repositoryLinks = project.quick_links.filter((link) => link.type === 'GitLab');

    const formatDateTime = (value) => {
        if (!value) {
            return 'Never';
        }

        return new Date(value).toLocaleString();
    };

    const tabs = [
        { id: 'general', name: 'General', icon: '📋' },
        ...(project.ticket_system_id && ticketCount > 0 ? [{ id: 'tickets', name: `Tickets (${displayedOpenCount} open / ${displayedCount} total)`, icon: '🎫' }] : []),
        ...(hasBackups ? [{ id: 'backups', name: 'Backups', icon: '💾' }] : []),
    ];

    return (
        <AuthenticatedLayout
            user={auth.user}
            header={
                <div className="flex justify-between items-center">
                    <h2 className="font-semibold text-xl text-gray-800 leading-tight">Project: {project.name}</h2>
                    <div className="flex gap-2">
                        {canManage && (
                            <>
                                <Link
                                    href={route('projects.edit', project.id)}
                                    className="inline-flex items-center px-3 py-2 bg-indigo-600 border border-transparent rounded-md font-semibold text-xs text-white uppercase tracking-widest hover:bg-indigo-700"
                                >
                                    <PencilIcon className="h-4 w-4 mr-1" />
                                    Edit
                                </Link>
                                {auth.user.role?.name === 'Admin' && (
                                    <Link
                                        href={route('projects.destroy', project.id)}
                                        method="delete"
                                        as="button"
                                        className="inline-flex items-center px-3 py-2 bg-red-600 border border-transparent rounded-md font-semibold text-xs text-white uppercase tracking-widest hover:bg-red-700"
                                    >
                                        <TrashIcon className="h-4 w-4 mr-1" />
                                        Delete
                                    </Link>
                                )}
                            </>
                        )}
                    </div>
                </div>
            }
        >
            <Head title={`Project: ${project.name}`} />

            <div className="py-12">
                <div className="max-w-7xl mx-auto sm:px-6 lg:px-8">
                    {/* Tab Navigation */}
                    {tabs.length > 1 && (
                        <div className="bg-white overflow-hidden shadow-sm sm:rounded-lg mb-6">
                            <div className="border-b border-gray-200">
                                <nav className="-mb-px flex space-x-8 px-6">
                                    {tabs.map((tab) => (
                                        <button
                                            key={tab.id}
                                            type="button"
                                            onClick={() => handleTabChange(tab.id)}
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
                        </div>
                    )}

                    {/* General Tab */}
                    {activeTab === 'general' && (
                        <>
                            {/* Project Details */}
                            <div className="bg-white overflow-hidden shadow-sm sm:rounded-lg mb-6">
                        <div className="p-6">
                            <h3 className="text-lg font-semibold mb-4">Project Details</h3>
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                <div>
                                    <h4 className="text-sm font-semibold text-gray-500 uppercase tracking-wider mb-2">Description</h4>
                                    <p className="text-gray-700">{project.description || 'No description provided.'}</p>
                                    {project.ticket_system_id && (
                                        <div className="mt-4">
                                            <h4 className="text-sm font-semibold text-gray-500 uppercase tracking-wider mb-2">Ticket System</h4>
                                            <div className="flex items-center space-x-2">
                                                <span className="inline-flex items-center px-3 py-1 bg-blue-100 text-blue-800 text-sm font-medium rounded-full">
                                                    {project.ticket_system_id}
                                                </span>
                                                {openCount > 0 && (
                                                    <span className="inline-flex items-center px-2 py-1 bg-orange-100 text-orange-800 text-xs font-medium rounded-full">
                                                        {openCount} open
                                                    </span>
                                                )}
                                            </div>
                                            <p className="text-xs text-gray-500 mt-1">Tickets: {project.ticket_system_id}-123</p>
                                        </div>
                                    )}
                                    <div className="mt-4">
                                        <h4 className="text-sm font-semibold text-gray-500 uppercase tracking-wider mb-2">Clockodo Sync</h4>
                                        <div className="flex items-center space-x-2">
                                            {project.clockodo_sync_enabled === true || project.clockodo_sync_enabled === 1 ? (
                                                <span className="inline-flex items-center px-3 py-1 bg-green-100 text-green-800 text-sm font-medium rounded-full">
                                                    Enabled
                                                </span>
                                            ) : (
                                                <span className="inline-flex items-center px-3 py-1 bg-gray-100 text-gray-600 text-sm font-medium rounded-full">
                                                    Disabled
                                                </span>
                                            )}
                                        </div>
                                        {(project.clockodo_sync_enabled === true || project.clockodo_sync_enabled === 1) && project.clockodo_rounding_minutes > 0 && (
                                            <p className="text-xs text-gray-500 mt-1">Rounding: {project.clockodo_rounding_minutes} minutes</p>
                                        )}
                                    </div>
                                    {canManage && (
                                        <div className="mt-4">
                                            <h4 className="text-sm font-semibold text-gray-500 uppercase tracking-wider mb-2">Backups</h4>
                                            <div className="space-y-1 text-sm text-gray-700">
                                                <div>
                                                    <span className="text-gray-500">Slug:</span>{' '}
                                                    {project.backup_slug ? project.backup_slug : 'Not set'}
                                                </div>
                                                <div>
                                                    <span className="text-gray-500">FTPS User:</span>{' '}
                                                    {project.backup_ftps_user ? project.backup_ftps_user : 'Not set'}
                                                </div>
                                            </div>
                                        </div>
                                    )}
                                </div>
                                <div>
                                    <h4 className="text-sm font-semibold text-gray-500 uppercase tracking-wider mb-2">Team</h4>
                                    <div className="space-y-3">
                                        <div>
                                            <h5 className="text-xs font-medium text-gray-600">Project Managers</h5>
                                            <div className="flex flex-wrap gap-1 mt-1">
                                                {project.project_managers.map(manager => (
                                                    <span key={manager.id} className="inline-flex items-center px-2 py-1 bg-indigo-100 text-xs rounded-full">
                                                        {manager.name}
                                                    </span>
                                                ))}
                                                {project.project_managers.length === 0 && (
                                                    <span className="text-gray-500 text-xs">No project managers assigned</span>
                                                )}
                                            </div>
                                        </div>
                                        <div>
                                            <h5 className="text-xs font-medium text-gray-600">Team Members</h5>
                                            <div className="flex flex-wrap gap-1 mt-1">
                                                {project.team_members.map(member => (
                                                    <span key={member.id} className="inline-flex items-center px-2 py-1 bg-gray-100 text-xs rounded-full">
                                                        {member.name}
                                                    </span>
                                                ))}
                                                {project.team_members.length === 0 && (
                                                    <span className="text-gray-500 text-xs">No team members assigned</span>
                                                )}
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>

                    {/* Websites */}
                    <div className="bg-white overflow-hidden shadow-sm sm:rounded-lg mb-6">
                        <div className="p-6">
                            <div className="flex justify-between items-center mb-4">
                                <h3 className="text-lg font-semibold">Websites</h3>
                                {(auth.user.role?.name === 'Admin' ||
                                  (auth.user.role?.name === 'Project Manager' &&
                                   project.project_managers.some(pm => pm.id === auth.user.id))) && (
                                    <Link
                                        href={route('projects.websites.create', project.id)}
                                        className="inline-flex items-center px-3 py-2 bg-indigo-600 border border-transparent rounded-md font-semibold text-xs text-white uppercase tracking-widest hover:bg-indigo-700"
                                    >
                                        <PlusIcon className="h-4 w-4 mr-1" />
                                        Add Website
                                    </Link>
                                )}
                            </div>
                            {project.websites.length === 0 ? (
                                <div className="text-center py-4">
                                    <p className="text-gray-500">No websites added to this project yet.</p>
                                </div>
                            ) : (
                                <div className="overflow-x-auto">
                                    <table className="min-w-full divide-y divide-gray-200">
                                        <thead className="bg-gray-50">
                                            <tr>
                                                <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Name</th>
                                                <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">URL</th>
                                                <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Type</th>
                                                <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Status</th>
                                                <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Actions</th>
                                            </tr>
                                        </thead>
                                        <tbody className="bg-white divide-y divide-gray-200">
                                            {project.websites.map((website) => (
                                                <tr key={website.id}>
                                                    <td className="px-6 py-4 whitespace-nowrap">
                                                        <Link
                                                            href={route('projects.websites.show', [project.id, website.id])}
                                                            className="text-indigo-600 hover:text-indigo-800"
                                                        >
                                                            {website.name}
                                                        </Link>
                                                    </td>
                                                    <td className="px-6 py-4 whitespace-nowrap">
                                                        <a href={website.url} target="_blank" rel="noopener noreferrer" className="text-gray-600 hover:text-gray-900">
                                                            {website.url}
                                                        </a>
                                                    </td>
                                                    <td className="px-6 py-4 whitespace-nowrap">
                                                        <span className="px-2 py-1 text-xs rounded-full bg-gray-100">
                                                            {website.type}
                                                        </span>
                                                    </td>
                                                    <td className="px-6 py-4 whitespace-nowrap">
                                                        <div className="flex items-center">
                                                            <div className={`h-3 w-3 rounded-full mr-2 ${getStatusColor(getWebsiteHealthLevel(website))}`}></div>
                                                            <span className="text-xs">{getStatusText(getWebsiteHealthLevel(website))}</span>
                                                        </div>
                                                    </td>
                                                    <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                                                        <div className="flex space-x-2">
                                                            <Link
                                                                href={route('projects.websites.show', [project.id, website.id])}
                                                                className="text-indigo-600 hover:text-indigo-900"
                                                            >
                                                                View
                                                            </Link>
                                                            {(auth.user.role?.name === 'Admin' ||
                                                              (auth.user.role?.name === 'Project Manager' &&
                                                               project.project_managers.some(pm => pm.id === auth.user.id))) && (
                                                                <>
                                                                    <Link
                                                                        href={route('projects.websites.edit', [project.id, website.id])}
                                                                        className="text-indigo-600 hover:text-indigo-900"
                                                                    >
                                                                        Edit
                                                                    </Link>
                                                                    <Link
                                                                        href={route('projects.websites.destroy', [project.id, website.id])}
                                                                        method="delete"
                                                                        as="button"
                                                                        className="text-red-600 hover:text-red-900"
                                                                    >
                                                                        Delete
                                                                    </Link>
                                                                </>
                                                            )}
                                                        </div>
                                                    </td>
                                                </tr>
                                            ))}
                                        </tbody>
                                    </table>
                                </div>
                            )}
                        </div>
                    </div>

                    {/* Repository Status */}
                    <div className="bg-white overflow-hidden shadow-sm sm:rounded-lg mb-6">
                        <div className="p-6">
                            <div className="flex justify-between items-center mb-4">
                                <div>
                                    <h3 className="text-lg font-semibold">Repository Status</h3>
                                    <p className="text-sm text-gray-500 mt-1">
                                        Imported from Renovate reports and grouped by GitLab quick links.
                                    </p>
                                </div>
                            </div>

                            {repositoryLinks.length === 0 ? (
                                <div className="text-center py-4">
                                    <p className="text-gray-500">No GitLab quick links added to this project yet.</p>
                                </div>
                            ) : (
                                <div className="space-y-6">
                                    {repositoryLinks.map((link) => {
                                        const repoStatus = link.processed_repo_status_data;
                                        const managerGroups = repoStatus?.manager_groups ?? [];

                                        return (
                                            <div key={link.id} className="border rounded-lg overflow-hidden">
                                                <div className="p-4 bg-gray-50 border-b flex flex-col gap-3 md:flex-row md:items-start md:justify-between">
                                                    <div>
                                                        <div className="flex items-center gap-2 flex-wrap">
                                                            <span className="font-semibold text-gray-800">{link.name}</span>
                                                            <span className="px-2 py-1 text-xs rounded-full bg-gray-200">{link.type}</span>
                                                        </div>
                                                        <div className="mt-2 text-sm text-gray-500">
                                                            <div>{link.repository_path || link.url}</div>
                                                            <div>Last import: {formatDateTime(link.repo_status_updated_at)}</div>
                                                        </div>
                                                    </div>
                                                    <a
                                                        href={link.url}
                                                        target="_blank"
                                                        rel="noopener noreferrer"
                                                        className="text-indigo-600 hover:text-indigo-800 text-sm break-all"
                                                    >
                                                        Open repository
                                                    </a>
                                                </div>

                                                {!repoStatus ? (
                                                    <div className="p-4 text-sm text-gray-500">
                                                        No Renovate report has been imported for this repository yet.
                                                    </div>
                                                ) : (
                                                    <div className="p-4 space-y-4">
                                                        <div className="grid grid-cols-2 md:grid-cols-6 gap-3">
                                                            <div className="rounded-lg bg-gray-50 p-3">
                                                                <div className="text-xs uppercase tracking-wider text-gray-500">Dependencies</div>
                                                                <div className="mt-1 text-lg font-semibold text-gray-800">{repoStatus.dependency_count}</div>
                                                            </div>
                                                            <div className="rounded-lg bg-red-50 p-3">
                                                                <div className="text-xs uppercase tracking-wider text-red-600">Security Fixes</div>
                                                                <div className="mt-1 text-lg font-semibold text-red-700">{repoStatus.security_updates_count}</div>
                                                            </div>
                                                            <div className="rounded-lg bg-gray-50 p-3">
                                                                <div className="text-xs uppercase tracking-wider text-gray-500">Major</div>
                                                                <div className="mt-1 text-lg font-semibold text-gray-800">{repoStatus.major_updates_count}</div>
                                                            </div>
                                                            <div className="rounded-lg bg-amber-50 p-3">
                                                                <div className="text-xs uppercase tracking-wider text-amber-600">Non-breaking</div>
                                                                <div className="mt-1 text-lg font-semibold text-amber-700">{repoStatus.non_breaking_updates_count}</div>
                                                            </div>
                                                            <div className="rounded-lg bg-gray-50 p-3">
                                                                <div className="text-xs uppercase tracking-wider text-gray-500">Problems</div>
                                                                <div className="mt-1 text-lg font-semibold text-gray-800">{repoStatus.problems_count}</div>
                                                            </div>
                                                        </div>

                                                        {repoStatus.problems?.length > 0 && (
                                                            <div className="rounded-lg border border-yellow-200 bg-yellow-50 p-4">
                                                                <h4 className="text-sm font-semibold uppercase tracking-wider text-yellow-800 mb-2">
                                                                    Import Warnings
                                                                </h4>
                                                                <ul className="space-y-1 text-sm text-yellow-900">
                                                                    {repoStatus.problems.map((problem, index) => (
                                                                        <li key={`${link.id}-problem-${index}`}>
                                                                            {problem.message}
                                                                        </li>
                                                                    ))}
                                                                </ul>
                                                            </div>
                                                        )}

                                                        {managerGroups.length === 0 ? (
                                                            <div className="text-sm text-gray-500">
                                                                No dependency updates were reported for this repository.
                                                            </div>
                                                        ) : (
                                                            <div className="space-y-4">
                                                                {managerGroups.map((group) => (
                                                                    <div key={`${link.id}-${group.manager}`} className="rounded-lg border border-gray-200 overflow-hidden">
                                                                        <div className="px-4 py-3 bg-gray-50 border-b flex flex-col gap-2 md:flex-row md:items-center md:justify-between">
                                                                            <div className="flex items-center gap-2 flex-wrap">
                                                                                <span className="font-semibold text-gray-800 capitalize">{group.manager}</span>
                                                                                <span className="px-2 py-1 text-xs rounded-full bg-gray-200">
                                                                                    {group.dependencies_with_updates_count} updates
                                                                                </span>
                                                                            </div>
                                                                            <div className="flex gap-2 flex-wrap text-xs">
                                                                                {group.security_updates_count > 0 && (
                                                                                    <span className="px-2 py-1 rounded-full bg-red-100 text-red-700">
                                                                                        {group.security_updates_count} security
                                                                                    </span>
                                                                                )}
                                                                                {group.non_breaking_updates_count > 0 && (
                                                                                    <span className="px-2 py-1 rounded-full bg-amber-100 text-amber-700">
                                                                                        {group.non_breaking_updates_count} non-breaking
                                                                                    </span>
                                                                                )}
                                                                                {group.major_updates_count > 0 && (
                                                                                    <span className="text-gray-700">
                                                                                        {group.major_updates_count} major
                                                                                    </span>
                                                                                )}
                                                                            </div>
                                                                        </div>

                                                                        <div className="overflow-x-auto">
                                                                            <table className="min-w-full divide-y divide-gray-200">
                                                                                <thead className="bg-gray-50">
                                                                                    <tr>
                                                                                        <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Package</th>
                                                                                        <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Current</th>
                                                                                        <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Non-breaking</th>
                                                                                        <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Major</th>
                                                                                        <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Security</th>
                                                                                    </tr>
                                                                                </thead>
                                                                                <tbody className="bg-white divide-y divide-gray-200">
                                                                                    {group.dependencies.map((dependency) => (
                                                                                        <tr key={`${link.id}-${group.manager}-${dependency.package_name}`}>
                                                                                            <td className="px-4 py-3 align-top">
                                                                                                <div className="font-medium text-gray-800">{dependency.name}</div>
                                                                                                {dependency.dep_type && (
                                                                                                    <div className="text-xs text-gray-500 mt-1">{dependency.dep_type}</div>
                                                                                                )}
                                                                                            </td>
                                                                                            <td className="px-4 py-3 text-sm text-gray-700 align-top">{dependency.current_version || dependency.current_requirement || 'n/a'}</td>
                                                                                            <td className="px-4 py-3 text-sm text-gray-700 align-top">
                                                                                                {dependency.non_breaking_updates?.length > 0 ? (
                                                                                                    <div className="flex flex-wrap gap-1">
                                                                                                        {dependency.non_breaking_updates.map((update, index) => (
                                                                                                            <span
                                                                                                                key={`${dependency.package_name}-non-breaking-${index}`}
                                                                                                                className={`inline-flex items-center px-2 py-1 text-xs rounded-full ${getUpdateBadgeClass(update.type)}`}
                                                                                                            >
                                                                                                                {update.type} {update.version}
                                                                                                            </span>
                                                                                                        ))}
                                                                                                    </div>
                                                                                                ) : (
                                                                                                    '—'
                                                                                                )}
                                                                                            </td>
                                                                                            <td className="px-4 py-3 text-sm text-gray-700 align-top">
                                                                                                {dependency.next_major_version ? (
                                                                                                    dependency.has_security_fix ? (
                                                                                                        <span className={`inline-flex items-center px-2 py-1 text-xs rounded-full ${getUpdateBadgeClass('security')}`}>
                                                                                                            {dependency.next_major_version}
                                                                                                        </span>
                                                                                                    ) : (
                                                                                                        <span>{dependency.next_major_version}</span>
                                                                                                    )
                                                                                                ) : (
                                                                                                    '—'
                                                                                                )}
                                                                                            </td>
                                                                                            <td className="px-4 py-3 text-sm align-top">
                                                                                                {dependency.security_fix_version ? (
                                                                                                    <span className={`inline-flex items-center px-2 py-1 text-xs rounded-full ${getUpdateBadgeClass('security')}`}>
                                                                                                        {dependency.security_fix_version}
                                                                                                    </span>
                                                                                                ) : (
                                                                                                    '—'
                                                                                                )}
                                                                                            </td>
                                                                                        </tr>
                                                                                    ))}
                                                                                </tbody>
                                                                            </table>
                                                                        </div>
                                                                    </div>
                                                                ))}
                                                            </div>
                                                        )}
                                                    </div>
                                                )}
                                            </div>
                                        );
                                    })}
                                </div>
                            )}
                        </div>
                    </div>

                    {/* Quick Links */}
                    <div className="bg-white overflow-hidden shadow-sm sm:rounded-lg mb-6">
                        <div className="p-6">
                            <div className="flex justify-between items-center mb-4">
                                <h3 className="text-lg font-semibold">Quick Links</h3>
                                {(auth.user.role?.name === 'Admin' ||
                                  (auth.user.role?.name === 'Project Manager' &&
                                   project.project_managers.some(pm => pm.id === auth.user.id))) && (
                                    <Link
                                        href={route('projects.quick-links.create', project.id)}
                                        className="inline-flex items-center px-3 py-2 bg-indigo-600 border border-transparent rounded-md font-semibold text-xs text-white uppercase tracking-widest hover:bg-indigo-700"
                                    >
                                        <PlusIcon className="h-4 w-4 mr-1" />
                                        Add Quick Link
                                    </Link>
                                )}
                            </div>
                            {project.quick_links.length === 0 ? (
                                <div className="text-center py-4">
                                    <p className="text-gray-500">No quick links added to this project yet.</p>
                                </div>
                            ) : (
                                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                                    {project.quick_links.map((link) => (
                                        <div key={link.id} className="border rounded-lg overflow-hidden shadow-sm">
                                            <div className="p-4 bg-gray-50 border-b flex justify-between items-center">
                                                <span className="font-semibold text-gray-700">{link.name}</span>
                                                <span className="px-2 py-1 text-xs rounded-full bg-gray-200">{link.type}</span>
                                            </div>
                                            <div className="p-4">
                                                <a
                                                    href={link.url}
                                                    target="_blank"
                                                    rel="noopener noreferrer"
                                                    className="text-indigo-600 hover:text-indigo-800 break-all"
                                                >
                                                    {link.url}
                                                </a>
                                            </div>
                                            {(auth.user.role?.name === 'Admin' ||
                                              (auth.user.role?.name === 'Project Manager' &&
                                               project.project_managers.some(pm => pm.id === auth.user.id))) && (
                                                <div className="p-3 bg-gray-50 border-t flex justify-end space-x-2">
                                                    <Link
                                                        href={route('projects.quick-links.edit', [project.id, link.id])}
                                                        className="text-xs text-indigo-600 hover:text-indigo-900"
                                                    >
                                                        Edit
                                                    </Link>
                                                    <Link
                                                        href={route('projects.quick-links.destroy', [project.id, link.id])}
                                                        method="delete"
                                                        as="button"
                                                        className="text-xs text-red-600 hover:text-red-900"
                                                    >
                                                        Delete
                                                    </Link>
                                                </div>
                                            )}
                                        </div>
                                    ))}
                                </div>
                            )}
                        </div>
                    </div>

                    {/* Client Contacts */}
                    <div className="bg-white overflow-hidden shadow-sm sm:rounded-lg">
                        <div className="p-6">
                            <div className="flex justify-between items-center mb-4">
                                <h3 className="text-lg font-semibold">Client Contacts</h3>
                                {(auth.user.role?.name === 'Admin' ||
                                  (auth.user.role?.name === 'Project Manager' &&
                                   project.project_managers.some(pm => pm.id === auth.user.id))) && (
                                    <Link
                                        href={route('projects.client-contacts.create', project.id)}
                                        className="inline-flex items-center px-3 py-2 bg-indigo-600 border border-transparent rounded-md font-semibold text-xs text-white uppercase tracking-widest hover:bg-indigo-700"
                                    >
                                        <UserIcon className="h-4 w-4 mr-1" />
                                        Add Contact
                                    </Link>
                                )}
                            </div>
                            {!project.client_contacts || project.client_contacts.length === 0 ? (
                                <div className="text-center py-4">
                                    <p className="text-gray-500">No client contacts added to this project yet.</p>
                                </div>
                            ) : (
                                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                                    {project.client_contacts.map((contact) => (
                                        <div key={contact.id} className="border rounded-lg overflow-hidden shadow-sm">
                                            <div className="p-4 bg-gray-50 border-b">
                                                <div className="flex justify-between items-start">
                                                    <div>
                                                        <h4 className="font-semibold text-gray-700">{contact.name}</h4>
                                                        {contact.position && (
                                                            <p className="text-gray-500 text-sm">{contact.position}</p>
                                                        )}
                                                    </div>
                                                    {contact.is_available_on_slack && (
                                                        <span className="px-2 py-1 text-xs rounded-full bg-green-100 text-green-800">
                                                            On Slack
                                                        </span>
                                                    )}
                                                </div>
                                            </div>
                                            <div className="p-4">
                                                <ul className="space-y-2">
                                                    {contact.email && (
                                                        <li className="flex items-center">
                                                            <span className="text-gray-500 mr-2">📧</span>
                                                            <a
                                                                href={`mailto:${contact.email}`}
                                                                className="text-indigo-600 hover:text-indigo-800"
                                                            >
                                                                {contact.email}
                                                            </a>
                                                        </li>
                                                    )}
                                                    {contact.phone && (
                                                        <li className="flex items-center">
                                                            <span className="text-gray-500 mr-2">📱</span>
                                                            <a
                                                                href={`tel:${contact.phone}`}
                                                                className="text-indigo-600 hover:text-indigo-800"
                                                            >
                                                                {contact.phone}
                                                            </a>
                                                        </li>
                                                    )}
                                                    {contact.slack_user_id && (
                                                        <li className="flex items-center">
                                                            <span className="text-gray-500 mr-2">
                                                                <svg width="16" height="16" viewBox="0 0 127 127" xmlns="http://www.w3.org/2000/svg">
                                                                    <path d="M27.2 80c0 7.3-5.9 13.2-13.2 13.2C6.7 93.2.8 87.3.8 80c0-7.3 5.9-13.2 13.2-13.2h13.2V80zm6.6 0c0-7.3 5.9-13.2 13.2-13.2 7.3 0 13.2 5.9 13.2 13.2v33c0 7.3-5.9 13.2-13.2 13.2-7.3 0-13.2-5.9-13.2-13.2V80z" fill="#E01E5A"></path>
                                                                    <path d="M47 27c-7.3 0-13.2-5.9-13.2-13.2C33.8 6.5 39.7.6 47 .6c7.3 0 13.2 5.9 13.2 13.2V27H47zm0 6.7c7.3 0 13.2 5.9 13.2 13.2 0 7.3-5.9 13.2-13.2 13.2H13.9C6.6 60.1.7 54.2.7 46.9c0-7.3 5.9-13.2 13.2-13.2H47z" fill="#36C5F0"></path>
                                                                    <path d="M99.9 46.9c0-7.3 5.9-13.2 13.2-13.2 7.3 0 13.2 5.9 13.2 13.2 0 7.3-5.9 13.2-13.2 13.2H99.9V46.9zm-6.6 0c0 7.3-5.9 13.2-13.2 13.2-7.3 0-13.2-5.9-13.2-13.2V13.8C66.9 6.5 72.8.6 80.1.6c7.3 0 13.2 5.9 13.2 13.2v33.1z" fill="#2EB67D"></path>
                                                                    <path d="M80.1 99.8c7.3 0 13.2 5.9 13.2 13.2 0 7.3-5.9 13.2-13.2 13.2-7.3 0-13.2-5.9-13.2-13.2V99.8h13.2zm0-6.6c-7.3 0-13.2-5.9-13.2-13.2 0-7.3 5.9-13.2 13.2-13.2h33.1c7.3 0 13.2 5.9 13.2 13.2 0 7.3-5.9 13.2-13.2 13.2H80.1z" fill="#ECB22E"></path>
                                                                </svg>
                                                            </span>
                                                            <a
                                                                href={`https://lakdev.slack.com/team/${contact.slack_user_id}`}
                                                                target="_blank"
                                                                rel="noopener noreferrer"
                                                                className="text-indigo-600 hover:text-indigo-800 font-mono bg-gray-100 px-2 py-0.5 rounded text-sm"
                                                            >
                                                                Im Slack anzeigen
                                                            </a>
                                                        </li>
                                                    )}
                                                </ul>
                                                {contact.notes && (
                                                    <div className="mt-3 pt-3 border-t border-gray-200">
                                                        <h5 className="text-xs font-medium text-gray-500 mb-1">Notes</h5>
                                                        <p className="text-sm text-gray-700">{contact.notes}</p>
                                                    </div>
                                                )}
                                            </div>
                                            {(auth.user.role?.name === 'Admin' ||
                                              (auth.user.role?.name === 'Project Manager' &&
                                               project.project_managers.some(pm => pm.id === auth.user.id))) && (
                                                <div className="p-3 bg-gray-50 border-t flex justify-end space-x-2">
                                                    <Link
                                                        href={route('projects.client-contacts.edit', [project.id, contact.id])}
                                                        className="text-xs text-indigo-600 hover:text-indigo-900"
                                                    >
                                                        Edit
                                                    </Link>
                                                    <Link
                                                        href={route('projects.client-contacts.destroy', [project.id, contact.id])}
                                                        method="delete"
                                                        as="button"
                                                        className="text-xs text-red-600 hover:text-red-900"
                                                    >
                                                        Delete
                                                    </Link>
                                                </div>
                                            )}
                                        </div>
                                    ))}
                                </div>
                            )}
                        </div>
                    </div>
                        </>
                    )}

                    {/* Backups Tab */}
                    {activeTab === 'backups' && (
                        <div className="bg-white overflow-hidden shadow-sm sm:rounded-lg">
                            <div className="p-6">
                                <div className="flex justify-between items-center mb-4">
                                    <h3 className="text-lg font-semibold">Backup Files</h3>
                                    <button
                                        onClick={fetchBackups}
                                        disabled={backupsLoading}
                                        className="inline-flex items-center px-3 py-2 bg-gray-200 border border-transparent rounded-md font-semibold text-xs text-gray-700 uppercase tracking-widest hover:bg-gray-300 disabled:opacity-50 disabled:cursor-not-allowed"
                                    >
                                        <ArrowPathIcon className={`h-4 w-4 mr-1 ${backupsLoading ? 'animate-spin' : ''}`} />
                                        {backupsLoading ? 'Loading...' : 'Refresh'}
                                    </button>
                                </div>

                                {backupsError && (
                                    <div className="mb-4 bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded">
                                        {backupsError}
                                    </div>
                                )}

                                {backupsLoading && !backupData && (
                                    <div className="text-center py-8">
                                        <ArrowPathIcon className="h-8 w-8 text-gray-400 animate-spin mx-auto mb-2" />
                                        <p className="text-gray-500">Connecting to storage box...</p>
                                    </div>
                                )}

                                {backupData && backupData.length === 0 && !backupsLoading && (
                                    <p className="text-gray-500 text-center py-8">No backup files found on the storage box.</p>
                                )}

                                {backupData && backupData.length > 0 && (
                                    <div className="space-y-6">
                                        {backupData.map((website) => (
                                            <div key={website.id}>
                                                <h4 className="text-sm font-semibold text-gray-500 uppercase tracking-wider mb-2">
                                                    {website.name}
                                                    <span className="ml-2 font-normal text-gray-400">({website.site_id})</span>
                                                </h4>
                                                <div className="overflow-x-auto">
                                                    <table className="min-w-full divide-y divide-gray-200">
                                                        <thead className="bg-gray-50">
                                                            <tr>
                                                                <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">File</th>
                                                                <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">Size</th>
                                                                <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">Changed</th>
                                                                <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">Location</th>
                                                            </tr>
                                                        </thead>
                                                        <tbody className="divide-y divide-gray-200">
                                                            {website.files.map((file, idx) => (
                                                                <tr key={idx} className={idx % 2 === 0 ? 'bg-white' : 'bg-gray-50'}>
                                                                    <td className="px-4 py-2 text-sm font-mono text-gray-900">{file.name}</td>
                                                                    <td className="px-4 py-2 text-sm text-gray-500 whitespace-nowrap">{formatFileSize(file.size)}</td>
                                                                    <td className="px-4 py-2 text-sm text-gray-500">{file.date || '-'}</td>
                                                                    <td className="px-4 py-2 text-sm">
                                                                        {file.location === 'upload' ? (
                                                                            <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-yellow-100 text-yellow-800">
                                                                                Pending
                                                                            </span>
                                                                        ) : (
                                                                            <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-green-100 text-green-800">
                                                                                Stored
                                                                            </span>
                                                                        )}
                                                                    </td>
                                                                </tr>
                                                            ))}
                                                        </tbody>
                                                    </table>
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                )}
                            </div>
                        </div>
                    )}

                    {/* Tickets Tab */}
                    {activeTab === 'tickets' && project.ticket_system_id && (
                        <div className="bg-white overflow-hidden shadow-sm sm:rounded-lg">
                            <div className="p-6">
                                {/* Header with Query Input */}
                                <div className="mb-6">
                                    <div className="flex justify-between items-center mb-4">
                                        <h3 className="text-lg font-semibold">
                                            Tickets ({displayedCount})
                                            {searchResults && (
                                                <span className="ml-2 text-sm text-gray-500 font-normal">
                                                    - Custom Query Results
                                                </span>
                                            )}
                                        </h3>
                                        <span className="text-sm text-gray-500">
                                            Project: {project.ticket_system_id}
                                        </span>
                                    </div>

                                    {/* Custom Query Form */}
                                    <div className="bg-gray-50 rounded-lg p-4 mb-4">
                                        <form onSubmit={handleTicketSearch} className="space-y-3">
                                            <div>
                                                <label htmlFor="customQuery" className="block text-sm font-medium text-gray-700 mb-1">
                                                    Custom Query
                                                    <button
                                                        type="button"
                                                        onClick={() => setShowQueryHelp(!showQueryHelp)}
                                                        className="ml-1 text-indigo-600 hover:text-indigo-800 text-xs"
                                                    >
                                                        [?]
                                                    </button>
                                                </label>
                                                <div className="flex gap-2">
                                                    <input
                                                        id="customQuery"
                                                        type="text"
                                                        value={customQuery}
                                                        onChange={(e) => setCustomQuery(e.target.value)}
                                                        placeholder={`e.g., State: Open, Priority: High (will be combined with #{project.ticket_system_id})`}
                                                        className="flex-1 border-gray-300 rounded-md shadow-sm focus:border-indigo-500 focus:ring-indigo-500"
                                                    />
                                                    <button
                                                        type="submit"
                                                        disabled={isSearching}
                                                        className="inline-flex items-center px-4 py-2 bg-indigo-600 border border-transparent rounded-md font-semibold text-xs text-white uppercase tracking-widest hover:bg-indigo-700 disabled:opacity-50"
                                                    >
                                                        {isSearching ? (
                                                            'Searching...'
                                                        ) : (
                                                            <>
                                                                <MagnifyingGlassIcon className="h-4 w-4 mr-1" />
                                                                Search
                                                            </>
                                                        )}
                                                    </button>
                                                    {searchResults && (
                                                        <button
                                                            type="button"
                                                            onClick={resetSearch}
                                                            className="px-4 py-2 bg-gray-200 text-gray-700 rounded-md hover:bg-gray-300"
                                                        >
                                                            Reset
                                                        </button>
                                                    )}
                                                </div>
                                            </div>

                                            {/* Query Help */}
                                            {showQueryHelp && (
                                                <div className="bg-blue-50 border border-blue-200 rounded-md p-3 text-sm">
                                                    <h4 className="font-medium text-blue-900 mb-2">Query Examples:</h4>
                                                    <ul className="space-y-1 text-blue-800">
                                                        <li><code>State: Open</code> - Only open tickets</li>
                                                        <li><code>-Resolved</code> - Exclude resolved tickets (default)</li>
                                                        <li><code>Priority: High</code> - High priority tickets</li>
                                                        <li><code>Assignee: me</code> - Tickets assigned to you</li>
                                                        <li><code>State: Open Priority: High</code> - Combine conditions</li>
                                                    </ul>
                                                    <p className="mt-2 text-xs text-blue-600">
                                                        Note: Project filter #{project.ticket_system_id} is automatically added to all queries.
                                                    </p>
                                                </div>
                                            )}

                                            {/* Current Query Display */}
                                            {currentQuery && (
                                                <div className="text-xs text-gray-600">
                                                    <strong>Current Query:</strong> <code className="bg-gray-100 px-1 rounded">{currentQuery}</code>
                                                </div>
                                            )}

                                            {/* Error Display */}
                                            {searchResults && !searchResults.success && (
                                                <div className="bg-red-50 border border-red-200 rounded-md p-3">
                                                    <p className="text-sm text-red-800">
                                                        <strong>Error:</strong> {searchResults.error}
                                                    </p>
                                                </div>
                                            )}
                                        </form>
                                    </div>
                                </div>

                                {/* Tickets Display */}
                                {displayedTickets.length === 0 && youTrackUrl ? (
                                    <div className="text-center py-8">
                                        <p className="text-gray-500">
                                            {searchResults ? 'No tickets found for your query.' : 'No open tickets found for this project.'}
                                        </p>
                                    </div>
                                ) : (
                                    <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                                        {/* Planning Column */}
                                        <div className="space-y-3">
                                            <div className="bg-gray-50 p-3 rounded-lg">
                                                <h4 className="font-semibold text-gray-700 flex items-center">
                                                    <span className="w-3 h-3 bg-gray-400 rounded-full mr-2"></span>
                                                    Planning ({displayedPlanningCount})
                                                </h4>
                                                <p className="text-xs text-gray-600 mt-1">Not approved by client yet</p>
                                            </div>
                                            {displayedPlanningTickets.map((ticket) => (
                                                <div key={ticket.id} className="border rounded-lg p-3 hover:bg-gray-50 bg-white">
                                                    <div className="flex items-center space-x-2 mb-2">
                                                        <a
                                                            href={`${youTrackUrl || 'https://lakdev.youtrack.cloud'}/issue/${ticket.idReadable}`}
                                                            target="_blank"
                                                            rel="noopener noreferrer"
                                                            className="text-indigo-600 hover:text-indigo-800 font-medium font-mono text-sm"
                                                        >
                                                            {ticket.idReadable}
                                                        </a>
                                                        <span className={`inline-flex items-center px-2 py-1 text-xs font-medium rounded-full ${getStateBadgeColor(ticket.state)}`}>
                                                            {ticket.state ?? 'Open'}
                                                        </span>
                                                    </div>
                                                    <h5 className="text-sm text-gray-900 font-medium mb-1">{ticket.summary}</h5>
                                                    {ticket.assignee && (
                                                        <p className="text-xs text-gray-500">👤 {ticket.assignee}</p>
                                                    )}
                                                </div>
                                            ))}
                                        </div>

                                        {/* Open Column */}
                                        <div className="space-y-3">
                                            <div className="bg-orange-50 p-3 rounded-lg">
                                                <h4 className="font-semibold text-orange-700 flex items-center">
                                                    <span className="w-3 h-3 bg-orange-400 rounded-full mr-2"></span>
                                                    Open ({displayedOpenCount})
                                                </h4>
                                                <p className="text-xs text-orange-600 mt-1">Ready for work / In progress</p>
                                            </div>
                                            {displayedOpenTickets.map((ticket) => (
                                                <div key={ticket.id} className="border rounded-lg p-3 hover:bg-orange-50 bg-white">
                                                    <div className="flex items-center space-x-2 mb-2">
                                                        <a
                                                            href={`${youTrackUrl || 'https://lakdev.youtrack.cloud'}/issue/${ticket.idReadable}`}
                                                            target="_blank"
                                                            rel="noopener noreferrer"
                                                            className="text-indigo-600 hover:text-indigo-800 font-medium font-mono text-sm"
                                                        >
                                                            {ticket.idReadable}
                                                        </a>
                                                        <span className={`inline-flex items-center px-2 py-1 text-xs font-medium rounded-full ${getStateBadgeColor(ticket.state)}`}>
                                                            {ticket.state ?? 'Open'}
                                                        </span>
                                                    </div>
                                                    <h5 className="text-sm text-gray-900 font-medium mb-1">{ticket.summary}</h5>
                                                    {ticket.assignee && (
                                                        <p className="text-xs text-gray-500">👤 {ticket.assignee}</p>
                                                    )}
                                                </div>
                                            ))}
                                        </div>

                                        {/* Other Column */}
                                        <div className="space-y-3">
                                            <div className="bg-green-50 p-3 rounded-lg">
                                                <h4 className="font-semibold text-green-700 flex items-center">
                                                    <span className="w-3 h-3 bg-green-400 rounded-full mr-2"></span>
                                                    Other ({displayedOtherCount})
                                                </h4>
                                                <p className="text-xs text-green-600 mt-1">Done, awaiting final review</p>
                                            </div>
                                            {displayedOtherTickets.map((ticket) => (
                                                <div key={ticket.id} className="border rounded-lg p-3 hover:bg-green-50 bg-white">
                                                    <div className="flex items-center space-x-2 mb-2">
                                                        <a
                                                            href={`${youTrackUrl || 'https://lakdev.youtrack.cloud'}/issue/${ticket.idReadable}`}
                                                            target="_blank"
                                                            rel="noopener noreferrer"
                                                            className="text-indigo-600 hover:text-indigo-800 font-medium font-mono text-sm"
                                                        >
                                                            {ticket.idReadable}
                                                        </a>
                                                        <span className={`inline-flex items-center px-2 py-1 text-xs font-medium rounded-full ${getStateBadgeColor(ticket.state)}`}>
                                                            {ticket.state ?? 'Open'}
                                                        </span>
                                                    </div>
                                                    <h5 className="text-sm text-gray-900 font-medium mb-1">{ticket.summary}</h5>
                                                    {ticket.assignee && (
                                                        <p className="text-xs text-gray-500">👤 {ticket.assignee}</p>
                                                    )}
                                                </div>
                                            ))}
                                        </div>
                                    </div>
                                )}
                            </div>
                        </div>
                    )}
                </div>
            </div>
        </AuthenticatedLayout>
    );
}
