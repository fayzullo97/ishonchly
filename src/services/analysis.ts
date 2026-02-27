import { analyzeMessage } from './ai';
import { storeMessage, getRecentMessages, markMessageAnalyzed } from '../database/messages';
import { createTask } from '../database/tasks';
import { createEvent } from '../database/events';
import { createReminder } from '../database/reminders';
import { createSpecialDate } from '../database/specialDates';
import { getUser } from '../database/users';
import { AnalysisResult, Message } from '../types';
import logger from '../utils/logger';
import { formatTaskCreated, formatEventCreated, formatReminderCreated, formatSpecialDateAdded } from '../utils/formatting';

/**
 * Full message analysis pipeline:
 * 1. Store message
 * 2. Get conversation context
 * 3. Analyze with AI
 * 4. Create extracted entities
 * 5. Return feedback messages
 */
export async function processAndAnalyzeMessage(
    msg: {
        message_id: number;
        chat_id: number;
        user_id: number;
        text: string;
    }
): Promise<{ responses: string[]; analysis: AnalysisResult }> {
    const responses: string[] = [];

    try {
        // 1. Store the message
        const stored = await storeMessage({
            message_id: msg.message_id,
            chat_id: msg.chat_id,
            user_id: msg.user_id,
            message_type: 'text',
            content: msg.text,
            raw_data: {},
        });

        // 2. Get conversation context
        const recentMessages = await getRecentMessages(msg.chat_id, 15);
        const contextTexts = recentMessages
            .filter((m) => m.content)
            .map((m) => m.content as string);

        // 3. Get user timezone
        const user = await getUser(msg.user_id);
        const timezone = user?.timezone || 'UTC';

        // 4. Analyze with AI
        const analysis = await analyzeMessage(msg.text, contextTexts, timezone);

        // 5. Create extracted entities and build responses
        for (const task of analysis.tasks) {
            const created = await createTask({
                user_id: msg.user_id,
                title: task.title,
                description: task.description,
                due_date: task.due_date,
                priority: task.priority,
                source_message_id: msg.message_id,
                source_chat_id: msg.chat_id,
                assigned_to: task.assigned_to,
                tags: task.tags,
            });
            if (created) {
                responses.push(formatTaskCreated(
                    { title: created.title, due_date: created.due_date || undefined, priority: created.priority },
                    timezone
                ));
            }
        }

        for (const event of analysis.events) {
            const created = await createEvent({
                user_id: msg.user_id,
                title: event.title,
                description: event.description,
                start_time: event.start_time,
                end_time: event.end_time,
                location: event.location,
                attendees: event.attendees,
                source_message_id: msg.message_id,
                source_chat_id: msg.chat_id,
            });
            if (created) {
                responses.push(formatEventCreated(
                    {
                        title: created.title,
                        start_time: created.start_time,
                        end_time: created.end_time || undefined,
                        location: created.location || undefined,
                        attendees: created.attendees,
                    },
                    timezone
                ));
            }
        }

        for (const reminder of analysis.reminders) {
            const created = await createReminder({
                user_id: msg.user_id,
                title: reminder.title,
                description: reminder.description,
                remind_at: reminder.remind_at,
                repeat_interval: reminder.repeat_interval,
            });
            if (created) {
                responses.push(formatReminderCreated(created.title, created.remind_at, timezone));
            }
        }

        for (const sd of analysis.specialDates) {
            const created = await createSpecialDate({
                user_id: msg.user_id,
                title: sd.title,
                date: sd.date,
                type: sd.type,
                person: sd.person,
            });
            if (created) {
                responses.push(formatSpecialDateAdded(created.title, created.date, created.type));
            }
        }

        // Add integration suggestions
        for (const suggestion of analysis.integrationSuggestions) {
            responses.push(
                `💡 *Suggestion:* ${suggestion.reason}\n` +
                `I can ${suggestion.action} if you connect *${suggestion.service}*.\n` +
                `Use /connect to set it up.`
            );
        }

        // Add AI direct response if any
        if (analysis.response) {
            responses.push(analysis.response);
        }

        // Mark message as analyzed
        if (stored) {
            await markMessageAnalyzed(stored.id);
        }

        return { responses, analysis };
    } catch (error) {
        logger.error('Message analysis pipeline failed', { error, msg });
        return { responses: [], analysis: { tasks: [], events: [], reminders: [], specialDates: [], integrationSuggestions: [], response: null } };
    }
}
