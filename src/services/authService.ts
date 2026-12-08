import type { AuthChangeEvent, Session } from '@supabase/supabase-js';
import type { AuthCredentials, SignUpPayload, UserProfile } from '@/types';
import { isSupabaseConfigured, requireSupabaseClient, supabase } from './supabaseClient';

async function fetchProfileForSession(session: Session): Promise<UserProfile> {
  const client = requireSupabaseClient();
  const { data: profile, error: profileError } = await client
    .from('profiles')
    .select('*')
    .eq('id', session.user.id)
    .maybeSingle();

  if (profileError) throw profileError;
  if (profile) return profile;

  return {
    id: session.user.id,
    email: session.user.email ?? '',
    full_name:
      (session.user.user_metadata?.full_name as string | undefined) ??
      session.user.email?.split('@')[0] ??
      'Campus User',
    // Fallback defaults strictly to lowest-privilege role; authoritative role lives in public.profiles
    role: 'student',
    student_id: (session.user.user_metadata?.student_id as string | undefined) ?? null,
    department_id: null,
    avatar_url: null,
    created_at: session.user.created_at,
    updated_at: session.user.created_at,
  };
}

export const authService = {
  isConfigured(): boolean {
    return isSupabaseConfigured;
  },

  async getCurrentSessionUser(): Promise<UserProfile | null> {
    if (!supabase) return null;
    const {
      data: { session },
      error: sessionError,
    } = await supabase.auth.getSession();

    if (sessionError) throw sessionError;
    if (!session?.user) return null;

    return fetchProfileForSession(session);
  },

  async signIn({ email, password }: AuthCredentials): Promise<UserProfile | null> {
    const client = requireSupabaseClient();
    const { data, error } = await client.auth.signInWithPassword({ email, password });
    if (error) throw error;
    if (!data.session) return null;
    return fetchProfileForSession(data.session);
  },

  async signUp({
    email,
    password,
    fullName,
    studentId,
  }: SignUpPayload): Promise<{ requiresEmailConfirmation: boolean }> {
    const client = requireSupabaseClient();
    const { data, error } = await client.auth.signUp({
      email,
      password,
      options: {
        emailRedirectTo: `${window.location.origin}/login`,
        data: {
          full_name: fullName,
          student_id: studentId ?? null,
        },
      },
    });
    if (error) throw error;
    return {
      requiresEmailConfirmation: Boolean(data.user && !data.session),
    };
  },

  async signOut(): Promise<void> {
    if (!supabase) return;
    const { error } = await supabase.auth.signOut();
    if (error) throw error;
  },

  onAuthStateChange(
    callback: (event: AuthChangeEvent, session: Session | null) => void,
  ): () => void {
    if (!supabase) return () => {};
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event, session) => {
      callback(event, session);
    });
    return () => subscription.unsubscribe();
  },
};
