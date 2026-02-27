import { createClient, SupabaseClient } from '@supabase/supabase-js';
import logger from '../utils/logger';

let supabase: SupabaseClient;

export function getSupabaseClient(): SupabaseClient {
    if (!supabase) {
        const url = process.env.SUPABASE_URL;
        const key = process.env.SUPABASE_SERVICE_ROLE_KEY;

        if (!url || !key) {
            throw new Error('SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY must be set');
        }

        supabase = createClient(url, key, {
            auth: {
                autoRefreshToken: true,
                persistSession: false,
            },
        });

        logger.info('Supabase client initialized');
    }

    return supabase;
}

export default getSupabaseClient;
