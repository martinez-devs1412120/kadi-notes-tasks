import AsyncStorage from '@react-native-async-storage/async-storage';
import { createClient, type SupabaseClient } from '@supabase/supabase-js';

const url = process.env.EXPO_PUBLIC_SUPABASE_URL;
const anonKey = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY;

/** Local-only mode when env vars are absent or still placeholders. */
export const isCloudConfigured = Boolean(
  url &&
    anonKey &&
    !url.includes('YOUR-PROJECT') &&
    !anonKey.includes('YOUR-ANON-KEY'),
);

export const supabase: SupabaseClient | null = isCloudConfigured
  ? createClient(url as string, anonKey as string, {
      auth: {
        storage: AsyncStorage,
        autoRefreshToken: true,
        persistSession: true,
        detectSessionInUrl: false,
      },
    })
  : null;

export function requireSupabase(): SupabaseClient {
  if (!supabase) {
    throw new Error('Cloud sync is not configured. Add Supabase keys to apps/mobile/.env.');
  }
  return supabase;
}

export async function signInWithPassword(email: string, password: string) {
  const client = requireSupabase();
  return client.auth.signInWithPassword({ email: email.trim(), password });
}

export async function signUpWithPassword(email: string, password: string) {
  const client = requireSupabase();
  return client.auth.signUp({ email: email.trim(), password });
}

export async function signOut() {
  const client = requireSupabase();
  await client.auth.signOut();
}
