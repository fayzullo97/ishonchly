// ============================================
// TypeScript Type Definitions
// ============================================

// --- Database Models ---

export interface User {
    id: number; // Telegram user ID
    username: string | null;
    first_name: string;
    last_name: string | null;
    timezone: string;
    briefing_time: string; // HH:mm format
    weekend_briefings: boolean;
    created_at: string;
    updated_at: string;
    last_active_at: string | null;
    settings: Record<string, any>;
}

export interface Chat {
    id: number; // Telegram chat ID
    type: 'private' | 'group' | 'supergroup';
    title: string | null;
    owner_id: number;
    bot_enabled: boolean;
    authorized_at: string;
    created_at: string;
}

export interface Message {
    id: number;
    telegram_message_id: number;
    chat_id: number;
    user_id: number;
    message_type: 'text' | 'voice' | 'photo' | 'document' | 'video' | 'sticker' | 'other';
    content: string | null;
    raw_data: Record<string, any>;
    analyzed: boolean;
    created_at: string;
}

export interface Event {
    id: string; // UUID
    user_id: number;
    title: string;
    description: string | null;
    start_time: string;
    end_time: string | null;
    location: string | null;
    attendees: string[]; // JSON array
    source_message_id: number | null;
    source_chat_id: number | null;
    external_service: string | null;
    external_id: string | null;
    meeting_link: string | null;
    status: 'tentative' | 'confirmed' | 'cancelled';
    created_at: string;
    updated_at: string;
}

export interface Task {
    id: string; // UUID
    user_id: number;
    title: string;
    description: string | null;
    due_date: string | null;
    priority: 'low' | 'medium' | 'high' | 'urgent';
    status: 'pending' | 'in_progress' | 'completed' | 'cancelled';
    source_message_id: number | null;
    source_chat_id: number | null;
    external_service: string | null;
    external_id: string | null;
    assigned_to: string | null;
    tags: string[];
    completed_at: string | null;
    created_at: string;
    updated_at: string;
}

export interface Reminder {
    id: string; // UUID
    user_id: number;
    title: string;
    description: string | null;
    remind_at: string;
    repeat_interval: 'daily' | 'weekly' | 'monthly' | 'yearly' | null;
    related_event_id: string | null;
    related_task_id: string | null;
    status: 'active' | 'snoozed' | 'completed' | 'dismissed';
    sent: boolean;
    snoozed_until: string | null;
    created_at: string;
}

export interface SpecialDate {
    id: string; // UUID
    user_id: number;
    title: string;
    date: string; // YYYY-MM-DD
    type: 'birthday' | 'anniversary' | 'holiday' | 'other';
    person: string | null;
    advance_reminder_days: number[];
    notes: string | null;
    created_at: string;
}

export interface ServiceCredential {
    id: string; // UUID
    user_id: number;
    service_name: string;
    service_type: string | null;
    encrypted_credentials: string;
    expires_at: string | null;
    last_used_at: string | null;
    status: 'active' | 'expired' | 'revoked';
    created_at: string;
    updated_at: string;
}

export interface UserPreference {
    user_id: number;
    preferred_calendar: string | null;
    preferred_task_manager: string | null;
    preferred_meeting_service: string | null;
    reminder_defaults: {
        meeting: number;
        task: number;
        special_date: number;
    };
    notification_preferences: {
        daily_briefing: boolean;
        task_reminders: boolean;
        meeting_reminders: boolean;
        special_dates: boolean;
    };
    do_not_disturb_start: string | null;
    do_not_disturb_end: string | null;
    updated_at: string;
}

export interface InteractionLog {
    id: string;
    user_id: number;
    interaction_type: string;
    details: Record<string, any>;
    success: boolean;
    error_message: string | null;
    created_at: string;
}

// --- AI Analysis Types ---

export interface AnalysisResult {
    tasks: ExtractedTask[];
    events: ExtractedEvent[];
    reminders: ExtractedReminder[];
    specialDates: ExtractedSpecialDate[];
    integrationSuggestions: IntegrationSuggestion[];
    response: string | null; // Bot's response message if any
}

export interface ExtractedTask {
    title: string;
    description?: string;
    due_date?: string;
    priority: 'low' | 'medium' | 'high' | 'urgent';
    assigned_to?: string;
    tags?: string[];
}

export interface ExtractedEvent {
    title: string;
    description?: string;
    start_time: string;
    end_time?: string;
    location?: string;
    attendees?: string[];
    meeting_type?: string; // 'google_meet', 'zoom', etc.
}

export interface ExtractedReminder {
    title: string;
    description?: string;
    remind_at: string;
    repeat_interval?: 'daily' | 'weekly' | 'monthly' | 'yearly';
}

export interface ExtractedSpecialDate {
    title: string;
    date: string;
    type: 'birthday' | 'anniversary' | 'holiday' | 'other';
    person?: string;
}

export interface IntegrationSuggestion {
    service: string;
    reason: string;
    action: string; // What the bot could do if integrated
}

// --- Voice Processing ---

export interface TranscriptionResult {
    text: string;
    language: string;
    confidence: number;
    is_music: boolean;
}

export interface SongIdentification {
    title: string;
    artist: string;
    album: string | null;
    release_year: number | null;
    spotify_url: string | null;
    apple_music_url: string | null;
    youtube_url: string | null;
}

// --- Service Integration ---

export interface ServiceInfo {
    name: string;
    display_name: string;
    category: 'calendar' | 'task_manager' | 'email' | 'meeting' | 'music' | 'other';
    auth_type: 'oauth' | 'api_key' | 'app_password';
    description: string;
    setup_guide: string[];
    phase: 1 | 2 | 3; // Development phase when this becomes available
}

// --- Briefing ---

export interface BriefingData {
    events: Event[];
    tasks: Task[];
    reminders: Reminder[];
    specialDates: SpecialDate[];
    overdueTasks: Task[];
    upcomingDeadlines: Task[];
}
