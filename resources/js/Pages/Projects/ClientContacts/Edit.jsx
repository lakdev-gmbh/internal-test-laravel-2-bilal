import { useState } from 'react';
import { Head, useForm, Link } from '@inertiajs/react';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import InputLabel from '@/Components/InputLabel';
import TextInput from '@/Components/TextInput';
import InputError from '@/Components/InputError';
import PrimaryButton from '@/Components/PrimaryButton';
import { ArrowLeftIcon } from '@heroicons/react/24/outline';

export default function Edit({ auth, project, client_contact }) {
    const { data, setData, put, processing, errors } = useForm({
        name: client_contact.name,
        email: client_contact.email || '',
        phone: client_contact.phone || '',
        position: client_contact.position || '',
        slack_user_id: client_contact.slack_user_id || '',
        is_available_on_slack: client_contact.is_available_on_slack || false,
        notes: client_contact.notes || '',
    });

    const handleSubmit = (e) => {
        e.preventDefault();
        put(route('projects.client-contacts.update', [project.id, client_contact.id]));
    };

    return (
        <AuthenticatedLayout
            user={auth.user}
            header={
                <h2 className="font-semibold text-xl text-gray-800 leading-tight">
                    Edit Client Contact - {project.name}
                </h2>
            }
        >
            <Head title={`Edit Client Contact - ${project.name}`} />

            <div className="py-12">
                <div className="max-w-7xl mx-auto sm:px-6 lg:px-8">
                    <div className="bg-white overflow-hidden shadow-sm sm:rounded-lg">
                        <div className="p-6 text-gray-900">
                            <form onSubmit={handleSubmit} className="space-y-6">
                                <div className="mb-4">
                                    <InputLabel htmlFor="name" value="Name *" />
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
                                    <InputLabel htmlFor="position" value="Position" />
                                    <TextInput
                                        id="position"
                                        type="text"
                                        name="position"
                                        value={data.position}
                                        className="mt-1 block w-full"
                                        onChange={(e) => setData('position', e.target.value)}
                                    />
                                    <InputError message={errors.position} className="mt-2" />
                                </div>

                                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
                                    <div>
                                        <InputLabel htmlFor="email" value="Email" />
                                        <TextInput
                                            id="email"
                                            type="email"
                                            name="email"
                                            value={data.email}
                                            className="mt-1 block w-full"
                                            onChange={(e) => setData('email', e.target.value)}
                                        />
                                        <InputError message={errors.email} className="mt-2" />
                                    </div>

                                    <div>
                                        <InputLabel htmlFor="phone" value="Phone" />
                                        <TextInput
                                            id="phone"
                                            type="tel"
                                            name="phone"
                                            value={data.phone}
                                            className="mt-1 block w-full"
                                            onChange={(e) => setData('phone', e.target.value)}
                                        />
                                        <InputError message={errors.phone} className="mt-2" />
                                    </div>
                                </div>

                                <div className="mb-4">
                                    <InputLabel htmlFor="slack_user_id" value="Slack User ID" />
                                    <TextInput
                                        id="slack_user_id"
                                        type="text"
                                        name="slack_user_id"
                                        value={data.slack_user_id}
                                        className="mt-1 block w-full"
                                        onChange={(e) => setData('slack_user_id', e.target.value)}
                                        placeholder="U1H63D8SZ"
                                    />
                                    <p className="mt-1 text-sm text-gray-600">
                                        To find a user ID: Click the three dots (⋯) next to their name → Copy member ID.&nbsp;
                                        <a
                                            href="https://slack.com/intl/de-de/help/articles/360003827751-Link-zu-einem-Mitgliederprofil-erstellen"
                                            target="_blank"
                                            rel="noopener noreferrer"
                                            className="text-indigo-600 hover:text-indigo-800"
                                        >
                                            Learn more
                                        </a>
                                    </p>
                                    <InputError message={errors.slack_user_id} className="mt-2" />
                                </div>

                                <div className="mb-4">
                                    <div className="flex items-center">
                                        <input
                                            id="is_available_on_slack"
                                            type="checkbox"
                                            name="is_available_on_slack"
                                            checked={data.is_available_on_slack}
                                            onChange={(e) => setData('is_available_on_slack', e.target.checked)}
                                            className="rounded border-gray-300 text-indigo-600 shadow-sm focus:ring-indigo-500"
                                        />
                                        <label htmlFor="is_available_on_slack" className="ml-2 text-sm text-gray-600">
                                            Available on Slack
                                        </label>
                                    </div>
                                    <InputError message={errors.is_available_on_slack} className="mt-2" />
                                </div>

                                <div className="mb-4">
                                    <InputLabel htmlFor="notes" value="Notes" />
                                    <textarea
                                        id="notes"
                                        name="notes"
                                        value={data.notes}
                                        className="mt-1 block w-full border-gray-300 focus:border-indigo-500 focus:ring-indigo-500 rounded-md shadow-sm"
                                        rows="4"
                                        onChange={(e) => setData('notes', e.target.value)}
                                    />
                                    <InputError message={errors.notes} className="mt-2" />
                                </div>

                                <div className="flex items-center justify-between">
                                    <Link
                                        href={route('projects.show', project.id)}
                                        className="inline-flex items-center px-4 py-2 bg-gray-200 border border-transparent rounded-md font-semibold text-xs text-gray-700 uppercase tracking-widest hover:bg-gray-300 focus:bg-gray-300"
                                    >
                                        <ArrowLeftIcon className="w-5 h-5 mr-1" />
                                        Back to Project
                                    </Link>
                                    <PrimaryButton disabled={processing}>
                                        Update Contact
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
