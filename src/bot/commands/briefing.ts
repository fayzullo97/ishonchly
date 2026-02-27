import { BotContext } from '../middleware/auth';
import { generateBriefingMessage } from '../../services/briefing';
import { getBriefingKeyboard } from '../../services/reminder';
import logger from '../../utils/logger';

/**
 * /briefing command — Get daily briefing now (manual trigger)
 */
export async function handleBriefing(ctx: BotContext) {
    try {
        const userId = ctx.from!.id;
        const message = await generateBriefingMessage(userId);

        await ctx.reply(message, {
            parse_mode: 'Markdown',
            reply_markup: getBriefingKeyboard(),
        });
    } catch (error) {
        logger.error('Briefing command error', { error });
        await ctx.reply('❌ Failed to generate briefing. Try again.');
    }
}
