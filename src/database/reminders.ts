import { getSupabaseClient } from './client';
import { Reminder } from '../types';
import logger from '../utils/logger';

/**
 * Create a new reminder
 */
export async function createReminder(reminder: {
    user_id: number;
    title: string;
    description?: string;
    remind_at: string;
    repeat_interval?: string;
    related_event_id?: string;
    related_task_id?: string;
}): Promise<Reminder | null> {
    const supabase = getSupabaseClient();

    const { data, error } = await supabase
        .from('reminders')
        .insert({
            user_id: reminder.user_id,
            title: reminder.title,
            description: reminder.description || null,
            remind_at: reminder.remind_at,
            repeat_interval: reminder.repeat_interval || null,
            related_event_id: reminder.related_event_id || null,
            related_task_id: reminder.related_task_id || null,
            status: 'active',
            sent: false,
        })
        .select()
        .single();

    if (error) {
        logger.error('Failed to create reminder', { error, reminder });
        return null;
    }

    logger.info('Reminder created', { reminderId: data.id, title: reminder.title });
    return data as Reminder;
}

/**
 * Get pending reminders that need to be sent
 */
export async function getPendingReminders(): Promise<Reminder[]> {
    const supabase = getSupabaseClient();

    const { data, error } = await supabase
        .from('reminders')
        .select('*')
        .eq('status', 'active')
        .eq('sent', false)
        .lte('remind_at', new Date().toISOString())
        .order('remind_at', { ascending: true });

    if (error) {
        logger.error('Failed to get pending reminders', { error });
        return [];
    }

    return (data || []) as Reminder[];
}

/**
 * Get today's reminders for a user
 */
export async function getTodayReminders(userId: number, todayStart: string, todayEnd: string): Promise<Reminder[]> {
    const supabase = getSupabaseClient();

    const { data, error } = await supabase
        .from('reminders')
        .select('*')
        .eq('user_id', userId)
        .eq('status', 'active')
        .gte('remind_at', todayStart)
        .lte('remind_at', todayEnd)
        .order('remind_at', { ascending: true });

    if (error) {
        logger.error('Failed to get today reminders', { error, userId });
        return [];
    }

    return (data || []) as Reminder[];
}

/**
 * Mark reminder as sent
 */
export async function markReminderSent(reminderId: string): Promise<void> {
    const supabase = getSupabaseClient();

    const { error } = await supabase
        .from('reminders')
        .update({ sent: true })
        .eq('id', reminderId);

    if (error) {
        logger.error('Failed to mark reminder as sent', { error, reminderId });
    }
}

/**
 * Snooze a reminder
 */
export async function snoozeReminder(reminderId: string, snoozeUntil: string): Promise<boolean> {
    const supabase = getSupabaseClient();

    const { error } = await supabase
        .from('reminders')
        .update({
            status: 'snoozed',
            snoozed_until: snoozeUntil,
            remind_at: snoozeUntil,
            sent: false,
        })
        .eq('id', reminderId);

    if (error) {
        logger.error('Failed to snooze reminder', { error, reminderId });
        return false;
    }

    // Reactivate after snooze time
    await supabase
        .from('reminders')
        .update({ status: 'active' })
        .eq('id', reminderId);

    return true;
}

/**
 * Dismiss a reminder
 */
export async function dismissReminder(reminderId: string): Promise<boolean> {
    const supabase = getSupabaseClient();

    const { error } = await supabase
        .from('reminders')
        .update({ status: 'dismissed' })
        .eq('id', reminderId);

    if (error) {
        logger.error('Failed to dismiss reminder', { error, reminderId });
        return false;
    }

    return true;
}

/**
 * Complete a reminder
 */
export async function completeReminder(reminderId: string): Promise<boolean> {
    const supabase = getSupabaseClient();

    const { error } = await supabase
        .from('reminders')
        .update({ status: 'completed' })
        .eq('id', reminderId);

    if (error) {
        logger.error('Failed to complete reminder', { error, reminderId });
        return false;
    }

    return true;
}

/**
 * Get active reminders for a user
 */
export async function getActiveReminders(userId: number): Promise<Reminder[]> {
    const supabase = getSupabaseClient();

    const { data, error } = await supabase
        .from('reminders')
        .select('*')
        .eq('user_id', userId)
        .eq('status', 'active')
        .order('remind_at', { ascending: true });

    if (error) {
        logger.error('Failed to get active reminders', { error, userId });
        return [];
    }

    return (data || []) as Reminder[];
}
