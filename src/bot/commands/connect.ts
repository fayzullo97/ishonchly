import { BotContext } from '../middleware/auth';
import { getConnectedServices } from '../../database/credentials';
import { getAvailableServices, getServiceInfo, formatServiceList } from '../../services/integration';
import logger from '../../utils/logger';

/**
 * /connect command — Browse available integrations
 */
export async function handleConnect(ctx: BotContext) {
    try {
        const userId = ctx.from!.id;
        const connected = await getConnectedServices(userId);
        const connectedNames = connected.map((s) => s.service_name);
        const available = getAvailableServices(2); // Show up to Phase 2

        const message = formatServiceList(available, connectedNames);
        await ctx.reply(message, { parse_mode: 'Markdown' });
    } catch (error) {
        logger.error('Connect command error', { error });
        await ctx.reply('❌ Failed to load integrations. Try again.');
    }
}

/**
 * /integrations command — Manage connected services
 */
export async function handleIntegrations(ctx: BotContext) {
    try {
        const userId = ctx.from!.id;
        const connected = await getConnectedServices(userId);

        if (connected.length === 0) {
            await ctx.reply(
                '🔗 *No services connected yet!*\n\n' +
                'Connect your first service with /connect\n\n' +
                '💡 I\'ll also suggest integrations as we chat.',
                { parse_mode: 'Markdown' }
            );
            return;
        }

        const serviceLines = connected.map((s) => {
            const info = getServiceInfo(s.service_name);
            const emoji = s.status === 'active' ? '✅' : s.status === 'expired' ? '⚠️' : '❌';
            const name = info?.display_name || s.service_name;
            const lastUsed = s.last_used_at
                ? `Last used: ${new Date(s.last_used_at).toLocaleDateString()}`
                : 'Never used';
            return `${emoji} *${name}*\n   ${lastUsed} | Status: ${s.status}`;
        });

        const msg = `🔗 *Connected Services (${connected.length})*\n\n${serviceLines.join('\n\n')}\n\n📝 To disconnect a service, tap below or use the dashboard.`;

        const buttons = connected.map((s) => {
            const info = getServiceInfo(s.service_name);
            return [{ text: `❌ Disconnect ${info?.display_name || s.service_name}`, callback_data: `disconnect:${s.service_name}` }];
        });

        await ctx.reply(msg, {
            parse_mode: 'Markdown',
            reply_markup: { inline_keyboard: buttons },
        });
    } catch (error) {
        logger.error('Integrations command error', { error });
        await ctx.reply('❌ Failed to load integrations. Try again.');
    }
}
