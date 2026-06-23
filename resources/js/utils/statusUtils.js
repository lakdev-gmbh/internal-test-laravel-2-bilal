/**
 * Get status color class from numeric level (-1=paused, 0=unknown, 1=green, 2=yellow, 3=red)
 * @param {number} level - Status level (-1 to 3)
 * @returns {string} - Tailwind CSS class name
 */
export const getStatusColor = (level) => {
    switch (level) {
        case -1: return 'bg-blue-500'; // Paused
        case 0: return 'bg-gray-500';  // Unknown
        case 1: return 'bg-green-500'; // Good
        case 2: return 'bg-yellow-500'; // Warning
        case 3: return 'bg-red-500';   // Critical
        default: return 'bg-gray-500';
    }
};

/**
 * Get status text from numeric level
 * @param {number} level - Status level (-1 to 3)
 * @returns {string} - Status text
 */
export const getStatusText = (level) => {
    switch (level) {
        case -1: return 'Paused';
        case 0: return 'Unknown';
        case 1: return 'Good';
        case 2: return 'Warning';
        case 3: return 'Critical';
        default: return 'Unknown';
    }
};

/**
 * Get overall health level from website's processed status data
 * @param {Object} website - Website object with processed_status_data
 * @returns {number} - Health level (0-3)
 */
export const getWebsiteHealthLevel = (website) => {
    return website?.processed_status_data?.overall_health ?? 0;
};

/**
 * Get overall health level from repository quick link status data
 * @param {Object} quickLink - Quick link object with processed_repo_status_data
 * @returns {number} - Health level (0-3)
 */
export const getRepositoryHealthLevel = (quickLink) => {
    return quickLink?.processed_repo_status_data?.overall_health ?? 0;
};

/**
 * Get project health level based on all monitored websites and repositories in the project
 * @param {Object} project - Project object with websites and quick_links arrays
 * @returns {number} - Health level (-1 to 3)
 */
export const getProjectHealthLevel = (project) => {
    let worstLevel = 1; // Start with best case (good)
    let hasKnownStatus = false; // Track if we have any known status
    let hasMonitoredSources = false; // Track if anything should influence project health
    let hasPausedSources = false; // Track if we only have paused website checks

    (project.websites || []).forEach(website => {
        const websiteHealth = getWebsiteHealthLevel(website);

        if (websiteHealth === -1) {
            hasPausedSources = true;
            return;
        }

        hasMonitoredSources = true;

        if (websiteHealth > 0) { // Only consider known statuses
            hasKnownStatus = true;
            if (websiteHealth === 3) {
                worstLevel = 3; // If any website is critical, project is critical
            } else if (websiteHealth === 2 && worstLevel !== 3) {
                worstLevel = 2; // If any website has warnings and none are critical, project has warnings
            }
        }
    });

    (project.quick_links || [])
        .filter(link => link.type === 'GitLab')
        .forEach(link => {
            hasMonitoredSources = true;

            const repositoryHealth = getRepositoryHealthLevel(link);
            if (repositoryHealth > 0) {
                hasKnownStatus = true;
                if (repositoryHealth === 3) {
                    worstLevel = 3;
                } else if (repositoryHealth === 2 && worstLevel !== 3) {
                    worstLevel = 2;
                }
            }
        });

    if (!hasMonitoredSources && hasPausedSources) {
        return -1;
    }

    if (!hasMonitoredSources) {
        return 0;
    }

    return hasKnownStatus ? worstLevel : 0;
};

/**
 * Get status icon component name for displaying status
 * @param {number} level - Status level (-1 to 3)
 * @returns {string} - Icon component name
 */
export const getStatusIcon = (level) => {
    switch (level) {
        case -1: return 'PauseIcon'; // Paused
        case 0: return 'QuestionMarkCircleIcon'; // Unknown
        case 1: return 'CheckCircleIcon'; // Good
        case 2: return 'ExclamationTriangleIcon'; // Warning
        case 3: return 'XCircleIcon'; // Critical
        default: return 'QuestionMarkCircleIcon';
    }
};
