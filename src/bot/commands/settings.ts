import { BotContext } from '../middleware/auth';
import { updateUser } from '../../database/users';
import logger from '../../utils/logger';

/**
 * /settings command — Manage user preferences
 */
export async function handleSettings(ctx: BotContext) {
    try {
        const user = ctx.dbUser;
        if (!user) {
            await ctx.reply('Please /start the bot first.');
            return;
        }

        const settingsMsg = `⚙️ *Your Settings*

🌍 *Timezone:* ${user.timezone}
⏰ *Daily Briefing:* ${user.briefing_time}
📅 *Weekend Briefings:* ${user.weekend_briefings ? 'Enabled' : 'Disabled'}

Tap a button below to change:`;

        await ctx.reply(settingsMsg, {
            parse_mode: 'Markdown',
            reply_markup: {
                inline_keyboard: [
                    [
                        { text: '🌍 Change Timezone', callback_data: 'settings_timezone' },
                        { text: '⏰ Briefing Time', callback_data: 'settings_briefing_time' },
                    ],
                    [
                        { text: user.weekend_briefings ? '📅 Disable Weekend' : '📅 Enable Weekend', callback_data: 'settings_toggle_weekend' },
                    ],
                ],
            },
        });
    } catch (error) {
        logger.error('Settings command error', { error });
        await ctx.reply('❌ Failed to load settings. Try again.');
    }
}

/**
 * Handle timezone update via text reply
 */
export async function handleTimezoneUpdate(ctx: BotContext, timezone: string) {
    try {
        await updateUser(ctx.from!.id, { timezone });
        await ctx.reply(`✅ Timezone updated to *${timezone}*`, { parse_mode: 'Markdown' });
    } catch (error) {
        logger.error('Timezone update error', { error });
        await ctx.reply('❌ Failed to update timezone. Please try a valid IANA timezone like "America/New_York" or "Europe/London".');
    }
}
