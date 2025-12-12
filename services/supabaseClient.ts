
import { createClient } from '@supabase/supabase-js';

// ------------------------------------------------------------------
// MANUAL CONFIGURATION
// ------------------------------------------------------------------
// Since you cannot create a .env file, paste your Supabase credentials here.
// WARNING: The Anon Key is safe for client-side use ONLY if you have RLS enabled in Supabase.
const HARDCODED_SUPABASE_URL = 'https://gryqqgxnitacndnrosiv.supabase.co';
const HARDCODED_SUPABASE_ANON_KEY = 'sb_publishable_rQGcpFTsHi90faymhlHtjg_fT1_oWb8';
// ------------------------------------------------------------------

// Try to load from environment first, fallback to hardcoded strings
const envUrl = process.env.VITE_SUPABASE_URL;
const envKey = process.env.VITE_SUPABASE_ANON_KEY;

const finalUrl = (envUrl && envUrl !== 'undefined') ? envUrl : HARDCODED_SUPABASE_URL;
const finalKey = (envKey && envKey !== 'undefined') ? envKey : HARDCODED_SUPABASE_ANON_KEY;

export const supabase = createClient(
    finalUrl,
    finalKey,
    { auth: { persistSession: true, autoRefreshToken: true } }
);

export const checkConnection = async (): Promise<boolean> => {
    try {
        // Check if values are still placeholders
        if (!finalUrl || finalUrl.includes('your-project-id') || !finalKey || finalKey.includes('your-anon-key')) {
            return false;
        }
        
        const { data, error } = await supabase.from('profiles').select('count', { count: 'exact', head: true });
        if (error) {
            // If error is just about auth (401), connection is fine (database exists). 
            // If it's a network error or 503 (paused), it's false.
            if (error.code === 'PGRST301' || error.message.includes('JWT')) return true;
            console.warn("Supabase connection check failed:", error.message);
            return false;
        }
        return true;
    } catch (e) {
        return false;
    }
};
