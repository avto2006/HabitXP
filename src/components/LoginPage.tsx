import { useState, type FormEvent } from 'react';
import type { User } from '@supabase/supabase-js';
import {
  AlertCircle,
  Check,
  CheckCircle2,
  Eye,
  EyeOff,
  Loader2,
  Lock,
  Mail,
  Shield,
  ShieldCheck,
  Sparkles,
  Star,
  X,
} from 'lucide-react';
import { isSupabaseConfigured } from '../lib/supabaseClient';
import {
  isEmailAllowed,
  signInWithStrictGuard,
  signUpWithStrictGuard,
} from '../services/authGuard';
import { PixelShieldIcon } from './RpgIcons';

interface LoginPageProps {
  onAuthenticated: (user: User) => void;
  externalError?: string | null;
}

type InfoModalType = 'home' | 'about' | null;
type Lang = 'ka' | 'en';

const COPY = {
  ka: {
    navHome: 'მთავარი',
    navAbout: 'ჩვენ შესახებ',
    navSignup: 'რეგისტრაცია',
    navSignin: 'შესვლა',
    signInTitle: 'HabitXP-ში შესვლა',
    signUpTitle: 'ექაუნთის შექმნა',
    subtitle: 'ყოველდღიური ჩვევები, XP პროგრესი და დაცული წვდომა',
    emailLabel: 'ელფოსტა',
    passwordLabel: 'პაროლი',
    forgotPassword: 'დაგავიწყდათ პაროლი?',
    rememberMe: 'დამიმახსოვრე',
    sslBadge: '256-bit SSL დაცვა',
    loading: 'მიმდინარეობს...',
    submitSignin: 'შესვლა',
    submitSignup: 'რეგისტრაცია',
    switchToSignup: 'არ გაქვთ ანგარიში? დარეგისტრირდით',
    switchToSignin: 'უკვე გაქვთ ექაუნთი? შესვლა',
    footerGuard: 'დაცული და უსაფრთხო წვდომა • HabitXP © 2026',
    authFailed: 'ავტორიზაცია ვერ შესრულდა.',
    networkError: 'სერვერთან დაკავშირება ვერ მოხერხდა. სცადეთ თავიდან.',
    showPassword: 'პაროლის ჩვენება',
    hidePassword: 'პაროლის დამალვა',
    homeModalTitle: 'მთავარი — HabitXP',
    homeModalText:
      'შედით ავტორიზებული ელფოსტით, რომ მართოთ ყოველდღიური ჩელენჯები, XP ბალანსი, 3-ფარიანი დადასტურება და დღის PDF ანგარიშები.',
    aboutModalTitle: 'HabitXP-ის შესახებ',
    aboutModalText:
      'პერსონალური RPG ჩვევების სისტემა სტრიკის მიზნებით (3, 7, 30 დღე), დინამიკური XP ძრავით, XP PLUS მაღაზიით და ქართული PDF რეპორტებით.',
    closeModal: 'დახურვა',
    goToForm: 'ფორმაზე დაბრუნება',
    signupBlockedHint: 'რეგისტრაცია დაშვებულია მხოლოდ ავტორიზებული ელფოსტისთვის.',
  },
  en: {
    navHome: 'Home',
    navAbout: 'About',
    navSignup: 'Sign Up',
    navSignin: 'Sign In',
    signInTitle: 'Sign in to HabitXP',
    signUpTitle: 'Create Account',
    subtitle: 'Daily habits, XP progression, and protected access',
    emailLabel: 'Email',
    passwordLabel: 'Password',
    forgotPassword: 'Forgot password?',
    rememberMe: 'Remember me',
    sslBadge: '256-bit SSL secured',
    loading: 'Please wait...',
    submitSignin: 'Sign In',
    submitSignup: 'Sign Up',
    switchToSignup: "Don't have an account? Sign up",
    switchToSignin: 'Already have an account? Sign in',
    footerGuard: 'Protected single-user access • HabitXP © 2026',
    authFailed: 'Authentication failed.',
    networkError: 'Could not reach the server. Please try again.',
    showPassword: 'Show password',
    hidePassword: 'Hide password',
    homeModalTitle: 'HabitXP Overview',
    homeModalText:
      'Sign in with your authorized account to manage daily challenges, XP balance, 3-shield verification, and daily PDF reports.',
    aboutModalTitle: 'About HabitXP',
    aboutModalText:
      'Personal RPG habit tracker featuring 3/7/30-day streak goals, dynamic XP rules, XP PLUS store, and Georgian PDF summaries.',
    closeModal: 'Close',
    goToForm: 'Back to Sign In',
    signupBlockedHint: 'Registration is restricted to the authorized account.',
  },
} as const;

