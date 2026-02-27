import { getSupabaseClient } from './client';
import { Task } from '../types';
import logger from '../utils/logger';

/**
 * Create a new task
 */
export async function createTask(task: {
    user_id: number;
    title: string;
    description?: string;
    due_date?: string;
    priority?: string;
    source_message_id?: number;
    source_chat_id?: number;
    assigned_to?: string;
    tags?: string[];
}): Promise<Task | null> {
    const supabase = getSupabaseClient();

    const { data, error } = await supabase
        .from('tasks')
        .insert({
            user_id: task.user_id,
            title: task.title,
            description: task.description || null,
            due_date: task.due_date || null,
            priority: task.priority || 'medium',
            status: 'pending',
            source_message_id: task.source_message_id || null,
            source_chat_id: task.source_chat_id || null,
            assigned_to: task.assigned_to || null,
            tags: task.tags || [],
        })
        .select()
        .single();

    if (error) {
        logger.error('Failed to create task', { error, task });
        return null;
    }

    logger.info('Task created', { taskId: data.id, title: task.title, userId: task.user_id });
    return data as Task;
}

/**
 * Get active tasks for a user
 */
export async function getActiveTasks(userId: number): Promise<Task[]> {
    const supabase = getSupabaseClient();

    const { data, error } = await supabase
        .from('tasks')
        .select('*')
        .eq('user_id', userId)
        .in('status', ['pending', 'in_progress'])
        .order('due_date', { ascending: true, nullsFirst: false });

    if (error) {
        logger.error('Failed to get active tasks', { error, userId });
        return [];
    }

    return (data || []) as Task[];
}

/**
 * Get tasks due today for a user
 */
export async function getTasksDueToday(userId: number, todayStart: string, todayEnd: string): Promise<Task[]> {
    const supabase = getSupabaseClient();

    const { data, error } = await supabase
        .from('tasks')
        .select('*')
        .eq('user_id', userId)
        .in('status', ['pending', 'in_progress'])
        .gte('due_date', todayStart)
        .lte('due_date', todayEnd)
        .order('due_date', { ascending: true });

    if (error) {
        logger.error('Failed to get tasks due today', { error, userId });
        return [];
    }

    return (data || []) as Task[];
}

/**
 * Get overdue tasks for a user
 */
export async function getOverdueTasks(userId: number): Promise<Task[]> {
    const supabase = getSupabaseClient();

    const { data, error } = await supabase
        .from('tasks')
        .select('*')
        .eq('user_id', userId)
        .in('status', ['pending', 'in_progress'])
        .lt('due_date', new Date().toISOString())
        .order('due_date', { ascending: true });

    if (error) {
        logger.error('Failed to get overdue tasks', { error, userId });
        return [];
    }

    return (data || []) as Task[];
}

/**
 * Get upcoming task deadlines (next N days)
 */
export async function getUpcomingDeadlines(userId: number, days: number = 7): Promise<Task[]> {
    const supabase = getSupabaseClient();
    const future = new Date();
    future.setDate(future.getDate() + days);

    const { data, error } = await supabase
        .from('tasks')
        .select('*')
        .eq('user_id', userId)
        .in('status', ['pending', 'in_progress'])
        .gte('due_date', new Date().toISOString())
        .lte('due_date', future.toISOString())
        .order('due_date', { ascending: true });

    if (error) {
        logger.error('Failed to get upcoming deadlines', { error, userId });
        return [];
    }

    return (data || []) as Task[];
}

/**
 * Mark a task as complete
 */
export async function completeTask(taskId: string, userId: number): Promise<boolean> {
    const supabase = getSupabaseClient();

    const { error } = await supabase
        .from('tasks')
        .update({
            status: 'completed',
            completed_at: new Date().toISOString(),
            updated_at: new Date().toISOString(),
        })
        .eq('id', taskId)
        .eq('user_id', userId);

    if (error) {
        logger.error('Failed to complete task', { error, taskId, userId });
        return false;
    }

    return true;
}

/**
 * Update a task
 */
export async function updateTask(taskId: string, userId: number, updates: Partial<Task>): Promise<Task | null> {
    const supabase = getSupabaseClient();

    const { data, error } = await supabase
        .from('tasks')
        .update({ ...updates, updated_at: new Date().toISOString() })
        .eq('id', taskId)
        .eq('user_id', userId)
        .select()
        .single();

    if (error) {
        logger.error('Failed to update task', { error, taskId, userId });
        return null;
    }

    return data as Task;
}

/**
 * Delete a task
 */
export async function deleteTask(taskId: string, userId: number): Promise<boolean> {
    const supabase = getSupabaseClient();

    const { error } = await supabase
        .from('tasks')
        .delete()
        .eq('id', taskId)
        .eq('user_id', userId);

    if (error) {
        logger.error('Failed to delete task', { error, taskId, userId });
        return false;
    }

    return true;
}
