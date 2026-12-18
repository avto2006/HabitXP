import { useState, type FormEvent } from 'react';
import type { User } from '@supabase/supabase-js';
import { AlertCircle, CheckCircle2, Eye, EyeOff, Loader2, Lock, Mail, ShieldCheck } from 'lucide-react';
import { isSupabaseConfigured } from '../lib/supabaseClient';
import {
  isEmailAllowed,
  signInWithStrictGuard,
  signUpWithStrictGuard,
} from '../services/authGuard';
import { PixelShieldIcon, PixelSwordIcon } from './RpgIcons';

interface LoginPageProps {
  onAuthenticated: (user: User) => void;
  externalError?: string | null;
}

export function LoginPage({ onAuthenticated, externalError = null }: LoginPageProps) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [mode, setMode] = useState<'signin' | 'signup'>('signin');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(externalError);
  const [info, setInfo] = useState<string | null>(null);

  const canSignUp = isEmailAllowed(email);
  const activeMode = canSignUp ? mode : 'signin';
  const displayError = error ?? externalError;

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setInfo(null);
    setLoading(true);

    try {
      const result =
        activeMode === 'signup'
          ? await signUpWithStrictGuard(email, password)
          : await signInWithStrictGuard(email, password);

      if (!result.ok) {
        setError(result.error ?? 'ავტორიზაცია ვერ შესრულდა.');
        return;
      }

      if (result.user) {
        onAuthenticated(result.user);
        return;
      }

      if (result.message) {
        setInfo(result.message);
      }
    } catch {
      setError('სერვერთან დაკავშირება ვერ მოხერხდა. სცადეთ თავიდან.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-gradient-to-br from-[#3B1D7A] via-[#4F2B9E] to-[#6C42C8] text-white">
      <header className="w-full border-b border-white/10 bg-[#3B1D7A]/40 backdrop-blur-sm">
        <div className="mx-auto flex max-w-5xl items-center justify-between px-4 py-3.5 sm:px-6">
          <div className="flex items-center gap-2.5">
            <PixelShieldIcon className="h-8 w-8" />
            <span className="text-xl font-bold tracking-tight text-white">HabitXP</span>
          </div>

          <nav aria-label="Primary" className="flex items-center gap-3">
            <span className="inline-flex items-center gap-1.5 rounded-lg border border-white/15 bg-white/10 px-3 py-1.5 text-xs font-semibold text-purple-100">
              <PixelSwordIcon className="h-3.5 w-3.5 text-amber-300" />
              შესვლა
            </span>
          </nav>
        </div>
      </header>

      <main className="flex flex-1 items-center justify-center px-4 py-10 sm:px-6">
        <div className="w-full max-w-md rounded-2xl border border-purple-200/30 bg-white p-6 text-slate-900 shadow-2xl shadow-[#1D0B47]/50 sm:p-8">
          <div className="mb-6 flex flex-col items-center text-center">
            <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-xl bg-[#F3EEFF] ring-1 ring-[#6C42C8]/20">
              <PixelShieldIcon className="h-7 w-7" />
            </div>
            <h1 className="text-2xl font-bold tracking-tight text-[#3B1D7A]">
              {activeMode === 'signup' ? 'ექაუნთის შექმნა' : 'HabitXP-ში შესვლა'}
            </h1>
            <p className="mt-1 text-sm text-slate-500">
              ყოველდღიური ჩვევები, XP პროგრესი და დაცული წვდომა
            </p>
          </div>

          {!isSupabaseConfigured && (
            <div className="mb-4 flex items-start gap-2.5 rounded-xl border border-amber-200 bg-amber-50 px-3.5 py-2.5 text-xs text-amber-800">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>
                შეავსეთ <code>.env</code> ფაილში <code>VITE_SUPABASE_URL</code> და{' '}
                <code>VITE_SUPABASE_ANON_KEY</code>.
              </span>
            </div>
          )}

          {displayError && (
            <div
              role="alert"
              className="mb-4 flex items-start gap-2.5 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-sm text-rose-700"
            >
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{displayError}</span>
            </div>
          )}

          {info && (
            <div className="mb-4 flex items-start gap-2.5 rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-sm text-emerald-700">
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{info}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label
                htmlFor="email"
                className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-[#4F2B9E]"
              >
                ელფოსტა
              </label>
              <div className="relative">
                <Mail className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#6C42C8]/70" />
                <input
                  id="email"
                  type="email"
                  required
                  autoComplete="email"
                  value={email}
                  onChange={(e) => {
                    setEmail(e.target.value);
                    if (error) setError(null);
                  }}
                  placeholder="name@example.com"
                  className="w-full rounded-xl border border-purple-200 bg-[#FAF8FF] py-2.5 pl-10 pr-3.5 text-sm text-slate-900 placeholder:text-slate-400 transition focus:border-[#6C42C8] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#6C42C8]/25"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="password"
                className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-[#4F2B9E]"
              >
                პაროლი
              </label>
              <div className="relative">
                <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#6C42C8]/70" />
                <input
                  id="password"
                  type={showPassword ? 'text' : 'password'}
                  required
                  minLength={6}
                  autoComplete={activeMode === 'signup' ? 'new-password' : 'current-password'}
                  value={password}
                  onChange={(e) => {
                    setPassword(e.target.value);
                    if (error) setError(null);
                  }}
                  placeholder="••••••••"
                  className="w-full rounded-xl border border-purple-200 bg-[#FAF8FF] py-2.5 pl-10 pr-10 text-sm text-slate-900 placeholder:text-slate-400 transition focus:border-[#6C42C8] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#6C42C8]/25"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? 'პაროლის დამალვა' : 'პაროლის ჩვენება'}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-[#4F2B9E]"
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="mt-2 flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#4F2B9E] to-[#6C42C8] px-4 py-2.5 text-sm font-semibold text-white shadow-md shadow-[#4F2B9E]/30 transition hover:from-[#45238D] hover:to-[#5F38B8] disabled:cursor-not-allowed disabled:opacity-65"
            >
              {loading ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  <span>მიმდინარეობს...</span>
                </>
              ) : (
                <span>{activeMode === 'signup' ? 'რეგისტრაცია' : 'შესვლა'}</span>
              )}
            </button>
          </form>

          {canSignUp && (
            <div className="mt-4 border-t border-purple-100 pt-4 text-center">
              <button
                type="button"
                onClick={() => {
                  setMode((prev) => (prev === 'signin' ? 'signup' : 'signin'));
                  setError(null);
                  setInfo(null);
                }}
                className="text-xs font-semibold text-[#4F2B9E] hover:text-[#6C42C8] hover:underline"
              >
                {activeMode === 'signup'
                  ? 'უკვე გაქვთ ექაუნთი? შესვლა'
                  : 'პირველი შესვლა? ექაუნთის შექმნა'}
              </button>
            </div>
          )}

          <div className="mt-5 flex items-center justify-center gap-1.5 text-xs text-slate-400">
            <ShieldCheck className="h-3.5 w-3.5 text-[#6C42C8]" />
            <span>დაცული ერთ-მომხმარებლიანი წვდომა</span>
          </div>
        </div>
      </main>
    </div>
  );
}
