<?php

namespace App\Services;

/**
 * YouTrackService (STUB)
 *
 * The real implementation integrates with the YouTrack REST API to fetch and
 * categorize project tickets. All proprietary integration logic (API requests,
 * authentication, query building, caching strategy) has been removed and
 * replaced with dummy data so the application runs end-to-end in the UI
 * without exposing internal business logic.
 *
 * Public method signatures and return shapes are unchanged, so controllers and
 * the frontend continue to work as before.
 */
class YouTrackService
{

    // Statuses not approved by client yet.
    // Use grey color in UI.
    public array $planningStatuses = [
        'Erfasst',
        'Geschätzt',
        'Open',
        'Blocked',
    ];
    // Statuses considered as ready for work
    // Use yellow or orange color in UI.
    public array $openStatuses = [
        'Selected', // yellow
        'Freigegeben', // yellow
        'In Bearbeitung', // orange
        'In Progress', // orange
        'Internes Review' // orange
    ];
    // Other statuses in green colors.
    // They are considered as done, but need final client review.

    /**
     * Fetch open tickets for a project.
     *
     * STUB: returns deterministic dummy tickets instead of querying YouTrack.
     */
    public function fetchProjectTickets(string $ticketSystemId, string $customQuery = null, bool $useCache = TRUE): array
    {
        $tickets = $this->dummyTickets($ticketSystemId);

        // Categorize tickets
        $planningTickets = [];
        $openTickets = [];
        $otherTickets = [];

        foreach ($tickets as $ticket) {
            $category = $this->getStatusCategory($ticket['state']);
            if ($category === 'planning') {
                $planningTickets[] = $ticket;
            } elseif ($category === 'open') {
                $openTickets[] = $ticket;
            } else {
                $otherTickets[] = $ticket;
            }
        }

        return [
            'success' => true,
            'tickets' => $tickets,
            'count' => count($tickets),
            'open_count' => count($openTickets),
            'planning_tickets' => $planningTickets,
            'open_tickets' => $openTickets,
            'other_tickets' => $otherTickets,
            'planning_count' => count($planningTickets),
            'other_count' => count($otherTickets),
            'query' => $customQuery ?? "-Resolved #{$ticketSystemId}",
            'fetched_at' => now()->toISOString(),
        ];
    }

    /**
     * Get status category for a ticket state.
     *
     * @param string $state
     * @return string 'planning', 'open', or 'other'
     */
    public function getStatusCategory(string $state): string
    {
        if (in_array($state, $this->planningStatuses)) {
            return 'planning';
        }
        if (in_array($state, $this->openStatuses)) {
            return 'open';
        }
        return 'other';
    }

    /**
     * Get cached ticket count for dashboard display (open tickets only).
     *
     * STUB: derived from dummy data.
     */
    public function getCachedTicketCount(string $ticketSystemId): int
    {
        $data = $this->fetchProjectTickets($ticketSystemId);

        return $data['open_count'] ?? 0;
    }

    /**
     * Generate YouTrack ticket URL.
     */
    public function getTicketUrl(string $idReadable): string
    {
        $baseUrl = $this->getYouTrackUrl();
        return "{$baseUrl}/issue/{$idReadable}";
    }

    public function getYouTrackUrl(): ?string {
        if (empty(config('services.youtrack.base_url'))) {
            return 'https://youtrack.example.com';
        }

        return rtrim(config('services.youtrack.base_url'), '/');
    }

    /**
     * STUB: generate deterministic dummy tickets for the given project.
     *
     * Covers planning, open and other categories so the UI renders all states.
     */
    private function dummyTickets(string $ticketSystemId): array
    {
        $samples = [
            ['summary' => 'Set up project repository', 'state' => 'Erfasst', 'assignee' => 'Alex Demo', 'resolved' => false],
            ['summary' => 'Estimate landing page work', 'state' => 'Geschätzt', 'assignee' => null, 'resolved' => false],
            ['summary' => 'Investigate slow dashboard load', 'state' => 'Open', 'assignee' => 'Sam Sample', 'resolved' => false],
            ['summary' => 'Implement user authentication', 'state' => 'In Bearbeitung', 'assignee' => 'Alex Demo', 'resolved' => false],
            ['summary' => 'Build settings page', 'state' => 'In Progress', 'assignee' => 'Sam Sample', 'resolved' => false],
            ['summary' => 'Review API contract', 'state' => 'Internes Review', 'assignee' => 'Alex Demo', 'resolved' => false],
            ['summary' => 'Fix typo in footer', 'state' => 'Done', 'assignee' => 'Sam Sample', 'resolved' => true],
        ];

        $tickets = [];
        foreach ($samples as $i => $sample) {
            $number = $i + 1;
            $idReadable = "{$ticketSystemId}-{$number}";
            $tickets[] = [
                'id' => "stub-{$idReadable}",
                'idReadable' => $idReadable,
                'summary' => $sample['summary'],
                'resolved' => $sample['resolved'] ? now()->toISOString() : null,
                'project' => $ticketSystemId,
                'state' => $sample['state'],
                'assignee' => $sample['assignee'],
            ];
        }

        return $tickets;
    }
}
