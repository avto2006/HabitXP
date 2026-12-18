import { useState } from 'react';
import type { User } from '@supabase/supabase-js';
import { LogOut, Loader2 } from 'lucide-react';
import { supabase } from '../lib/supabaseClient';
import { PixelShieldIcon, PixelSwordIcon } from './RpgIcons';

interface MainDashboardPlaceholderProps {
  user: User;
  onSignedOut: () => void;
}

export function MainDashboardPlaceholder({
  user,
  onSignedOut,
}: MainDashboardPlaceholderProps) {
  const [signingOut, setSigningOut] = useState(false);

  const handleSignOut = async () => {
    setSigningOut(true);
    try {
      await supabase?.auth.signOut();
      onSignedOut();
    } finally {
      setSigningOut(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-gradient-to-br from-[#3B1D7A] via-[#4F2B9E] to-[#6C42C8] text-white">
      <header className="border-b border-white/10 bg-[#3B1D7A]/40 backdrop-blur-sm">
        <div className="mx-auto flex max-w-5xl items-center justify-between px-4 py-3.5 sm:px-6">
          <div className="flex items-center gap-2.5">
            <PixelShieldIcon className="h-8 w-8" />
            <span className="text-xl font-bold tracking-tight">HabitXP</span>
          </div>
          <button
            type="button"
            onClick={handleSignOut}
            disabled={signingOut}
            className="inline-flex items-center gap-2 rounded-xl border border-white/20 bg-white/10 px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-white/20 disabled:opacity-60"
          >
            {signingOut ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <LogOut className="h-4 w-4" />
            )}
            <span>გასვლა</span>
          </button>
        </div>
      </header>

      <main className="flex flex-1 items-center justify-center px-4 py-10">
        <div className="w-full max-w-lg rounded-2xl border border-purple-200/30 bg-white p-8 text-center text-slate-900 shadow-2xl shadow-[#1D0B47]/50">
          <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-xl bg-[#F3EEFF] text-[#4F2B9E]">
            <PixelSwordIcon className="h-6 w-6" />
          </div>
          <h1 className="text-xl font-bold text-[#3B1D7A]">
            მთავარი დაშბორდი — მზადაა შემდეგი ეტაპისთვის
          </h1>
          <p className="mt-2 text-sm text-slate-500">{user.email}</p>
        </div>
      </main>
    </div>
  );
}
