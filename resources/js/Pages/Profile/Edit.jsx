import { useState, useEffect } from 'react';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import { Head } from '@inertiajs/react';
import DeleteUserForm from './Partials/DeleteUserForm';
import UpdatePasswordForm from './Partials/UpdatePasswordForm';
import UpdateProfileInformationForm from './Partials/UpdateProfileInformationForm';
import SyncedAccountsForm from './Partials/SyncedAccountsForm';

export default function Edit({ 
    mustVerifyEmail, 
    status, 
    microsoft_connected = false,
    microsoft_display_name,
    microsoft_email,
    contact_sync_enabled = false,
    tab
}) {
    const [activeTab, setActiveTab] = useState(tab || 'profile');

    // Update active tab when tab prop changes
    useEffect(() => {
        if (tab) {
            setActiveTab(tab);
        }
    }, [tab]);

    const tabs = [
        { id: 'profile', name: 'Profile Information', icon: '👤' },
        { id: 'security', name: 'Security', icon: '🔒' },
        { id: 'synced-accounts', name: 'Synced Accounts', icon: '🔗' },
        { id: 'account', name: 'Account Settings', icon: '⚙️' },
    ];

    const renderTabContent = () => {
        switch (activeTab) {
            case 'profile':
                return (
                    <UpdateProfileInformationForm
                        mustVerifyEmail={mustVerifyEmail}
                        status={status}
                        className="max-w-xl"
                    />
                );
            case 'security':
                return <UpdatePasswordForm className="max-w-xl" />;
            case 'synced-accounts':
                return (
                    <SyncedAccountsForm 
                        className="max-w-xl"
                        microsoftConnected={microsoft_connected}
                        microsoftDisplayName={microsoft_display_name}
                        microsoftEmail={microsoft_email}
                        contactSyncEnabled={contact_sync_enabled}
                        status={status}
                    />
                );
            case 'account':
                return <DeleteUserForm className="max-w-xl" />;
            default:
                return null;
        }
    };

    return (
        <AuthenticatedLayout
            header={
                <h2 className="text-xl font-semibold leading-tight text-gray-800">
                    Profile
                </h2>
            }
        >
            <Head title="Profile" />

            <div className="py-12">
                <div className="mx-auto max-w-7xl sm:px-6 lg:px-8">
                    <div className="bg-white shadow sm:rounded-lg">
                        {/* Tab Navigation */}
                        <div className="border-b border-gray-200">
                            <nav className="-mb-px flex space-x-8 px-6" aria-label="Tabs">
                                {tabs.map((tab) => (
                                    <button
                                        key={tab.id}
                                        onClick={() => setActiveTab(tab.id)}
                                        className={`whitespace-nowrap border-b-2 py-4 px-1 text-sm font-medium ${
                                            activeTab === tab.id
                                                ? 'border-blue-500 text-blue-600'
                                                : 'border-transparent text-gray-500 hover:border-gray-300 hover:text-gray-700'
                                        }`}
                                    >
                                        <span className="mr-2">{tab.icon}</span>
                                        {tab.name}
                                    </button>
                                ))}
                            </nav>
                        </div>

                        {/* Tab Content */}
                        <div className="p-6">
                            {renderTabContent()}
                        </div>
                    </div>
                </div>
            </div>
        </AuthenticatedLayout>
    );
}
