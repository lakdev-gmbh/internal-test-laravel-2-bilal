import { Head, Link } from '@inertiajs/react';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import { PencilIcon, TrashIcon, ArrowLeftIcon } from '@heroicons/react/24/outline';

export default function Show({ auth, user }) {
    // Function to determine if current user can edit this user
    const canEdit = auth.user.role?.name === 'Admin';
    
    // Function to determine if current user can delete this user
    const canDelete = auth.user.role?.name === 'Admin' && auth.user.id !== user.id;

    return (
        <AuthenticatedLayout
            user={auth.user}
            header={
                <div className="flex justify-between items-center">
                    <h2 className="font-semibold text-xl text-gray-800 leading-tight">User: {user.name}</h2>
                    {canEdit && (
                        <div className="flex gap-2">
                            <Link
                                href={route('users.edit', user.id)}
                                className="inline-flex items-center px-3 py-2 bg-indigo-600 border border-transparent rounded-md font-semibold text-xs text-white uppercase tracking-widest hover:bg-indigo-700"
                            >
                                <PencilIcon className="h-4 w-4 mr-1" />
                                Edit
                            </Link>
                            {canDelete && (
                                <Link
                                    href={route('users.destroy', user.id)}
                                    method="delete"
                                    as="button"
                                    className="inline-flex items-center px-3 py-2 bg-red-600 border border-transparent rounded-md font-semibold text-xs text-white uppercase tracking-widest hover:bg-red-700"
                                    onClick={(e) => {
                                        if (!confirm('Are you sure you want to delete this user?')) {
                                            e.preventDefault();
                                        }
                                    }}
                                >
                                    <TrashIcon className="h-4 w-4 mr-1" />
                                    Delete
                                </Link>
                            )}
                        </div>
                    )}
                </div>
            }
        >
            <Head title={`User: ${user.name}`} />

            <div className="py-12">
                <div className="max-w-7xl mx-auto sm:px-6 lg:px-8">
                    <div className="mb-6">
                        <Link
                            href={route('users.index')}
                            className="inline-flex items-center px-4 py-2 bg-gray-200 border border-transparent rounded-md font-semibold text-xs text-gray-700 uppercase tracking-widest hover:bg-gray-300 active:bg-gray-400 focus:outline-none focus:border-gray-900 focus:ring focus:ring-gray-300"
                        >
                            <ArrowLeftIcon className="h-4 w-4 mr-1" />
                            Back to Users
                        </Link>
                    </div>

                    {/* User Details */}
                    <div className="bg-white overflow-hidden shadow-sm sm:rounded-lg mb-6">
                        <div className="p-6">
                            <h3 className="text-lg font-semibold mb-4">User Information</h3>
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                <div>
                                    <h4 className="text-sm font-semibold text-gray-500 uppercase tracking-wider mb-2">Name</h4>
                                    <p className="text-gray-700">{user.name}</p>
                                </div>
                                <div>
                                    <h4 className="text-sm font-semibold text-gray-500 uppercase tracking-wider mb-2">Email</h4>
                                    <p className="text-gray-700">{user.email}</p>
                                </div>
                                <div>
                                    <h4 className="text-sm font-semibold text-gray-500 uppercase tracking-wider mb-2">Role</h4>
                                    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                                        user.role?.name === 'Admin' ? 'bg-purple-100 text-purple-800' : 
                                        user.role?.name === 'Project Manager' ? 'bg-blue-100 text-blue-800' : 
                                        'bg-green-100 text-green-800'
                                    }`}>
                                        {user.role?.name || 'Unknown'}
                                    </span>
                                </div>
                            </div>
                        </div>
                    </div>

                    {/* Projects */}
                    <div className="bg-white overflow-hidden shadow-sm sm:rounded-lg">
                        <div className="p-6">
                            <h3 className="text-lg font-semibold mb-4">Projects</h3>
                            
                            {user.projects && user.projects.length > 0 ? (
                                <div className="overflow-x-auto">
                                    <table className="min-w-full divide-y divide-gray-200">
                                        <thead className="bg-gray-50">
                                            <tr>
                                                <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Name</th>
                                                <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Role</th>
                                                <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Actions</th>
                                            </tr>
                                        </thead>
                                        <tbody className="bg-white divide-y divide-gray-200">
                                            {user.projects.map((project) => (
                                                <tr key={project.id}>
                                                    <td className="px-6 py-4 whitespace-nowrap font-medium">
                                                        {project.name}
                                                    </td>
                                                    <td className="px-6 py-4 whitespace-nowrap">
                                                        <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                                                            project.pivot.is_project_manager ? 'bg-blue-100 text-blue-800' : 'bg-gray-100 text-gray-800'
                                                        }`}>
                                                            {project.pivot.is_project_manager ? 'Project Manager' : 'Team Member'}
                                                        </span>
                                                    </td>
                                                    <td className="px-6 py-4 whitespace-nowrap">
                                                        <Link 
                                                            href={route('projects.show', project.id)}
                                                            className="text-indigo-600 hover:text-indigo-900"
                                                        >
                                                            View Project
                                                        </Link>
                                                    </td>
                                                </tr>
                                            ))}
                                        </tbody>
                                    </table>
                                </div>
                            ) : (
                                <div className="text-center py-4">
                                    <p className="text-gray-500">This user is not assigned to any projects.</p>
                                </div>
                            )}
                        </div>
                    </div>
                </div>
            </div>
        </AuthenticatedLayout>
    );
} 