export function LoginPage({ onAuthenticated, externalError = null }: LoginPageProps) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [mode, setMode] = useState<'signin' | 'signup'>('signin');
  const [lang, setLang] = useState<Lang>('ka');
  const [infoModal, setInfoModal] = useState<InfoModalType>(null);
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(externalError);
  const [info, setInfo] = useState<string | null>(null);

  const t = COPY[lang];
  const canSignUp = isEmailAllowed(email);
  const activeMode = canSignUp ? mode : 'signin';
  const displayError = error ?? externalError;

  const switchAuthMode = (nextMode: 'signin' | 'signup') => {
    setInfoModal(null);
    setError(null);
    setInfo(null);

    if (nextMode === 'signup' && !canSignUp) {
      setMode('signup');
      setInfo(t.signupBlockedHint);
      return;
    }

    setMode(nextMode);
  };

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
        setError(result.error ?? t.authFailed);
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
      setError(t.networkError);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="relative flex min-h-screen flex-col overflow-hidden bg-[#1D1338] text-white">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_50%_45%,rgba(124,58,237,0.35)_0%,rgba(49,27,102,0.75)_45%,#150D2B_100%)]"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-32 left-1/2 h-96 w-96 -translate-x-1/2 rounded-full bg-violet-600/25 blur-[120px]"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute bottom-0 left-0 h-80 w-80 rounded-full bg-indigo-900/40 blur-[100px]"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute bottom-10 right-0 h-80 w-80 rounded-full bg-fuchsia-700/20 blur-[120px]"
      />

      {/* Floating decorative RPG badges */}
      <div aria-hidden="true" className="pointer-events-none hidden md:block">
        <div className="animate-float-slow absolute left-[11%] top-[24%] flex h-16 w-16 -rotate-12 items-center justify-center rounded-2xl border border-white/15 bg-white/10 shadow-[0_12px_32px_rgba(0,0,0,0.35)] backdrop-blur-md">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-emerald-400 to-teal-600 shadow-inner">
            <Check className="h-6 w-6 stroke-[3] text-white" />
          </div>
        </div>
        <div className="animate-float-delayed absolute left-[6%] top-[53%] flex h-16 w-16 -rotate-6 items-center justify-center rounded-2xl border border-white/15 bg-white/10 shadow-[0_12px_32px_rgba(0,0,0,0.35)] backdrop-blur-md">
          <div className="flex h-10 w-10 items-center justify-center rounded-full bg-gradient-to-br from-amber-300 via-yellow-400 to-amber-600 shadow-inner">
            <Star className="h-5 w-5 fill-white text-white" />
          </div>
        </div>
        <div className="animate-float-alt absolute bottom-[12%] left-[14%] flex h-16 w-16 rotate-6 items-center justify-center rounded-2xl border border-white/15 bg-white/10 shadow-[0_12px_32px_rgba(0,0,0,0.35)] backdrop-blur-md">
          <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-gradient-to-br from-amber-400 to-orange-500 text-xs font-extrabold tracking-tight text-white shadow-inner">
            XP
          </div>
        </div>
        <div className="animate-float-delayed absolute right-[13%] top-[21%] flex h-16 w-16 rotate-12 items-center justify-center rounded-2xl border border-white/15 bg-white/10 shadow-[0_12px_32px_rgba(0,0,0,0.35)] backdrop-blur-md">
          <div className="relative flex h-11 w-11 items-center justify-center">
            <Shield className="h-10 w-10 fill-violet-400/80 text-white/90" />
            <span className="absolute text-sm font-extrabold text-white">1</span>
          </div>
        </div>
        <div className="animate-float-slow absolute right-[9%] top-[49%] flex h-16 w-16 -rotate-6 items-center justify-center rounded-2xl border border-white/15 bg-white/10 shadow-[0_12px_32px_rgba(0,0,0,0.35)] backdrop-blur-md">
          <Shield className="h-9 w-9 fill-slate-200/85 text-white drop-shadow" />
        </div>
        <div className="animate-float-alt absolute bottom-[16%] right-[19%] flex h-16 w-16 rotate-12 items-center justify-center rounded-2xl border border-white/15 bg-white/10 shadow-[0_12px_32px_rgba(0,0,0,0.35)] backdrop-blur-md">
          <div className="h-9 w-9 rounded-full border-[5px] border-violet-300/70 shadow-inner" />
        </div>
      </div>

      {/* Top Navigation Bar */}
      <header className="relative z-10 w-full border-b border-white/10 bg-[#1B1136]/60 backdrop-blur-md">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3 sm:px-6">
          <button
            type="button"
            onClick={() => {
              setInfoModal(null);
              setError(null);
              setInfo(null);
            }}
            className="flex cursor-pointer items-center gap-2.5 text-left transition hover:opacity-90"
          >
            <PixelShieldIcon className="h-7 w-7" />
            <span className="text-lg font-bold tracking-tight text-white">HabitXP</span>
            <span className="rounded-md border border-white/15 bg-white/10 px-1.5 py-0.5 text-[10px] font-semibold text-purple-200">
              v1.4
            </span>
          </button>

          <nav
            aria-label="Primary"
            className="flex items-center gap-3 text-xs font-medium text-purple-100/85 sm:gap-5"
          >
            <button
              type="button"
              onClick={() => setInfoModal('home')}
              className="hidden cursor-pointer transition hover:text-white sm:inline"
            >
              {t.navHome}
            </button>
            <button
              type="button"
              onClick={() => setInfoModal('about')}
              className="hidden cursor-pointer transition hover:text-white sm:inline"
            >
              {t.navAbout}
            </button>
            <button
              type="button"
              onClick={() => setLang((prev) => (prev === 'ka' ? 'en' : 'ka'))}
              aria-label="Toggle language"
              className="cursor-pointer rounded-md border border-white/10 bg-white/5 px-2 py-1 text-[11px] font-semibold text-purple-100 transition hover:border-violet-400/50 hover:bg-white/10 hover:text-white"
            >
              <span className={lang === 'ka' ? 'text-white' : 'text-purple-200/55'}>GE</span>
              <span className="mx-1 text-purple-300/45">/</span>
              <span className={lang === 'en' ? 'text-white' : 'text-purple-200/55'}>EN</span>
            </button>
            <span className="hidden h-4 w-px bg-white/15 sm:inline-block" />
            <button
              type="button"
              onClick={() => switchAuthMode('signup')}
              className={`cursor-pointer transition hover:text-white ${
                activeMode === 'signup' ? 'font-semibold text-violet-200' : 'text-purple-100/85'
              }`}
            >
              {t.navSignup}
            </button>
            <button
              type="button"
              onClick={() => switchAuthMode('signin')}
              className={`cursor-pointer rounded-lg px-2.5 py-1 transition ${
                activeMode === 'signin'
                  ? 'bg-white/10 font-semibold text-white ring-1 ring-white/20'
                  : 'text-purple-100/85 hover:text-white'
              }`}
            >
              {t.navSignin}
            </button>
          </nav>
        </div>
      </header>

      {/* Main Centered Glassmorphism Card */}
      <main className="relative z-10 flex flex-1 items-center justify-center px-4 py-10 sm:px-6">
        <div className="w-full max-w-[420px] rounded-3xl border border-white/15 bg-[#3A2863]/45 p-6 text-white shadow-[0_24px_80px_rgba(9,4,26,0.65)] backdrop-blur-xl sm:p-8">
          <div className="mb-6 flex flex-col items-center text-center">
            <div className="relative mb-4 flex h-16 w-16 items-center justify-center rounded-2xl border border-violet-300/35 bg-gradient-to-br from-violet-500/30 to-fuchsia-600/20 shadow-[0_0_28px_rgba(139,92,246,0.45)]">
              <div className="relative flex items-center justify-center">
                <Shield className="h-10 w-10 fill-violet-500/70 stroke-violet-200 stroke-[1.75]" />
                <span className="absolute text-[10px] font-black tracking-tight text-white">
                  XP
                </span>
              </div>
            </div>
            <h1 className="text-2xl font-bold tracking-tight text-white">
              {activeMode === 'signup' ? t.signUpTitle : t.signInTitle}
            </h1>
            <p className="mt-1.5 max-w-[280px] text-xs leading-relaxed text-purple-200/75">
              {t.subtitle}
            </p>
          </div>

          {!isSupabaseConfigured && (
            <div className="mb-4 flex items-start gap-2.5 rounded-xl border border-amber-400/30 bg-amber-500/15 px-3.5 py-2.5 text-xs text-amber-100">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-amber-300" />
              <span>
                შეავსეთ <code className="font-mono text-amber-200">.env</code> ფაილში{' '}
                <code className="font-mono text-amber-200">VITE_SUPABASE_URL</code> და{' '}
                <code className="font-mono text-amber-200">VITE_SUPABASE_ANON_KEY</code>.
              </span>
            </div>
          )}

          {displayError && (
            <div
              role="alert"
              className="mb-4 flex items-start gap-2.5 rounded-xl border border-rose-400/35 bg-rose-500/15 px-3.5 py-2.5 text-xs text-rose-100"
            >
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-300" />
              <span>{displayError}</span>
            </div>
          )}

          {info && (
            <div className="mb-4 flex items-start gap-2.5 rounded-xl border border-emerald-400/35 bg-emerald-500/15 px-3.5 py-2.5 text-xs text-emerald-100">
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-300" />
              <span>{info}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label
                htmlFor="email"
                className="mb-1.5 block text-xs font-medium text-purple-100/90"
              >
                {t.emailLabel} <span className="text-violet-300">*</span>
              </label>
              <div className="relative">
                <Mail className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-purple-200/70" />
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
                  className="w-full rounded-xl border border-violet-300/35 bg-[#2A1C4E]/75 py-2.5 pl-10 pr-3.5 text-sm text-white placeholder:text-purple-200/45 transition focus:border-violet-400 focus:bg-[#31215A]/90 focus:outline-none focus:ring-2 focus:ring-violet-500/40"
                />
              </div>
            </div>

            <div>
              <div className="mb-1.5 flex items-center justify-between">
                <label htmlFor="password" className="text-xs font-medium text-purple-100/90">
                  {t.passwordLabel}
                </label>
                <button
                  type="button"
                  onClick={() => {
                    setError(null);
                    setInfo(
                      lang === 'ka'
                        ? 'პაროლის აღსადგენად გამოიყენეთ Supabase Dashboard ან ავტორიზებული ადმინ-წვდომა.'
                        : 'Use Supabase Dashboard or your authorized account recovery to reset your password.',
                    );
                  }}
                  className="cursor-pointer text-[11px] text-purple-200/70 transition hover:text-white hover:underline"
                >
                  {t.forgotPassword}
                </button>
              </div>
              <div className="relative">
                <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-purple-200/70" />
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
                  placeholder="••••••••••"
                  className="w-full rounded-xl border border-white/15 bg-[#2A1C4E]/75 py-2.5 pl-10 pr-10 text-sm text-white placeholder:text-purple-200/45 transition focus:border-violet-400 focus:bg-[#31215A]/90 focus:outline-none focus:ring-2 focus:ring-violet-500/40"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? t.hidePassword : t.showPassword}
                  className="absolute right-3 top-1/2 -translate-y-1/2 cursor-pointer text-purple-200/60 transition hover:text-white"
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>

            <div className="flex items-center justify-between pt-0.5">
              <label className="flex cursor-pointer items-center gap-2 text-xs text-purple-100/80">
                <input
                  type="checkbox"
                  checked={rememberMe}
                  onChange={(e) => setRememberMe(e.target.checked)}
                  className="h-3.5 w-3.5 rounded border-white/25 bg-[#2A1C4E] accent-violet-500"
                />
                <span>{t.rememberMe}</span>
              </label>
              <span className="inline-flex items-center gap-1 rounded-full border border-white/10 bg-white/5 px-2.5 py-0.5 text-[10px] font-medium text-purple-200/80">
                <Lock className="h-2.5 w-2.5 text-violet-300" />
                {t.sslBadge}
              </span>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="mt-2 flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#7C3AED] to-[#9333EA] px-4 py-2.5 text-sm font-semibold text-white shadow-[0_8px_24px_rgba(124,58,237,0.5)] transition hover:from-[#8B5CF6] hover:to-[#A855F7] disabled:cursor-not-allowed disabled:opacity-65"
            >
              {loading ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  <span>{t.loading}</span>
                </>
              ) : (
                <>
                  <span>{activeMode === 'signup' ? t.submitSignup : t.submitSignin}</span>
                  <Sparkles className="h-4 w-4" />
                </>
              )}
            </button>
          </form>

          <div className="mt-4 text-center">
            <button
              type="button"
              onClick={() => switchAuthMode(activeMode === 'signup' ? 'signin' : 'signup')}
              className="cursor-pointer text-xs font-medium text-purple-200/90 transition hover:text-white hover:underline"
            >
              {activeMode === 'signup' ? t.switchToSignin : t.switchToSignup}
            </button>
          </div>

          <div className="mt-5 flex items-center justify-center gap-1.5 border-t border-white/10 pt-4 text-[11px] text-purple-200/65">
            <ShieldCheck className="h-3.5 w-3.5 text-violet-300" />
            <span>{t.footerGuard}</span>
          </div>
        </div>
      </main>

      {/* Info Modal for "მთავარი" / "ჩვენ შესახებ" */}
      {infoModal && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 px-4 backdrop-blur-sm"
          onClick={() => setInfoModal(null)}
        >
          <div
            className="w-full max-w-md rounded-2xl border border-white/15 bg-[#2A1B4E] p-6 text-white shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-3 flex items-center justify-between">
              <h2 className="text-lg font-bold text-white">
                {infoModal === 'home' ? t.homeModalTitle : t.aboutModalTitle}
              </h2>
              <button
                type="button"
                onClick={() => setInfoModal(null)}
                aria-label={t.closeModal}
                className="cursor-pointer rounded-lg p-1 text-purple-200/70 transition hover:bg-white/10 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <p className="text-sm leading-relaxed text-purple-100/85">
              {infoModal === 'home' ? t.homeModalText : t.aboutModalText}
            </p>
            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setInfoModal(null)}
                className="cursor-pointer rounded-xl bg-gradient-to-r from-[#7C3AED] to-[#9333EA] px-4 py-2 text-xs font-semibold text-white transition hover:from-[#8B5CF6] hover:to-[#A855F7]"
              >
                {t.goToForm}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}