import { Telegraf } from 'telegraf';
import { BotContext, authMiddleware } from './middleware/auth';
import { handleStart } from './commands/start';
import { handleHelp } from './commands/help';
import { handleSettings } from './commands/settings';
import { handleTasks, handleAddTask, handleDone } from './commands/tasks';
import { handleSchedule } from './commands/schedule';
import { handleRemind } from './commands/remind';
import { handleAddDate, handleDates } from './commands/dates';
import { handleBriefing } from './commands/briefing';
import { handleConnect, handleIntegrations } from './commands/connect';
import { handleRevoke, handleExport, handleDeleteData, handlePrivacy } from './commands/privacy';
import { handleTextMessage } from './handlers/message';
import { handleVoiceMessage } from './handlers/voice';
import { handleCallback } from './handlers/callback';
import logger from '../utils/logger';

/**
 * Create and configure the Telegraf bot instance
 */
export function createBot(): Telegraf<BotContext> {
    const token = process.env.TELEGRAM_BOT_TOKEN;
    if (!token) {
        throw new Error('TELEGRAM_BOT_TOKEN must be set');
    }

    const bot = new Telegraf<BotContext>(token);

    // --- Middleware ---
    bot.use(authMiddleware());

    // --- Commands ---
    bot.command('start', handleStart);
    bot.command('help', handleHelp);
    bot.command('settings', handleSettings);
    bot.command('tasks', handleTasks);
    bot.command('addtask', handleAddTask);
    bot.command('done', handleDone);
    bot.command('schedule', handleSchedule);
    bot.command('remind', handleRemind);
    bot.command('adddate', handleAddDate);
    bot.command('dates', handleDates);
    bot.command('briefing', handleBriefing);
    bot.command('connect', handleConnect);
    bot.command('integrations', handleIntegrations);
    bot.command('revoke', handleRevoke);
    bot.command('export', handleExport);
    bot.command('deletedata', handleDeleteData);
    bot.command('privacy', handlePrivacy);

    // --- Callback queries (inline keyboards) ---
    bot.on('callback_query', handleCallback);

    // --- Voice messages ---
    bot.on('voice', handleVoiceMessage);

    // --- Text messages (non-command) ---
    bot.on('text', handleTextMessage);

    // --- Error handling ---
    bot.catch((error: any, ctx: BotContext) => {
        logger.error('Bot error', {
            error: error.message || error,
            updateType: ctx.updateType,
            userId: ctx.from?.id,
        });
    });

    logger.info('Bot configured with all handlers');
    return bot;
}
