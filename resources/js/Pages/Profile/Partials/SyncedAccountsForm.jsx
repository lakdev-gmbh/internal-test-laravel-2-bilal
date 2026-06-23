import { useState, useEffect } from 'react';
import { useForm, router } from '@inertiajs/react';
import InputError from '@/Components/InputError';
import PrimaryButton from '@/Components/PrimaryButton';
import DangerButton from '@/Components/DangerButton';
import { Transition } from '@headlessui/react';

export default function SyncedAccountsForm({
    className = '',
    microsoftConnected = false,
    microsoftDisplayName,
    microsoftEmail,
    contactSyncEnabled = false,
    status
}) {
    const [isConnecting, setIsConnecting] = useState(false);
    const [localContactSyncEnabled, setLocalContactSyncEnabled] = useState(contactSyncEnabled);

    const { data, setData, post, processing, errors } = useForm({
        enable_contact_sync: contactSyncEnabled,
    });

    useEffect(() => {
        setLocalContactSyncEnabled(contactSyncEnabled);
        setData('enable_contact_sync', contactSyncEnabled);
    }, [contactSyncEnabled]);

    const handleMicrosoftConnect = () => {
        setIsConnecting(true);
        // This will redirect to Microsoft OAuth
        post(route('profile.microsoft.connect'), {
            onError: () => {
                setIsConnecting(false);
            },
        });
    };

    const handleMicrosoftDisconnect = () => {
        post(route('profile.microsoft.disconnect'), {
            preserveState: false, // Force page refresh to update props
        });
    };

    const handleContactSyncToggle = () => {
        const newValue = !localContactSyncEnabled;
        setLocalContactSyncEnabled(newValue);
        
        // Use Inertia's router directly to send the data
        router.post(route('profile.contact-sync.toggle'), {
            enable_contact_sync: newValue
        }, {
            preserveState: false, // Force page refresh to update props
            onSuccess: () => {
                console.log('Contact sync toggle success', newValue);
            },
            onError: () => {
                // Revert local state on error
                setLocalContactSyncEnabled(!newValue);
                console.error('Contact sync toggle error');
            }
        });
    };

    return (
        <section className={className}>
            <header>
                <h2 className="text-lg font-medium text-gray-900">
                    Synced Accounts
                </h2>
                <p className="mt-1 text-sm text-gray-600">
                    Connect external accounts to sync your contacts and calendar.
                </p>
            </header>

            <div className="mt-6 space-y-6">
                {/* Microsoft 365 Section */}
                <div className="border rounded-lg p-4">
                    <div className="flex items-center justify-between">
                        <div className="flex items-center space-x-3">
                            <div className="flex-shrink-0">
                                <svg className="w-8 h-8" viewBox="0 0 24 24" fill="none">
                                    <rect width="10" height="10" x="1" y="1" fill="#f25022" rx="1"/>
                                    <rect width="10" height="10" x="13" y="1" fill="#7fba00" rx="1"/>
                                    <rect width="10" height="10" x="1" y="13" fill="#00a4ef" rx="1"/>
                                    <rect width="10" height="10" x="13" y="13" fill="#ffb900" rx="1"/>
                                </svg>
                            </div>
                            <div>
                                <h3 className="text-sm font-medium text-gray-900">
                                    Microsoft 365
                                </h3>
                                <p className="text-sm text-gray-500">
                                    {microsoftConnected
                                        ? `Connected as ${microsoftDisplayName || microsoftEmail || 'Microsoft User'}`
                                        : 'Connect to access your Outlook contacts and calendar'
                                    }
                                </p>
                            </div>
                        </div>
                        <div className="flex-shrink-0">
                            {microsoftConnected ? (
                                <DangerButton
                                    onClick={handleMicrosoftDisconnect}
                                    disabled={processing}
                                >
                                    Disconnect
                                </DangerButton>
                            ) : (
                                <PrimaryButton
                                    onClick={handleMicrosoftConnect}
                                    disabled={isConnecting || processing}
                                >
                                    {isConnecting ? 'Connecting...' : 'Connect'}
                                </PrimaryButton>
                            )}
                        </div>
                    </div>

                    {microsoftConnected && (
                        <div className="mt-4 pt-4 border-t">
                            <div className="flex items-center justify-between">
                                <div>
                                    <h4 className="text-sm font-medium text-gray-900">
                                        Contact Syncing
                                    </h4>
                                    <p className="text-sm text-gray-500">
                                        Automatically sync your Outlook contacts
                                    </p>
                                </div>
                                <label className="relative inline-flex items-center cursor-pointer">
                                    <input
                                        type="checkbox"
                                        className="sr-only peer"
                                        checked={localContactSyncEnabled}
                                        onChange={handleContactSyncToggle}
                                        disabled={processing}
                                    />
                                    <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-blue-300 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-blue-600"></div>
                                </label>
                            </div>
                        </div>
                    )}
                </div>

                <InputError message={errors.enable_contact_sync} className="mt-2" />
                
                {/* Status Messages */}
                {status && (
                    <div className="mt-6 p-4 rounded-md bg-green-50 border border-green-200">
                        <div className="flex">
                            <div className="flex-shrink-0">
                                <svg className="h-5 w-5 text-green-400" viewBox="0 0 20 20" fill="currentColor">
                                    <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
                                </svg>
                            </div>
                            <div className="ml-3">
                                <p className="text-sm font-medium text-green-800">
                                    {status}
                                </p>
                            </div>
                        </div>
                    </div>
                )}
            </div>
        </section>
    );
}
