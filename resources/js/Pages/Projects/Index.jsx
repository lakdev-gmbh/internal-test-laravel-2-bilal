import { useState } from 'react';
import { Head, Link } from '@inertiajs/react';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import { PlusIcon, GlobeAltIcon, LinkIcon } from '@heroicons/react/24/outline';
import { getStatusColor, getStatusText, getProjectHealthLevel } from '@/utils/statusUtils';

export default function Index({ auth, projects }) {
    const [searchTerm, setSearchTerm] = useState('');

    // Function to get initials from name
    const getInitials = (name) => {
        return name
            .split(' ')
            .map(part => part.charAt(0))
            .join('')
            .toUpperCase();
    };

    const filteredProjects = projects.filter(project => 
        project.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        project.description?.toLowerCase().includes(searchTerm.toLowerCase())
    );

    return (
        <AuthenticatedLayout
            user={auth.user}
            header={
                <div className="flex justify-between items-center">
                    <h2 className="font-semibold text-xl text-gray-800 leading-tight">Projects</h2>
                    {(auth.user.role?.name === 'Admin' || auth.user.role?.name === 'Project Manager') && (
                        <Link
                            href={route('projects.create')}
                            className="inline-flex items-center px-4 py-2 bg-gray-800 border border-transparent rounded-md font-semibold text-xs text-white uppercase tracking-widest hover:bg-gray-700 focus:bg-gray-700 active:bg-gray-900 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2 transition ease-in-out duration-150"
                        >
                            <PlusIcon className="h-4 w-4 mr-1" />
                            New Project
                        </Link>
                    )}
                </div>
            }
        >
            <Head title="Projects" />

            <div className="py-12">
                <div className="max-w-7xl mx-auto sm:px-6 lg:px-8">
                    <div className="bg-white overflow-hidden shadow-sm sm:rounded-lg">
                        <div className="p-6 text-gray-900">
                            {/* Search Bar */}
                            <div className="mb-6">
                                <input
                                    type="text"
                                    className="w-full rounded-md border-gray-300 shadow-sm focus:border-indigo-300 focus:ring focus:ring-indigo-200 focus:ring-opacity-50"
                                    placeholder="Search projects..."
                                    value={searchTerm}
                                    onChange={(e) => setSearchTerm(e.target.value)}
                                />
                            </div>

                            {/* Projects List */}
                            {filteredProjects.length === 0 ? (
                                <div className="text-center py-8">
                                    <p className="text-gray-500">No projects found.</p>
                                </div>
                            ) : (
                                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                                    {filteredProjects.map((project) => (
                                        <div key={project.id} className="border rounded-lg overflow-hidden shadow-sm hover:shadow-md transition-shadow">
                                            <div className="p-4 bg-gray-50 border-b flex justify-between items-center">
                                                <div className="flex items-center">
                                                    <div className={`h-3 w-3 rounded-full ${getStatusColor(getProjectHealthLevel(project))} mr-2`} title={`Status: ${getStatusText(getProjectHealthLevel(project))}`}></div>
                                                    <Link 
                                                        href={route('projects.show', project.id)}
                                                        className="text-lg font-semibold text-indigo-600 hover:text-indigo-800 transition"
                                                    >
                                                        {project.name}
                                                    </Link>
                                                </div>
                                            </div>
                                            <div className="p-4">
                                                <p className="text-gray-600 text-sm mb-4 line-clamp-2">
                                                    {project.description || 'No description provided.'}
                                                </p>
                                                <div className="grid grid-cols-2 gap-4">
                                                    <div>
                                                        <h4 className="text-xs font-semibold uppercase tracking-wide text-gray-500 mb-1">Project Managers</h4>
                                                        <div className="flex -space-x-2 overflow-hidden">
                                                            {project.project_managers?.map(manager => (
                                                                <span 
                                                                    key={manager.id} 
                                                                    className="inline-flex items-center justify-center w-8 h-8 rounded-full bg-indigo-100 border-2 border-white text-xs font-medium text-indigo-600" 
                                                                    title={manager.name}
                                                                >
                                                                    {getInitials(manager.name)}
                                                                </span>
                                                            ))}
                                                            {(!project.project_managers || project.project_managers.length === 0) && (
                                                                <span className="text-gray-500 text-xs">None</span>
                                                            )}
                                                        </div>
                                                    </div>
                                                    <div>
                                                        <h4 className="text-xs font-semibold uppercase tracking-wide text-gray-500 mb-1">Team</h4>
                                                        <div className="flex -space-x-2 overflow-hidden">
                                                            {project.team_members?.map(member => (
                                                                <span 
                                                                    key={member.id} 
                                                                    className="inline-flex items-center justify-center w-8 h-8 rounded-full bg-gray-100 border-2 border-white text-xs font-medium text-gray-600" 
                                                                    title={member.name}
                                                                >
                                                                    {getInitials(member.name)}
                                                                </span>
                                                            ))}
                                                            {(!project.team_members || project.team_members.length === 0) && (
                                                                <span className="text-gray-500 text-xs">None</span>
                                                            )}
                                                        </div>
                                                    </div>
                                                </div>
                                                <div className="mt-4 grid grid-cols-2 gap-2">
                                                    <div className="flex items-center">
                                                        <GlobeAltIcon className="w-4 h-4 mr-1 text-gray-500" />
                                                        <span className="text-xs text-gray-600">{project.websites_count || 0} websites</span>
                                                    </div>
                                                    <div className="flex items-center">
                                                        <LinkIcon className="w-4 h-4 mr-1 text-gray-500" />
                                                        <span className="text-xs text-gray-600">{project.quick_links_count || 0} links</span>
                                                    </div>
                                                </div>
                                            </div>
                                            <div className="bg-gray-50 px-4 py-3 border-t flex justify-end">
                                                <Link 
                                                    href={route('projects.show', project.id)}
                                                    className="text-sm font-medium text-indigo-600 hover:text-indigo-800"
                                                >
                                                    View Details →
                                                </Link>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            )}
                        </div>
                    </div>
                </div>
            </div>
        </AuthenticatedLayout>
    );
} 