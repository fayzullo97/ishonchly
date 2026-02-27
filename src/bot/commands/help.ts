import { BotContext } from '../middleware/auth';
import { formatHelpMessage } from '../../utils/formatting';

/**
 * /help command — Show all available commands
 */
export async function handleHelp(ctx: BotContext) {
    await ctx.reply(formatHelpMessage(), { parse_mode: 'Markdown' });
}
