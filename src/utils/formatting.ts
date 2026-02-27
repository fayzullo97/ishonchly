import { Event, Task, Reminder, SpecialDate, BriefingData } from '../types';
import { getRelativeTime, formatTime, getTimeUntil } from './timezone';

/**
 * Format the daily morning briefing message
 */
export function formatBriefing(data: BriefingData, timezone: string): string {
    const sections: string[] = [];
    const now = new Date();

    // Header
    const greeting = getGreeting(timezone);
    sections.push(`${greeting}\n\nHere's your day ahead:`);

    // Statistics summary
    const stats: string[] = [];
    if (data.events.length > 0) stats.push(`${data.events.length} meeting${data.events.length !== 1 ? 's' : ''}`);
    if (data.tasks.length > 0) stats.push(`${data.tasks.length} task${data.tasks.length !== 1 ? 's' : ''} due`);
    if (data.overdueTasks.length > 0) stats.push(`${data.overdueTasks.length} overdue`);
    if (stats.length > 0) {
        sections.push(`📊 *Summary:* ${stats.join(', ')}`);
    }

    // Meetings
    if (data.events.length > 0) {
        const eventLines = data.events.map((e) => {
            const time = formatTime(e.start_time, timezone);
            const meetingLink = e.meeting_link ? ` [🔗 Join](${e.meeting_link})` : '';
            const attendees = e.attendees.length > 0 ? ` — with ${e.attendees.join(', ')}` : '';
            return `  • ${time} — ${e.title}${attendees}${meetingLink}`;
        });
        sections.push(`📅 *MEETINGS (${data.events.length})*\n${eventLines.join('\n')}`);
    }

    // Tasks Due Today
    if (data.tasks.length > 0) {
        const taskLines = data.tasks.map((t) => {
            const dueTime = t.due_date ? ` (Due ${formatTime(t.due_date, timezone)})` : '';
            const priority = t.priority === 'urgent' ? ' 🔴' : t.priority === 'high' ? ' 🟠' : '';
            return `  • ${t.title}${dueTime}${priority}`;
        });
        sections.push(`✅ *TASKS DUE TODAY (${data.tasks.length})*\n${taskLines.join('\n')}`);
    }

    // Overdue Tasks
    if (data.overdueTasks.length > 0) {
        const overdueLines = data.overdueTasks.map((t) => {
            return `  • ⚠️ ${t.title} (overdue)`;
        });
        sections.push(`🚨 *OVERDUE (${data.overdueTasks.length})*\n${overdueLines.join('\n')}`);
    }

    // Upcoming Deadlines (next 7 days)
    if (data.upcomingDeadlines.length > 0) {
        const deadlineLines = data.upcomingDeadlines.slice(0, 5).map((t) => {
            const when = t.due_date ? getRelativeTime(t.due_date, timezone) : 'No date';
            return `  • ${t.title} — ${when}`;
        });
        sections.push(`📋 *UPCOMING DEADLINES*\n${deadlineLines.join('\n')}`);
    }

    // Special Dates
    if (data.specialDates.length > 0) {
        const dateLines = data.specialDates.map((sd) => {
            const emoji = sd.type === 'birthday' ? '🎂' : sd.type === 'anniversary' ? '💕' : sd.type === 'holiday' ? '🎉' : '📌';
            const person = sd.person ? ` (${sd.person})` : '';
            return `  • ${emoji} ${sd.title}${person}`;
        });
        sections.push(`🔔 *REMINDERS*\n${dateLines.join('\n')}`);
    }

    // Active Reminders
    if (data.reminders.length > 0) {
        const reminderLines = data.reminders.map((r) => {
            const when = getRelativeTime(r.remind_at, timezone);
            return `  • ${r.title} — ${when}`;
        });
        sections.push(`⏰ *REMINDERS TODAY*\n${reminderLines.join('\n')}`);
    }

    // Empty state
    if (data.events.length === 0 && data.tasks.length === 0 && data.reminders.length === 0 && data.specialDates.length === 0) {
        sections.push('✨ *Your day is clear!* No meetings, tasks, or reminders scheduled.\n\nEnjoy your free day or add something:\n  /addtask — Add a task\n  /remind — Set a reminder');
    }

    return sections.join('\n\n');
}

/**
 * Get appropriate greeting based on time of day
 */
