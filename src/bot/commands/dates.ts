import { BotContext } from '../middleware/auth';
import { createSpecialDate, getSpecialDates } from '../../database/specialDates';
import { formatSpecialDateAdded } from '../../utils/formatting';
import logger from '../../utils/logger';

/**
 * /adddate <occasion> <date> — Add a special date
 */
export async function handleAddDate(ctx: BotContext) {
    try {
        const userId = ctx.from!.id;
        const text = (ctx.message as any)?.text || '';
        const input = text.replace(/^\/adddate\s*/i, '').trim();

        if (!input) {
            await ctx.reply(
                '📌 *Add a Special Date*\n\n' +
                'Format: `/adddate <occasion> <date>`\n\n' +
                'Examples:\n' +
                '• `/adddate Mom\'s birthday 03-15`\n' +
                '• `/adddate Wedding anniversary 06-22`\n' +
                '• `/adddate New Year 01-01`',
                { parse_mode: 'Markdown' }
            );
            return;
        }

        // Simple parsing: last part is date (MM-DD or YYYY-MM-DD), rest is title
        const parts = input.split(/\s+/);
        const dateStr = parts[parts.length - 1];
        const title = parts.slice(0, -1).join(' ');

        // Validate date format
        let formattedDate: string;
        if (/^\d{2}-\d{2}$/.test(dateStr)) {
            formattedDate = `2000-${dateStr}`; // Use year 2000 as placeholder for recurring dates
        } else if (/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) {
            formattedDate = dateStr;
        } else {
            await ctx.reply('❌ Invalid date format. Use MM-DD (e.g., 03-15) or YYYY-MM-DD (e.g., 2026-03-15).');
            return;
        }

        if (!title) {
            await ctx.reply('❌ Please provide an occasion name. Example: `/adddate Mom\'s birthday 03-15`', { parse_mode: 'Markdown' });
            return;
        }

        // Detect type from title
        const lowerTitle = title.toLowerCase();
        let type: string = 'other';
        if (lowerTitle.includes('birthday') || lowerTitle.includes('bday')) type = 'birthday';
        else if (lowerTitle.includes('anniversary') || lowerTitle.includes('wedding')) type = 'anniversary';
        else if (lowerTitle.includes('holiday') || lowerTitle.includes('new year') || lowerTitle.includes('christmas')) type = 'holiday';

        const created = await createSpecialDate({
            user_id: userId,
            title,
            date: formattedDate,
            type,
        });

        if (created) {
            await ctx.reply(formatSpecialDateAdded(created.title, created.date, created.type), { parse_mode: 'Markdown' });
        } else {
            await ctx.reply('❌ Failed to add special date. Try again.');
        }
    } catch (error) {
        logger.error('AddDate command error', { error });
        await ctx.reply('❌ Failed to add special date. Try again.');
    }
}

/**
 * /dates command — List all special dates
 */
export async function handleDates(ctx: BotContext) {
    try {
        const userId = ctx.from!.id;
        const dates = await getSpecialDates(userId);

        if (dates.length === 0) {
            await ctx.reply(
                '📅 *No special dates saved!*\n\n' +
                'Add birthdays, anniversaries, and holidays:\n' +
                '`/adddate Mom\'s birthday 03-15`',
                { parse_mode: 'Markdown' }
            );
            return;
        }

        const dateLines = dates.map((sd) => {
            const emoji = sd.type === 'birthday' ? '🎂' : sd.type === 'anniversary' ? '💕' : sd.type === 'holiday' ? '🎉' : '📌';
            const person = sd.person ? ` (${sd.person})` : '';
            const date = sd.date.slice(5); // Show MM-DD part
            return `${emoji} *${sd.title}*${person} — ${date}`;
        });

        await ctx.reply(`📅 *Special Dates (${dates.length})*\n\n${dateLines.join('\n')}`, { parse_mode: 'Markdown' });
    } catch (error) {
        logger.error('Dates command error', { error });
        await ctx.reply('❌ Failed to load special dates. Try again.');
    }
}
