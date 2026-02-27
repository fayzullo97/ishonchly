import cron from 'node-cron';
import { getUsersNeedingBriefing, generateBriefingMessage } from '../services/briefing';
import { getBriefingKeyboard } from '../services/reminder';
import { Telegraf } from 'telegraf';
import { BotContext } from '../bot/middleware/auth';
import logger from '../utils/logger';

/**
 * Start the daily briefing cron job
 * Runs every minute and checks which users need their briefing
 */
export function startBriefingCron(bot: Telegraf<BotContext>) {
    cron.schedule('* * * * *', async () => {
        try {
            const userIds = await getUsersNeedingBriefing();

            if (userIds.length === 0) return;

            logger.info(`Sending briefings to ${userIds.length} users`);

            for (const userId of userIds) {
                try {
                    const message = await generateBriefingMessage(userId);
                    await bot.telegram.sendMessage(userId, message, {
                        parse_mode: 'Markdown',
                        reply_markup: getBriefingKeyboard(),
                    });
                    logger.info('Briefing sent', { userId });
                } catch (error) {
                    logger.error('Failed to send briefing to user', { error, userId });
                }
            }
        } catch (error) {
            logger.error('Briefing cron error', { error });
        }
    });

    logger.info('Briefing cron job started (every minute)');
}
