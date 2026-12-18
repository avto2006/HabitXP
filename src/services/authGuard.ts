import type { User } from '@supabase/supabase-js';
import { supabase } from '../lib/supabaseClient';

export const UNAUTHORIZED_ERROR =
  'წვდომა დაშვებულია მხოლოდ ავტორიზებული ექაუნთისთვის.';

const DEFAULT_ALLOWED_EMAIL = 'avtobagaturia21@gmail.com';

export function getAllowedEmail(): string {
  return import.meta.env.VITE_ALLOWED_LOGIN_EMAIL?.trim() || DEFAULT_ALLOWED_EMAIL;
}

export function isEmailAllowed(email: string): boolean {
  return email.trim().toLowerCase() === getAllowedEmail().toLowerCase();
}

export interface AuthGuardResult {
  ok: boolean;
  user?: User;
  message?: string;
  error?: string;
}

export async function verifyAuthorizedUser(user: User | null): Promise<AuthGuardResult> {
  if (!supabase) {
    return { ok: false, error: 'Supabase კონფიგურაცია არ არის მითითებული.' };
  }

  const email = user?.email?.trim();
  if (!user || !email || !isEmailAllowed(email)) {
    await supabase.auth.signOut();
    return { ok: false, error: UNAUTHORIZED_ERROR };
  }

  const { data, error } = await supabase
    .from('allowed_users')
    .select('email, is_active')
    .ilike('email', email)
    .eq('is_active', true)
    .maybeSingle();

  if (error || !data) {
    await supabase.auth.signOut();
    return { ok: false, error: UNAUTHORIZED_ERROR };
  }

  return { ok: true, user };
}

export async function signInWithStrictGuard(
  email: string,
  password: string,
): Promise<AuthGuardResult> {
  if (!supabase) {
    return { ok: false, error: 'Supabase კონფიგურაცია არ არის მითითებული (.env).' };
  }

  const { data, error } = await supabase.auth.signInWithPassword({
    email: email.trim(),
    password,
  });

  if (error) {
    return { ok: false, error: error.message };
  }

  return verifyAuthorizedUser(data.user);
}

export async function signUpWithStrictGuard(
  email: string,
  password: string,
): Promise<AuthGuardResult> {
  if (!supabase) {
    return { ok: false, error: 'Supabase კონფიგურაცია არ არის მითითებული (.env).' };
  }

  const cleanEmail = email.trim();
  if (!isEmailAllowed(cleanEmail)) {
    return { ok: false, error: UNAUTHORIZED_ERROR };
  }

  const { data, error } = await supabase.auth.signUp({
    email: cleanEmail,
    password,
  });

  if (error) {
    return { ok: false, error: error.message };
  }

  if (data.session && data.user) {
    return verifyAuthorizedUser(data.user);
  }

  return {
    ok: true,
    message: 'რეგისტრაცია შესრულდა. შეამოწმეთ ელფოსტა დასადასტურებლად.',
  };
}
