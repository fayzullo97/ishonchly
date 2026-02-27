import cron from 'node-cron';
import { processPendingReminders, getReminderKeyboard } from '../services/reminder';
import { Telegraf } from 'telegraf';
import { BotContext } from '../bot/middleware/auth';
import logger from '../utils/logger';

/**
 * Start the reminder processing cron job
 * Runs every minute to check for pending reminders
 */
export function startReminderCron(bot: Telegraf<BotContext>) {
    cron.schedule('* * * * *', async () => {
        try {
            const notifications = await processPendingReminders();

            if (notifications.length === 0) return;

            logger.info(`Processing ${notifications.length} reminders`);

            for (const { userId, message, reminderId } of notifications) {
                try {
                    await bot.telegram.sendMessage(userId, message, {
                        parse_mode: 'Markdown',
                        reply_markup: getReminderKeyboard(reminderId),
                    });
                    logger.info('Reminder sent', { userId, reminderId });
                } catch (error) {
                    logger.error('Failed to send reminder', { error, userId, reminderId });
                }
            }
        } catch (error) {
            logger.error('Reminder cron error', { error });
        }
    });

    logger.info('Reminder cron job started (every minute)');
}
