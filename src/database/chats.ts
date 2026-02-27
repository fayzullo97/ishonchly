import { getSupabaseClient } from './client';
import { Chat } from '../types';
import logger from '../utils/logger';

/**
 * Register or update a chat
 */
export async function registerChat(chat: {
    id: number;
    type: string;
    title?: string;
    owner_id: number;
}): Promise<Chat | null> {
    const supabase = getSupabaseClient();

    const { data, error } = await supabase
        .from('chats')
        .upsert({
            id: chat.id,
            type: chat.type,
            title: chat.title || null,
            owner_id: chat.owner_id,
            bot_enabled: true,
            authorized_at: new Date().toISOString(),
        }, {
            onConflict: 'id',
        })
        .select()
        .single();

    if (error) {
        logger.error('Failed to register chat', { error, chat });
        return null;
    }

    return data as Chat;
}

/**
 * Check if bot is enabled in a chat
 */
export async function isChatEnabled(chatId: number): Promise<boolean> {
    const supabase = getSupabaseClient();

    const { data, error } = await supabase
        .from('chats')
        .select('bot_enabled')
        .eq('id', chatId)
        .single();

    if (error || !data) return false;
    return data.bot_enabled;
}

/**
 * Disable bot in a chat (revoke)
 */
export async function disableChat(chatId: number): Promise<boolean> {
    const supabase = getSupabaseClient();

    const { error } = await supabase
        .from('chats')
        .update({ bot_enabled: false })
        .eq('id', chatId);

    if (error) {
        logger.error('Failed to disable chat', { error, chatId });
        return false;
    }

    return true;
}

/**
 * Get all enabled chats for a user
 */
export async function getUserChats(userId: number): Promise<Chat[]> {
    const supabase = getSupabaseClient();

    const { data, error } = await supabase
        .from('chats')
        .select('*')
        .eq('owner_id', userId)
        .eq('bot_enabled', true);

    if (error) {
        logger.error('Failed to get user chats', { error, userId });
        return [];
    }

    return (data || []) as Chat[];
}
