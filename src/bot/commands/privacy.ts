import { BotContext } from '../middleware/auth';
import { disableChat } from '../../database/chats';
import { exportUserData, deleteAllUserData } from '../../database/users';
import logger from '../../utils/logger';

/**
 * /revoke command — Remove bot from current chat
 */
export async function handleRevoke(ctx: BotContext) {
    try {
        const chatId = ctx.chat!.id;
        await disableChat(chatId);
        await ctx.reply('✅ Bot disabled in this chat. I will no longer monitor messages here.\n\nYou can re-enable me by adding me back or using /start.');
        logger.info('Bot revoked from chat', { chatId, userId: ctx.from?.id });
    } catch (error) {
        logger.error('Revoke command error', { error });
        await ctx.reply('❌ Failed to revoke access. Try again.');
    }
}

/**
 * /export command — Export all user data
 */
export async function handleExport(ctx: BotContext) {
    try {
        const userId = ctx.from!.id;
        await ctx.reply('📤 Preparing your data export...');

        const data = await exportUserData(userId);
        const jsonStr = JSON.stringify(data, null, 2);

        // Send as a document
        await ctx.replyWithDocument({
            source: Buffer.from(jsonStr, 'utf-8'),
            filename: `ai-assistant-export-${userId}-${new Date().toISOString().slice(0, 10)}.json`,
        });

        await ctx.reply('✅ *Data export complete!*\n\nThe file above contains all your data in JSON format.', { parse_mode: 'Markdown' });
        logger.info('User data exported', { userId });
    } catch (error) {
        logger.error('Export command error', { error });
        await ctx.reply('❌ Failed to export data. Try again.');
    }
}

/**
 * /deletedata command — Delete all user data permanently
 */
export async function handleDeleteData(ctx: BotContext) {
    try {
        await ctx.reply(
            '⚠️ *WARNING: This will permanently delete ALL your data.*\n\n' +
            'This includes:\n' +
            '• All tasks, events, and reminders\n' +
            '• All special dates\n' +
            '• All connected service credentials\n' +
            '• All message history\n' +
            '• Your preferences and settings\n\n' +
            '*This action cannot be undone.*',
            {
                parse_mode: 'Markdown',
                reply_markup: {
                    inline_keyboard: [
                        [
                            { text: '🗑 Yes, delete everything', callback_data: 'confirm_delete_data' },
                            { text: '❌ Cancel', callback_data: 'cancel_delete_data' },
                        ],
                    ],
                },
            }
        );
    } catch (error) {
        logger.error('DeleteData command error', { error });
        await ctx.reply('❌ Something went wrong. Try again.');
    }
}

/**
 * /privacy command — Show privacy policy
 */
export async function handlePrivacy(ctx: BotContext) {
    await ctx.reply(
        '🔒 *Privacy Policy*\n\n' +
        '*What I collect:*\n' +
        '• Messages in authorized chats (for task extraction)\n' +
        '• Your timezone and preferences\n' +
        '• Service credentials (encrypted)\n\n' +
        '*What I don\'t do:*\n' +
        '• I never share your data with third parties\n' +
        '• I never read messages from chats where I\'m not added\n' +
        '• I never store credentials in plain text\n\n' +
        '*Your rights:*\n' +
        '• /export — Download all your data\n' +
        '• /deletedata — Delete everything permanently\n' +
        '• /revoke — Remove me from a chat\n\n' +
        '📜 Full privacy policy: [View online](https://your-dashboard.vercel.app/privacy)',
        { parse_mode: 'Markdown' }
    );
}
