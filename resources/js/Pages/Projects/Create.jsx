import { useState } from 'react';
import { Head, useForm } from '@inertiajs/react';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import InputLabel from '@/Components/InputLabel';
import TextInput from '@/Components/TextInput';
import InputError from '@/Components/InputError';
import PrimaryButton from '@/Components/PrimaryButton';
import { ArrowLeftIcon, PlusIcon, TrashIcon, UserIcon } from '@heroicons/react/24/outline';

export default function Create({ auth, projectManagers, developers, backupFtpsHostConfigured }) {
    const { data, setData, post, processing, errors } = useForm({
        name: '',
        description: '',
        ticket_system_id: '',
        project_managers: [],
        team_members: [],
        websites: [],
        quick_links: [],
        client_contacts: [],
        clockodo_sync_enabled: false,
        clockodo_rounding_minutes: '',
        backup_slug: '',
        backup_ftps_user: '',
        backup_ftps_password: '',
    });

    const [activeTab, setActiveTab] = useState('general');

    const [newWebsite, setNewWebsite] = useState({ name: '', url: '', type: 'Drupal' });
    const [newQuickLink, setNewQuickLink] = useState({ name: '', url: '', type: 'Documentation' });
    const [newClientContact, setNewClientContact] = useState({ 
        name: '', 
        email: '', 
        phone: '', 
        slack_username: '', 
        is_available_on_slack: false,
        position: '',
        notes: ''
    });

    const handleSelectChange = (e, field) => {
        const options = Array.from(e.target.selectedOptions).map(option => parseInt(option.value));
        setData(field, options);
    };

    const addWebsite = () => {
        if (newWebsite.name && newWebsite.url) {
            setData('websites', [...data.websites, { ...newWebsite }]);
            setNewWebsite({ name: '', url: '', type: 'Drupal' });
        }
    };

    const removeWebsite = (index) => {
        const updatedWebsites = [...data.websites];
        updatedWebsites.splice(index, 1);
        setData('websites', updatedWebsites);
    };

    const addQuickLink = () => {
        if (newQuickLink.name && newQuickLink.url) {
            setData('quick_links', [...data.quick_links, { ...newQuickLink }]);
            setNewQuickLink({ name: '', url: '', type: 'Documentation' });
        }
    };

    const removeQuickLink = (index) => {
        const updatedQuickLinks = [...data.quick_links];
        updatedQuickLinks.splice(index, 1);
        setData('quick_links', updatedQuickLinks);
    };

    const addClientContact = () => {
        if (newClientContact.name) {
            setData('client_contacts', [...data.client_contacts, { ...newClientContact }]);
            setNewClientContact({ 
                name: '', 
                email: '', 
                phone: '', 
                slack_username: '', 
                is_available_on_slack: false,
                position: '',
                notes: ''
            });
        }
    };

    const removeClientContact = (index) => {
        const updatedClientContacts = [...data.client_contacts];
        updatedClientContacts.splice(index, 1);
        setData('client_contacts', updatedClientContacts);
    };

    const handleSubmit = (e) => {
        e.preventDefault();
        post(route('projects.store'));
    };

    const tabs = [
        { id: 'general', name: 'General', icon: '📋' },
        { id: 'resources', name: 'Resources', icon: '🔗' },
        { id: 'backups', name: 'Backups', icon: '🧰' },
        { id: 'clockodo', name: 'Clockodo Sync', icon: '⏰' },
    ];

    return (
        <AuthenticatedLayout
            user={auth.user}
            header={
                <h2 className="font-semibold text-xl text-gray-800 leading-tight">Create New Project</h2>
            }
        >
            <Head title="Create Project" />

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

                                {/* Resources Tab */}
                                {activeTab === 'resources' && (
                                    <div className="space-y-6">

                                        {/* Websites Section */}
                                        <div className="mb-4 border rounded-md p-4">
                                    <h3 className="font-semibold text-lg mb-4">Websites</h3>
                                    
                                    {data.websites.length > 0 && (
                                        <div className="mb-4">
                                            <div className="bg-gray-50 p-3 rounded-md">
                                                {data.websites.map((website, index) => (
                                                    <div key={index} className="flex items-center justify-between mb-2 p-2 border rounded-md bg-white">
                                                        <div>
                                                            <span className="font-medium">{website.name}</span>
                                                            <span className="ml-2 text-gray-500 text-sm">({website.type})</span>
                                                            <div className="text-sm text-gray-500 truncate">{website.url}</div>
                                                        </div>
                                                        <button 
                                                            type="button" 
                                                            onClick={() => removeWebsite(index)}
                                                            className="text-red-500 hover:text-red-700"
                                                        >
                                                            <TrashIcon className="h-5 w-5" />
                                                        </button>
                                                    </div>
                                                ))}
                                            </div>
                                        </div>
                                    )}

                                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                                        <div>
                                            <InputLabel htmlFor="website-name" value="Name" />
                                            <TextInput
                                                id="website-name"
                                                type="text"
                                                value={newWebsite.name}
                                                className="mt-1 block w-full"
                                                onChange={(e) => setNewWebsite({...newWebsite, name: e.target.value})}
                                            />
                                        </div>
                                        <div>
                                            <InputLabel htmlFor="website-url" value="URL" />
                                            <TextInput
                                                id="website-url"
                                                type="url"
                                                value={newWebsite.url}
                                                className="mt-1 block w-full"
                                                onChange={(e) => setNewWebsite({...newWebsite, url: e.target.value})}
                                            />
                                        </div>
                                        <div>
                                            <InputLabel htmlFor="website-type" value="Type" />
                                            <select
                                                id="website-type"
                                                value={newWebsite.type}
                                                className="mt-1 block w-full border-gray-300 focus:border-indigo-500 focus:ring-indigo-500 rounded-md shadow-sm"
                                                onChange={(e) => setNewWebsite({...newWebsite, type: e.target.value})}
                                            >
                                                <option value="Drupal">Drupal</option>
                                                <option value="WordPress">WordPress</option>
                                                <option value="Laravel">Laravel</option>
                                                <option value="Other">Other</option>
                                            </select>
                                        </div>
                                    </div>
                                    <div className="mt-3">
                                        <button
                                            type="button"
                                            onClick={addWebsite}
                                            className="inline-flex items-center px-3 py-2 border border-gray-300 text-sm leading-4 font-medium rounded-md text-gray-700 bg-white hover:bg-gray-50"
                                        >
                                            <PlusIcon className="h-4 w-4 mr-2" />
                                            Add Website
                                        </button>
                                    </div>
                                            <InputError message={errors.websites} className="mt-2" />
                                        </div>

                                        {/* Quick Links Section */}
                                        <div className="mb-4 border rounded-md p-4">
                                    <h3 className="font-semibold text-lg mb-4">Quick Links</h3>
                                    
                                    {data.quick_links.length > 0 && (
                                        <div className="mb-4">
                                            <div className="bg-gray-50 p-3 rounded-md">
                                                {data.quick_links.map((link, index) => (
                                                    <div key={index} className="flex items-center justify-between mb-2 p-2 border rounded-md bg-white">
                                                        <div>
                                                            <span className="font-medium">{link.name}</span>
                                                            <span className="ml-2 text-gray-500 text-sm">({link.type})</span>
                                                            <div className="text-sm text-gray-500 truncate">{link.url}</div>
                                                        </div>
                                                        <button 
                                                            type="button" 
                                                            onClick={() => removeQuickLink(index)}
                                                            className="text-red-500 hover:text-red-700"
                                                        >
                                                            <TrashIcon className="h-5 w-5" />
                                                        </button>
                                                    </div>
                                                ))}
                                            </div>
                                        </div>
                                    )}

                                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                                        <div>
                                            <InputLabel htmlFor="quicklink-name" value="Name" />
                                            <TextInput
                                                id="quicklink-name"
                                                type="text"
                                                value={newQuickLink.name}
                                                className="mt-1 block w-full"
                                                onChange={(e) => setNewQuickLink({...newQuickLink, name: e.target.value})}
                                            />
                                        </div>
                                        <div>
                                            <InputLabel htmlFor="quicklink-url" value="URL" />
                                            <TextInput
                                                id="quicklink-url"
                                                type="url"
                                                value={newQuickLink.url}
                                                className="mt-1 block w-full"
                                                onChange={(e) => setNewQuickLink({...newQuickLink, url: e.target.value})}
                                            />
                                        </div>
                                        <div>
                                            <InputLabel htmlFor="quicklink-type" value="Type" />
                                            <select
                                                id="quicklink-type"
                                                value={newQuickLink.type}
                                                className="mt-1 block w-full border-gray-300 focus:border-indigo-500 focus:ring-indigo-500 rounded-md shadow-sm"
                                                onChange={(e) => setNewQuickLink({...newQuickLink, type: e.target.value})}
                                            >
                                                <option value="Documentation">Documentation</option>
                                                <option value="Repository">Repository</option>
                                                <option value="Admin">Admin Access</option>
                                                <option value="Design">Design</option>
                                                <option value="Other">Other</option>
                                            </select>
                                        </div>
                                    </div>
                                    <div className="mt-3">
                                        <button
                                            type="button"
                                            onClick={addQuickLink}
                                            className="inline-flex items-center px-3 py-2 border border-gray-300 text-sm leading-4 font-medium rounded-md text-gray-700 bg-white hover:bg-gray-50"
                                        >
                                            <PlusIcon className="h-4 w-4 mr-2" />
                                            Add Quick Link
                                        </button>
                                    </div>
                                            <InputError message={errors.quick_links} className="mt-2" />
                                        </div>

                                        {/* Client Contacts Section */}
                                        <div className="mb-4 border rounded-md p-4">
                                    <h3 className="font-semibold text-lg mb-4">Client Contacts</h3>
                                    
                                    {data.client_contacts.length > 0 && (
                                        <div className="mb-4">
                                            <div className="bg-gray-50 p-3 rounded-md">
                                                {data.client_contacts.map((contact, index) => (
                                                    <div key={index} className="flex items-center justify-between mb-2 p-2 border rounded-md bg-white">
                                                        <div>
                                                            <div className="font-medium">{contact.name}</div>
                                                            {contact.position && (
                                                                <div className="text-sm text-gray-600">{contact.position}</div>
                                                            )}
                                                            <div className="text-sm text-gray-500">
                                                                {contact.email && (
                                                                    <span className="mr-3">📧 {contact.email}</span>
                                                                )}
                                                                {contact.phone && (
                                                                    <span className="mr-3">📱 {contact.phone}</span>
                                                                )}
                                                                {contact.slack_username && (
                                                                    <span>
                                                                        <span className="mr-1">Slack:</span>
                                                                        <span className="font-mono bg-gray-100 px-1 rounded">@{contact.slack_username}</span>
                                                                        {contact.is_available_on_slack && (
                                                                            <span className="ml-1 text-green-600">(Available)</span>
                                                                        )}
                                                                    </span>
                                                                )}
                                                            </div>
                                                            {contact.notes && (
                                                                <div className="text-sm text-gray-500 mt-1 italic">
                                                                    {contact.notes.length > 50 ? contact.notes.substring(0, 50) + '...' : contact.notes}
                                                                </div>
                                                            )}
                                                        </div>
                                                        <button 
                                                            type="button" 
                                                            onClick={() => removeClientContact(index)}
                                                            className="text-red-500 hover:text-red-700"
                                                        >
                                                            <TrashIcon className="h-5 w-5" />
                                                        </button>
                                                    </div>
                                                ))}
                                            </div>
                                        </div>
                                    )}

                                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                        <div>
                                            <InputLabel htmlFor="contact-name" value="Name *" />
                                            <TextInput
                                                id="contact-name"
                                                type="text"
                                                value={newClientContact.name}
                                                className="mt-1 block w-full"
                                                onChange={(e) => setNewClientContact({...newClientContact, name: e.target.value})}
                                            />
                                        </div>
                                        <div>
                                            <InputLabel htmlFor="contact-position" value="Position" />
                                            <TextInput
                                                id="contact-position"
                                                type="text"
                                                value={newClientContact.position}
                                                className="mt-1 block w-full"
                                                onChange={(e) => setNewClientContact({...newClientContact, position: e.target.value})}
                                            />
                                        </div>
                                        <div>
                                            <InputLabel htmlFor="contact-email" value="Email" />
                                            <TextInput
                                                id="contact-email"
                                                type="email"
                                                value={newClientContact.email}
                                                className="mt-1 block w-full"
                                                onChange={(e) => setNewClientContact({...newClientContact, email: e.target.value})}
                                            />
                                        </div>
                                        <div>
                                            <InputLabel htmlFor="contact-phone" value="Phone" />
                                            <TextInput
                                                id="contact-phone"
                                                type="tel"
                                                value={newClientContact.phone}
                                                className="mt-1 block w-full"
                                                onChange={(e) => setNewClientContact({...newClientContact, phone: e.target.value})}
                                            />
                                        </div>
                                        <div>
                                            <InputLabel htmlFor="contact-slack" value="Slack Username" />
                                            <TextInput
                                                id="contact-slack"
                                                type="text"
                                                value={newClientContact.slack_username}
                                                className="mt-1 block w-full"
                                                placeholder="without @"
                                                onChange={(e) => setNewClientContact({...newClientContact, slack_username: e.target.value})}
                                            />
                                        </div>
                                        <div className="flex items-center mt-7">
                                            <input
                                                id="is-available-on-slack"
                                                type="checkbox"
                                                checked={newClientContact.is_available_on_slack}
                                                onChange={(e) => setNewClientContact({...newClientContact, is_available_on_slack: e.target.checked})}
                                                className="rounded border-gray-300 text-indigo-600 shadow-sm focus:ring-indigo-500"
                                            />
                                            <label htmlFor="is-available-on-slack" className="ml-2 text-sm text-gray-600">
                                                Available on Slack
                                            </label>
                                        </div>
                                    </div>
                                    <div className="mt-4">
                                        <InputLabel htmlFor="contact-notes" value="Notes" />
                                        <textarea
                                            id="contact-notes"
                                            value={newClientContact.notes}
                                            className="mt-1 block w-full border-gray-300 focus:border-indigo-500 focus:ring-indigo-500 rounded-md shadow-sm"
                                            rows="2"
                                            onChange={(e) => setNewClientContact({...newClientContact, notes: e.target.value})}
                                        ></textarea>
                                    </div>
                                    <div className="mt-3">
                                        <button
                                            type="button"
                                            onClick={addClientContact}
                                            className="inline-flex items-center px-3 py-2 border border-gray-300 text-sm leading-4 font-medium rounded-md text-gray-700 bg-white hover:bg-gray-50"
                                        >
                                            <UserIcon className="h-4 w-4 mr-2" />
                                            Add Client Contact
                                        </button>
                                    </div>
                                            <InputError message={errors.client_contacts} className="mt-2" />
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
                                            />
                                            <p className="mt-1 text-sm text-gray-600">
                                                Used as directory name on the storage box (<code className="bg-gray-100 px-1 rounded">/upload/{'<slug>'}/</code>).
                                                Must match the sub-account home directory. Lowercase letters, numbers, hyphens. Immutable once set.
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
                                                placeholder="Optional"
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
                                    <a
                                        href={route('dashboard')}
                                        className="inline-flex items-center px-4 py-2 bg-gray-200 border border-transparent rounded-md font-semibold text-xs text-gray-700 uppercase tracking-widest hover:bg-gray-300 focus:bg-gray-300"
                                    >
                                        <ArrowLeftIcon className="w-5 h-5 mr-1" />
                                        Back to Projects
                                    </a>
                                    <PrimaryButton disabled={processing}>
                                        Create Project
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
