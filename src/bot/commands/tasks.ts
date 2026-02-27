import { BotContext } from '../middleware/auth';
import { getActiveTasks, createTask, completeTask } from '../../database/tasks';
import { formatTaskCreated } from '../../utils/formatting';
import { getRelativeTime } from '../../utils/timezone';
import logger from '../../utils/logger';

/**
 * /tasks command — List all active tasks
 */
export async function handleTasks(ctx: BotContext) {
    try {
        const userId = ctx.from!.id;
        const tasks = await getActiveTasks(userId);
        const timezone = ctx.dbUser?.timezone || 'UTC';

        if (tasks.length === 0) {
            await ctx.reply('📋 *No active tasks!*\n\n✨ Your task list is empty. Create one with:\n/addtask Buy groceries by tomorrow', { parse_mode: 'Markdown' });
            return;
        }

        const taskLines = tasks.map((t, i) => {
            const priorityEmoji = t.priority === 'urgent' ? '🔴' : t.priority === 'high' ? '🟠' : t.priority === 'medium' ? '🟡' : '🟢';
            const dueStr = t.due_date ? ` — ${getRelativeTime(t.due_date, timezone)}` : '';
            const statusEmoji = t.status === 'in_progress' ? '🔄' : '⬜';
            return `${statusEmoji} ${priorityEmoji} *${i + 1}.* ${t.title}${dueStr}\n   ID: \`${t.id.slice(0, 8)}\``;
        });

        const msg = `📋 *Active Tasks (${tasks.length})*\n\n${taskLines.join('\n\n')}\n\n✅ Mark as done: /done <ID>`;
        await ctx.reply(msg, { parse_mode: 'Markdown' });
    } catch (error) {
        logger.error('Tasks command error', { error });
        await ctx.reply('❌ Failed to load tasks. Try again.');
    }
}

/**
 * /addtask <description> — Create a new task
 */
export async function handleAddTask(ctx: BotContext) {
    try {
        const userId = ctx.from!.id;
        const text = (ctx.message as any)?.text || '';
        const description = text.replace(/^\/addtask\s*/i, '').trim();

        if (!description) {
            await ctx.reply('📝 Please provide a task description.\n\nExample: `/addtask Buy groceries by tomorrow`', { parse_mode: 'Markdown' });
            return;
        }

        const timezone = ctx.dbUser?.timezone || 'UTC';

        const task = await createTask({
            user_id: userId,
            title: description,
            priority: 'medium',
            source_chat_id: ctx.chat!.id,
        });

        if (task) {
            await ctx.reply(
                formatTaskCreated({ title: task.title, priority: task.priority }, timezone),
                { parse_mode: 'Markdown' }
            );
        } else {
            await ctx.reply('❌ Failed to create task. Try again.');
        }
    } catch (error) {
        logger.error('AddTask command error', { error });
        await ctx.reply('❌ Failed to create task. Try again.');
    }
}

/**
 * /done <task_id> — Mark task as complete
 */
export async function handleDone(ctx: BotContext) {
    try {
        const userId = ctx.from!.id;
        const text = (ctx.message as any)?.text || '';
        const taskIdPartial = text.replace(/^\/done\s*/i, '').trim();

        if (!taskIdPartial) {
            await ctx.reply('✅ Please provide the task ID.\n\nExample: `/done abc123`\n\nUse /tasks to see your task IDs.', { parse_mode: 'Markdown' });
            return;
        }

        // Find task by partial ID match
        const tasks = await getActiveTasks(userId);
        const matchingTask = tasks.find((t) => t.id.startsWith(taskIdPartial));

        if (!matchingTask) {
            await ctx.reply(`❌ No active task found with ID starting with \`${taskIdPartial}\`.\n\nUse /tasks to see your task IDs.`, { parse_mode: 'Markdown' });
            return;
        }

        const success = await completeTask(matchingTask.id, userId);
        if (success) {
            await ctx.reply(`✅ *Task completed!*\n\n~${matchingTask.title}~\n\n🎉 Great job!`, { parse_mode: 'Markdown' });
        } else {
            await ctx.reply('❌ Failed to complete task. Try again.');
        }
    } catch (error) {
        logger.error('Done command error', { error });
        await ctx.reply('❌ Failed to complete task. Try again.');
    }
}
