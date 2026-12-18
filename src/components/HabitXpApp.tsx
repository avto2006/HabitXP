import { useEffect, useRef, useState } from 'react';
import type { User } from '@supabase/supabase-js';
import { Loader2 } from 'lucide-react';
import { supabase } from '../lib/supabaseClient';
import {
  calculateDynamicXp,
  completeDay,
  decideShieldUsage,
  purchaseShopItem,
  simulateMissedDay,
} from '../services/habitEngineClient';
import {
  calculateDynamicXpLocal,
  clampTemperature,
  normalizeStreakGoal,
} from '../services/habitEngineLocal';
import { generateAndDownloadGeorgianPdf } from '../services/pdfReportGenerator';
import {
  DEFAULT_APP_DATA,
  loadUserAppData,
  saveUserAppData,
} from '../services/profilePersistence';
import type {
  AppPersistedData,
  ChallengeTemplate,
  DailySummaryReport,
  Difficulty,
  NavTab,
  ShieldPromptState,
  StreakGoalTarget,
} from '../types/habit';
import { ChallengesView } from './ChallengesView';
import { DashboardView } from './DashboardView';
import { HistoryPdfView } from './HistoryPdfView';
import { Navbar } from './Navbar';
import { StreakGoalModals } from './StreakGoalModals';
import { XpStoreView } from './XpStoreView';

interface HabitXpAppProps {
  user: User;
  onSignedOut: () => void;
}

