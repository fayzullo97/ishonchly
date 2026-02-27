import { getSupabaseClient } from './client';
import { Event } from '../types';
import logger from '../utils/logger';

/**
 * Create a new event
 */
export async function createEvent(event: {
    user_id: number;
    title: string;
    description?: string;
    start_time: string;
    end_time?: string;
    location?: string;
    attendees?: string[];
    source_message_id?: number;
    source_chat_id?: number;
    meeting_link?: string;
    status?: string;
}): Promise<Event | null> {
    const supabase = getSupabaseClient();

    const { data, error } = await supabase
        .from('events')
        .insert({
            user_id: event.user_id,
            title: event.title,
            description: event.description || null,
            start_time: event.start_time,
            end_time: event.end_time || null,
            location: event.location || null,
            attendees: event.attendees || [],
            source_message_id: event.source_message_id || null,
            source_chat_id: event.source_chat_id || null,
            meeting_link: event.meeting_link || null,
            status: event.status || 'confirmed',
        })
        .select()
        .single();

    if (error) {
        logger.error('Failed to create event', { error, event });
        return null;
    }

    logger.info('Event created', { eventId: data.id, title: event.title, userId: event.user_id });
    return data as Event;
}

/**
 * Get today's events for a user
 */
export async function getTodayEvents(userId: number, todayStart: string, todayEnd: string): Promise<Event[]> {
    const supabase = getSupabaseClient();

    const { data, error } = await supabase
        .from('events')
        .select('*')
        .eq('user_id', userId)
        .neq('status', 'cancelled')
        .gte('start_time', todayStart)
        .lte('start_time', todayEnd)
        .order('start_time', { ascending: true });

    if (error) {
        logger.error('Failed to get today events', { error, userId });
        return [];
    }

    return (data || []) as Event[];
}

/**
 * Get upcoming events for a user
 */
export async function getUpcomingEvents(userId: number, limit: number = 10): Promise<Event[]> {
    const supabase = getSupabaseClient();

    const { data, error } = await supabase
        .from('events')
        .select('*')
        .eq('user_id', userId)
        .neq('status', 'cancelled')
        .gte('start_time', new Date().toISOString())
        .order('start_time', { ascending: true })
        .limit(limit);

    if (error) {
        logger.error('Failed to get upcoming events', { error, userId });
        return [];
    }

    return (data || []) as Event[];
}

/**
 * Check for scheduling conflicts
 */
export async function checkConflicts(userId: number, startTime: string, endTime: string): Promise<Event[]> {
    const supabase = getSupabaseClient();

    const { data, error } = await supabase
        .from('events')
        .select('*')
        .eq('user_id', userId)
        .neq('status', 'cancelled')
        .lte('start_time', endTime)
        .gte('end_time', startTime);

    if (error) {
        logger.error('Failed to check conflicts', { error, userId });
        return [];
    }

    return (data || []) as Event[];
}

/**
 * Update an event
 */
export async function updateEvent(eventId: string, userId: number, updates: Partial<Event>): Promise<Event | null> {
    const supabase = getSupabaseClient();

    const { data, error } = await supabase
        .from('events')
        .update({ ...updates, updated_at: new Date().toISOString() })
        .eq('id', eventId)
        .eq('user_id', userId)
        .select()
        .single();

    if (error) {
        logger.error('Failed to update event', { error, eventId, userId });
        return null;
    }

    return data as Event;
}

/**
 * Cancel an event
 */
export async function cancelEvent(eventId: string, userId: number): Promise<boolean> {
    const supabase = getSupabaseClient();

    const { error } = await supabase
        .from('events')
        .update({ status: 'cancelled', updated_at: new Date().toISOString() })
        .eq('id', eventId)
        .eq('user_id', userId);

    if (error) {
        logger.error('Failed to cancel event', { error, eventId, userId });
        return false;
    }

    return true;
}