function getGreeting(timezone: string): string {
    const now = new Date();
    const hours = now.getHours(); // Simplified; in prod use timezone

    if (hours < 12) return '☀️ *Good morning!*';
    if (hours < 17) return '🌤 *Good afternoon!*';
    if (hours < 21) return '🌅 *Good evening!*';
    return '🌙 *Good night!*';
}

/**
 * Format a task confirmation message
 */
export function formatTaskCreated(task: { title: string; due_date?: string; priority: string }, timezone: string): string {
    const parts = [`✅ *Task created!*\n\n📝 ${task.title}`];

    if (task.due_date) {
        parts.push(`📅 Due: ${getRelativeTime(task.due_date, timezone)}`);
    }

    if (task.priority !== 'medium') {
        const priorityEmoji = task.priority === 'urgent' ? '🔴' : task.priority === 'high' ? '🟠' : '🟢';
        parts.push(`${priorityEmoji} Priority: ${task.priority}`);
    }

    return parts.join('\n');
}

/**
 * Format an event confirmation message
 */
export function formatEventCreated(event: { title: string; start_time: string; end_time?: string; location?: string; attendees?: string[] }, timezone: string): string {
    const parts = [`📅 *Event created!*\n\n📌 ${event.title}`];

    parts.push(`🕐 ${getRelativeTime(event.start_time, timezone)}`);

    if (event.end_time) {
        parts.push(`⏱ Until ${formatTime(event.end_time, timezone)}`);
    }

    if (event.location) {
        parts.push(`📍 ${event.location}`);
    }

    if (event.attendees && event.attendees.length > 0) {
        parts.push(`👥 With: ${event.attendees.join(', ')}`);
    }

    return parts.join('\n');
}

/**
 * Format a reminder confirmation message
 */
export function formatReminderCreated(title: string, remindAt: string, timezone: string): string {
    return `⏰ *Reminder set!*\n\n📝 ${title}\n🕐 ${getRelativeTime(remindAt, timezone)}`;
}

/**
 * Format a reminder notification
 */
export function formatReminderNotification(reminder: Reminder, timezone: string): string {
    const parts = [`🔔 *Reminder!*\n\n📝 ${reminder.title}`];

    if (reminder.description) {
        parts.push(reminder.description);
    }

    return parts.join('\n');
}

/**
 * Format the help message
 */
export function formatHelpMessage(): string {
    return `🤖 *AI Assistant Bot — Command Reference*

📋 *Task Management*
/tasks — Show all active tasks
/addtask <description> — Add a new task
/done <task\\_id> — Mark task as complete
/schedule — Show today's schedule

⏰ *Reminders & Dates*
/remind <what> <when> — Create a reminder
/adddate <occasion> <date> — Add special date
/dates — List all special dates
/briefing — Get daily briefing now

🔗 *Integrations*
/connect — Browse available integrations
/integrations — Manage connected services

⚙️ *Settings*
/settings — Adjust preferences
/help — Show this message

🔒 *Privacy*
/revoke — Remove bot from current chat
/export — Export all your data
/deletedata — Delete all data permanently
/privacy — View privacy policy

💡 *Tips*
• Add me to group chats — I'll track tasks and schedules from conversations
• Send voice messages — I understand speech commands
• Just chat naturally — I'll pick up on tasks and meetings`;
}

/**
 * Format the welcome message for new users
 */
export function formatWelcomeMessage(firstName: string): string {
    return `👋 *Welcome, ${firstName}!* I'm your AI productivity assistant.

I can help you:
✅ Capture tasks from conversations
📅 Schedule meetings automatically
📧 Manage your email
🔔 Remind you of important dates
🎵 Identify songs
...and much more!

To get started, try these:
1️⃣ Add me to a chat with a friend
2️⃣ Say: "Remind me to call mom tomorrow at 3pm"
3️⃣ Ask: "What's on my schedule today?"
4️⃣ Connect a service: /connect

Type /help for the full command list.`;
}

/**
 * Format special date detail
 */
export function formatSpecialDateAdded(title: string, date: string, type: string): string {
    const emoji = type === 'birthday' ? '🎂' : type === 'anniversary' ? '💕' : type === 'holiday' ? '🎉' : '📌';
    return `${emoji} *Special date added!*\n\n📝 ${title}\n📅 ${date}\n🔔 I'll remind you 7 days and 1 day before.`;
}
