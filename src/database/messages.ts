import { getSupabaseClient } from './client';
import { Message } from '../types';
import logger from '../utils/logger';

/**
 * Store a Telegram message in the database
 */
export async function storeMessage(msg: {
    message_id: number;
    chat_id: number;
    user_id: number;
    message_type: string;
    content: string | null;
    raw_data: Record<string, any>;
}): Promise<Message | null> {
    const supabase = getSupabaseClient();

    const { data, error } = await supabase
        .from('messages')
        .insert({
            telegram_message_id: msg.message_id,
            chat_id: msg.chat_id,
            user_id: msg.user_id,
            message_type: msg.message_type,
            content: msg.content,
            raw_data: msg.raw_data,
            analyzed: false,
        })
        .select()
        .single();

    if (error) {
        logger.error('Failed to store message', { error, messageId: msg.message_id });
        return null;
    }

    return data as Message;
}

/**
 * Mark a message as analyzed
 */
export async function markMessageAnalyzed(messageId: number): Promise<void> {
    const supabase = getSupabaseClient();

    const { error } = await supabase
        .from('messages')
        .update({ analyzed: true })
        .eq('id', messageId);

    if (error) {
        logger.error('Failed to mark message as analyzed', { error, messageId });
    }
}

/**
 * Get recent messages from a chat for context
 */
export async function getRecentMessages(chatId: number, limit: number = 20): Promise<Message[]> {
    const supabase = getSupabaseClient();

    const { data, error } = await supabase
        .from('messages')
        .select('*')
        .eq('chat_id', chatId)
        .order('created_at', { ascending: false })
        .limit(limit);

    if (error) {
        logger.error('Failed to get recent messages', { error, chatId });
        return [];
    }

    return (data || []).reverse() as Message[];
}

/**
 * Get unanalyzed messages
 */
export async function getUnanalyzedMessages(limit: number = 50): Promise<Message[]> {
    const supabase = getSupabaseClient();

    const { data, error } = await supabase
        .from('messages')
        .select('*')
        .eq('analyzed', false)
        .order('created_at', { ascending: true })
        .limit(limit);

    if (error) {
        logger.error('Failed to get unanalyzed messages', { error });
        return [];
    }

    return (data || []) as Message[];
}
