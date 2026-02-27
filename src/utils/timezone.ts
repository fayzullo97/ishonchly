import { format, parseISO, isToday, isTomorrow, isThisWeek, addDays, differenceInMinutes, differenceInHours, differenceInDays } from 'date-fns';
import { toZonedTime } from 'date-fns-tz';

/**
 * Convert a UTC date to user's timezone
 */
export function toUserTimezone(date: Date | string, timezone: string): Date {
    const d = typeof date === 'string' ? parseISO(date) : date;
    return toZonedTime(d, timezone);
}

/**
 * Get current time in user's timezone
 */
export function nowInTimezone(timezone: string): Date {
    return toZonedTime(new Date(), timezone);
}

/**
 * Format a date for display in Telegram messages
 */
export function formatDate(date: Date | string, timezone: string): string {
    const d = toUserTimezone(date, timezone);
    return format(d, 'EEEE, MMMM d, yyyy');
}

/**
 * Format a time for display
 */
export function formatTime(date: Date | string, timezone: string): string {
    const d = toUserTimezone(date, timezone);
    return format(d, 'h:mm a');
}

/**
 * Format a date and time together
 */
export function formatDateTime(date: Date | string, timezone: string): string {
    const d = toUserTimezone(date, timezone);
    return format(d, 'EEEE, MMMM d, yyyy \'at\' h:mm a');
}

/**
 * Get a human-readable relative time description
 */
export function getRelativeTime(date: Date | string, timezone: string): string {
    const d = toUserTimezone(date, timezone);
    const now = nowInTimezone(timezone);

    if (isToday(d)) return `Today at ${format(d, 'h:mm a')}`;
    if (isTomorrow(d)) return `Tomorrow at ${format(d, 'h:mm a')}`;

    const daysUntil = differenceInDays(d, now);
    if (daysUntil < 7 && daysUntil > 0) return `${format(d, 'EEEE')} at ${format(d, 'h:mm a')}`;
    if (daysUntil < 0) {
        const daysAgo = Math.abs(daysUntil);
        if (daysAgo === 1) return 'Yesterday';
        return `${daysAgo} days ago`;
    }

    return formatDateTime(date, timezone);
}

/**
 * Get time until an event in human-readable format
 */
export function getTimeUntil(date: Date | string, timezone: string): string {
    const d = toUserTimezone(date, timezone);
    const now = nowInTimezone(timezone);

    const mins = differenceInMinutes(d, now);
    if (mins < 0) return 'overdue';
    if (mins < 60) return `${mins} min`;

    const hours = differenceInHours(d, now);
    if (hours < 24) return `${hours}h ${mins % 60}m`;

    const days = differenceInDays(d, now);
    return `${days} day${days === 1 ? '' : 's'}`;
}

/**
 * Parse a time string like "07:00" into hours and minutes
 */
export function parseTimeString(timeStr: string): { hours: number; minutes: number } {
    const [hours, minutes] = timeStr.split(':').map(Number);
    return { hours: hours || 0, minutes: minutes || 0 };
}

/**
 * Check if a given time (HH:mm) matches the current time in a timezone
 * Used for triggering briefings
 */
export function isTimeForBriefing(briefingTime: string, timezone: string): boolean {
    const now = nowInTimezone(timezone);
    const currentTime = format(now, 'HH:mm');
    return currentTime === briefingTime;
}

/**
 * Check if current day is a weekend
 */
export function isWeekend(timezone: string): boolean {
    const now = nowInTimezone(timezone);
    const day = now.getDay();
    return day === 0 || day === 6;
}

/**
 * Get start and end of today in a timezone
 */
export function getTodayRange(timezone: string): { start: Date; end: Date } {
    const now = nowInTimezone(timezone);
    const start = new Date(now);
    start.setHours(0, 0, 0, 0);
    const end = new Date(now);
    end.setHours(23, 59, 59, 999);
    return { start, end };
}
