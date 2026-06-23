<?php

namespace App\Mail;

use App\Models\User;
use Illuminate\Bus\Queueable;
use Illuminate\Mail\Mailable;
use Illuminate\Mail\Mailables\Content;
use Illuminate\Mail\Mailables\Envelope;
use Illuminate\Queue\SerializesModels;
use Illuminate\Support\Collection;

class CriticalWebsitesSummary extends Mailable
{
    use Queueable, SerializesModels;

    /**
     * Create a new message instance.
     */
    public function __construct(
        public User $projectManager,
        public Collection $criticalProjects
    ) {
        //
    }

    /**
     * Get the message envelope.
     */
    public function envelope(): Envelope
    {
        $projectCount = $this->criticalProjects->count();
        $websiteCount = $this->criticalProjects->sum(fn($project) => $project->criticalWebsites->count());

        return new Envelope(
            subject: "Critical Website Status Alert - {$websiteCount} Website(s) in {$projectCount} Project(s)",
        );
    }

    /**
     * Get the message content definition.
     */
    public function content(): Content
    {
        return new Content(
            view: 'emails.critical-websites-summary',
            with: [
                'projectManager' => $this->projectManager,
                'criticalProjects' => $this->criticalProjects,
            ],
        );
    }

    /**
     * Get the attachments for the message.
     *
     * @return array<int, \Illuminate\Mail\Mailables\Attachment>
     */
    public function attachments(): array
    {
        return [];
    }

    /**
     * Get critical websites grouped by project for a project manager.
     *
     * @param User $projectManager
     * @return Collection
     */
    public static function getCriticalWebsitesForProjectManager(User $projectManager): Collection
    {
        return $projectManager->managedProjects()
            ->with(['websites' => function ($query) {
                $query->where('status_checking_enabled', true);
            }])
            ->get()
            ->map(function ($project) {
                // Filter only critical websites (overall_health === 3)
                $criticalWebsites = $project->websites->filter(function ($website) {
                    $processedData = $website->processed_status_data;
                    return isset($processedData['overall_health']) && $processedData['overall_health'] === 3;
                });

                if ($criticalWebsites->isEmpty()) {
                    return null;
                }

                $project->criticalWebsites = $criticalWebsites;
                return $project;
            })
            ->filter(); // Remove null projects (those without critical websites)
    }
}
