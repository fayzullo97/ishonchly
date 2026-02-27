import 'dotenv/config';
import express from 'express';
import { createBot } from './bot';
import { startBriefingCron } from './cron/briefing';
import { startReminderCron } from './cron/reminders';
import logger from './utils/logger';

const PORT = parseInt(process.env.PORT || '3000', 10);
const WEBHOOK_DOMAIN = process.env.WEBHOOK_DOMAIN;
const TELEGRAM_MODE = process.env.TELEGRAM_MODE || 'polling';

async function main() {
    logger.info('Starting AI Assistant Bot...', {
        mode: TELEGRAM_MODE,
        port: PORT,
        nodeEnv: process.env.NODE_ENV,
    });

    // Create Express app
    const app = express();
    app.use(express.json());

    // Health check endpoint
    app.get('/health', (req, res) => {
        res.json({
            status: 'ok',
            timestamp: new Date().toISOString(),
            uptime: process.uptime(),
            mode: TELEGRAM_MODE,
        });
    });

    // Create bot
    const bot = createBot();

    // Start cron jobs
    startBriefingCron(bot);
    startReminderCron(bot);

    if (TELEGRAM_MODE === 'webhook' && WEBHOOK_DOMAIN) {
        // --- Webhook mode (production) ---
        const webhookPath = `/webhook/${process.env.TELEGRAM_BOT_TOKEN}`;
        const webhookUrl = `${WEBHOOK_DOMAIN}${webhookPath}`;

        // Mount webhook handler
        app.use(bot.webhookCallback(webhookPath));

        // Start Express server
        app.listen(PORT, () => {
            logger.info(`Server running on port ${PORT}`);
        });

        // Set webhook with Telegram
        await bot.telegram.setWebhook(webhookUrl);
        logger.info(`Webhook set: ${WEBHOOK_DOMAIN}/webhook/***`);
    } else {
        // --- Polling mode (development) ---
        // Start Express server for health checks
        app.listen(PORT, () => {
            logger.info(`Health check server running on port ${PORT}`);
        });

        // Delete any existing webhook
        await bot.telegram.deleteWebhook();

        // Start polling
        await bot.launch();
        logger.info('Bot started in polling mode');
    }

    // Graceful shutdown
    const shutdown = (signal: string) => {
        logger.info(`Received ${signal}. Shutting down gracefully...`);
        bot.stop(signal);
        process.exit(0);
    };

    process.once('SIGINT', () => shutdown('SIGINT'));
    process.once('SIGTERM', () => shutdown('SIGTERM'));

    logger.info('🤖 AI Assistant Bot is running!');
}

main().catch((error) => {
    logger.error('Failed to start bot', { error });
    process.exit(1);
});
