import { ServiceInfo } from '../types';

/**
 * Registry of supported service integrations
 */
export const SERVICE_REGISTRY: ServiceInfo[] = [
    // Phase 1 — MVP
    {
        name: 'google_calendar',
        display_name: 'Google Calendar',
        category: 'calendar',
        auth_type: 'oauth',
        description: 'Sync your meetings and events with Google Calendar.',
        setup_guide: [
            '1. Click the authorization link I\'ll provide',
            '2. Sign in with your Google account',
            '3. Click "Allow" to grant calendar access',
            '4. You\'ll be redirected back and I\'ll confirm the connection',
        ],
        phase: 1,
    },
    {
        name: 'outlook_calendar',
        display_name: 'Outlook Calendar',
        category: 'calendar',
        auth_type: 'oauth',
        description: 'Sync your meetings and events with Microsoft Outlook Calendar.',
        setup_guide: [
            '1. Click the authorization link I\'ll provide',
            '2. Sign in with your Microsoft account',
            '3. Accept the permissions requested',
            '4. You\'ll be redirected back and I\'ll confirm the connection',
        ],
        phase: 1,
    },
    {
        name: 'notion',
        display_name: 'Notion',
        category: 'task_manager',
        auth_type: 'oauth',
        description: 'Create tasks and pages in your Notion workspace.',
        setup_guide: [
            '1. Click the authorization link I\'ll provide',
            '2. Select the Notion workspace you want to connect',
            '3. Choose which pages you want to give access to',
            '4. Click "Allow access"',
        ],
        phase: 1,
    },
    {
        name: 'todoist',
        display_name: 'Todoist',
        category: 'task_manager',
        auth_type: 'api_key',
        description: 'Manage your tasks and projects in Todoist.',
        setup_guide: [
            '1. Open Todoist and go to Settings → Integrations',
            '2. Scroll down to "API token"',
            '3. Copy the API token',
            '4. Send me the token in a DM (I\'ll encrypt and store it securely)',
        ],
        phase: 1,
    },
    {
        name: 'gmail',
        display_name: 'Gmail',
        category: 'email',
        auth_type: 'oauth',
        description: 'Send and read emails through Gmail.',
        setup_guide: [
            '1. Click the authorization link I\'ll provide',
            '2. Sign in with your Google account',
            '3. Click "Allow" to grant email access',
            '4. You\'ll be redirected back and I\'ll confirm the connection',
        ],
        phase: 1,
    },
    {
        name: 'google_meet',
        display_name: 'Google Meet',
        category: 'meeting',
        auth_type: 'oauth',
        description: 'Create Google Meet video call links for your meetings.',
        setup_guide: [
            '1. This works together with Google Calendar',
            '2. Once Google Calendar is connected, Meet links are auto-generated',
            '3. No additional setup needed!',
        ],
        phase: 1,
    },
    {
        name: 'zoom',
        display_name: 'Zoom',
        category: 'meeting',
        auth_type: 'oauth',
        description: 'Create Zoom meeting links.',
        setup_guide: [
            '1. Click the authorization link I\'ll provide',
            '2. Sign in with your Zoom account',
            '3. Click "Allow" to grant meeting creation access',
            '4. You\'ll be redirected back and I\'ll confirm the connection',
        ],
        phase: 1,
    },
    // Phase 2
    {
        name: 'asana',
        display_name: 'Asana',
        category: 'task_manager',
        auth_type: 'oauth',
        description: 'Manage tasks and projects in Asana.',
        setup_guide: [
            '1. Click the authorization link I\'ll provide',
            '2. Sign in with your Asana account',
            '3. Select the workspace to connect',
            '4. Click "Allow"',
        ],
        phase: 2,
    },
    {
        name: 'slack',
        display_name: 'Slack',
        category: 'other',
        auth_type: 'oauth',
        description: 'Send messages and notifications to Slack channels.',
        setup_guide: [
            '1. Click the authorization link I\'ll provide',
            '2. Select your Slack workspace',
            '3. Choose which channels to give access to',
            '4. Click "Allow"',
        ],
        phase: 2,
    },
    {
        name: 'spotify',
        display_name: 'Spotify',
        category: 'music',
        auth_type: 'oauth',
        description: 'Add identified songs to your Spotify playlists.',
        setup_guide: [
            '1. Click the authorization link I\'ll provide',
            '2. Sign in with your Spotify account',
            '3. Click "Agree" to grant playlist access',
            '4. You\'ll be redirected back and I\'ll confirm the connection',
        ],
        phase: 2,
    },
    {
        name: 'trello',
        display_name: 'Trello',
        category: 'task_manager',
        auth_type: 'api_key',
        description: 'Create cards and manage boards in Trello.',
        setup_guide: [
            '1. Go to https://trello.com/app-key',
            '2. Copy your API Key',
            '3. Click the "Token" link to generate a user token',
            '4. Send me both the API Key and Token',
        ],
        phase: 2,
    },
    {
        name: 'github',
        display_name: 'GitHub',
        category: 'other',
        auth_type: 'api_key',
        description: 'Create issues and manage repositories on GitHub.',
        setup_guide: [
            '1. Go to GitHub → Settings → Developer settings → Personal access tokens',
            '2. Click "Generate new token (classic)"',
            '3. Select scopes: repo, issues',
            '4. Generate and copy the token',
            '5. Send me the token in a DM',
        ],
        phase: 2,
    },
];

/**
 * Get service info by name
 */
export function getServiceInfo(serviceName: string): ServiceInfo | undefined {
    return SERVICE_REGISTRY.find((s) => s.name === serviceName);
}

/**
 * Get available services for a given phase
 */
export function getAvailableServices(maxPhase: number = 1): ServiceInfo[] {
    return SERVICE_REGISTRY.filter((s) => s.phase <= maxPhase);
}

/**
 * Get services by category
 */
export function getServicesByCategory(category: string): ServiceInfo[] {
    return SERVICE_REGISTRY.filter((s) => s.category === category);
}

/**
 * Format the service list for display
 */
export function formatServiceList(services: ServiceInfo[], connectedServices: string[]): string {
    const categories = ['calendar', 'task_manager', 'email', 'meeting', 'music', 'other'];
    const categoryNames: Record<string, string> = {
        calendar: '📅 Calendar',
        task_manager: '✅ Task Management',
        email: '📧 Email',
        meeting: '🎥 Video Meetings',
        music: '🎵 Music',
        other: '🔧 Other',
    };

    const sections: string[] = ['🔗 *Available Integrations*\n'];

    for (const cat of categories) {
        const catServices = services.filter((s) => s.category === cat);
        if (catServices.length === 0) continue;

        const lines = catServices.map((s) => {
            const connected = connectedServices.includes(s.name);
            const status = connected ? '✅' : '⬜';
            return `  ${status} ${s.display_name} — ${s.description}`;
        });

        sections.push(`${categoryNames[cat]}\n${lines.join('\n')}`);
    }

    sections.push('\n💡 Say "Connect [service name]" or use /connect to get started.');

    return sections.join('\n\n');
}
