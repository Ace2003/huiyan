import { supabase } from '../supabase/client';
import type { Profile, UserRole } from '../types';

export async function signUp(username: string, password: string) {
  const { data, error } = await supabase.auth.signUp({
    email: `${username}@meoo.local`,
    password,
    options: { data: { username } },
  });
  if (error) throw error;
  return data;
}

export async function signIn(username: string, password: string) {
  const { data, error } = await supabase.auth.signInWithPassword({
    email: `${username}@meoo.local`,
    password,
  });
  if (error) throw error;
  return data;
}

export async function signOut() {
  const { error } = await supabase.auth.signOut();
  if (error) throw error;
}

export async function getCurrentProfile(): Promise<(Profile & { role: string }) | null> {
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return null;

  const { data: profile, error: profileError } = await supabase
    .from('profiles')
    .select('*')
    .eq('id', user.id)
    .maybeSingle();

  if (profileError) throw profileError;
  if (!profile) return null;

  const { data: roles, error: roleError } = await supabase
    .from('user_roles')
    .select('role')
    .eq('user_id', user.id);

  if (roleError) throw roleError;

  const role = roles?.[0]?.role || 'user';
  return { ...profile, role };
}

export async function getUserRole(userId: string): Promise<string> {
  const { data, error } = await supabase
    .from('user_roles')
    .select('role')
    .eq('user_id', userId)
    .maybeSingle();

  if (error) throw error;
  return data?.role || 'user';
}
