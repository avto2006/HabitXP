import { Sparkles, Target, Trophy, X } from 'lucide-react';
import { STREAK_GOAL_TIERS } from '../services/habitEngineLocal';
import type { StreakGoalTarget } from '../types/habit';

interface StreakGoalModalsProps {
  selectorOpen: boolean;
  achievedGoal: { target: StreakGoalTarget; rewardXp: number } | null;
  awardedGoalTargets: number[];
  onCloseSelector: () => void;
  onSelectGoal: (target: StreakGoalTarget) => void;
  onCloseCelebration: () => void;
  onPickNewGoal: () => void;
}

export function StreakGoalModals({
  selectorOpen,
  achievedGoal,
  awardedGoalTargets,
  onCloseSelector,
  onSelectGoal,
  onCloseCelebration,
  onPickNewGoal,
}: StreakGoalModalsProps) {
  return (
    <>
      {selectorOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="streak-goal-modal-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm"
        >
          <div className="relative w-full max-w-md rounded-2xl border border-purple-200/30 bg-white p-6 text-slate-900 shadow-2xl">
            <button
              type="button"
              onClick={onCloseSelector}
              aria-label="დახურვა"
              className="absolute right-4 top-4 cursor-pointer rounded-lg p-1 text-slate-400 transition hover:bg-purple-50 hover:text-[#4F2B9E]"
            >
              <X className="h-5 w-5" />
            </button>

            <div className="mb-4 flex items-center gap-2.5">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#F3EEFF] text-[#4F2B9E]">
                <Target className="h-5 w-5" />
              </div>
              <div>
                <h2 id="streak-goal-modal-title" className="text-lg font-bold text-[#3B1D7A]">
                  მიზნის არჩევა
                </h2>
                <p className="text-xs text-slate-500">
                  აირჩიეთ ზედიზედ დღეების მიზანი და მიიღეთ XP ბონუსი
                </p>
              </div>
            </div>

            <div className="space-y-2.5">
              {STREAK_GOAL_TIERS.map((tier) => {
                const alreadyAwarded = awardedGoalTargets.includes(tier.target);
                return (
                  <button
                    key={tier.target}
                    type="button"
                    onClick={() => onSelectGoal(tier.target)}
                    className="flex w-full cursor-pointer items-center justify-between rounded-xl border border-purple-200 bg-[#FAF8FF] px-4 py-3 text-left transition hover:border-[#6C42C8] hover:bg-[#F3EEFF]"
                  >
                    <div>
                      <div className="text-sm font-bold text-[#3B1D7A]">{tier.label}</div>
                      {alreadyAwarded && (
                        <div className="text-[11px] text-emerald-600">
                          ამ ციკლში უკვე შესრულებულია
                        </div>
                      )}
                    </div>
                    <span className="inline-flex items-center gap-1 rounded-lg bg-amber-100 px-2.5 py-1 text-xs font-extrabold tabular-nums text-amber-800">
                      <Sparkles className="h-3.5 w-3.5" />+{tier.rewardXp} XP
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {achievedGoal && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="streak-celebration-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm"
        >
          <div className="relative w-full max-w-md rounded-2xl border border-amber-300/40 bg-white p-6 text-center text-slate-900 shadow-2xl">
            <button
              type="button"
              onClick={onCloseCelebration}
              aria-label="დახურვა"
              className="absolute right-4 top-4 cursor-pointer rounded-lg p-1 text-slate-400 transition hover:bg-purple-50 hover:text-[#4F2B9E]"
            >
              <X className="h-5 w-5" />
            </button>

            <div className="mx-auto mb-3 flex h-14 w-14 items-center justify-center rounded-2xl bg-amber-100 text-amber-600">
              <Trophy className="h-7 w-7" />
            </div>

            <h2 id="streak-celebration-title" className="text-xl font-extrabold text-[#3B1D7A]">
              მიზანი შესრულებულია!
            </h2>
            <p className="mt-2 text-sm text-slate-600">
              თქვენ წარმატებით შეასრულეთ{' '}
              <strong className="text-[#4F2B9E]">{achievedGoal.target} დღე ზედიზედ</strong>{' '}
              და დაგერიცხათ{' '}
              <strong className="tabular-nums text-emerald-600">+{achievedGoal.rewardXp} XP</strong>!
            </p>

            <div className="mt-5 flex flex-col gap-2 sm:flex-row">
              <button
                type="button"
                onClick={onPickNewGoal}
                className="flex-1 cursor-pointer rounded-xl bg-gradient-to-r from-[#4F2B9E] to-[#6C42C8] px-4 py-2.5 text-xs font-bold text-white shadow-md transition hover:from-[#43238A] hover:to-[#5D36B4]"
              >
                ახალი მიზნის არჩევა
              </button>
              <button
                type="button"
                onClick={onCloseCelebration}
                className="flex-1 cursor-pointer rounded-xl border border-purple-200 bg-[#FAF8FF] px-4 py-2.5 text-xs font-bold text-[#4F2B9E] transition hover:bg-purple-100"
              >
                დახურვა
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}