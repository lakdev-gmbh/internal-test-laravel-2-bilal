import { useState } from 'react';
import { Head, useForm, Link } from '@inertiajs/react';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import InputLabel from '@/Components/InputLabel';
import TextInput from '@/Components/TextInput';
import InputError from '@/Components/InputError';
import PrimaryButton from '@/Components/PrimaryButton';
import { ArrowLeftIcon } from '@heroicons/react/24/outline';

export default function Edit({ auth, project, website, websiteTypes, projectBackupReady }) {
    const { data, setData, patch, processing, errors } = useForm({
        name: website.name || '',
        url: website.url || '',
        type: website.type || '',
        status_checking_enabled: website.status_checking_enabled ?? false,
        status_password: website.status_password || '',
        backup_enabled: website.backup_enabled ?? false,
        backup_daily_count: website.backup_daily_count ?? 14,
        backup_weekly_count: website.backup_weekly_count ?? 8,
        backup_monthly_count: website.backup_monthly_count ?? 12,
    });

    const handleSubmit = (e) => {
        e.preventDefault();
        patch(route('projects.websites.update', [project.id, website.id]));
    };

    return (
        <AuthenticatedLayout
            user={auth.user}
            header={
                <h2 className="font-semibold text-xl text-gray-800 leading-tight">
                    Edit Website - {website.name}
                </h2>
            }
        >
            <Head title={`Edit Website - ${website.name}`} />

            <div className="py-12">
                <div className="max-w-7xl mx-auto sm:px-6 lg:px-8">
                    <div className="mb-6">
                        <Link
                            href={route('projects.websites.show', [project.id, website.id])}
                            className="inline-flex items-center px-4 py-2 bg-gray-200 border border-transparent rounded-md font-semibold text-xs text-gray-700 uppercase tracking-widest hover:bg-gray-300 active:bg-gray-400 focus:outline-none focus:border-gray-900 focus:ring focus:ring-gray-300"
                        >
                            <ArrowLeftIcon className="h-4 w-4 mr-1" />
                            Back to Website
                        </Link>
                    </div>

                    <div className="bg-white overflow-hidden shadow-sm sm:rounded-lg">
                        <div className="p-6 text-gray-900">
                            <form onSubmit={handleSubmit} className="space-y-6">
                                <div>
                                    <InputLabel htmlFor="name" value="Website Name" />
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

                                <div>
                                    <InputLabel htmlFor="url" value="URL" />
                                    <TextInput
                                        id="url"
                                        type="url"
                                        name="url"
                                        value={data.url}
                                        className="mt-1 block w-full"
                                        onChange={(e) => setData('url', e.target.value)}
                                        required
                                        placeholder="https://"
                                    />
                                    <InputError message={errors.url} className="mt-2" />
                                </div>

                                <div>
                                    <InputLabel htmlFor="type" value="Website Type" />
                                    <select
                                        id="type"
                                        name="type"
                                        value={data.type}
                                        className="mt-1 block w-full border-gray-300 focus:border-indigo-500 focus:ring-indigo-500 rounded-md shadow-sm"
                                        onChange={(e) => setData('type', e.target.value)}
                                        required
                                    >
                                        <option value="">Select a type</option>
                                        {websiteTypes.map((type) => (
                                            <option key={type} value={type}>
                                                {type}
                                            </option>
                                        ))}
                                    </select>
                                    <InputError message={errors.type} className="mt-2" />
                                </div>

                                <div>
                                    <div className="flex items-center">
                                        <input
                                            id="status_checking_enabled"
                                            name="status_checking_enabled"
                                            type="checkbox"
                                            checked={data.status_checking_enabled}
                                            onChange={(e) => setData('status_checking_enabled', e.target.checked)}
                                            className="h-4 w-4 text-indigo-600 focus:ring-indigo-500 border-gray-300 rounded"
                                        />
                                        <InputLabel htmlFor="status_checking_enabled" value="Enable Status Checking" className="ml-3" />
                                    </div>
                                    <p className="mt-1 text-sm text-gray-600">
                                        When enabled, the system will periodically check the website status. Uses the API password if set.
                                    </p>
                                </div>

                                {(data.status_checking_enabled || data.backup_enabled) && (
                                    <div>
                                        <InputLabel htmlFor="status_password" value="API Password (Shared)" />
                                        <TextInput
                                            id="status_password"
                                            type="password"
                                            name="status_password"
                                            value={data.status_password}
                                            className="mt-1 block w-full"
                                            onChange={(e) => setData('status_password', e.target.value)}
                                            placeholder="Shared secret for maintenance + backup"
                                        />
                                        <p className="mt-1 text-sm text-gray-600">
                                            Optional for status checks. Required when backups are enabled.
                                        </p>
                                        <InputError message={errors.status_password} className="mt-2" />
                                    </div>
                                )}

                                <div className="border-t pt-6">
                                    <h3 className="text-lg font-semibold mb-4">Backup Settings</h3>

                                    <div className="mb-4">
                                        <div className="flex items-center">
                                            <input
                                                id="backup_enabled"
                                                name="backup_enabled"
                                                type="checkbox"
                                                checked={data.backup_enabled}
                                                onChange={(e) => setData('backup_enabled', e.target.checked)}
                                                disabled={!projectBackupReady}
                                                className="h-4 w-4 text-indigo-600 focus:ring-indigo-500 border-gray-300 rounded disabled:opacity-50 disabled:cursor-not-allowed"
                                            />
                                            <InputLabel htmlFor="backup_enabled" value="Enable Backups" className={`ml-3 ${!projectBackupReady ? 'text-gray-400' : ''}`} />
                                        </div>
                                        {!projectBackupReady ? (
                                            <p className="mt-1 text-sm text-amber-600">
                                                FTPS credentials must be configured in the{' '}
                                                <Link
                                                    href={route('projects.edit', project.id)}
                                                    className="underline hover:no-underline"
                                                >
                                                    project settings
                                                </Link>
                                                {' '}before backups can be enabled.
                                            </p>
                                        ) : (
                                            <p className="mt-1 text-sm text-gray-600">
                                                When enabled, this website is included in the nightly backup schedule.
                                            </p>
                                        )}
                                    </div>

                                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                                        <div>
                                            <InputLabel htmlFor="backup_daily_count" value="Daily Backups" />
                                            <TextInput
                                                id="backup_daily_count"
                                                type="number"
                                                name="backup_daily_count"
                                                value={data.backup_daily_count}
                                                className="mt-1 block w-full"
                                                min="0"
                                                onChange={(e) => setData('backup_daily_count', e.target.value)}
                                            />
                                            <InputError message={errors.backup_daily_count} className="mt-2" />
                                        </div>
                                        <div>
                                            <InputLabel htmlFor="backup_weekly_count" value="Weekly Backups" />
                                            <TextInput
                                                id="backup_weekly_count"
                                                type="number"
                                                name="backup_weekly_count"
                                                value={data.backup_weekly_count}
                                                className="mt-1 block w-full"
                                                min="0"
                                                onChange={(e) => setData('backup_weekly_count', e.target.value)}
                                            />
                                            <InputError message={errors.backup_weekly_count} className="mt-2" />
                                        </div>
                                        <div>
                                            <InputLabel htmlFor="backup_monthly_count" value="Monthly Backups" />
                                            <TextInput
                                                id="backup_monthly_count"
                                                type="number"
                                                name="backup_monthly_count"
                                                value={data.backup_monthly_count}
                                                className="mt-1 block w-full"
                                                min="0"
                                                onChange={(e) => setData('backup_monthly_count', e.target.value)}
                                            />
                                            <InputError message={errors.backup_monthly_count} className="mt-2" />
                                        </div>
                                    </div>

                                    {(data.backup_enabled || data.status_checking_enabled) && (
                                        <p className="mt-4 text-sm text-gray-600">
                                            Uses the same API password defined above.
                                        </p>
                                    )}
                                </div>

                                <div className="flex items-center justify-end">
                                    <PrimaryButton disabled={processing}>
                                        Update Website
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
