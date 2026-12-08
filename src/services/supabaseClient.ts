import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import type { Database } from '@/types';

const STORAGE_URL_KEY = 'campuspulse_supabase_url';
const STORAGE_ANON_KEY = 'campuspulse_supabase_anon_key';

function getStoredValue(key: string): string {
  if (typeof window === 'undefined') return '';
  try {
    return window.localStorage.getItem(key)?.trim() ?? '';
  } catch {
    return '';
  }
}

const envUrl = import.meta.env.VITE_SUPABASE_URL?.trim() ?? '';
const envAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY?.trim() ?? '';

const supabaseUrl = envUrl || getStoredValue(STORAGE_URL_KEY);
const supabaseAnonKey = envAnonKey || getStoredValue(STORAGE_ANON_KEY);

export const isEnvConfigured = Boolean(
  envUrl &&
    envAnonKey &&
    !envUrl.includes('your-project-ref') &&
    !envAnonKey.includes('your-supabase-anon-key'),
);

export const isSupabaseConfigured = Boolean(
  supabaseUrl &&
    supabaseAnonKey &&
    !supabaseUrl.includes('your-project-ref') &&
    !supabaseAnonKey.includes('your-supabase-anon-key'),
);

export function isServiceRoleJwt(token: string): boolean {
  try {
    const parts = token.split('.');
    if (parts.length !== 3) return false;
    const base64 = parts[1].replace(/-/g, '+').replace(/_/g, '/');
    const payload = JSON.parse(atob(base64)) as { role?: string };
    return payload.role === 'service_role';
  } catch {
    return false;
  }
}

export function saveLocalSupabaseConfig(url: string, anonKey: string): void {
  const cleanUrl = url.trim().replace(/\/+$/, '');
  const cleanKey = anonKey.trim();

  if (!/^https:\/\/.+\.supabase\.co$/i.test(cleanUrl) && !/^https?:\/\/localhost[:\d]*/i.test(cleanUrl)) {
    throw new Error('Enter a valid Supabase Project URL (e.g., https://xyz.supabase.co).');
  }
  if (cleanKey.length < 20) {
    throw new Error('Enter a valid Supabase anon public key.');
  }
  if (isServiceRoleJwt(cleanKey)) {
    throw new Error('Refusing service_role key in browser code. Use the public anon key only.');
  }

  window.localStorage.setItem(STORAGE_URL_KEY, cleanUrl);
  window.localStorage.setItem(STORAGE_ANON_KEY, cleanKey);
}

export function clearLocalSupabaseConfig(): void {
  if (typeof window === 'undefined') return;
  window.localStorage.removeItem(STORAGE_URL_KEY);
  window.localStorage.removeItem(STORAGE_ANON_KEY);
}

export const supabase: SupabaseClient<Database> | null = isSupabaseConfigured
  ? createClient<Database>(supabaseUrl, supabaseAnonKey, {
      auth: {
        autoRefreshToken: true,
        persistSession: true,
        detectSessionInUrl: true,
      },
    })
  : null;

export function requireSupabaseClient(): SupabaseClient<Database> {
  if (!supabase) {
    throw new Error(
      'Supabase is not configured. Add VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY to .env.local or connect on the Login page.',
    );
  }
  return supabase;
}
