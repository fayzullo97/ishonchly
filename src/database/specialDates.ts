import { getSupabaseClient } from './client';
import { SpecialDate } from '../types';
import logger from '../utils/logger';

/**
 * Create a special date
 */
export async function createSpecialDate(specialDate: {
    user_id: number;
    title: string;
    date: string;
    type: string;
    person?: string;
    advance_reminder_days?: number[];
    notes?: string;
}): Promise<SpecialDate | null> {
    const supabase = getSupabaseClient();

    const { data, error } = await supabase
        .from('special_dates')
        .insert({
            user_id: specialDate.user_id,
            title: specialDate.title,
            date: specialDate.date,
            type: specialDate.type,
            person: specialDate.person || null,
            advance_reminder_days: specialDate.advance_reminder_days || [7, 1],
            notes: specialDate.notes || null,
        })
        .select()
        .single();

    if (error) {
        logger.error('Failed to create special date', { error, specialDate });
        return null;
    }

    logger.info('Special date created', { id: data.id, title: specialDate.title });
    return data as SpecialDate;
}

/**
 * Get all special dates for a user
 */
export async function getSpecialDates(userId: number): Promise<SpecialDate[]> {
    const supabase = getSupabaseClient();

    const { data, error } = await supabase
        .from('special_dates')
        .select('*')
        .eq('user_id', userId)
        .order('date', { ascending: true });

    if (error) {
        logger.error('Failed to get special dates', { error, userId });
        return [];
    }

    return (data || []) as SpecialDate[];
}

/**
 * Get upcoming special dates (within N days)
 */
export async function getUpcomingSpecialDates(userId: number, daysAhead: number = 7): Promise<SpecialDate[]> {
    const supabase = getSupabaseClient();

    // Get all special dates and filter by month/day proximity
    const { data, error } = await supabase
        .from('special_dates')
        .select('*')
        .eq('user_id', userId);

    if (error) {
        logger.error('Failed to get upcoming special dates', { error, userId });
        return [];
    }

    const now = new Date();
    const upcoming = (data || []).filter((sd: SpecialDate) => {
        const [, month, day] = sd.date.split('-').map(Number);
        const thisYear = new Date(now.getFullYear(), month - 1, day);
        const nextYear = new Date(now.getFullYear() + 1, month - 1, day);

        const target = thisYear >= now ? thisYear : nextYear;
        const diffDays = Math.ceil((target.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));

        return diffDays >= 0 && diffDays <= daysAhead;
    });

    return upcoming as SpecialDate[];
}

/**
 * Delete a special date
 */
export async function deleteSpecialDate(id: string, userId: number): Promise<boolean> {
    const supabase = getSupabaseClient();

    const { error } = await supabase
        .from('special_dates')
        .delete()
        .eq('id', id)
        .eq('user_id', userId);

    if (error) {
        logger.error('Failed to delete special date', { error, id, userId });
        return false;
    }

    return true;
}
