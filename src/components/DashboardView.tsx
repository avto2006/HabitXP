import { useState, type FormEvent } from 'react';
import {
  Check,
  FileDown,
  Flame,
  Plus,
  ShieldAlert,
  Sparkles,
  Trash2,
  Zap,
  AlertTriangle,
} from 'lucide-react';
import { DIFFICULTY_LABELS } from '../data/challengeTemplates';
import { calculateDynamicXpLocal } from '../services/habitEngineLocal';
import type {
  Difficulty,
  HabitState,
  HabitTask,
  ShieldPromptState,
} from '../types/habit';

interface DashboardViewProps {
  stats: HabitState;
  tasks: HabitTask[];
  xpEarnedToday: number;
  recoveryQuestDoneToday: boolean;
  shieldPrompt: ShieldPromptState | null;
  busyAction: boolean;
  onToggleTask: (taskId: string) => void;
  onDeleteTask: (taskId: string) => void;
  onAddCustomTask: (title: string, category: string, difficulty: Difficulty) => void;
  onCompleteRecoveryQuest: () => void;
  onCloseDayAndPdf: () => void;
  onSimulateMissedDay: () => void;
  onShieldDecision: (confirm: boolean) => void;
  onOpenChallengesTab: () => void;
}

export function DashboardView({
  stats,
  tasks,
  xpEarnedToday,
  recoveryQuestDoneToday,
  shieldPrompt,
  busyAction,
  onToggleTask,
  onDeleteTask,
  onAddCustomTask,
  onCompleteRecoveryQuest,
  onCloseDayAndPdf,
  onSimulateMissedDay,
  onShieldDecision,
  onOpenChallengesTab,
}: DashboardViewProps) {
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState('პირადი');
  const [difficulty, setDifficulty] = useState<Difficulty>('STANDARD');

  const completedCount = tasks.filter((t) => t.completedToday).length;
  const standardPreview = calculateDynamicXpLocal(
    'STANDARD',
    stats.streakDays,
    stats.temperature,
  );

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const trimmed = title.trim();
    if (!trimmed) return;
    onAddCustomTask(trimmed, category.trim() || 'პირადი', difficulty);
    setTitle('');
  };

  return (
    <div className="space-y-6">
      {/* Shield Confirmation Banner / Modal */}
      {shieldPrompt && (
        <div
          role="alertdialog"
          aria-labelledby="shield-dialog-title"
          className="rounded-2xl border-2 border-amber-300/60 bg-[#2C1463] p-5 shadow-xl shadow-black/40"
        >
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-start gap-3">
              <div className="rounded-xl bg-amber-400/20 p-2.5 text-amber-300">
                <ShieldAlert className="h-6 w-6" />
              </div>
              <div>
                <h2 id="shield-dialog-title" className="text-base font-bold text-white">
                  ფარის გამოყენების დადასტურება
                </h2>
                <p className="mt-1 text-sm text-amber-100">{shieldPrompt.message}</p>
              </div>
            </div>
            <div className="flex items-center gap-2.5 self-end sm:self-center">
              <button
                type="button"
                disabled={busyAction}
                onClick={() => onShieldDecision(true)}
                className="rounded-xl bg-emerald-500 px-4 py-2 text-xs font-bold text-white transition hover:bg-emerald-400 disabled:opacity-60"
              >
                დადასტურება
              </button>
              <button
                type="button"
                disabled={busyAction}
                onClick={() => onShieldDecision(false)}
                className="rounded-xl border border-white/20 bg-white/10 px-4 py-2 text-xs font-bold text-rose-200 transition hover:bg-rose-500/30 disabled:opacity-60"
              >
                უარყოფა
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Recovery Mini-Quest */}
      {stats.temperature < 60 && !recoveryQuestDoneToday && (
        <div className="rounded-2xl border border-rose-300/35 bg-rose-950/40 p-4 backdrop-blur-sm">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-start gap-3">
              <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-rose-300" />
              <div>
                <h3 className="text-sm font-bold text-white">
                  აღდგენის მინი-ქვესტი (ტემპერატურა &lt; 60%)
                </h3>
                <p className="text-xs text-rose-100/85">
                  შეასრულე 5-წუთიანი ფოკუსის ან გაწელვის სესია და დაიბრუნე +15% ტემპერატურა.
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={onCompleteRecoveryQuest}
              className="inline-flex shrink-0 items-center gap-1.5 rounded-xl bg-rose-500 px-4 py-2 text-xs font-bold text-white transition hover:bg-rose-400"
            >
              <Zap className="h-4 w-4" />
              <span>მინი-ქვესტის შესრულება (+15%)</span>
            </button>
          </div>
        </div>
      )}

      {/* Top Hero / Controls Row */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <div className="lg:col-span-2 rounded-2xl border border-white/15 bg-white/10 p-5 backdrop-blur-sm">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h1 className="text-xl font-bold text-white sm:text-2xl">
                დღის პროგრესი და XP ძრავი
              </h1>
              <p className="mt-1 text-xs text-purple-200/85 sm:text-sm">
                შესრულებულია {completedCount} / {tasks.length} დავალება • დღეს გამომუშავდა{' '}
                <span className="font-bold text-amber-300">+{xpEarnedToday} XP</span>
              </p>
            </div>

            {stats.unlockedBadges.length > 0 && (
              <div className="flex flex-wrap gap-1.5">
                {stats.unlockedBadges.map((badge) => (
                  <span
                    key={badge}
                    className="rounded-lg border border-amber-300/35 bg-amber-400/15 px-2.5 py-1 text-xs font-semibold text-amber-200"
                  >
                    {badge}
                  </span>
                ))}
              </div>
            )}
          </div>

          <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
            <div className="rounded-xl bg-[#1E0E45]/60 p-3">
              <div className="text-[11px] text-purple-200/75">ბაზისური XP (სტანდ.)</div>
              <div className="mt-1 text-lg font-bold text-white">{standardPreview.baseXp} XP</div>
            </div>
            <div className="rounded-xl bg-[#1E0E45]/60 p-3">
              <div className="text-[11px] text-purple-200/75">სტრიკ ბონუსი</div>
              <div className="mt-1 text-lg font-bold text-amber-300">
                +{standardPreview.streakBonus} XP
              </div>
            </div>
            <div className="rounded-xl bg-[#1E0E45]/60 p-3">
              <div className="text-[11px] text-purple-200/75">ტემპ. მამრავლი</div>
              <div className="mt-1 text-lg font-bold text-orange-300">
                ×{standardPreview.temperatureMultiplier.toFixed(2)}
              </div>
            </div>
            <div className="rounded-xl bg-[#1E0E45]/60 p-3">
              <div className="text-[11px] text-purple-200/75">მიმდინარე ჯილდო</div>
              <div className="mt-1 text-lg font-bold text-emerald-300">
                {standardPreview.earnedXp} XP
              </div>
            </div>
          </div>
        </div>

        <div className="flex flex-col justify-between gap-3 rounded-2xl border border-white/15 bg-white/10 p-5 backdrop-blur-sm">
          <div>
            <h2 className="text-sm font-bold uppercase tracking-wide text-purple-200">
              დღის მართვა და დემო
            </h2>
            <p className="mt-1 text-xs text-purple-200/80">
              {stats.lightDayPassActive
                ? 'მსუბუქი დღის საშვი აქტიურია (სტრიკი დაცულია).'
                : 'დახურე დღე პროგრესის შესანახად და PDF-ის გადმოსაწერად.'}
            </p>
          </div>

          <div className="space-y-2.5">
            <button
              type="button"
              disabled={busyAction}
              onClick={onCloseDayAndPdf}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-500 px-4 py-2.5 text-sm font-bold text-white shadow-lg shadow-emerald-950/40 transition hover:from-emerald-400 hover:to-teal-400 disabled:opacity-60"
            >
              <FileDown className="h-4 w-4" />
              <span>დღის დახურვა (Complete Day & PDF)</span>
            </button>

            <button
              type="button"
              disabled={busyAction}
              onClick={onSimulateMissedDay}
              className="flex w-full items-center justify-center gap-2 rounded-xl border border-amber-300/35 bg-amber-500/15 px-4 py-2 text-xs font-bold text-amber-200 transition hover:bg-amber-500/25 disabled:opacity-60"
            >
              <Flame className="h-4 w-4" />
              <span>დღის გამოტოვების სიმულაცია</span>
            </button>
          </div>
        </div>
      </div>

      {/* Main Grid: Custom Habit Form + Active Daily Tasks */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <section className="lg:col-span-4 rounded-2xl border border-white/15 bg-white p-5 text-slate-900 shadow-xl">
          <h2 className="text-base font-bold text-[#3B1D7A]">პირადი ჩვევის დამატება</h2>
          <p className="mt-0.5 text-xs text-slate-500">
            შექმენი საკუთარი ყოველდღიური დავალება სირთულის მიხედვით
          </p>

          <form onSubmit={handleSubmit} className="mt-4 space-y-3.5">
            <div>
              <label className="mb-1 block text-xs font-semibold text-[#4F2B9E]">
                დასახელება
              </label>
              <input
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="მაგ: 30 წუთი კითხვა"
                className="w-full rounded-xl border border-purple-200 bg-[#FAF8FF] px-3.5 py-2 text-sm text-slate-900 focus:border-[#6C42C8] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#6C42C8]/25"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="mb-1 block text-xs font-semibold text-[#4F2B9E]">
                  კატეგორია
                </label>
                <input
                  type="text"
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  className="w-full rounded-xl border border-purple-200 bg-[#FAF8FF] px-3 py-2 text-sm text-slate-900 focus:border-[#6C42C8] focus:bg-white focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-[#4F2B9E]">
                  სირთულე
                </label>
                <select
                  value={difficulty}
                  onChange={(e) => setDifficulty(e.target.value as Difficulty)}
                  className="w-full rounded-xl border border-purple-200 bg-[#FAF8FF] px-3 py-2 text-sm text-slate-900 focus:border-[#6C42C8] focus:bg-white focus:outline-none"
                >
                  <option value="LIGHT">მსუბუქი (20 XP)</option>
                  <option value="STANDARD">სტანდარტული (30 XP)</option>
                  <option value="INTENSE">ინტენსიური (45 XP)</option>
                </select>
              </div>
            </div>

            <button
              type="submit"
              className="flex w-full items-center justify-center gap-1.5 rounded-xl bg-gradient-to-r from-[#4F2B9E] to-[#6C42C8] px-4 py-2.5 text-sm font-bold text-white shadow-md transition hover:from-[#43238A] hover:to-[#5D36B4]"
            >
              <Plus className="h-4 w-4" />
              <span>დავალების დამატება</span>
            </button>
          </form>
        </section>

        <section className="lg:col-span-8 rounded-2xl border border-white/15 bg-white p-5 text-slate-900 shadow-xl">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-base font-bold text-[#3B1D7A]">
                აქტიური ყოველდღიური დავალებები
              </h2>
              <p className="text-xs text-slate-500">
                მონიშნე შესრულებული ჩვევები XP-ის და ტემპერატურის გასაზრდელად
              </p>
            </div>
            <button
              type="button"
              onClick={onOpenChallengesTab}
              className="rounded-xl border border-purple-200 bg-[#F3EEFF] px-3 py-1.5 text-xs font-bold text-[#4F2B9E] transition hover:bg-purple-100"
            >
              + ჩელენჯის არჩევა
            </button>
          </div>

          {tasks.length === 0 ? (
            <div className="rounded-xl border border-dashed border-purple-200 bg-[#FAF8FF] p-8 text-center">
              <p className="text-sm font-medium text-slate-600">
                აქტიური დავალებები ჯერ არ გაქვს.
              </p>
              <button
                type="button"
                onClick={onOpenChallengesTab}
                className="mt-3 rounded-xl bg-[#4F2B9E] px-4 py-2 text-xs font-bold text-white hover:bg-[#6C42C8]"
              >
                გახსენი 6 მზა ჩელენჯი
              </button>
            </div>
          ) : (
            <ul className="space-y-2.5">
              {tasks.map((task) => {
                const preview = calculateDynamicXpLocal(
                  task.difficulty,
                  stats.streakDays,
                  stats.temperature,
                );
                return (
                  <li
                    key={task.id}
                    className={`flex items-center justify-between gap-3 rounded-xl border p-3 transition ${
                      task.completedToday
                        ? 'border-emerald-200 bg-emerald-50/70'
                        : 'border-purple-100 bg-[#FAF8FF] hover:border-purple-300'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => onToggleTask(task.id)}
                      className="flex flex-1 items-center gap-3 text-left"
                    >
                      <span
                        className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-lg border transition ${
                          task.completedToday
                            ? 'border-emerald-500 bg-emerald-500 text-white'
                            : 'border-purple-300 bg-white text-transparent'
                        }`}
                      >
                        <Check className="h-4 w-4" />
                      </span>
                      <div>
                        <div
                          className={`text-sm font-semibold ${
                            task.completedToday ? 'text-slate-500 line-through' : 'text-slate-900'
                          }`}
                        >
                          {task.title}
                        </div>
                        <div className="mt-0.5 flex flex-wrap items-center gap-2 text-[11px] text-slate-500">
                          <span className="rounded bg-purple-100 px-1.5 py-0.5 font-medium text-[#4F2B9E]">
                            {task.category}
                          </span>
                          <span>{DIFFICULTY_LABELS[task.difficulty]}</span>
                        </div>
                      </div>
                    </button>

                    <div className="flex items-center gap-2">
                      <span className="inline-flex items-center gap-1 rounded-lg bg-amber-100 px-2 py-1 text-xs font-bold text-amber-800">
                        <Sparkles className="h-3 w-3" />+
                        {task.completedToday ? task.awardedXpToday : preview.earnedXp} XP
                      </span>
                      <button
                        type="button"
                        onClick={() => onDeleteTask(task.id)}
                        aria-label="დავალების წაშლა"
                        className="rounded-lg p-1.5 text-slate-400 transition hover:bg-rose-50 hover:text-rose-600"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}
