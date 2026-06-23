<?php

namespace App\Policies;

use App\Models\Project;
use App\Models\User;
use Illuminate\Auth\Access\Response;

class ProjectPolicy
{
    /**
     * Determine whether the user can view any models.
     */
    public function viewAny(User $user): bool
    {
        // All authenticated users can view the projects index
        return true;
    }

    /**
     * Determine whether the user can view the model.
     */
    public function view(User $user, Project $project): bool
    {
        // Admins and Project Managers can view any project
        if ($user->hasRole('Admin') || $user->hasRole('Project Manager')) {
            return true;
        }

        // Developers can only view projects they are part of
        return $user->projects->contains($project->id);
    }

    /**
     * Determine whether the user can create models.
     */
    public function create(User $user): bool
    {
        // Only Admins and Project Managers can create projects
        return $user->hasRole('Admin') || $user->hasRole('Project Manager');
    }

    /**
     * Determine whether the user can update the model.
     */
    public function update(User $user, Project $project): bool
    {
        // Admins can update any project
        if ($user->hasRole('Admin')) {
            return true;
        }

        // Project Managers can only update projects they manage
        if ($user->hasRole('Project Manager')) {
            return $project->projectManagers->contains('id', $user->id);
        }

        return false;
    }

    /**
     * Determine whether the user can delete the model.
     */
    public function delete(User $user, Project $project): bool
    {
        // Only Admins can delete projects
        return $user->hasRole('Admin');
    }

    /**
     * Determine whether the user can restore the model.
     */
    public function restore(User $user, Project $project): bool
    {
        // Only Admins can restore projects
        return $user->hasRole('Admin');
    }

    /**
     * Determine whether the user can permanently delete the model.
     */
    public function forceDelete(User $user, Project $project): bool
    {
        // Only Admins can force delete projects
        return $user->hasRole('Admin');
    }
}