export function HabitXpApp({ user, onSignedOut }: HabitXpAppProps) {
  const [activeTab, setActiveTab] = useState<NavTab>('dashboard');
  const [data, setData] = useState<AppPersistedData>(DEFAULT_APP_DATA);
  const [loadingData, setLoadingData] = useState(true);
  const [signingOut, setSigningOut] = useState(false);
  const [busyAction, setBusyAction] = useState(false);
  const [shieldPrompt, setShieldPrompt] = useState<ShieldPromptState | null>(null);
  const [goalSelectorOpen, setGoalSelectorOpen] = useState(false);
  const [achievedGoalModal, setAchievedGoalModal] = useState<{
    target: StreakGoalTarget;
    rewardXp: number;
  } | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  const dataRef = useRef<AppPersistedData>(data);
  dataRef.current = data;

  useEffect(() => {
    let active = true;
    loadUserAppData(user)
      .then((loaded) => {
        if (active) {
          dataRef.current = loaded;
          setData(loaded);
        }
      })
      .finally(() => {
        if (active) setLoadingData(false);
      });
    return () => {
      active = false;
    };
  }, [user]);

  useEffect(() => {
    if (!toast) return;
    const t = window.setTimeout(() => setToast(null), 3500);
    return () => window.clearTimeout(t);
  }, [toast]);

  const updateAndPersist = (updater: (prev: AppPersistedData) => AppPersistedData) => {
    setData((prev) => {
      const next = updater(prev);
      dataRef.current = next;
      void saveUserAppData(user, next);
      return next;
    });
  };

  const handleSignOut = async () => {
    setSigningOut(true);
    try {
      await supabase?.auth.signOut();
      onSignedOut();
    } finally {
      setSigningOut(false);
    }
  };

  const handleStartChallenge = (template: ChallengeTemplate) => {
    updateAndPersist((prev) => {
      const existingTitles = new Set(prev.tasks.map((t) => t.title));
      const newTasks = template.dailyTasks
        .filter((title) => !existingTitles.has(title))
        .map((title) => ({
          id: crypto.randomUUID(),
          title,
          category: template.category,
          difficulty: template.difficulty,
          sourceChallengeId: template.id,
          completedToday: false,
          awardedXpToday: 0,
        }));

      const nextChallengeIds = prev.activeChallengeIds.includes(template.id)
        ? prev.activeChallengeIds
        : [...prev.activeChallengeIds, template.id];

      return {
        ...prev,
        activeChallengeIds: nextChallengeIds,
        tasks: [...prev.tasks, ...newTasks],
      };
    });
    setToast(`„${template.title}“ დაემატა აქტიურ დავალებებში.`);
    setActiveTab('dashboard');
  };

  const handleAddCustomTask = (
    title: string,
    category: string,
    difficulty: Difficulty,
  ) => {
    updateAndPersist((prev) => ({
      ...prev,
      tasks: [
        {
          id: crypto.randomUUID(),
          title,
          category,
          difficulty,
          completedToday: false,
          awardedXpToday: 0,
        },
        ...prev.tasks,
      ],
    }));
    setToast('ახალი ჩვევა დაემატა.');
  };

  const handleToggleTask = async (taskId: string) => {
    const current = dataRef.current;
    const target = current.tasks.find((t) => t.id === taskId);
    if (!target) return;

    if (!target.completedToday) {
      const localCalc = calculateDynamicXpLocal(
        target.difficulty,
        current.stats.streakDays,
        current.stats.temperature,
      );
      const remoteCalc = await calculateDynamicXp(
        target.difficulty,
        current.stats.streakDays,
        current.stats.temperature,
      );
      const earnedXp =
        remoteCalc.earnedXp > 0 ? remoteCalc.earnedXp : localCalc.earnedXp;

      let applied = false;
      updateAndPersist((prev) => {
        const latestTask = prev.tasks.find((t) => t.id === taskId);
        if (!latestTask || latestTask.completedToday) return prev;
        applied = true;

        return {
          ...prev,
          xpEarnedToday: prev.xpEarnedToday + earnedXp,
          stats: {
            ...prev.stats,
            xpBalance: prev.stats.xpBalance + earnedXp,
            temperature: clampTemperature(prev.stats.temperature + 5),
          },
          tasks: prev.tasks.map((t) =>
            t.id === taskId
              ? { ...t, completedToday: true, awardedXpToday: earnedXp }
              : t,
          ),
        };
      });

      if (applied) {
        setToast(`+${earnedXp} XP დაემატა!`);
      }
    } else {
      const fallbackRefund = target.awardedXpToday;
      updateAndPersist((prev) => {
        const latestTask = prev.tasks.find((t) => t.id === taskId);
        if (!latestTask || !latestTask.completedToday) return prev;
        const refund = Math.max(0, latestTask.awardedXpToday || fallbackRefund);

        return {
          ...prev,
          xpEarnedToday: Math.max(0, prev.xpEarnedToday - refund),
          stats: {
            ...prev.stats,
            xpBalance: Math.max(0, prev.stats.xpBalance - refund),
          },
          tasks: prev.tasks.map((t) =>
            t.id === taskId ? { ...t, completedToday: false, awardedXpToday: 0 } : t,
          ),
        };
      });
    }
  };

  const handleDeleteTask = (taskId: string) => {
    updateAndPersist((prev) => {
      const removed = prev.tasks.find((t) => t.id === taskId);
      const refund = removed?.completedToday ? Math.max(0, removed.awardedXpToday) : 0;
      return {
        ...prev,
        xpEarnedToday: Math.max(0, prev.xpEarnedToday - refund),
        stats: {
          ...prev.stats,
          xpBalance: Math.max(0, prev.stats.xpBalance - refund),
        },
        tasks: prev.tasks.filter((t) => t.id !== taskId),
      };
    });
  };

  const handleCompleteRecoveryQuest = () => {
    updateAndPersist((prev) => ({
      ...prev,
      recoveryQuestDoneToday: true,
      dailyEventsToday: [
        ...(prev.dailyEventsToday ?? []),
        'აღდგენის მინი-ქვესტი შესრულდა (+15% ტემპერატურა)',
      ],
      stats: {
        ...prev.stats,
        temperature: clampTemperature(prev.stats.temperature + 15),
      },
    }));
    setToast('აღდგენის მინი-ქვესტი შესრულდა: +15% ტემპერატურა!');
  };

  const handleCloseDayAndPdf = async () => {
    setBusyAction(true);
    try {
      const current = dataRef.current;
      const nextDayNumber = current.reports.length + 1;
      const purchasedItems = current.purchasedItemsToday ?? [];
      const dailyEvents = current.dailyEventsToday ?? [];

      const { nextState, report, goalBonusAwarded, achievedGoalTarget } =
        await completeDay(current.stats, {
          dayNumber: nextDayNumber,
          userEmail: user.email ?? 'avtobagaturia21@gmail.com',
          tasks: current.tasks,
          xpEarnedToday: current.xpEarnedToday,
          xpSpentToday: current.xpSpentToday,
          purchasedItemsToday: purchasedItems,
          dailyEvents,
        });

      updateAndPersist((prev) => ({
        ...prev,
        stats: nextState,
        tasks: prev.tasks.map((t) => ({
          ...t,
          completedToday: false,
          awardedXpToday: 0,
        })),
        reports: [report, ...prev.reports],
        xpEarnedToday: 0,
        xpSpentToday: 0,
        purchasedRewardsToday: [],
        purchasedItemsToday: [],
        dailyEventsToday: [],
        recoveryQuestDoneToday: false,
      }));

      if (goalBonusAwarded > 0 && achievedGoalTarget) {
        setAchievedGoalModal({
          target: achievedGoalTarget,
          rewardXp: goalBonusAwarded,
        });
      }

      await generateAndDownloadGeorgianPdf(report, user.email);
      setToast(
        goalBonusAwarded > 0
          ? `მიზანი შესრულდა (+${goalBonusAwarded} XP) და PDF ჩამოიტვირთა!`
          : 'დღე დაიხურა და ქართული PDF ანგარიში ჩამოიტვირთა!',
      );
    } catch {
      setToast('დღე დაიხურა, მაგრამ PDF-ის გენერაციისას დაფიქსირდა ხარვეზი.');
    } finally {
      setBusyAction(false);
    }
  };

  const handleSimulateMissedDay = async () => {
    setBusyAction(true);
    try {
      const current = dataRef.current;
      const res = await simulateMissedDay(current.stats);
      const missedEvent = res.requiresShieldConfirmation
        ? 'დღის გამოტოვების სიმულაცია (-20% ტემპერატურა, მოთხოვნილია ფარის დადასტურება)'
        : 'დღის გამოტოვების სიმულაცია (-20% ტემპერატურა)';

      if (res.requiresShieldConfirmation) {
        updateAndPersist((prev) => ({
          ...prev,
          stats: res.nextState,
          dailyEventsToday: [...(prev.dailyEventsToday ?? []), missedEvent],
        }));
        setShieldPrompt({
          pendingNextState: res.nextState,
          message: res.promptMessage,
        });
      } else {
        updateAndPersist((prev) => ({
          ...prev,
          stats: res.nextState,
          dailyEventsToday: [...(prev.dailyEventsToday ?? []), missedEvent],
        }));
        setToast(res.promptMessage);
      }
    } finally {
      setBusyAction(false);
    }
  };

  const handleShieldDecision = async (confirm: boolean) => {
    if (!shieldPrompt) return;
    setBusyAction(true);
    try {
      const nextState = await decideShieldUsage(shieldPrompt.pendingNextState, confirm);
      const decisionEvent = confirm
        ? `დაცვის ფარი გამოყენებულია — სტრიკი გადარჩა (დარჩა ${nextState.shields} / 3 ფარი)`
        : 'ფარის გამოყენებაზე უარი — სტრიკი განულდა';
      updateAndPersist((prev) => ({
        ...prev,
        stats: nextState,
        dailyEventsToday: [...(prev.dailyEventsToday ?? []), decisionEvent],
      }));
      setShieldPrompt(null);
      setToast(
        confirm
          ? '1 ფარი გამოყენებულია — სტრიკი გადარჩა!'
          : 'ფარი არ გამოიყენეთ — სტრიკი განულდა.',
      );
    } finally {
      setBusyAction(false);
    }
  };

  const handlePurchaseItem = async (itemId: string, title: string, cost: number) => {
    setBusyAction(true);
    try {
      const current = dataRef.current;
      const res = await purchaseShopItem(current.stats, itemId, title, cost);
      setToast(res.message);
      if (!res.success) return;

      const storeEvent =
        itemId === 'heat_boost'
          ? 'გამოყენებულია ტემპერატურის ბუსტი (+20%)'
          : itemId === 'extra_shield'
            ? 'შეძენილია დამატებითი დაცვის ფარი (+1)'
            : itemId === 'light_day_pass'
              ? 'გააქტიურდა მსუბუქი დღის საშვი'
              : null;

      updateAndPersist((prev) => ({
        ...prev,
        stats: res.nextState,
        xpSpentToday: prev.xpSpentToday + cost,
        purchasedRewardsToday: [...prev.purchasedRewardsToday, `${title} (-${cost} XP)`],
        purchasedItemsToday: [...(prev.purchasedItemsToday ?? []), { title, cost }],
        dailyEventsToday: storeEvent
          ? [...(prev.dailyEventsToday ?? []), storeEvent]
          : prev.dailyEventsToday ?? [],
        purchaseHistory: [
          {
            id: crypto.randomUUID(),
            title,
            cost,
            purchasedAt: new Date().toLocaleString('ka-GE'),
          },
          ...prev.purchaseHistory,
        ],
      }));
    } finally {
      setBusyAction(false);
    }
  };

  const handleAddCustomReward = (title: string, cost: number) => {
    updateAndPersist((prev) => ({
      ...prev,
      customRewards: [{ id: crypto.randomUUID(), title, cost }, ...prev.customRewards],
    }));
    setToast('პირადი ჯილდო დაემატა თაროზე.');
  };

  const handleSelectStreakGoal = (target: StreakGoalTarget) => {
    const cleanTarget = normalizeStreakGoal(target);
    updateAndPersist((prev) => ({
      ...prev,
      stats: { ...prev.stats, streakGoalTarget: cleanTarget },
    }));
    setGoalSelectorOpen(false);
    setToast(`მიზანი დაყენებულია: ${cleanTarget} დღე ზედიზედ.`);
  };

  const handleDownloadPdf = async (report: DailySummaryReport) => {
    try {
      await generateAndDownloadGeorgianPdf(report, user.email);
    } catch {
      setToast('PDF-ის ჩამოტვირთვა ვერ მოხერხდა.');
    }
  };

  if (loadingData) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-[#1E0E45] via-[#3B1D7A] to-[#4F2B9E] text-white">
        <Loader2 className="h-8 w-8 animate-spin text-purple-200" />
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col bg-gradient-to-br from-[#1E0E45] via-[#3B1D7A] to-[#4F2B9E] text-white">
      <Navbar
        activeTab={activeTab}
        onTabChange={setActiveTab}
        stats={data.stats}
        onOpenGoalModal={() => setGoalSelectorOpen(true)}
        onSignOut={handleSignOut}
        signingOut={signingOut}
      />

      <StreakGoalModals
        selectorOpen={goalSelectorOpen}
        achievedGoal={achievedGoalModal}
        awardedGoalTargets={data.stats.awardedGoalTargets ?? []}
        onCloseSelector={() => setGoalSelectorOpen(false)}
        onSelectGoal={handleSelectStreakGoal}
        onCloseCelebration={() => setAchievedGoalModal(null)}
        onPickNewGoal={() => {
          setAchievedGoalModal(null);
          setGoalSelectorOpen(true);
        }}
      />

      {toast && (
        <div className="fixed bottom-5 right-5 z-50 rounded-xl border border-purple-200/30 bg-[#1E0E45] px-4 py-3 text-xs font-semibold text-white shadow-2xl">
          {toast}
        </div>
      )}

      <main className="mx-auto w-full max-w-[1440px] flex-1 px-4 py-6 sm:px-6 lg:px-10">
        {activeTab === 'dashboard' && (
          <DashboardView
            stats={data.stats}
            tasks={data.tasks}
            xpEarnedToday={data.xpEarnedToday}
            recoveryQuestDoneToday={data.recoveryQuestDoneToday}
            shieldPrompt={shieldPrompt}
            busyAction={busyAction}
            onToggleTask={handleToggleTask}
            onDeleteTask={handleDeleteTask}
            onAddCustomTask={handleAddCustomTask}
            onCompleteRecoveryQuest={handleCompleteRecoveryQuest}
            onCloseDayAndPdf={handleCloseDayAndPdf}
            onSimulateMissedDay={handleSimulateMissedDay}
            onShieldDecision={handleShieldDecision}
            onOpenChallengesTab={() => setActiveTab('challenges')}
          />
        )}

       

        {activeTab === 'store' && (
          <XpStoreView
            stats={data.stats}
            customRewards={data.customRewards}
            purchaseHistory={data.purchaseHistory}
            busyAction={busyAction}
            onPurchaseItem={handlePurchaseItem}
            onAddCustomReward={handleAddCustomReward}
          />
        )}

        {activeTab === 'challenges' && (
  <ChallengesView
    tasks={data.tasks ?? []}
    busyAction={busyAction}
    onActivateTemplate={handleStartChallenge}
  />
)}

        

        {activeTab === 'history' && (
          <HistoryPdfView reports={data.reports} onDownloadPdf={handleDownloadPdf} />
        )}
      </main>
    </div>
  );
}