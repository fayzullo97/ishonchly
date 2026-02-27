import { BotContext } from '../middleware/auth';
import { formatWelcomeMessage } from '../../utils/formatting';
import logger from '../../utils/logger';

/**
 * /start command — Welcome and onboarding
 */
export async function handleStart(ctx: BotContext) {
    try {
        const firstName = ctx.from?.first_name || 'there';
        const welcome = formatWelcomeMessage(firstName);

        await ctx.reply(welcome, {
            parse_mode: 'Markdown',
            reply_markup: {
                inline_keyboard: [
                    [
                        { text: '⚙️ Set up preferences', callback_data: 'setup_preferences' },
                        { text: '⏭ Skip for now', callback_data: 'setup_skip' },
                    ],
                ],
            },
        });

        logger.info('User started bot', { userId: ctx.from?.id, username: ctx.from?.username });
    } catch (error) {
        logger.error('Start command error', { error });
        await ctx.reply('Welcome! Something went wrong during setup. Try /help to see what I can do.');
    }
}
