<?php

namespace App\Services;

use App\Models\ClientContact;
use App\Models\User;
use App\Models\UserMicrosoftContact;
use App\TokenStore\WebGraphHelper;
use Carbon\Carbon;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\Log;
use Microsoft\Graph\Generated\Models\Contact;
use Microsoft\Graph\Generated\Models\EmailAddress;

class ContactSyncService
{
    private User $user;
    private bool $isInitialized = false;

    public function __construct(User $user)
    {
        $this->user = $user;
    }

    /**
     * Initialize the Microsoft Graph helper for the user.
     */
    private function initializeGraph(): void
    {
        if (!$this->isInitialized) {
            WebGraphHelper::initializeGraphForUserAuth($this->user);
            $this->isInitialized = true;
        }
    }

    /**
     * Sync all contacts for the user to Microsoft 365.
     */
    public function syncAllContacts(): array
    {
        if (!$this->user->hasMicrosoftConnected() || !$this->user->microsoft_contact_sync_enabled) {
            return ['success' => false, 'message' => 'Microsoft 365 not connected or sync disabled'];
        }

        $this->initializeGraph();

        $contacts = $this->getUserContacts();
        $results = ['synced' => 0, 'errors' => 0, 'messages' => []];

        foreach ($contacts as $contact) {
            try {
                $this->syncContact($contact);
                $results['synced']++;
                Log::info('Contact synced to Microsoft', [
                    'contact_id' => $contact->id,
                    'contact_name' => $contact->name
                ]);
            } catch (\Exception $e) {
                $results['errors']++;
                $results['messages'][] = "Failed to sync {$contact->name}: " . $e->getMessage();
                Log::error('Contact sync failed', [
                    'contact_id' => $contact->id,
                    'contact_name' => $contact->name,
                    'error' => $e->getMessage()
                ]);
            }
        }

        return [
            'success' => true,
            'synced' => $results['synced'],
            'errors' => $results['errors'],
            'messages' => $results['messages']
        ];
    }

    /**
     * Sync a single contact to Microsoft 365.
     */
    public function syncContact(ClientContact $contact): bool
    {
        if (!$this->user->hasMicrosoftConnected() || !$this->user->microsoft_contact_sync_enabled) {
            return false;
        }

        $this->initializeGraph();

        try {
            // Check if we have a sync record for this user-contact pair
            $syncRecord = $this->user->microsoftContactFor($contact);

            if ($syncRecord) {
                // Update existing contact using stored Microsoft ID
                $this->updateMicrosoftContact($contact, $syncRecord->microsoft_contact_id);
                $syncRecord->update(['microsoft_synced_at' => now()]);
            } else {
                // Search for existing contact by name, or create new
                $existingContact = $this->findMicrosoftContactByName($contact->name);

                if ($existingContact) {
                    // Update existing and create sync record
                    $microsoftContactId = $existingContact->getId();
                    $this->updateMicrosoftContact($contact, $microsoftContactId);
                    $this->createSyncRecord($contact, $microsoftContactId);
                } else {
                    // Create new contact and sync record
                    $this->createMicrosoftContact($contact);
                }
            }

            return true;

        } catch (\Exception $e) {
            Log::error('Failed to sync contact to Microsoft', [
                'contact_id' => $contact->id,
                'user_id' => $this->user->id,
                'error' => $e->getMessage()
            ]);
            throw $e;
        }
    }

    /**
     * Get all contacts accessible to the current user.
     */
    private function getUserContacts(): Collection
    {
        // Get all projects the user has access to
        $projects = $this->user->projects()->with('clientContacts')->get();

        // Collect all client contacts from accessible projects
        $contacts = collect();
        foreach ($projects as $project) {
            $contacts = $contacts->merge($project->clientContacts);
        }

        return $contacts;
    }

    /**
     * Create a new contact in Microsoft 365.
     */
    private function createMicrosoftContact(ClientContact $contact): void
    {
        $msContact = new Contact();
        $this->mapContactData($contact, $msContact);

        // Create the contact via MS Graph
        $createdContact = WebGraphHelper::createContact($msContact);

        // Create sync record with Microsoft contact ID
        $this->createSyncRecord($contact, $createdContact->getId());
    }

    /**
     * Update an existing contact in Microsoft 365.
     */
    private function updateMicrosoftContact(ClientContact $contact, string $microsoftContactId): void
    {
        $msContact = new Contact();
        $this->mapContactData($contact, $msContact);

        // Update the contact via MS Graph
        WebGraphHelper::updateContact($microsoftContactId, $msContact);
    }

    /**
     * Find a Microsoft contact by display name.
     */
    private function findMicrosoftContactByName(string $name): ?Contact
    {
        try {
            return WebGraphHelper::searchContactByName($name);
        } catch (\Exception $e) {
            Log::warning('Failed to search Microsoft contact by name', [
                'name' => $name,
                'error' => $e->getMessage()
            ]);
            return null;
        }
    }

    /**
     * Create a sync record for a user-contact-Microsoft contact mapping.
     */
    private function createSyncRecord(ClientContact $contact, string $microsoftContactId): void
    {
        UserMicrosoftContact::create([
            'user_id' => $this->user->id,
            'client_contact_id' => $contact->id,
            'microsoft_contact_id' => $microsoftContactId,
            'microsoft_synced_at' => now(),
        ]);
    }

    /**
     * Map ClientContact data to Microsoft Graph Contact format.
     */
    private function mapContactData(ClientContact $contact, Contact $msContact): void
    {
        // Set basic info
        $msContact->setDisplayName($contact->name);
        $msContact->setGivenName($this->extractFirstName($contact->name));
        $msContact->setSurname($this->extractLastName($contact->name));
        $msContact->setJobTitle($contact->position);

        // Set email addresses
        if ($contact->email) {
            $emailAddress = new EmailAddress();
            $emailAddress->setAddress($contact->email);
            $emailAddress->setName($contact->name);
            $msContact->setEmailAddresses([$emailAddress]);
        }

        // Set business phones
        if ($contact->phone) {
            $msContact->setBusinessPhones([$contact->phone]);
        }

        // Set notes (body/personal notes in MS Graph)
        if ($contact->notes) {
            $msContact->setPersonalNotes($contact->notes);
        }
    }

    /**
     * Extract first name from full name.
     */
    private function extractFirstName(string $fullName): string
    {
        $parts = explode(' ', trim($fullName), 2);
        return $parts[0] ?? '';
    }

    /**
     * Extract last name from full name.
     */
    private function extractLastName(string $fullName): string
    {
        $parts = explode(' ', trim($fullName), 2);
        return $parts[1] ?? '';
    }
}
