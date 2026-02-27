import { BotContext } from '../middleware/auth';
import { processAndAnalyzeMessage } from '../../services/analysis';
import { generateResponse } from '../../services/ai';
import { getActiveTasks } from '../../database/tasks';
import { getUpcomingEvents } from '../../database/events';
import { getActiveReminders } from '../../database/reminders';
import { isChatEnabled } from '../../database/chats';
import logger from '../../utils/logger';

/**
 * Handle all incoming text messages (non-command)
 */
export async function handleTextMessage(ctx: BotContext) {
    try {
        const msg = ctx.message;
        if (!msg || !('text' in msg) || !msg.text) return;

        const userId = ctx.from!.id;
        const chatId = ctx.chat!.id;
        const text = msg.text;

        // Skip if bot is not enabled in this chat
        const enabled = await isChatEnabled(chatId);
        if (!enabled) return;

        // Check if this is a private chat (direct message to bot)
        const isPrivateChat = ctx.chat!.type === 'private';

        // Analyze the message for tasks, events, etc.
        const { responses, analysis } = await processAndAnalyzeMessage({
            message_id: msg.message_id,
            chat_id: chatId,
            user_id: userId,
            text,
        });

        // In group chats, only respond if actionable items were found
        if (!isPrivateChat) {
            if (responses.length > 0) {
                for (const response of responses) {
                    await ctx.reply(response, { parse_mode: 'Markdown' });
                }
            }
            return;
        }

        // In private chats, always respond
        if (responses.length > 0) {
            for (const response of responses) {
                await ctx.reply(response, { parse_mode: 'Markdown' });
            }
        } else {
            // No actionable items found - generate a conversational response
            const [tasks, events, reminders] = await Promise.all([
                getActiveTasks(userId),
                getUpcomingEvents(userId, 5),
                getActiveReminders(userId),
            ]);

            const aiResponse = await generateResponse(text, {
                tasks: tasks.map((t) => ({ title: t.title, due: t.due_date, priority: t.priority })),
                events: events.map((e) => ({ title: e.title, time: e.start_time })),
                reminders: reminders.map((r) => ({ title: r.title, time: r.remind_at })),
                userName: ctx.from?.first_name,
            });

            await ctx.reply(aiResponse, { parse_mode: 'Markdown' });
        }
    } catch (error) {
        logger.error('Message handler error', { error });
        // Don't send error messages in group chats to avoid spam
        if (ctx.chat?.type === 'private') {
            await ctx.reply('⚠️ I had trouble processing that. Please try again.');
        }
    }
}
