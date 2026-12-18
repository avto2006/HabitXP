import { useEffect, useMemo, useState } from 'react';
import {
  Activity,
  Calendar,
  Check,
  CheckCircle2,
  Flame,
  Layers,
  Play,
  PlusCircle,
  Search,
  Sparkles,
  TrendingUp,
  X,
} from 'lucide-react';
import { CHALLENGE_TEMPLATES, DIFFICULTY_LABELS } from '../data/challengeTemplates';
import type { ChallengeTemplate, Difficulty, HabitTask } from '../types/habit';

interface ChallengesViewProps {
  tasks: HabitTask[];
  busyAction: boolean;
  onActivateTemplate: (template: ChallengeTemplate) => void;
}

interface ChallengeProgressEntry {
  completedDays: number;
  lastUpdated: string;
}

interface TemplateHabitItem {
  title: string;
  difficulty: Difficulty;
}

const STORAGE_KEY = 'habitxp_challenge_progress_v1';

const FALLBACK_DIFFICULTY_LABELS: Record<Difficulty, string> = {
  LIGHT: 'მსუბუქი',
  STANDARD: 'სტანდარტული',
  INTENSE: 'ინტენსიური',
};

function getDifficultyLabel(difficulty: unknown): string {
  const key = (typeof difficulty === 'string' ? difficulty : 'STANDARD') as Difficulty;
  return (
    (DIFFICULTY_LABELS && DIFFICULTY_LABELS[key]) ||
    FALLBACK_DIFFICULTY_LABELS[key] ||
    'სტანდარტული'
  );
}

