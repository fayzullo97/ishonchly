import { Telegraf, Context } from 'telegraf';
import { getOrCreateUser } from '../../database/users';
import { registerChat } from '../../database/chats';
import logger from '../../utils/logger';

// Extend Context with our user data
export interface BotContext extends Context {
    dbUser?: Awaited<ReturnType<typeof getOrCreateUser>>;
}

/**
 * Auth middleware — ensures user is registered in DB before processing
 */
export function authMiddleware() {
    return async (ctx: BotContext, next: () => Promise<void>) => {
        try {
            if (ctx.from) {
                // Get or create user
                ctx.dbUser = await getOrCreateUser({
                    id: ctx.from.id,
                    username: ctx.from.username,
                    first_name: ctx.from.first_name,
                    last_name: ctx.from.last_name,
                });

                // Register chat if not already
                if (ctx.chat) {
                    await registerChat({
                        id: ctx.chat.id,
                        type: ctx.chat.type,
                        title: (ctx.chat as any).title || ctx.from.first_name,
                        owner_id: ctx.from.id,
                    });
                }
            }
        } catch (error) {
            logger.error('Auth middleware error', { error, userId: ctx.from?.id });
        }

        await next();
    };
}
