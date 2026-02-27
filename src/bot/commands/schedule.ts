import { BotContext } from '../middleware/auth';
import { getUpcomingEvents } from '../../database/events';
import { getRelativeTime, formatTime, formatDate } from '../../utils/timezone';
import logger from '../../utils/logger';

/**
 * /schedule command — Show today's and upcoming schedule
 */
export async function handleSchedule(ctx: BotContext) {
    try {
        const userId = ctx.from!.id;
        const events = await getUpcomingEvents(userId, 10);
        const timezone = ctx.dbUser?.timezone || 'UTC';

        if (events.length === 0) {
            await ctx.reply('📅 *No upcoming events!*\n\n✨ Your calendar is clear.\n\nI can automatically detect meetings from your conversations, or you can create events manually.', { parse_mode: 'Markdown' });
            return;
        }

        const eventLines = events.map((e) => {
            const time = formatTime(e.start_time, timezone);
            const date = formatDate(e.start_time, timezone);
            const meetingLink = e.meeting_link ? ` [🔗 Join](${e.meeting_link})` : '';
            const location = e.location ? `\n   📍 ${e.location}` : '';
            const attendees = e.attendees.length > 0 ? `\n   👥 ${e.attendees.join(', ')}` : '';
            const status = e.status === 'tentative' ? ' _(tentative)_' : '';

            return `📌 *${e.title}*${status}\n   🕐 ${date} at ${time}${meetingLink}${location}${attendees}`;
        });

        await ctx.reply(`📅 *Upcoming Schedule*\n\n${eventLines.join('\n\n')}`, { parse_mode: 'Markdown' });
    } catch (error) {
        logger.error('Schedule command error', { error });
        await ctx.reply('❌ Failed to load schedule. Try again.');
    }
}
