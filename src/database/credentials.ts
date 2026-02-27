import { getSupabaseClient } from './client';
import { ServiceCredential } from '../types';
import { encryptJSON, decryptJSON } from '../utils/encryption';
import logger from '../utils/logger';

/**
 * Store encrypted service credentials
 */
export async function storeCredentials(
    userId: number,
    serviceName: string,
    serviceType: string,
    credentials: Record<string, any>,
    expiresAt?: string
): Promise<boolean> {
    const supabase = getSupabaseClient();

    const encrypted = encryptJSON(credentials);

    const { error } = await supabase
        .from('service_credentials')
        .upsert({
            user_id: userId,
            service_name: serviceName,
            service_type: serviceType,
            encrypted_credentials: encrypted,
            expires_at: expiresAt || null,
            status: 'active',
            last_used_at: new Date().toISOString(),
            updated_at: new Date().toISOString(),
        }, {
            onConflict: 'user_id,service_name',
        });

    if (error) {
        logger.error('Failed to store credentials', { error, userId, serviceName });
        return false;
    }

    logger.info('Service credentials stored', { userId, serviceName });
    return true;
}

/**
 * Get decrypted credentials for a service
 */
export async function getCredentials(userId: number, serviceName: string): Promise<Record<string, any> | null> {
    const supabase = getSupabaseClient();

    const { data, error } = await supabase
        .from('service_credentials')
        .select('*')
        .eq('user_id', userId)
        .eq('service_name', serviceName)
        .eq('status', 'active')
        .single();

    if (error || !data) return null;

    try {
        const credentials = decryptJSON(data.encrypted_credentials);

        // Update last_used_at
        await supabase
            .from('service_credentials')
            .update({ last_used_at: new Date().toISOString() })
            .eq('id', data.id);

        return credentials;
    } catch (err) {
        logger.error('Failed to decrypt credentials', { userId, serviceName });
        return null;
    }
}

/**
 * Get all connected services for a user
 */
export async function getConnectedServices(userId: number): Promise<ServiceCredential[]> {
    const supabase = getSupabaseClient();

    const { data, error } = await supabase
        .from('service_credentials')
        .select('id, user_id, service_name, service_type, expires_at, last_used_at, status, created_at, updated_at')
        .eq('user_id', userId)
        .order('created_at', { ascending: false });

    if (error) {
        logger.error('Failed to get connected services', { error, userId });
        return [];
    }

    return (data || []) as ServiceCredential[];
}

/**
 * Revoke (disconnect) a service
 */
export async function revokeService(userId: number, serviceName: string): Promise<boolean> {
    const supabase = getSupabaseClient();

    const { error } = await supabase
        .from('service_credentials')
        .delete()
        .eq('user_id', userId)
        .eq('service_name', serviceName);

    if (error) {
        logger.error('Failed to revoke service', { error, userId, serviceName });
        return false;
    }

    logger.info('Service revoked', { userId, serviceName });
    return true;
}

/**
 * Check if a service is connected
 */
export async function isServiceConnected(userId: number, serviceName: string): Promise<boolean> {
    const supabase = getSupabaseClient();

    const { data, error } = await supabase
        .from('service_credentials')
        .select('id')
        .eq('user_id', userId)
        .eq('service_name', serviceName)
        .eq('status', 'active')
        .single();

    return !!data && !error;
}