function loadChallengeProgress(): Record<string, ChallengeProgressEntry> {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as Record<string, ChallengeProgressEntry>;
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

function getTemplateDescription(template: ChallengeTemplate): string {
  const raw = template as unknown as Record<string, unknown>;
  return typeof raw.description === 'string' ? raw.description : '';
}

function getTemplateXpReward(template: ChallengeTemplate): number {
  const raw = template as unknown as Record<string, unknown>;
  if (typeof raw.xpReward === 'number') return raw.xpReward;
  if (typeof raw.xp_reward === 'number') return raw.xp_reward;
  return 0;
}

function getTemplateDurationDays(template: ChallengeTemplate): number {
  const raw = template as unknown as Record<string, unknown>;
  if (typeof raw.durationDays === 'number' && raw.durationDays > 0) {
    return raw.durationDays;
  }
  if (typeof raw.duration === 'number' && raw.duration > 0) {
    return raw.duration;
  }
  return 30;
}

function getTemplateHabits(template: ChallengeTemplate): TemplateHabitItem[] {
  const raw = template as unknown as Record<string, unknown>;
  const list = raw.habits ?? raw.tasks ?? raw.items;
  if (!Array.isArray(list)) return [];

  return list
    .map((item) => {
      if (typeof item === 'string') {
        return { title: item, difficulty: template.difficulty ?? 'STANDARD' };
      }
      const obj = (item ?? {}) as Record<string, unknown>;
      const diff =
        (typeof obj.difficulty === 'string' ? (obj.difficulty as Difficulty) : undefined) ??
        template.difficulty ??
        'STANDARD';
      return {
        title: typeof obj.title === 'string' ? obj.title : '',
        difficulty: diff,
      };
    })
    .filter((h) => h.title.trim().length > 0);
}

function getTaskTemplateId(task: HabitTask): string | undefined {
  const raw = task as unknown as Record<string, unknown>;
  if (typeof raw.sourceTemplateId === 'string') return raw.sourceTemplateId;
  if (typeof raw.templateId === 'string') return raw.templateId;
  return undefined;
}

export function ChallengesView({
  tasks = [],
  busyAction = false,
  onActivateTemplate,
}: ChallengesViewProps) {
  const [selectedCategory, setSelectedCategory] = useState<string>('ყველა');
  const [searchQuery, setSearchQuery] = useState('');
  const [activeTemplateId, setActiveTemplateId] = useState<string | null>(null);
  const [progressMap, setProgressMap] = useState<Record<string, ChallengeProgressEntry>>(
    () => loadChallengeProgress(),
  );

  const safeTemplates = useMemo(
    () =>
      Array.isArray(CHALLENGE_TEMPLATES)
        ? CHALLENGE_TEMPLATES.filter((t): t is ChallengeTemplate => Boolean(t && t.id))
        : [],
    [],
  );

  const safeTasks = useMemo(() => (Array.isArray(tasks) ? tasks : []), [tasks]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(progressMap));
    } catch {
      // ignore storage quota errors
    }
  }, [progressMap]);

  const categories = useMemo(() => {
    const set = new Set<string>(['ყველა']);
    safeTemplates.forEach((t) => {
      if (t.category) set.add(t.category);
    });
    return Array.from(set);
  }, [safeTemplates]);

  const activeTemplateIds = useMemo(() => {
    const active = new Set<string>();
    for (const task of safeTasks) {
      const tplId = getTaskTemplateId(task);
      if (tplId) active.add(tplId);
    }
    return active;
  }, [safeTasks]);

  const filteredTemplates = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return safeTemplates.filter((template) => {
      if (selectedCategory !== 'ყველა' && template.category !== selectedCategory) {
        return false;
      }
      if (!q) return true;
      const desc = getTemplateDescription(template).toLowerCase();
      const habits = getTemplateHabits(template);
      const title = typeof template.title === 'string' ? template.title.toLowerCase() : '';
      const category = typeof template.category === 'string' ? template.category.toLowerCase() : '';
      return (
        title.includes(q) ||
        desc.includes(q) ||
        category.includes(q) ||
        habits.some((h) => h.title.toLowerCase().includes(q))
      );
    });
  }, [safeTemplates, selectedCategory, searchQuery]);

  const totalPotentialXp = useMemo(
    () => safeTemplates.reduce((sum, t) => sum + getTemplateXpReward(t), 0),
    [safeTemplates],
  );

  const weeklyCompletionPct = useMemo(() => {
    if (safeTasks.length === 0) return 0;
    const done = safeTasks.filter((t) => t.completedToday).length;
    return Math.round((done / safeTasks.length) * 100);
  }, [safeTasks]);

  const selectedTemplate = useMemo(
    () => safeTemplates.find((t) => t.id === activeTemplateId) ?? null,
    [safeTemplates, activeTemplateId],
  );

  const getCompletedDays = (template: ChallengeTemplate) => {
    const duration = getTemplateDurationDays(template);
    const saved = progressMap[template.id]?.completedDays;
    if (typeof saved === 'number') {
      return Math.min(duration, Math.max(0, saved));
    }
    return activeTemplateIds.has(template.id) ? 1 : 0;
  };

  const handleStartOrAdd = (template: ChallengeTemplate) => {
    const duration = getTemplateDurationDays(template);
    const current = getCompletedDays(template);
    setProgressMap((prev) => ({
      ...prev,
      [template.id]: {
        completedDays: Math.min(duration, Math.max(1, current)),
        lastUpdated: new Date().toISOString(),
      },
    }));
    onActivateTemplate(template);
  };

  const handleStepDay = (template: ChallengeTemplate, delta: number) => {
    const duration = getTemplateDurationDays(template);
    const current = getCompletedDays(template);
    const next = Math.min(duration, Math.max(0, current + delta));
    setProgressMap((prev) => ({
      ...prev,
      [template.id]: {
        completedDays: next,
        lastUpdated: new Date().toISOString(),
      },
    }));
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-white sm:text-3xl">
          ჩელენჯების შაბლონები
        </h1>
        <p className="mt-1 text-sm text-purple-200/80">
          აირჩიეთ სტრუქტურირებული ჩელენჯი და დაამატეთ მისი ყოველდღიური წესები თქვენს ტრეკერში.
        </p>
      </div>

      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-wrap items-center gap-2">
          {categories.map((cat) => {
            const active = selectedCategory === cat;
            return (
              <button
                key={cat}
                type="button"
                onClick={() => setSelectedCategory(cat)}
                className={`cursor-pointer rounded-xl px-3.5 py-1.5 text-xs font-semibold transition ${
                  active
                    ? 'bg-gradient-to-r from-[#7C3AED] to-[#9333EA] text-white shadow-[0_6px_20px_rgba(124,58,237,0.45)]'
                    : 'border border-white/15 bg-[#2A1B4E]/75 text-purple-200/80 hover:border-violet-400/40 hover:bg-white/10 hover:text-white'
                }`}
              >
                {cat}
              </button>
            );
          })}
        </div>

        <div className="relative w-full lg:w-72">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-purple-200/60" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="მოძებნე ჩელენჯი..."
            className="w-full rounded-xl border border-white/15 bg-[#2A1B4E]/80 py-2 pl-10 pr-3.5 text-xs text-white placeholder:text-purple-200/45 transition focus:border-violet-400 focus:bg-[#32215C] focus:outline-none focus:ring-2 focus:ring-violet-500/35 sm:text-sm"
          />
        </div>
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <div className="flex items-center justify-between rounded-2xl border border-white/15 bg-[#2A1B4E]/75 px-4 py-3 text-white backdrop-blur-xl">
          <div className="flex items-center gap-2.5 text-xs font-semibold text-purple-100">
            <Activity className="h-4 w-4 text-emerald-300" />
            <span>აქტიური ჩელენჯები:</span>
            <strong className="tabular-nums text-emerald-300">
              {activeTemplateIds.size} / {safeTemplates.length}
            </strong>
          </div>
          <div className="flex items-center gap-1">
            {safeTemplates.map((t) => (
              <span
                key={t.id}
                className={`h-2 w-2 rounded-full ${
                  activeTemplateIds.has(t.id) ? 'bg-emerald-400' : 'bg-white/20'
                }`}
              />
            ))}
          </div>
        </div>

        <div className="flex items-center gap-2.5 rounded-2xl border border-white/15 bg-[#2A1B4E]/75 px-4 py-3 text-xs font-semibold text-purple-100 backdrop-blur-xl">
          <Sparkles className="h-4 w-4 text-amber-300" />
          <span>ჯამური პოტენციური XP:</span>
          <strong className="tabular-nums text-amber-300">
            +{totalPotentialXp.toLocaleString()} XP
          </strong>
        </div>

        <div className="flex items-center justify-between rounded-2xl border border-white/15 bg-[#2A1B4E]/75 px-4 py-3 text-xs font-semibold text-purple-100 backdrop-blur-xl">
          <div className="flex items-center gap-2">
            <TrendingUp className="h-4 w-4 text-sky-300" />
            <span>კვირის შესრულების მაჩვენებელი:</span>
            <strong className="tabular-nums text-sky-200">{weeklyCompletionPct}%</strong>
          </div>
          <div className="h-1.5 w-16 overflow-hidden rounded-full bg-[#1B1136]">
            <div
              className="h-full rounded-full bg-gradient-to-r from-sky-400 to-emerald-400"
              style={{ width: `${weeklyCompletionPct}%` }}
            />
          </div>
        </div>
      </div>

      {filteredTemplates.length === 0 ? (
        <div className="rounded-2xl border border-white/15 bg-[#2A1B4E]/75 p-10 text-center text-sm text-purple-200/80 backdrop-blur-xl">
          ამ ფილტრით ჩელენჯი ვერ მოიძებნა.
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3">
          {filteredTemplates.map((template) => {
            const isActive = activeTemplateIds.has(template.id);
            const duration = getTemplateDurationDays(template);
            const completedDays = getCompletedDays(template);
            const pct = duration > 0 ? Math.round((completedDays / duration) * 100) : 0;
            const description = getTemplateDescription(template);
            const xpReward = getTemplateXpReward(template);
            const habits = getTemplateHabits(template);

            return (
              <article
                key={template.id}
                className="flex flex-col justify-between rounded-2xl border border-white/15 bg-[#2A1B4E]/75 p-5 text-white shadow-[0_16px_45px_rgba(9,4,26,0.45)] backdrop-blur-xl transition hover:border-violet-400/40"
              >
                <div>
                  <div className="flex flex-wrap items-center gap-1.5 text-[11px] font-bold">
                    <span className="inline-flex items-center gap-1 rounded-lg border border-white/10 bg-[#1B1136]/80 px-2 py-0.5 tabular-nums text-purple-100">
                      <Calendar className="h-3 w-3 text-violet-300" />
                      {duration} დღე
                    </span>
                    <span className="inline-flex items-center gap-1 rounded-lg border border-violet-300/25 bg-violet-500/20 px-2 py-0.5 text-violet-200">
                      <Flame className="h-3 w-3 text-orange-300" />
                      {getDifficultyLabel(template.difficulty)}
                    </span>
                    {xpReward > 0 && (
                      <span className="rounded-lg border border-amber-300/35 bg-amber-400/15 px-2 py-0.5 tabular-nums text-amber-200">
                        +{xpReward} XP
                      </span>
                    )}
                    {isActive && (
                      <span className="inline-flex items-center gap-1 rounded-lg border border-emerald-400/35 bg-emerald-500/15 px-2 py-0.5 text-emerald-200">
                        <CheckCircle2 className="h-3 w-3" />
                        აქტიური
                      </span>
                    )}
                  </div>

                  <div className="mt-3.5 flex items-start justify-between gap-2">
                    <div>
                      <h2 className="text-lg font-bold text-white">{template.title}</h2>
                      <span className="mt-0.5 inline-block text-[11px] font-medium text-violet-200/80">
                        {template.category}
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => setActiveTemplateId(template.id)}
                      className="cursor-pointer rounded-lg border border-white/10 bg-[#1B1136]/75 px-2.5 py-1 text-[11px] font-semibold text-purple-100 transition hover:border-violet-400/40 hover:bg-white/10"
                    >
                      დეტალები
                    </button>
                  </div>

                  {description && (
                    <p className="mt-2 text-xs leading-relaxed text-purple-200/75">
                      {description}
                    </p>
                  )}

                  <div className="mt-4 space-y-1.5">
                    <div className="flex items-center justify-between text-[11px] tabular-nums">
                      <span className="font-semibold text-emerald-300">
                        {pct}% დასრულებული
                      </span>
                      <span className="text-purple-200/70">
                        {completedDays} / {duration} დღე
                      </span>
                    </div>
                    <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#1B1136]">
                      <div
                        className="h-full rounded-full bg-gradient-to-r from-emerald-400 to-violet-400 transition-all duration-300"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>

                  {habits.length > 0 && (
                    <ul className="mt-4 space-y-1.5 border-t border-white/10 pt-3">
                      {habits.map((habit, idx) => (
                        <li
                          key={`${habit.title}-${idx}`}
                          className="flex items-center justify-between gap-2 text-xs text-purple-100/90"
                        >
                          <span className="flex items-center gap-2">
                            <span className="tabular-nums text-[11px] text-purple-200/55">
                              {idx + 1}.
                            </span>
                            <span>{habit.title}</span>
                          </span>
                          <span className="shrink-0 rounded border border-white/10 bg-[#1B1136]/80 px-1.5 py-0.5 text-[10px] font-semibold text-purple-200/80">
                            {getDifficultyLabel(habit.difficulty)}
                          </span>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>

                <button
                  type="button"
                  disabled={busyAction}
                  onClick={() => handleStartOrAdd(template)}
                  className={`mt-5 flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-xs font-bold transition disabled:cursor-not-allowed disabled:opacity-60 ${
                    isActive
                      ? 'border border-emerald-400/40 bg-emerald-500/20 text-emerald-200 hover:bg-emerald-500/30'
                      : 'bg-gradient-to-r from-[#7C3AED] to-[#9333EA] text-white shadow-[0_8px_24px_rgba(124,58,237,0.45)] hover:from-[#8B5CF6] hover:to-[#A855F7]'
                  }`}
                >
                  {isActive ? (
                    <>
                      <PlusCircle className="h-4 w-4" />
                      <span>ჩელენჯი აქტიურია (დამატება ხელახლა)</span>
                    </>
                  ) : (
                    <>
                      <Play className="h-4 w-4" />
                      <span>ჩელენჯის დაწყება</span>
                    </>
                  )}
                </button>
              </article>
            );
          })}
        </div>
      )}

      {selectedTemplate && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm"
          onClick={() => setActiveTemplateId(null)}
        >
          <div
            className="w-full max-w-lg rounded-2xl border border-white/15 bg-[#231546] p-6 text-white shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <div className="flex items-center gap-2 text-xs text-violet-200">
                  <Layers className="h-4 w-4 text-violet-300" />
                  <span>{selectedTemplate.category}</span>
                  <span>•</span>
                  <span className="tabular-nums">
                    {getTemplateDurationDays(selectedTemplate)} დღე
                  </span>
                </div>
                <h3 className="mt-1 text-xl font-bold">{selectedTemplate.title}</h3>
              </div>
              <button
                type="button"
                onClick={() => setActiveTemplateId(null)}
                aria-label="დახურვა"
                className="cursor-pointer rounded-lg p-1.5 text-purple-200/75 hover:bg-white/10 hover:text-white"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {getTemplateDescription(selectedTemplate) && (
              <p className="mt-2 text-sm text-purple-200/80">
                {getTemplateDescription(selectedTemplate)}
              </p>
            )}

            <div className="mt-4 rounded-xl border border-white/10 bg-[#170D30] p-4">
              <div className="flex items-center justify-between text-xs">
                <span className="font-semibold text-purple-200">ჩელენჯის დღეების პროგრესი</span>
                <span className="font-bold tabular-nums text-emerald-300">
                  {getCompletedDays(selectedTemplate)} / {getTemplateDurationDays(selectedTemplate)}{' '}
                  დღე
                </span>
              </div>
              <div className="mt-3 flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => handleStepDay(selectedTemplate, -1)}
                  className="cursor-pointer rounded-lg border border-white/15 bg-white/5 px-3 py-1.5 text-xs font-bold hover:bg-white/10"
                >
                  -1 დღე
                </button>
                <button
                  type="button"
                  onClick={() => handleStepDay(selectedTemplate, 1)}
                  className="inline-flex cursor-pointer items-center gap-1 rounded-lg bg-emerald-500 px-3 py-1.5 text-xs font-bold text-white hover:bg-emerald-400"
                >
                  <Check className="h-3.5 w-3.5" />
                  <span>+1 დღის მონიშვნა</span>
                </button>
              </div>
            </div>

            <ul className="mt-4 max-h-52 space-y-2 overflow-y-auto pr-1 text-xs">
              {getTemplateHabits(selectedTemplate).map((h, idx) => (
                <li
                  key={`${h.title}-${idx}`}
                  className="flex items-center justify-between rounded-lg border border-white/10 bg-[#170D30]/80 px-3 py-2"
                >
                  <span>{h.title}</span>
                  <span className="text-violet-200">{getDifficultyLabel(h.difficulty)}</span>
                </li>
              ))}
            </ul>

            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setActiveTemplateId(null)}
                className="cursor-pointer rounded-xl border border-white/15 px-4 py-2 text-xs font-semibold text-purple-200 hover:bg-white/10"
              >
                დახურვა
              </button>
              <button
                type="button"
                disabled={busyAction}
                onClick={() => {
                  handleStartOrAdd(selectedTemplate);
                  setActiveTemplateId(null);
                }}
                className="cursor-pointer rounded-xl bg-gradient-to-r from-[#7C3AED] to-[#9333EA] px-4 py-2 text-xs font-bold text-white hover:from-[#8B5CF6] hover:to-[#A855F7]"
              >
                ტრეკერში დამატება
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}