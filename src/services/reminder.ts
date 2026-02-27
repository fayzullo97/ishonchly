import { getPendingReminders, markReminderSent, snoozeReminder, dismissReminder, completeReminder } from '../database/reminders';
import { Reminder } from '../types';
import { formatReminderNotification } from '../utils/formatting';
import logger from '../utils/logger';

/**
 * Process all pending reminders
 * Called by the cron job every minute
 * Returns array of { userId, message } to send
 */
export async function processPendingReminders(): Promise<Array<{ userId: number; message: string; reminderId: string }>> {
    const pending = await getPendingReminders();
    const notifications: Array<{ userId: number; message: string; reminderId: string }> = [];

    for (const reminder of pending) {
        try {
            const message = formatReminderNotification(reminder, 'UTC');
            notifications.push({
                userId: reminder.user_id,
                message,
                reminderId: reminder.id,
            });

            // Mark as sent
            await markReminderSent(reminder.id);

            logger.info('Reminder notification prepared', { reminderId: reminder.id, userId: reminder.user_id });
        } catch (error) {
            logger.error('Failed to process reminder', { error, reminderId: reminder.id });
        }
    }

    return notifications;
}

/**
 * Handle snooze action from inline keyboard
 */
export async function handleSnooze(reminderId: string, durationMinutes: number): Promise<boolean> {
    const snoozeUntil = new Date(Date.now() + durationMinutes * 60 * 1000).toISOString();
    return snoozeReminder(reminderId, snoozeUntil);
}

/**
 * Handle dismiss action from inline keyboard
 */
export async function handleDismiss(reminderId: string): Promise<boolean> {
    return dismissReminder(reminderId);
}

/**
 * Handle complete action from inline keyboard
 */
export async function handleComplete(reminderId: string): Promise<boolean> {
    return completeReminder(reminderId);
}

/**
 * Build inline keyboard for reminder actions
 */
export function getReminderKeyboard(reminderId: string) {
    return {
        inline_keyboard: [
            [
                { text: '✅ Done', callback_data: `reminder_done:${reminderId}` },
                { text: '😴 Snooze 10m', callback_data: `reminder_snooze:${reminderId}:10` },
                { text: '⏰ Snooze 1h', callback_data: `reminder_snooze:${reminderId}:60` },
            ],
            [
                { text: '📅 Snooze 3h', callback_data: `reminder_snooze:${reminderId}:180` },
                { text: '🔕 Dismiss', callback_data: `reminder_dismiss:${reminderId}` },
            ],
        ],
    };
}

/**
 * Build inline keyboard for briefing actions
 */
export function getBriefingKeyboard() {
    return {
        inline_keyboard: [
            [
                { text: '📋 View full schedule', callback_data: 'briefing_full' },
                { text: '✅ Mark tasks done', callback_data: 'briefing_mark_done' },
            ],
            [
                { text: '😴 Snooze all', callback_data: 'briefing_snooze_all' },
            ],
        ],
    };
}
