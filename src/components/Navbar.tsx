import { Flame, Thermometer, Shield, Sparkles, LogOut, Loader2, Target } from 'lucide-react';
import type { HabitState, NavTab } from '../types/habit';
import { PixelShieldIcon } from './RpgIcons';

interface NavbarProps {
  activeTab: NavTab;
  onTabChange: (tab: NavTab) => void;
  stats: HabitState;
  onOpenGoalModal: () => void;
  onSignOut: () => void;
  signingOut: boolean;
}

const NAV_TABS: { id: NavTab; label: string }[] = [
  { id: 'dashboard', label: 'დაშბორდი' },
  { id: 'challenges', label: 'ჩვევები' },
  { id: 'store', label: 'XP PLUS მაღაზია' },
  { id: 'history', label: 'ისტორია / PDF' },
];

export function Navbar({
  activeTab,
  onTabChange,
  stats,
  onOpenGoalModal,
  onSignOut,
  signingOut,
}: NavbarProps) {
  return (
    <header className="sticky top-0 z-30 w-full border-b border-white/10 bg-[#1E0E45]/90 backdrop-blur-md">
      <div className="mx-auto flex w-full max-w-[1440px] flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6 lg:px-10">
        <div className="flex flex-wrap items-center gap-4 lg:gap-6">
          <div className="flex items-center gap-2.5">
            <PixelShieldIcon className="h-8 w-8" />
            <span className="text-xl font-bold tracking-tight text-white">HabitXP</span>
          </div>

          <nav aria-label="მთავარი ნავიგაცია" className="flex flex-wrap items-center gap-1.5">
            {NAV_TABS.map((tab) => {
              const active = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => onTabChange(tab.id)}
                  className={`cursor-pointer rounded-xl px-3 py-1.5 text-xs font-semibold transition sm:text-sm ${
                    active
                      ? 'bg-[#6C42C8] text-white shadow-sm shadow-purple-950/50'
                      : 'text-purple-200/80 hover:bg-white/10 hover:text-white'
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </nav>
        </div>

        <div className="flex flex-wrap items-center gap-2 sm:gap-2.5">
          {stats.streakGoalTarget === null && (
            <button
              type="button"
              onClick={onOpenGoalModal}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-amber-300/40 bg-amber-400/15 px-3 py-1.5 text-xs font-bold text-amber-200 transition hover:bg-amber-400/25"
            >
              <Target className="h-3.5 w-3.5 text-amber-300" />
              <span>მიზანი</span>
            </button>
          )}

          <div
            title="სტრიკი (დღეები ზედიზედ)"
            className="inline-flex items-center gap-1.5 rounded-xl border border-white/15 bg-white/10 px-2.5 py-1.5 text-xs font-bold tabular-nums text-amber-300"
          >
            <Flame className="h-4 w-4 text-amber-400" />
            <span>{stats.streakDays}</span>
          </div>

          <div
            title="ტემპერატურა"
            className={`inline-flex items-center gap-1.5 rounded-xl border border-white/15 bg-white/10 px-2.5 py-1.5 text-xs font-bold tabular-nums ${
              stats.temperature >= 95
                ? 'text-orange-300'
                : stats.temperature >= 60
                  ? 'text-purple-100'
                  : 'text-rose-300'
            }`}
          >
            <Thermometer className="h-4 w-4" />
            <span>{stats.temperature}%</span>
          </div>

          <div
            title="დაცვის ფარები"
            className="inline-flex items-center gap-1.5 rounded-xl border border-white/15 bg-white/10 px-2.5 py-1.5 text-xs font-bold tabular-nums text-sky-300"
          >
            <Shield className="h-4 w-4 text-sky-400" />
            <span>{stats.shields}</span>
          </div>

          <div
            title="დასახარჯი XP ბალანსი"
            className="inline-flex items-center gap-1.5 rounded-xl border border-amber-300/40 bg-amber-400/15 px-3 py-1.5 text-xs font-extrabold tabular-nums text-amber-200"
          >
            <Sparkles className="h-4 w-4 text-amber-300" />
            <span>{stats.xpBalance}</span>
          </div>

          <button
            type="button"
            onClick={onSignOut}
            disabled={signingOut}
            title="გასვლა"
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-white/15 bg-white/10 px-3 py-1.5 text-xs font-semibold text-purple-100 transition hover:bg-white/20 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {signingOut ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <LogOut className="h-3.5 w-3.5" />
            )}
            <span className="hidden sm:inline">გასვლა</span>
          </button>
        </div>
      </div>
    </header>
  );
}