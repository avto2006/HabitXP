import { useMemo, useState, type FormEvent } from 'react';
import {
  Check,
  FileDown,
  Flame,
  Plus,
  Search,
  Shield,
  ShieldAlert,
  Sparkles,
  Trash2,
  Zap,
  AlertTriangle,
} from 'lucide-react';
import { DIFFICULTY_LABELS } from '../data/challengeTemplates';
import { calculateDynamicXpLocal } from '../services/habitEngineLocal';
import type {
  DailySummaryReport,
  Difficulty,
  HabitState,
  HabitTask,
  ShieldPromptState,
} from '../types/habit';

interface DashboardViewProps {
  stats: HabitState;
  tasks: HabitTask[];
  reports?: DailySummaryReport[];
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

const WEEK_DAY_LABELS = ['კვი', 'ორშ', 'სამ', 'ოთხ', 'ხუთ', 'პარ', 'შაბ'];

function toLocalDateKey(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function DashboardView({
  stats,
  tasks,
  reports = [],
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
  const [taskSearch, setTaskSearch] = useState('');
  const [selectedCategoryFilter, setSelectedCategoryFilter] = useState<string>('ყველა');

  const completedCount = tasks.filter((t) => t.completedToday).length;
  const completionPct =
    tasks.length > 0 ? Math.round((completedCount / tasks.length) * 100) : 0;

  const standardPreview = calculateDynamicXpLocal(
    'STANDARD',
    stats.streakDays,
    stats.temperature,
  );

  const completionsByDate = useMemo(() => {
    const map = new Map<string, number>();
    for (const report of reports) {
      const key = report.dateLabel?.slice(0, 10);
      if (!key) continue;
      const prev = map.get(key) ?? 0;
      map.set(key, Math.max(prev, report.completedCount));
    }
    const todayKey = toLocalDateKey(new Date());
    if (completedCount > 0) {
      map.set(todayKey, Math.max(map.get(todayKey) ?? 0, completedCount));
    }
    return map;
  }, [reports, completedCount]);

  const weekDays = useMemo(() => {
    const now = new Date();
    const startOfWeek = new Date(now);
    startOfWeek.setDate(now.getDate() - now.getDay());

    return Array.from({ length: 7 }, (_, idx) => {
      const dayDate = new Date(startOfWeek);
      dayDate.setDate(startOfWeek.getDate() + idx);
      const key = toLocalDateKey(dayDate);
      const count = completionsByDate.get(key) ?? 0;
      const isToday = key === toLocalDateKey(now);
      return {
        key,
        label: WEEK_DAY_LABELS[dayDate.getDay()],
        done: count > 0,
        isToday,
      };
    });
  }, [completionsByDate]);

  const heatmapCells = useMemo(() => {
    const totalCells = 28;
    const now = new Date();

    return Array.from({ length: totalCells }, (_, idx) => {
      const offset = totalCells - 1 - idx;
      const d = new Date(now);
      d.setDate(now.getDate() - offset);
      const key = toLocalDateKey(d);
      const count = completionsByDate.get(key) ?? 0;

      if (count >= 4) return { key, level: 'peak' as const };
      if (count > 0) return { key, level: 'active' as const };
      return { key, level: 'idle' as const };
    });
  }, [completionsByDate]);

  const categories = useMemo(() => {
    const set = new Set<string>(['ყველა']);
    tasks.forEach((t) => {
      if (t.category) set.add(t.category);
    });
    return Array.from(set);
  }, [tasks]);

  const filteredTasks = useMemo(() => {
    const q = taskSearch.trim().toLowerCase();
    return tasks.filter((task) => {
      if (selectedCategoryFilter !== 'ყველა' && task.category !== selectedCategoryFilter) {
        return false;
      }
      if (!q) return true;
      return (
        task.title.toLowerCase().includes(q) ||
        task.category.toLowerCase().includes(q)
      );
    });
  }, [tasks, taskSearch, selectedCategoryFilter]);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const trimmed = title.trim();
    if (!trimmed) return;
    onAddCustomTask(trimmed, category.trim() || 'პირადი', difficulty);
    setTitle('');
  };

  return (
    <div className="space-y-6">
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
                className="cursor-pointer rounded-xl bg-emerald-500 px-4 py-2 text-xs font-bold text-white transition hover:bg-emerald-400 disabled:cursor-not-allowed disabled:opacity-60"
              >
                დადასტურება
              </button>
              <button
                type="button"
                disabled={busyAction}
                onClick={() => onShieldDecision(false)}
                className="cursor-pointer rounded-xl border border-white/20 bg-white/10 px-4 py-2 text-xs font-bold text-rose-200 transition hover:bg-rose-500/30 disabled:cursor-not-allowed disabled:opacity-60"
              >
                უარყოფა
              </button>
            </div>
          </div>
        </div>
      )}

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
                  შეასრულეთ 5-წუთიანი ფოკუსის ან გაწელვის სესია და დაიბრუნეთ +15% ტემპერატურა.
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={onCompleteRecoveryQuest}
              className="inline-flex shrink-0 cursor-pointer items-center gap-1.5 rounded-xl bg-rose-500 px-4 py-2 text-xs font-bold text-white transition hover:bg-rose-400"
            >
              <Zap className="h-4 w-4" />
              <span>მინი-ქვესტის შესრულება (+15%)</span>
            </button>
          </div>
        </div>
      )}

      {/* Top Hero / Controls Row (ONLY ONCE) */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <div className="rounded-2xl border border-white/15 bg-[#2A1B4E]/75 p-5 shadow-[0_16px_45px_rgba(9,4,26,0.45)] backdrop-blur-xl lg:col-span-2">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h1 className="text-xl font-bold text-white sm:text-2xl">
                დღის პროგრესი და XP ძრავა
              </h1>
              <p className="mt-1 text-xs text-purple-200/85 sm:text-sm">
                შესრულებულია {completedCount} / {tasks.length} დავალება • დღეს გამომუშავებულია{' '}
                <span className="font-bold tabular-nums text-amber-300">+{xpEarnedToday} XP</span>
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

          <div className="mt-3.5 flex items-center gap-3">
            <div className="h-2 flex-1 overflow-hidden rounded-full bg-[#1B1136]">
              <div
                className="h-full rounded-full bg-gradient-to-r from-emerald-400 to-violet-400 transition-all duration-300"
                style={{ width: `${completionPct}%` }}
              />
            </div>
            <span className="text-xs font-bold tabular-nums text-purple-100">
              {completionPct}%
            </span>
          </div>

          <div className="mt-4 flex flex-col gap-3 rounded-xl border border-white/10 bg-[#1B1136]/75 p-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="space-y-1.5">
              <div className="text-[11px] font-semibold text-purple-200/80">
                კვირის სტრიკი და თანმიმდევრულობა
              </div>
              <div className="grid grid-cols-7 gap-1.5">
                {weekDays.map((day) => (
                  <div key={day.key} className="flex flex-col items-center gap-1">
                    <span
                      className={`text-[10px] ${
                        day.isToday ? 'font-bold text-amber-300' : 'text-purple-200/60'
                      }`}
                    >
                      {day.label}
                    </span>
                    <span
                      title={`${day.key}${day.done ? ' — შესრულებულია' : ''}`}
                      className={`flex h-6 w-6 items-center justify-center rounded-md border text-[10px] font-bold ${
                        day.done
                          ? 'border-emerald-400/50 bg-emerald-500/20 text-emerald-200'
                          : day.isToday
                            ? 'border-amber-300/40 bg-[#2A1B4E]/80 text-amber-200/70'
                            : 'border-white/10 bg-[#2A1B4E]/60 text-purple-200/35'
                      }`}
                    >
                      {day.done ? <Check className="h-3 w-3" /> : '·'}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            <div className="flex flex-col items-start gap-1 sm:items-end">
              <span className="text-[10px] font-medium text-purple-200/65">ბოლო 28 დღე</span>
              <div className="grid grid-cols-7 gap-1">
                {heatmapCells.map((cell) => (
                  <span
                    key={cell.key}
                    title={cell.key}
                    className={`h-2.5 w-2.5 rounded-[3px] ${
                      cell.level === 'peak'
                        ? 'bg-emerald-400'
                        : cell.level === 'active'
                          ? 'bg-emerald-500/55'
                          : 'bg-white/10'
                    }`}
                  />
                ))}
              </div>
            </div>
          </div>

          <div className="mt-3.5 grid grid-cols-2 gap-3 sm:grid-cols-4">
            <div className="rounded-xl border border-white/10 bg-[#1B1136]/75 p-3">
              <div className="text-[11px] text-purple-200/75">საბაზისო XP (სტანდ.)</div>
              <div className="mt-1 text-lg font-bold tabular-nums text-white">
                {standardPreview.baseXp} XP
              </div>
            </div>
            <div className="rounded-xl border border-white/10 bg-[#1B1136]/75 p-3">
              <div className="text-[11px] text-purple-200/75">სტრიკის ბონუსი</div>
              <div className="mt-1 text-lg font-bold tabular-nums text-amber-300">
                +{standardPreview.streakBonus} XP
              </div>
            </div>
            <div className="rounded-xl border border-white/10 bg-[#1B1136]/75 p-3">
              <div className="text-[11px] text-purple-200/75">მულტიპლიკატორი</div>
              <div className="mt-1 text-lg font-bold tabular-nums text-orange-300">
                ×{standardPreview.temperatureMultiplier.toFixed(2)}
              </div>
            </div>
            <div className="rounded-xl border border-white/10 bg-[#1B1136]/75 p-3">
              <div className="text-[11px] text-purple-200/75">მოსალოდნელი ჯილდო</div>
              <div className="mt-1 text-lg font-bold tabular-nums text-emerald-300">
                {standardPreview.earnedXp} XP
              </div>
            </div>
          </div>
        </div>

        <div className="flex flex-col justify-between gap-4 rounded-2xl border border-white/15 bg-[#2A1B4E]/75 p-5 shadow-[0_16px_45px_rgba(9,4,26,0.45)] backdrop-blur-xl">
          <div className="flex items-center justify-between gap-2 rounded-xl border border-white/10 bg-[#1B1136]/75 px-3.5 py-3 text-xs tabular-nums">
            <div className="flex items-center gap-2">
              <Sparkles className="h-4 w-4 shrink-0 text-amber-300" />
              <div>
                <div className="font-bold text-white">+{xpEarnedToday} XP</div>
                <div className="text-[10px] text-purple-200/65">
                  {stats.xpBalance} ბალანსი
                </div>
              </div>
            </div>
            <div className="flex items-center gap-1.5 rounded-lg border border-sky-300/30 bg-sky-400/10 px-2.5 py-1 text-[11px] font-bold text-sky-200">
              <Shield className="h-3.5 w-3.5" />
              <span>{stats.shields} / 3 ფარი</span>
            </div>
          </div>

          <div>
            <h2 className="text-sm font-bold uppercase tracking-wide text-purple-200">
              დღის დახურვა და PDF
            </h2>
            <p className="mt-1 text-xs text-purple-200/80">
              {stats.lightDayPassActive
                ? 'მსუბუქი დღის საშვი აქტიურია (სტრიკი დაცულია).'
                : 'დახურეთ დღე პროგრესის შესანახად და PDF-ის გადმოსაწერად.'}
            </p>
          </div>

          <div className="space-y-2.5">
            <button
              type="button"
              disabled={busyAction}
              onClick={onCloseDayAndPdf}
              className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-500 px-4 py-2.5 text-sm font-bold text-white shadow-lg shadow-emerald-950/40 transition hover:from-emerald-400 hover:to-teal-400 disabled:cursor-not-allowed disabled:opacity-60"
            >
              <FileDown className="h-4 w-4" />
              <span>დღის დახურვა (Complete Day &amp; PDF)</span>
            </button>

            <button
              type="button"
              disabled={busyAction}
              onClick={onSimulateMissedDay}
              className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl border border-amber-300/35 bg-amber-500/15 px-4 py-2 text-xs font-bold text-amber-200 transition hover:bg-amber-500/25 disabled:cursor-not-allowed disabled:opacity-60"
            >
              <Flame className="h-4 w-4" />
              <span>დღის გამოტოვების სიმულაცია</span>
            </button>
          </div>
        </div>
      </div>

      {/* Main Grid: Custom Habit Form + Active Daily Tasks */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <section className="rounded-2xl border border-white/15 bg-[#2A1B4E]/75 p-5 text-white shadow-[0_16px_45px_rgba(9,4,26,0.45)] backdrop-blur-xl lg:col-span-4">
          <h2 className="text-base font-bold text-white">პირადი ჩვევის დამატება</h2>
          <p className="mt-0.5 text-xs text-purple-200/75">
            შექმენით საკუთარი ყოველდღიური დავალება სირთულის მიხედვით
          </p>

          <form onSubmit={handleSubmit} className="mt-4 space-y-3.5">
            <div>
              <label className="mb-1 block text-xs font-semibold text-purple-100/90">
                დასახელება
              </label>
              <input
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="მაგ.: 30 წუთი კითხვა"
                className="w-full rounded-xl border border-white/15 bg-[#1B1136]/80 px-3.5 py-2 text-sm text-white placeholder:text-purple-200/45 transition focus:border-violet-400 focus:bg-[#231645] focus:outline-none focus:ring-2 focus:ring-violet-500/35"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="mb-1 block text-xs font-semibold text-purple-100/90">
                  კატეგორია
                </label>
                <input
                  type="text"
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  className="w-full rounded-xl border border-white/15 bg-[#1B1136]/80 px-3 py-2 text-sm text-white placeholder:text-purple-200/45 transition focus:border-violet-400 focus:bg-[#231645] focus:outline-none focus:ring-2 focus:ring-violet-500/35"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-purple-100/90">
                  სირთულე
                </label>
                <select
                  value={difficulty}
                  onChange={(e) => setDifficulty(e.target.value as Difficulty)}
                  className="w-full rounded-xl border border-white/15 bg-[#1B1136]/80 px-3 py-2 text-sm text-white transition focus:border-violet-400 focus:bg-[#231645] focus:outline-none focus:ring-2 focus:ring-violet-500/35"
                >
                  <option value="LIGHT" className="bg-[#1B1136] text-white">
                    მსუბუქი (20 XP)
                  </option>
                  <option value="STANDARD" className="bg-[#1B1136] text-white">
                    სტანდარტული (30 XP)
                  </option>
                  <option value="INTENSE" className="bg-[#1B1136] text-white">
                    ინტენსიური (45 XP)
                  </option>
                </select>
              </div>
            </div>

            <button
              type="submit"
              className="flex w-full cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-gradient-to-r from-[#7C3AED] to-[#9333EA] px-4 py-2.5 text-sm font-bold text-white shadow-[0_8px_24px_rgba(124,58,237,0.45)] transition hover:from-[#8B5CF6] hover:to-[#A855F7]"
            >
              <Plus className="h-4 w-4" />
              <span>დავალების დამატება</span>
            </button>
          </form>
        </section>

        <section className="rounded-2xl border border-white/15 bg-[#2A1B4E]/75 p-5 text-white shadow-[0_16px_45px_rgba(9,4,26,0.45)] backdrop-blur-xl lg:col-span-8">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-base font-bold text-white">
                აქტიური ყოველდღიური დავალებები
              </h2>
              <p className="text-xs text-purple-200/75">
                მონიშნეთ შესრულებული ჩვევები XP-ისა და სტატისტიკის გასაზრდელად
              </p>
            </div>
            <button
              type="button"
              onClick={onOpenChallengesTab}
              className="cursor-pointer rounded-xl border border-violet-300/30 bg-violet-500/20 px-3 py-1.5 text-xs font-bold text-violet-100 transition hover:bg-violet-500/30"
            >
              + ჩვევების არჩევა
            </button>
          </div>

          {tasks.length > 0 && (
            <div className="mb-4 flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex flex-wrap items-center gap-1.5">
                {categories.map((cat) => {
                  const active = selectedCategoryFilter === cat;
                  return (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => setSelectedCategoryFilter(cat)}
                      className={`cursor-pointer rounded-lg px-2.5 py-1 text-[11px] font-semibold transition ${
                        active
                          ? 'bg-violet-600 text-white'
                          : 'border border-white/10 bg-[#1B1136]/75 text-purple-200/75 hover:text-white'
                      }`}
                    >
                      {cat}
                    </button>
                  );
                })}
              </div>
              <div className="relative w-full sm:w-52">
                <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-purple-200/55" />
                <input
                  type="text"
                  value={taskSearch}
                  onChange={(e) => setTaskSearch(e.target.value)}
                  placeholder="ძებნა..."
                  className="w-full rounded-lg border border-white/10 bg-[#1B1136]/80 py-1.5 pl-8 pr-3 text-xs text-white placeholder:text-purple-200/45 focus:border-violet-400 focus:outline-none"
                />
              </div>
            </div>
          )}

          {tasks.length === 0 ? (
            <div className="rounded-xl border border-dashed border-white/20 bg-[#1B1136]/65 p-8 text-center">
              <p className="text-sm font-medium text-purple-100/85">
                აქტიური დავალებები ჯერ არ გაქვთ.
              </p>
              <button
                type="button"
                onClick={onOpenChallengesTab}
                className="mt-3 cursor-pointer rounded-xl bg-gradient-to-r from-[#7C3AED] to-[#9333EA] px-4 py-2 text-xs font-bold text-white transition hover:from-[#8B5CF6] hover:to-[#A855F7]"
              >
                გახსენით 6 მზა ჩელენჯი
              </button>
            </div>
          ) : filteredTasks.length === 0 ? (
            <div className="rounded-xl border border-white/10 bg-[#1B1136]/65 p-6 text-center text-xs text-purple-200/75">
              ამ ფილტრით დავალება ვერ მოიძებნა.
            </div>
          ) : (
            <ul className="space-y-2.5">
              {filteredTasks.map((task) => {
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
                        ? 'border-emerald-400/40 bg-emerald-500/15'
                        : 'border-white/10 bg-[#1B1136]/75 hover:border-violet-400/40'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => onToggleTask(task.id)}
                      className="flex flex-1 cursor-pointer items-center gap-3 text-left"
                    >
                      <span
                        className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-lg border transition ${
                          task.completedToday
                            ? 'border-emerald-400 bg-emerald-500 text-white'
                            : 'border-white/25 bg-[#2A1B4E] text-transparent'
                        }`}
                      >
                        <Check className="h-4 w-4" />
                      </span>
                      <div>
                        <div
                          className={`text-sm font-semibold ${
                            task.completedToday
                              ? 'text-emerald-200/75 line-through'
                              : 'text-white'
                          }`}
                        >
                          {task.title}
                        </div>
                        <div className="mt-0.5 flex flex-wrap items-center gap-2 text-[11px] text-purple-200/70">
                          <span className="rounded border border-violet-300/25 bg-violet-500/20 px-1.5 py-0.5 font-medium text-violet-200">
                            {task.category}
                          </span>
                          <span>{DIFFICULTY_LABELS[task.difficulty]}</span>
                        </div>
                      </div>
                    </button>

                    <div className="flex items-center gap-2">
                      <span className="inline-flex items-center gap-1 rounded-lg border border-amber-300/35 bg-amber-400/15 px-2 py-1 text-xs font-bold tabular-nums text-amber-200">
                        <Sparkles className="h-3 w-3 text-amber-300" />+
                        {task.completedToday ? task.awardedXpToday : preview.earnedXp} XP
                      </span>
                      <button
                        type="button"
                        onClick={() => onDeleteTask(task.id)}
                        aria-label="დავალების წაშლა"
                        className="cursor-pointer rounded-lg p-1.5 text-purple-200/60 transition hover:bg-rose-500/20 hover:text-rose-200"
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