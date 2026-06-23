import { useState } from 'react';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import { Head, Link } from '@inertiajs/react';
import {
    DocumentDuplicateIcon,
    GlobeAltIcon,
    UsersIcon,
    LinkIcon,
    ChartBarIcon,
    PlusIcon,
    TicketIcon
} from '@heroicons/react/24/outline';
import { getStatusColor, getStatusText, getProjectHealthLevel } from '@/utils/statusUtils';

export default function Dashboard({ auth, recentProjects }) {
    const [searchTerm, setSearchTerm] = useState('');
    const [statusFilter, setStatusFilter] = useState('all');
    const [selectedMemberId, setSelectedMemberId] = useState(null); // null means "All Members"

    // Function to get initials from name
    const getInitials = (name) => {
        return name
            .split(' ')
            .map(part => part.charAt(0))
            .join('')
            .toUpperCase();
    };

    // Extract all unique team members from all projects
    const allTeamMembers = (() => {
        const membersMap = new Map();
        recentProjects?.forEach(project => {
            // Add project managers
            project.project_managers?.forEach(manager => {
                if (!membersMap.has(manager.id)) {
                    membersMap.set(manager.id, { ...manager, isCurrentUser: manager.id === auth.user.id });
                }
            });
            // Add team members
            project.team_members?.forEach(member => {
                if (!membersMap.has(member.id)) {
                    membersMap.set(member.id, { ...member, isCurrentUser: member.id === auth.user.id });
                }
            });
        });
        // Sort: current user first, then alphabetically
        return Array.from(membersMap.values()).sort((a, b) => {
            if (a.isCurrentUser) return -1;
            if (b.isCurrentUser) return 1;
            return a.name.localeCompare(b.name);
        });
    })();

    // Filter projects based on search and filters
    const filteredProjects = recentProjects?.filter(project => {
        // Search filter (including ticket_system_id)
        const matchesSearch = searchTerm === '' ||
            project.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
            project.description?.toLowerCase().includes(searchTerm.toLowerCase()) ||
            project.ticket_system_id?.toLowerCase().includes(searchTerm.toLowerCase());

        // Status filter
        const projectHealthLevel = getProjectHealthLevel(project);
        const matchesStatus = statusFilter === 'all' ||
            (statusFilter === 'red' && projectHealthLevel === 3) ||
            (statusFilter === 'yellow' && projectHealthLevel === 2) ||
            (statusFilter === 'green' && projectHealthLevel === 1) ||
            (statusFilter === 'grey' && (projectHealthLevel === 0 || projectHealthLevel === -1)); // Unknown or Paused

        // Team member filter
        const matchesMember = selectedMemberId === null ||
            project.team_members?.some(member => member.id === selectedMemberId) ||
            project.project_managers?.some(manager => manager.id === selectedMemberId);

        return matchesSearch && matchesStatus && matchesMember;
    }) || [];

    return (
        <AuthenticatedLayout
            user={auth.user}
            header={
                <h2 className="text-xl font-semibold leading-tight text-gray-800">
                    Dashboard
                </h2>
            }
        >
            <Head title="Dashboard" />

            <div className="py-6">
                <div className="mx-auto max-w-7xl sm:px-6 lg:px-8">
                    {/* Stats Overview */}
                    <div className="mb-8">
                        <h3 className="text-lg font-semibold text-gray-700 mb-3">Overview</h3>
                        <div className="grid gap-5 md:grid-cols-3">
                            <div className="bg-white overflow-hidden shadow-sm rounded-lg p-6 border-l-4 border-indigo-500">
                                <div className="flex items-center">
                                    <div className="p-3 rounded-full bg-indigo-100 mr-4">
                                        <DocumentDuplicateIcon className="h-6 w-6 text-indigo-600" />
                                    </div>
                                    <div>
                                        <p className="text-sm font-medium text-gray-600">Total Projects</p>
                                        <p className="text-2xl font-semibold text-gray-900">{recentProjects?.length || 0}</p>
                                    </div>
                                </div>
                            </div>

                            {/* Calculate values outside for reuse */}
                            {(() => {
                                const healthyCount = recentProjects?.filter(p => getProjectHealthLevel(p) === 1 || getProjectHealthLevel(p) === 2).length || 0;
                                const projectsWithStatusData = recentProjects?.filter(p => getProjectHealthLevel(p) > 0) || []; // Exclude unknown (0)
                                const totalCount = projectsWithStatusData.length || 0; // Avoid division by zero
                                const percentage = totalCount > 0 ? (healthyCount / totalCount) * 100 : 100;

                                // Determine colors based on percentage
                                let textColorClass = "text-red-600";
                                let bgColorClass = "bg-red-100";
                                let borderColorClass = "border-red-500";

                                if (percentage === 100) {
                                    textColorClass = "text-emerald-600";
                                    bgColorClass = "bg-emerald-100";
                                    borderColorClass = "border-emerald-500";
                                } else if (percentage >= 80) {
                                    textColorClass = "text-yellow-600";
                                    bgColorClass = "bg-yellow-100";
                                    borderColorClass = "border-yellow-500";
                                }

                                return (
                                    <div className={`bg-white overflow-hidden shadow-sm rounded-lg p-6 border-l-4 ${borderColorClass}`}>
                                        <div className="flex items-center">
                                            <div className={`p-3 rounded-full ${bgColorClass} mr-4`}>
                                                <ChartBarIcon className={`h-6 w-6 ${textColorClass}`} />
                                            </div>
                                            <div>
                                                <p className="text-sm font-medium text-gray-600">Healthy Projects</p>
                                                <p className={`text-3xl font-bold ${textColorClass}`}>
                                                    {percentage.toFixed(0)}%
                                                    <span className="text-sm text-gray-500 font-normal ml-2">
                                                        ({healthyCount} of {totalCount}{projectsWithStatusData.length < recentProjects?.length ? ' with status' : ''})
                                                    </span>
                                                </p>
                                            </div>
                                        </div>
                                    </div>
                                );
                            })()}

                            {(auth.user.role?.name === 'Admin' || auth.user.role?.name === 'Project Manager') && (
                                <div className="bg-white overflow-hidden shadow-sm rounded-lg p-6 border-l-4 border-blue-500">
                                    <div className="flex items-center">
                                        <div className="p-3 rounded-full bg-blue-100 mr-4">
                                            <PlusIcon className="h-6 w-6 text-blue-600" />
                                        </div>
                                        <div>
                                            <p className="text-sm font-medium text-gray-600">New Project</p>
                                            <p className="text-sm text-gray-500 mt-1">Create a new project</p>
                                        </div>
                                    </div>
                                    <div className="mt-3">
                                        <Link
                                            href={route('projects.create')}
                                            className="inline-flex items-center px-3 py-2 border border-transparent text-sm leading-4 font-medium rounded-md text-white bg-indigo-600 hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500"
                                        >
                                            Create Project
                                        </Link>
                                    </div>
                                </div>
                            )}

                        </div>
                    </div>

                    {/* All Projects */}
                    <div className="overflow-hidden bg-white shadow-sm rounded-lg">
                        <div className="px-6 py-5 border-b border-gray-200">
                            <h3 className="text-lg font-semibold text-gray-900 mb-4">All Projects</h3>

                            {/* Search and Filters */}
                            <div className="space-y-3">
                                {/* Search Bar */}
                                <input
                                    type="text"
                                    className="w-full rounded-md border-gray-300 shadow-sm focus:border-indigo-300 focus:ring focus:ring-indigo-200 focus:ring-opacity-50"
                                    placeholder="Search projects by name or description..."
                                    value={searchTerm}
                                    onChange={(e) => setSearchTerm(e.target.value)}
                                />

                                {/* Status Filter Buttons */}
                                <div>
                                    <div className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-2">Status</div>
                                    <div className="flex flex-wrap gap-2">
                                        <button
                                            onClick={() => setStatusFilter('all')}
                                            className={`px-3 py-1 rounded-full text-sm font-medium transition ${
                                                statusFilter === 'all'
                                                    ? 'bg-indigo-600 text-white'
                                                    : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                                            }`}
                                        >
                                            All Status
                                        </button>
                                        <button
                                            onClick={() => setStatusFilter('red')}
                                            className={`px-3 py-1 rounded-full text-sm font-medium transition ${
                                                statusFilter === 'red'
                                                    ? 'bg-red-600 text-white'
                                                    : 'bg-red-100 text-red-700 hover:bg-red-200'
                                            }`}
                                        >
                                            Critical
                                        </button>
                                        <button
                                            onClick={() => setStatusFilter('yellow')}
                                            className={`px-3 py-1 rounded-full text-sm font-medium transition ${
                                                statusFilter === 'yellow'
                                                    ? 'bg-yellow-600 text-white'
                                                    : 'bg-yellow-100 text-yellow-700 hover:bg-yellow-200'
                                            }`}
                                        >
                                            Warning
                                        </button>
                                        <button
                                            onClick={() => setStatusFilter('green')}
                                            className={`px-3 py-1 rounded-full text-sm font-medium transition ${
                                                statusFilter === 'green'
                                                    ? 'bg-green-600 text-white'
                                                    : 'bg-green-100 text-green-700 hover:bg-green-200'
                                            }`}
                                        >
                                            Healthy
                                        </button>
                                        <button
                                            onClick={() => setStatusFilter('grey')}
                                            className={`px-3 py-1 rounded-full text-sm font-medium transition ${
                                                statusFilter === 'grey'
                                                    ? 'bg-gray-600 text-white'
                                                    : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                                            }`}
                                        >
                                            Unknown
                                        </button>
                                    </div>
                                </div>

                                {/* Team Member Filter Buttons */}
                                <div>
                                    <div className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-2">Team Member</div>
                                    <div className="flex flex-wrap gap-2">
                                        <button
                                            onClick={() => setSelectedMemberId(null)}
                                            className={`px-3 py-1 rounded-full text-sm font-medium transition ${
                                                selectedMemberId === null
                                                    ? 'bg-indigo-600 text-white'
                                                    : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                                            }`}
                                        >
                                            All Members
                                        </button>
                                        {allTeamMembers.map(member => (
                                            <button
                                                key={member.id}
                                                onClick={() => setSelectedMemberId(member.id)}
                                                className={`px-3 py-1 rounded-full text-sm font-medium transition inline-flex items-center gap-1 ${
                                                    selectedMemberId === member.id
                                                        ? 'bg-indigo-600 text-white'
                                                        : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                                                }`}
                                                title={member.name}
                                            >
                                                {member.isCurrentUser && <span>⭐</span>}
                                                {member.name}
                                            </button>
                                        ))}
                                    </div>
                                </div>

                                {/* Results count */}
                                <div className="text-sm text-gray-600">
                                    Showing {filteredProjects.length} of {recentProjects?.length || 0} projects
                                </div>
                            </div>
                        </div>

                        {filteredProjects && filteredProjects.length > 0 ? (
                            <div className="overflow-x-auto">
                                <table className="min-w-full divide-y divide-gray-200">
                                    <thead className="bg-gray-50">
                                        <tr>
                                            <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Status</th>
                                            <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Name</th>
                                            <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Project Managers</th>
                                            <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Team</th>
                                            <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Websites</th>
                                            <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Quick Links</th>
                                            <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Tickets</th>
                                            <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Actions</th>
                                        </tr>
                                    </thead>
                                    <tbody className="bg-white divide-y divide-gray-200">
                                        {filteredProjects.map((project) => (
                                            <tr key={project.id} className="hover:bg-gray-50">
                                                <td className="px-6 py-4 whitespace-nowrap">
                                                    <div className="flex items-center">
                                                        <div className={`h-3 w-3 rounded-full ${getStatusColor(getProjectHealthLevel(project))} mr-2`}></div>
                                                        <span className="text-xs font-medium text-gray-600">{getStatusText(getProjectHealthLevel(project))}</span>
                                                    </div>
                                                </td>
                                                <td className="px-6 py-4 whitespace-nowrap">
                                                    <Link
                                                        href={route('projects.show', project.id)}
                                                        className="text-indigo-600 hover:text-indigo-900 font-medium"
                                                    >
                                                        {project.name}
                                                        {project.ticket_system_id && (
                                                            <span className="text-gray-500 font-normal"> ({project.ticket_system_id})</span>
                                                        )}
                                                    </Link>
                                                </td>
                                                <td className="px-6 py-4 whitespace-nowrap">
                                                    {project.project_managers && project.project_managers.length > 0 ? (
                                                        <div className="flex -space-x-2 overflow-hidden">
                                                            {project.project_managers.map((manager) => (
                                                                <span
                                                                    key={manager.id}
                                                                    className="inline-flex items-center justify-center w-8 h-8 rounded-full bg-indigo-100 border-2 border-white text-xs font-medium text-indigo-700"
                                                                    title={manager.name}
                                                                >
                                                                    {getInitials(manager.name)}
                                                                </span>
                                                            ))}
                                                        </div>
                                                    ) : (
                                                        <span className="text-gray-500">None</span>
                                                    )}
                                                </td>
                                                <td className="px-6 py-4 whitespace-nowrap">
                                                    {project.team_members && project.team_members.length > 0 ? (
                                                        <div className="flex -space-x-2 overflow-hidden">
                                                            {project.team_members.map((member) => (
                                                                <span
                                                                    key={member.id}
                                                                    className="inline-flex items-center justify-center w-8 h-8 rounded-full bg-gray-100 border-2 border-white text-xs font-medium text-gray-700"
                                                                    title={member.name}
                                                                >
                                                                    {getInitials(member.name)}
                                                                </span>
                                                            ))}
                                                        </div>
                                                    ) : (
                                                        <span className="text-gray-500">None</span>
                                                    )}
                                                </td>
                                                <td className="px-6 py-4 whitespace-nowrap">
                                                    <Link
                                                        href={route('projects.show', project.id)}
                                                        className="inline-flex items-center text-sm text-gray-600 hover:text-indigo-600"
                                                    >
                                                        <GlobeAltIcon className="w-5 h-5 mr-1" />
                                                        {project.websites_count || 0} websites
                                                    </Link>
                                                </td>
                                                <td className="px-6 py-4 whitespace-nowrap">
                                                    <Link
                                                        href={route('projects.show', project.id)}
                                                        className="inline-flex items-center text-sm text-gray-600 hover:text-indigo-600"
                                                    >
                                                        <LinkIcon className="w-5 h-5 mr-1" />
                                                        {project.quick_links_count || 0} links
                                                    </Link>
                                                </td>
                                                <td className="px-6 py-4 whitespace-nowrap">
                                                    {project.ticket_system_id ? (
                                                        <Link
                                                            href={route('projects.show', project.id) + '?tab=tickets'}
                                                            className="inline-flex items-center text-sm text-gray-600 hover:text-indigo-600"
                                                        >
                                                            <TicketIcon className="w-5 h-5 mr-1" />
                                                            {project.ticket_count || 0} open
                                                        </Link>
                                                    ) : (
                                                        <span className="text-sm text-gray-400">No tickets</span>
                                                    )}
                                                </td>
                                                <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                                                    <Link
                                                        href={route('projects.show', project.id)}
                                                        className="text-indigo-600 hover:text-indigo-900"
                                                    >
                                                        View Details
                                                    </Link>
                                                </td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        ) : (
                            <div className="text-center py-8">
                                <p className="text-gray-500">
                                    {searchTerm || statusFilter !== 'all' || selectedMemberId !== null
                                        ? 'No projects match your filters.'
                                        : 'No projects found.'}
                                </p>
                                {!searchTerm && statusFilter === 'all' && selectedMemberId === null && (auth.user.role?.name === 'Admin' || auth.user.role?.name === 'Project Manager') && (
                                    <Link
                                        href={route('projects.create')}
                                        className="inline-block mt-4 px-4 py-2 bg-indigo-600 text-white rounded-md hover:bg-indigo-700"
                                    >
                                        Create Your First Project
                                    </Link>
                                )}
                            </div>
                        )}
                    </div>
                </div>
            </div>
        </AuthenticatedLayout>
    );
}
