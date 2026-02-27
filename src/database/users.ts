import { getSupabaseClient } from './client';
import { User, UserPreference } from '../types';
import logger from '../utils/logger';

const DEFAULT_TIMEZONE = process.env.DEFAULT_TIMEZONE || 'UTC';
const DEFAULT_BRIEFING_TIME = process.env.DEFAULT_BRIEFING_TIME || '07:00';

/**
 * Get or create a user from a Telegram user object
 */
export async function getOrCreateUser(telegramUser: {
    id: number;
    username?: string;
    first_name: string;
    last_name?: string;
}): Promise<User> {
    const supabase = getSupabaseClient();

    // Try to get existing user
    const { data: existing, error: fetchError } = await supabase
        .from('users')
        .select('*')
        .eq('id', telegramUser.id)
        .single();

    if (existing && !fetchError) {
        // Update last_active_at
        await supabase
            .from('users')
            .update({ last_active_at: new Date().toISOString() })
            .eq('id', telegramUser.id);

        return existing as User;
    }

    // Create new user
    const newUser: Partial<User> = {
        id: telegramUser.id,
        username: telegramUser.username || null,
        first_name: telegramUser.first_name,
        last_name: telegramUser.last_name || null,
        timezone: DEFAULT_TIMEZONE,
        briefing_time: DEFAULT_BRIEFING_TIME,
        weekend_briefings: false,
        last_active_at: new Date().toISOString(),
        settings: {},
    };

    const { data: created, error: createError } = await supabase
        .from('users')
        .insert(newUser)
        .select()
        .single();

    if (createError) {
        logger.error('Failed to create user', { error: createError, telegramUser });
        throw createError;
    }

    // Also create default preferences
    await createDefaultPreferences(telegramUser.id);

    logger.info('New user created', { userId: telegramUser.id, username: telegramUser.username });
    return created as User;
}

/**
 * Update user settings
 */
export async function updateUser(userId: number, updates: Partial<User>): Promise<User | null> {
    const supabase = getSupabaseClient();

    const { data, error } = await supabase
        .from('users')
        .update({ ...updates, updated_at: new Date().toISOString() })
        .eq('id', userId)
        .select()
        .single();

    if (error) {
        logger.error('Failed to update user', { error, userId });
        return null;
    }

    return data as User;
}

/**
 * Get user by ID
 */
export async function getUser(userId: number): Promise<User | null> {
    const supabase = getSupabaseClient();

    const { data, error } = await supabase
        .from('users')
        .select('*')
        .eq('id', userId)
        .single();

    if (error) return null;
    return data as User;
}

/**
 * Get all users who need briefing at the current time
 */
export async function getUsersForBriefing(currentTime: string): Promise<User[]> {
    const supabase = getSupabaseClient();

    const { data, error } = await supabase
        .from('users')
        .select('*')
        .eq('briefing_time', currentTime);

    if (error) {
        logger.error('Failed to get users for briefing', { error, currentTime });
        return [];
    }

    return (data || []) as User[];
}

/**
 * Get all users (for cron jobs)
 */
export async function getAllUsers(): Promise<User[]> {
    const supabase = getSupabaseClient();

    const { data, error } = await supabase
        .from('users')
        .select('*');

    if (error) {
        logger.error('Failed to get all users', { error });
        return [];
    }

    return (data || []) as User[];
}

/**
 * Create default preferences for a new user
 */
async function createDefaultPreferences(userId: number): Promise<void> {
    const supabase = getSupabaseClient();

    const prefs: Partial<UserPreference> = {
        user_id: userId,
        preferred_calendar: null,
        preferred_task_manager: null,
        preferred_meeting_service: null,
        reminder_defaults: { meeting: 15, task: 1440, special_date: 10080 },
        notification_preferences: {
            daily_briefing: true,
            task_reminders: true,
            meeting_reminders: true,
            special_dates: true,
        },
    };

    const { error } = await supabase.from('user_preferences').insert(prefs);
    if (error) {
        logger.error('Failed to create default preferences', { error, userId });
    }
}

/**
 * Get user preferences
 */
export async function getUserPreferences(userId: number): Promise<UserPreference | null> {
    const supabase = getSupabaseClient();

    const { data, error } = await supabase
        .from('user_preferences')
        .select('*')
        .eq('user_id', userId)
        .single();

    if (error) return null;
    return data as UserPreference;
}

/**
 * Update user preferences
 */
export async function updateUserPreferences(userId: number, updates: Partial<UserPreference>): Promise<void> {
    const supabase = getSupabaseClient();

    const { error } = await supabase
        .from('user_preferences')
        .update({ ...updates, updated_at: new Date().toISOString() })
        .eq('user_id', userId);

    if (error) {
        logger.error('Failed to update user preferences', { error, userId });
    }
}

/**
 * Delete all user data (GDPR compliance)
 */
export async function deleteAllUserData(userId: number): Promise<boolean> {
    const supabase = getSupabaseClient();

    try {
        // Delete in order respecting foreign keys
        await supabase.from('interaction_logs').delete().eq('user_id', userId);
        await supabase.from('service_credentials').delete().eq('user_id', userId);
        await supabase.from('user_preferences').delete().eq('user_id', userId);
        await supabase.from('reminders').delete().eq('user_id', userId);
        await supabase.from('special_dates').delete().eq('user_id', userId);
        await supabase.from('tasks').delete().eq('user_id', userId);
        await supabase.from('events').delete().eq('user_id', userId);
        await supabase.from('messages').delete().eq('user_id', userId);
        await supabase.from('chats').delete().eq('owner_id', userId);
        await supabase.from('users').delete().eq('id', userId);

        logger.info('All user data deleted', { userId });
        return true;
    } catch (error) {
        logger.error('Failed to delete user data', { error, userId });
        return false;
    }
}

/**
 * Export all user data (GDPR compliance)
 */
export async function exportUserData(userId: number): Promise<Record<string, any>> {
    const supabase = getSupabaseClient();

    const [
        { data: user },
        { data: prefs },
        { data: chats },
        { data: events },
        { data: tasks },
        { data: reminders },
        { data: specialDates },
        { data: credentials },
    ] = await Promise.all([
        supabase.from('users').select('*').eq('id', userId).single(),
        supabase.from('user_preferences').select('*').eq('user_id', userId).single(),
        supabase.from('chats').select('*').eq('owner_id', userId),
        supabase.from('events').select('*').eq('user_id', userId),
        supabase.from('tasks').select('*').eq('user_id', userId),
        supabase.from('reminders').select('*').eq('user_id', userId),
        supabase.from('special_dates').select('*').eq('user_id', userId),
        supabase.from('service_credentials').select('id, service_name, service_type, status, created_at').eq('user_id', userId),
    ]);

    return {
        exported_at: new Date().toISOString(),
        user,
        preferences: prefs,
        chats: chats || [],
        events: events || [],
        tasks: tasks || [],
        reminders: reminders || [],
        special_dates: specialDates || [],
        connected_services: credentials || [],
    };
}
