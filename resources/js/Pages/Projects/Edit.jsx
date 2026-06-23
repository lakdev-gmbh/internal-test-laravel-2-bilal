import { useState, useEffect } from 'react';
import { Head, useForm, Link } from '@inertiajs/react';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import InputLabel from '@/Components/InputLabel';
import TextInput from '@/Components/TextInput';
import InputError from '@/Components/InputError';
import PrimaryButton from '@/Components/PrimaryButton';
import { ArrowLeftIcon } from '@heroicons/react/24/outline';

export default function Edit({ auth, project, projectManagers, developers, backupFtpsHostConfigured }) {
    const { data, setData, patch, processing, errors } = useForm({
        name: project.name || '',
        description: project.description || '',
        ticket_system_id: project.ticket_system_id || '',
        project_managers: project.project_managers.map(pm => pm.id) || [],
        team_members: project.team_members.map(tm => tm.id) || [],
        clockodo_sync_enabled: project.clockodo_sync_enabled || false,
        clockodo_rounding_minutes: project.clockodo_rounding_minutes || '',
        backup_slug: project.backup_slug || '',
        backup_ftps_user: project.backup_ftps_user || '',
        backup_ftps_password: '',
    });

    const [activeTab, setActiveTab] = useState('general');

    const handleSelectChange = (e, field) => {
        const options = Array.from(e.target.selectedOptions).map(option => parseInt(option.value));
        setData(field, options);
    };

    const handleSubmit = (e) => {
        e.preventDefault();
        patch(route('projects.update', project.id));
    };

    const tabs = [
        { id: 'general', name: 'General', icon: '📋' },
        { id: 'backups', name: 'Backups', icon: '🧰' },
        { id: 'clockodo', name: 'Clockodo Sync', icon: '⏰' },
    ];

    return (
        <AuthenticatedLayout
            user={auth.user}
            header={
                <h2 className="font-semibold text-xl text-gray-800 leading-tight">Edit Project: {project.name}</h2>
            }
        >
            <Head title={`Edit Project: ${project.name}`} />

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
                                        <div className="mb-4">
                                            <InputLabel htmlFor="name" value="Project Name" />
                                            <TextInput
                                                id="name"
                                                type="text"
                                                name="name"
                                                value={data.name}
                                                className="mt-1 block w-full"
                                                onChange={(e) => setData('name', e.target.value)}
                                                required
                                            />
                                            <InputError message={errors.name} className="mt-2" />
                                        </div>

                                        <div className="mb-4">
                                            <InputLabel htmlFor="description" value="Description" />
                                            <textarea
                                                id="description"
                                                name="description"
                                                value={data.description}
                                                className="mt-1 block w-full border-gray-300 focus:border-indigo-500 focus:ring-indigo-500 rounded-md shadow-sm"
                                                rows="4"
                                                onChange={(e) => setData('description', e.target.value)}
                                            />
                                            <InputError message={errors.description} className="mt-2" />
                                        </div>

                                        <div className="mb-4">
                                            <InputLabel htmlFor="ticket_system_id" value="Ticket System ID" />
                                            <TextInput
                                                id="ticket_system_id"
                                                type="text"
                                                name="ticket_system_id"
                                                value={data.ticket_system_id}
                                                className="mt-1 block w-full"
                                                onChange={(e) => setData('ticket_system_id', e.target.value.toUpperCase())}
                                                placeholder="ABC"
                                                maxLength="10"
                                            />
                                            <p className="mt-1 text-sm text-gray-600">
                                                Short prefix for tickets (e.g., "ABC" for tickets like ABC-123)
                                            </p>
                                            <InputError message={errors.ticket_system_id} className="mt-2" />
                                        </div>

                                        <div className="mb-4">
                                            <InputLabel htmlFor="project_managers" value="Project Managers" />
                                            <select
                                                id="project_managers"
                                                name="project_managers"
                                                multiple
                                                className="mt-1 block w-full border-gray-300 focus:border-indigo-500 focus:ring-indigo-500 rounded-md shadow-sm"
                                                onChange={(e) => handleSelectChange(e, 'project_managers')}
                                                required
                                                value={data.project_managers}
                                            >
                                                {projectManagers.map(manager => (
                                                    <option key={manager.id} value={manager.id}>
                                                        {manager.name} ({manager.email})
                                                    </option>
                                                ))}
                                            </select>
                                            <p className="mt-1 text-sm text-gray-500">Hold down Ctrl (Windows) or Command (Mac) to select multiple users.</p>
                                            <InputError message={errors.project_managers} className="mt-2" />
                                        </div>

                                        <div className="mb-4">
                                            <InputLabel htmlFor="team_members" value="Team Members" />
                                            <select
                                                id="team_members"
                                                name="team_members"
                                                multiple
                                                className="mt-1 block w-full border-gray-300 focus:border-indigo-500 focus:ring-indigo-500 rounded-md shadow-sm"
                                                onChange={(e) => handleSelectChange(e, 'team_members')}
                                                value={data.team_members}
                                            >
                                                {developers.map(developer => (
                                                    <option key={developer.id} value={developer.id}>
                                                        {developer.name} ({developer.email})
                                                    </option>
                                                ))}
                                            </select>
                                            <p className="mt-1 text-sm text-gray-500">Hold down Ctrl (Windows) or Command (Mac) to select multiple users.</p>
                                            <InputError message={errors.team_members} className="mt-2" />
                                        </div>
                                    </div>
                                )}

                                {/* Backups Tab */}
                                {activeTab === 'backups' && (
                                    <div className="space-y-6">
                                        <p className="text-sm text-gray-600">
                                            To enable backups, create a{' '}
                                            <a
                                                href="https://console.hetzner.com/projects/1696475/storage-boxes/521019/subaccounts"
                                                target="_blank"
                                                rel="noopener noreferrer"
                                                className="text-indigo-600 underline hover:no-underline"
                                            >
                                                Hetzner Storage Box sub-account
                                            </a>
                                            {' '}for this project. Set the sub-account home directory to{' '}
                                            <code className="bg-gray-100 px-1 rounded">/upload/{'<slug>'}</code>
                                            {' '}and enter its credentials below.
                                        </p>

                                        <div className="mb-4">
                                            <InputLabel htmlFor="backup_slug" value="Backup Slug" />
                                            <TextInput
                                                id="backup_slug"
                                                type="text"
                                                name="backup_slug"
                                                value={data.backup_slug}
                                                className="mt-1 block w-full"
                                                onChange={(e) => setData('backup_slug', e.target.value.toLowerCase())}
                                                placeholder="sons"
                                                disabled={Boolean(project.backup_slug)}
                                            />
                                            <p className="mt-1 text-sm text-gray-600">
                                                {project.backup_slug
                                                    ? <>Backup slug is set and cannot be changed. Storage path: <code className="bg-gray-100 px-1 rounded">/upload/{project.backup_slug}/</code></>
                                                    : 'Used as directory name on the storage box. Must match the sub-account home directory. Lowercase letters, numbers, hyphens. Immutable once set.'
                                                }
                                            </p>
                                            <InputError message={errors.backup_slug} className="mt-2" />
                                        </div>

                                        <div className="mb-4">
                                            <InputLabel htmlFor="backup_ftps_user" value="Backup FTPS User" className={!backupFtpsHostConfigured ? 'text-gray-400' : ''} />
                                            <TextInput
                                                id="backup_ftps_user"
                                                type="text"
                                                name="backup_ftps_user"
                                                value={data.backup_ftps_user}
                                                className="mt-1 block w-full"
                                                onChange={(e) => setData('backup_ftps_user', e.target.value)}
                                                placeholder="u12345-sons"
                                                disabled={!backupFtpsHostConfigured}
                                            />
                                            <InputError message={errors.backup_ftps_user} className="mt-2" />
                                        </div>

                                        <div className="mb-4">
                                            <InputLabel htmlFor="backup_ftps_password" value="Backup FTPS Password" className={!backupFtpsHostConfigured ? 'text-gray-400' : ''} />
                                            <TextInput
                                                id="backup_ftps_password"
                                                type="password"
                                                name="backup_ftps_password"
                                                value={data.backup_ftps_password}
                                                className="mt-1 block w-full"
                                                onChange={(e) => setData('backup_ftps_password', e.target.value)}
                                                placeholder="Leave empty to keep current password"
                                                disabled={!backupFtpsHostConfigured}
                                            />
                                            <InputError message={errors.backup_ftps_password} className="mt-2" />
                                        </div>

                                        {!backupFtpsHostConfigured && (
                                            <p className="text-sm text-amber-600">
                                                BACKUP_FTPS_HOST is not configured in .env. FTPS credentials cannot be set until the global FTPS host is configured.
                                            </p>
                                        )}
                                    </div>
                                )}

                                {/* Clockodo Sync Tab */}
                                {activeTab === 'clockodo' && (
                                    <div className="space-y-6">
                                        <div className="mb-4">
                                            <div className="flex items-center">
                                                <input
                                                    id="clockodo_sync_enabled"
                                                    type="checkbox"
                                                    checked={data.clockodo_sync_enabled}
                                                    onChange={(e) => setData('clockodo_sync_enabled', e.target.checked)}
                                                    className="rounded border-gray-300 text-indigo-600 shadow-sm focus:ring-indigo-500"
                                                />
                                                <label htmlFor="clockodo_sync_enabled" className="ml-2 text-sm font-medium text-gray-700">
                                                    Enable Clockodo/YouTrack Sync
                                                </label>
                                            </div>
                                            <p className="mt-2 text-sm text-gray-600">
                                                Ticket system ID set in General tab will be allowed for syncing
                                            </p>
                                            <InputError message={errors.clockodo_sync_enabled} className="mt-2" />
                                        </div>

                                        <div className="mb-4">
                                            <InputLabel htmlFor="clockodo_rounding_minutes" value="Rounding Time (minutes)" />
                                            <TextInput
                                                id="clockodo_rounding_minutes"
                                                type="number"
                                                name="clockodo_rounding_minutes"
                                                value={data.clockodo_rounding_minutes}
                                                className="mt-1 block w-full"
                                                onChange={(e) => setData('clockodo_rounding_minutes', e.target.value)}
                                                placeholder="15 (default)"
                                                min="1"
                                            />
                                            <p className="mt-1 text-sm text-gray-600">
                                                Leave empty to use global default (15 minutes)
                                            </p>
                                            <InputError message={errors.clockodo_rounding_minutes} className="mt-2" />
                                        </div>
                                    </div>
                                )}

                                <div className="flex items-center justify-between">
                                    <Link
                                        href={route('projects.show', project.id)}
                                        className="inline-flex items-center px-4 py-2 bg-gray-200 border border-transparent rounded-md font-semibold text-xs text-gray-700 uppercase tracking-widest hover:bg-gray-300 focus:bg-gray-300"
                                    >
                                        <ArrowLeftIcon className="w-5 h-5 mr-1" />
                                        Back to Project
                                    </Link>
                                    <PrimaryButton disabled={processing}>
                                        Update Project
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
