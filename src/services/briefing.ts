import { getTodayEvents } from '../database/events';
import { getTasksDueToday, getOverdueTasks, getUpcomingDeadlines } from '../database/tasks';
import { getTodayReminders } from '../database/reminders';
import { getUpcomingSpecialDates } from '../database/specialDates';
import { getAllUsers, getUser } from '../database/users';
import { BriefingData } from '../types';
import { formatBriefing } from '../utils/formatting';
import { getTodayRange, isWeekend, isTimeForBriefing } from '../utils/timezone';
import logger from '../utils/logger';

/**
 * Generate briefing data for a specific user
 */
export async function generateBriefingData(userId: number): Promise<BriefingData> {
    const user = await getUser(userId);
    if (!user) throw new Error(`User ${userId} not found`);

    const timezone = user.timezone || 'UTC';
    const { start, end } = getTodayRange(timezone);
    const todayStart = start.toISOString();
    const todayEnd = end.toISOString();

    const [events, tasks, overdueTasks, upcomingDeadlines, reminders, specialDates] = await Promise.all([
        getTodayEvents(userId, todayStart, todayEnd),
        getTasksDueToday(userId, todayStart, todayEnd),
        getOverdueTasks(userId),
        getUpcomingDeadlines(userId, 7),
        getTodayReminders(userId, todayStart, todayEnd),
        getUpcomingSpecialDates(userId, 7),
    ]);

    return {
        events,
        tasks,
        reminders,
        specialDates,
        overdueTasks,
        upcomingDeadlines,
    };
}

/**
 * Generate the formatted briefing message for a user
 */
export async function generateBriefingMessage(userId: number): Promise<string> {
    const user = await getUser(userId);
    if (!user) throw new Error(`User ${userId} not found`);

    const data = await generateBriefingData(userId);
    return formatBriefing(data, user.timezone || 'UTC');
}

/**
 * Get all users who should receive a briefing right now
 * Called by the cron job every minute
 */
export async function getUsersNeedingBriefing(): Promise<number[]> {
    const allUsers = await getAllUsers();
    const userIds: number[] = [];

    for (const user of allUsers) {
        const timezone = user.timezone || 'UTC';

        // Skip weekends if user hasn't enabled weekend briefings
        if (isWeekend(timezone) && !user.weekend_briefings) {
            continue;
        }

        // Check if it's time for this user's briefing
        if (isTimeForBriefing(user.briefing_time, timezone)) {
            userIds.push(user.id);
        }
    }

    return userIds;
}
