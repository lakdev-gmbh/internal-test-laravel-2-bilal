<?php

namespace Database\Seeders;

use App\Models\Project;
use App\Models\QuickLink;
use App\Models\Role;
use App\Models\User;
use App\Models\Website;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\Hash;

class UserAndProjectSeeder extends Seeder
{
    /**
     * Run the database seeds.
     */
    public function run(): void
    {
        // Get roles
        $adminRole = Role::where('name', 'Admin')->first();
        $pmRole = Role::where('name', 'Project Manager')->first();
        $devRole = Role::where('name', 'Developer')->first();

        // Create users
        $admin = User::create([
            'name' => 'Admin User',
            'email' => 'admin@example.com',
            'password' => Hash::make('password'),
            'role_id' => $adminRole->id,
        ]);

        $projectManager = User::create([
            'name' => 'Project Manager',
            'email' => 'pm@example.com',
            'password' => Hash::make('password'),
            'role_id' => $pmRole->id,
        ]);

        $developer1 = User::create([
            'name' => 'Developer One',
            'email' => 'dev1@example.com',
            'password' => Hash::make('password'),
            'role_id' => $devRole->id,
        ]);

        $developer2 = User::create([
            'name' => 'Developer Two',
            'email' => 'dev2@example.com',
            'password' => Hash::make('password'),
            'role_id' => $devRole->id,
        ]);

        // Create projects
        $project1 = Project::create([
            'name' => 'Corporate Website',
            'description' => 'The main corporate website for our company. Includes product information, about us, and contact pages.',
        ]);

        $project2 = Project::create([
            'name' => 'E-commerce Platform',
            'description' => 'Online store featuring all our products with shopping cart and payment integration.',
        ]);

        $project3 = Project::create([
            'name' => 'Internal Dashboard',
            'description' => 'Internal data visualization dashboard for company metrics and performance tracking.',
        ]);

        // Assign users to projects
        // Project 1
        $project1->users()->attach($admin->id, ['is_project_manager' => true]);
        $project1->users()->attach($projectManager->id, ['is_project_manager' => true]);
        $project1->users()->attach($developer1->id, ['is_project_manager' => false]);

        // Project 2
        $project2->users()->attach($projectManager->id, ['is_project_manager' => true]);
        $project2->users()->attach($developer1->id, ['is_project_manager' => false]);
        $project2->users()->attach($developer2->id, ['is_project_manager' => false]);

        // Project 3
        $project3->users()->attach($admin->id, ['is_project_manager' => true]);
        $project3->users()->attach($developer2->id, ['is_project_manager' => false]);

        // Create websites for projects
        // Project 1 websites
        $website1 = Website::create([
            'name' => 'Production Website',
            'url' => 'https://www.example.com',
            'type' => 'Drupal',
            'project_id' => $project1->id,
            'status_data' => [
                'availability' => true,
                'errors' => [],
                'warnings' => [
                    'Some modules need updates'
                ],
                'core_status' => 'up-to-date',
                'module_status' => [
                    [
                        'name' => 'security_module',
                        'status' => 'warning',
                        'version' => '1.2.3',
                    ],
                    [
                        'name' => 'content_module',
                        'status' => 'up-to-date',
                        'version' => '2.1.0',
                    ],
                ],
                'status' => 'yellow'
            ],
        ]);

        $website2 = Website::create([
            'name' => 'Staging Website',
            'url' => 'https://staging.example.com',
            'type' => 'Drupal',
            'project_id' => $project1->id,
            'status_data' => [
                'availability' => true,
                'errors' => [],
                'warnings' => [],
                'core_status' => 'up-to-date',
                'module_status' => [
                    [
                        'name' => 'security_module',
                        'status' => 'up-to-date',
                        'version' => '1.2.3',
                    ],
                    [
                        'name' => 'content_module',
                        'status' => 'up-to-date',
                        'version' => '2.1.0',
                    ],
                ],
                'status' => 'green'
            ],
        ]);

        // Project 2 websites
        $website3 = Website::create([
            'name' => 'E-commerce Store',
            'url' => 'https://shop.example.com',
            'type' => 'Laravel',
            'project_id' => $project2->id,
            'status_data' => [
                'availability' => true,
                'status' => 'green'
            ],
        ]);

        // Project 3 websites
        $website4 = Website::create([
            'name' => 'Analytics Dashboard',
            'url' => 'https://dashboard.example.com',
            'type' => 'Laravel',
            'project_id' => $project3->id,
            'status_data' => [
                'availability' => false,
                'status' => 'red'
            ],
        ]);

        // Create quick links for projects
        // Project 1 quick links
        QuickLink::create([
            'name' => 'Documentation',
            'url' => 'https://docs.example.com/corporate-website',
            'type' => 'Documentation',
            'project_id' => $project1->id,
        ]);

        QuickLink::create([
            'name' => 'GitHub Repository',
            'url' => 'https://github.com/example/corporate-website',
            'type' => 'GitHub',
            'project_id' => $project1->id,
        ]);

        QuickLink::create([
            'name' => 'Jira Board',
            'url' => 'https://jira.example.com/board/corporate-website',
            'type' => 'Agile Board',
            'project_id' => $project1->id,
        ]);

        // Project 2 quick links
        QuickLink::create([
            'name' => 'Figma Design',
            'url' => 'https://figma.com/file/123456',
            'type' => 'Figma',
            'project_id' => $project2->id,
        ]);

        QuickLink::create([
            'name' => 'GitLab Repository',
            'url' => 'https://gitlab.com/example/ecommerce',
            'type' => 'GitLab',
            'project_id' => $project2->id,
        ]);

        // Project 3 quick links
        QuickLink::create([
            'name' => 'Documentation',
            'url' => 'https://docs.example.com/dashboard',
            'type' => 'Documentation',
            'project_id' => $project3->id,
        ]);
    }
}
