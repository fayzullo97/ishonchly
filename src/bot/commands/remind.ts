import { BotContext } from '../middleware/auth';
import { createReminder, getActiveReminders } from '../../database/reminders';
import { formatReminderCreated } from '../../utils/formatting';
import { getRelativeTime } from '../../utils/timezone';
import { analyzeMessage } from '../../services/ai';
import logger from '../../utils/logger';

/**
 * /remind <what> <when> — Create a reminder
 */
export async function handleRemind(ctx: BotContext) {
    try {
        const userId = ctx.from!.id;
        const text = (ctx.message as any)?.text || '';
        const reminderText = text.replace(/^\/remind\s*/i, '').trim();

        if (!reminderText) {
            await ctx.reply('⏰ Please describe your reminder.\n\nExample: `/remind Call mom tomorrow at 3pm`', { parse_mode: 'Markdown' });
            return;
        }

        const timezone = ctx.dbUser?.timezone || 'UTC';

        // Use AI to parse the reminder text into structured data
        const analysis = await analyzeMessage(
            `Create a reminder: ${reminderText}`,
            [],
            timezone
        );

        if (analysis.reminders.length > 0) {
            const r = analysis.reminders[0];
            const created = await createReminder({
                user_id: userId,
                title: r.title,
                description: r.description,
                remind_at: r.remind_at,
                repeat_interval: r.repeat_interval,
            });

            if (created) {
                await ctx.reply(
                    formatReminderCreated(created.title, created.remind_at, timezone),
                    { parse_mode: 'Markdown' }
                );
                return;
            }
        }

        // Fallback: create with the raw text
        const created = await createReminder({
            user_id: userId,
            title: reminderText,
            remind_at: new Date(Date.now() + 60 * 60 * 1000).toISOString(), // Default: 1 hour
        });

        if (created) {
            await ctx.reply(
                formatReminderCreated(created.title, created.remind_at, timezone) +
                '\n\n⚠️ _I couldn\'t parse a specific time, so I set it for 1 hour from now. Reply with a time to adjust._',
                { parse_mode: 'Markdown' }
            );
        } else {
            await ctx.reply('❌ Failed to create reminder. Try again.');
        }
    } catch (error) {
        logger.error('Remind command error', { error });
        await ctx.reply('❌ Failed to create reminder. Try again.');
    }
}
