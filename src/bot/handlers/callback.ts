import { BotContext } from '../middleware/auth';
import { handleSnooze, handleDismiss, handleComplete } from '../../services/reminder';
import { updateUser } from '../../database/users';
import { deleteAllUserData } from '../../database/users';
import { revokeService } from '../../database/credentials';
import { generateBriefingMessage } from '../../services/briefing';
import { getActiveTasks, completeTask } from '../../database/tasks';
import logger from '../../utils/logger';

/**
 * Handle all inline keyboard callback queries
 */
export async function handleCallback(ctx: BotContext) {
    try {
        const callbackData = (ctx.callbackQuery as any)?.data;
        if (!callbackData) return;

        const userId = ctx.from!.id;

        // Reminder actions
        if (callbackData.startsWith('reminder_done:')) {
            const reminderId = callbackData.replace('reminder_done:', '');
            await handleComplete(reminderId);
            await ctx.answerCbQuery('✅ Marked as done!');
            await ctx.editMessageText('✅ Reminder completed!');
            return;
        }

        if (callbackData.startsWith('reminder_snooze:')) {
            const parts = callbackData.split(':');
            const reminderId = parts[1];
            const minutes = parseInt(parts[2], 10);
            await handleSnooze(reminderId, minutes);
            await ctx.answerCbQuery(`😴 Snoozed for ${minutes} minutes`);
            await ctx.editMessageText(`😴 Reminder snoozed for ${minutes} minutes. I'll remind you again later.`);
            return;
        }

        if (callbackData.startsWith('reminder_dismiss:')) {
            const reminderId = callbackData.replace('reminder_dismiss:', '');
            await handleDismiss(reminderId);
            await ctx.answerCbQuery('🔕 Dismissed');
            await ctx.editMessageText('🔕 Reminder dismissed.');
            return;
        }

        // Briefing actions
        if (callbackData === 'briefing_full') {
            const message = await generateBriefingMessage(userId);
            await ctx.answerCbQuery();
            await ctx.reply(message, { parse_mode: 'Markdown' });
            return;
        }

        if (callbackData === 'briefing_mark_done') {
            const tasks = await getActiveTasks(userId);
            if (tasks.length === 0) {
                await ctx.answerCbQuery('No active tasks!');
                return;
            }

            const buttons = tasks.slice(0, 10).map((t) => [
                { text: `☐ ${t.title}`, callback_data: `complete_task:${t.id}` },
            ]);
            buttons.push([{ text: '↩️ Cancel', callback_data: 'cancel_action' }]);

            await ctx.answerCbQuery();
            await ctx.reply('Select tasks to mark as done:', {
                reply_markup: { inline_keyboard: buttons },
            });
            return;
        }

        if (callbackData.startsWith('complete_task:')) {
            const taskId = callbackData.replace('complete_task:', '');
            const success = await completeTask(taskId, userId);
            if (success) {
                await ctx.answerCbQuery('✅ Task completed!');
                await ctx.editMessageText('✅ Task marked as done!');
            } else {
                await ctx.answerCbQuery('❌ Failed');
            }
            return;
        }

        // Settings actions
        if (callbackData === 'settings_timezone') {
            await ctx.answerCbQuery();
            await ctx.reply(
                '🌍 *Set your timezone*\n\n' +
                'Reply with your IANA timezone. Examples:\n' +
                '• `America/New_York`\n' +
                '• `Europe/London`\n' +
                '• `Asia/Tokyo`\n' +
                '• `Asia/Tashkent`\n\n' +
                'Find yours at: [timeanddate.com](https://www.timeanddate.com/time/map/)',
                { parse_mode: 'Markdown' }
            );
            return;
        }

        if (callbackData === 'settings_briefing_time') {
            await ctx.answerCbQuery();
            await ctx.reply(
                '⏰ *Set briefing time*\n\n' +
                'Reply with your preferred time in 24h format (HH:MM).\n' +
                'Examples: `07:00`, `08:30`, `06:00`',
                { parse_mode: 'Markdown' }
            );
            return;
        }

        if (callbackData === 'settings_toggle_weekend') {
            const user = ctx.dbUser;
            if (user) {
                const newVal = !user.weekend_briefings;
                await updateUser(userId, { weekend_briefings: newVal });
                await ctx.answerCbQuery(newVal ? 'Weekend briefings enabled!' : 'Weekend briefings disabled!');
                await ctx.editMessageText(
                    `✅ Weekend briefings ${newVal ? 'enabled' : 'disabled'}.`,
                    { parse_mode: 'Markdown' }
                );
            }
            return;
        }

        // Setup flow
        if (callbackData === 'setup_preferences') {
            await ctx.answerCbQuery();
            await ctx.reply(
                '⚙️ Let\'s set up your preferences!\n\n' +
                '🌍 First, what\'s your timezone?\n\n' +
                'Reply with your IANA timezone (e.g., `Asia/Tashkent`, `America/New_York`)',
                { parse_mode: 'Markdown' }
            );
            return;
        }

        if (callbackData === 'setup_skip') {
            await ctx.answerCbQuery();
            await ctx.reply(
                '👍 No problem! You can set up preferences later with /settings.\n\n' +
                'Try these to get started:\n' +
                '1️⃣ Say: "Remind me to call mom tomorrow at 3pm"\n' +
                '2️⃣ Use /tasks to see your task list\n' +
                '3️⃣ Use /connect to link services'
            );
            return;
        }

        // Data deletion confirmation
        if (callbackData === 'confirm_delete_data') {
            await ctx.answerCbQuery();
            await ctx.reply('🗑 Deleting all your data...');
            const success = await deleteAllUserData(userId);
            if (success) {
                await ctx.reply('✅ All your data has been permanently deleted.\n\nYou can start fresh with /start anytime.');
            } else {
                await ctx.reply('❌ Failed to delete data. Please contact support.');
            }
            return;
        }

        if (callbackData === 'cancel_delete_data' || callbackData === 'cancel_action') {
            await ctx.answerCbQuery('Cancelled');
            await ctx.editMessageText('❌ Action cancelled.');
            return;
        }

        // Disconnect service
        if (callbackData.startsWith('disconnect:')) {
            const serviceName = callbackData.replace('disconnect:', '');
            const success = await revokeService(userId, serviceName);
            if (success) {
                await ctx.answerCbQuery('Disconnected!');
                await ctx.editMessageText(`✅ ${serviceName} has been disconnected.`);
            } else {
                await ctx.answerCbQuery('Failed to disconnect');
            }
            return;
        }

        // Default
        await ctx.answerCbQuery();
    } catch (error) {
        logger.error('Callback handler error', { error, data: (ctx.callbackQuery as any)?.data });
        try {
            await ctx.answerCbQuery('Something went wrong');
        } catch (e) {
            // ignore
        }
    }
}
