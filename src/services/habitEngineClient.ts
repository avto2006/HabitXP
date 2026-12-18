import type {
  DailySummaryReport,
  Difficulty,
  HabitState,
  StreakGoalTarget,
  XpCalcResponse,
} from '../types/habit';
import {
  applyShieldDecisionLocal,
  buildRichDailyReport,
  calculateDynamicXpLocal,
  completeDayLocal,
  purchaseShopItemLocal,
  simulateMissedDayLocal,
  type DailyReportPayload,
} from './habitEngineLocal';

const JAVA_API_URL = import.meta.env.VITE_JAVA_API_URL?.trim().replace(/\/$/, '') ?? '';

async function postJavaApi<T>(path: string, body: unknown): Promise<T | null> {
  if (!JAVA_API_URL) return null;

  const controller = new AbortController();
  const timeoutId = window.setTimeout(() => controller.abort(), 2500);
  try {
    const res = await fetch(`${JAVA_API_URL}${path}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
      signal: controller.signal,
    });
    if (!res.ok) return null;
    return (await res.json()) as T;
  } catch {
    return null;
  } finally {
    window.clearTimeout(timeoutId);
  }
}

export function isJavaEngineConfigured(): boolean {
  return Boolean(JAVA_API_URL);
}

export async function calculateDynamicXp(
  difficulty: Difficulty,
  streakDays: number,
  temperature: number,
): Promise<XpCalcResponse> {
  const local = calculateDynamicXpLocal(difficulty, streakDays, temperature);
  const remote = await postJavaApi<XpCalcResponse>('/api/engine/xp', {
    difficulty,
    streakDays,
    temperature,
  });

  if (
    remote &&
    typeof remote.earnedXp === 'number' &&
    Number.isFinite(remote.earnedXp) &&
    remote.earnedXp > 0
  ) {
    return remote;
  }

  return local;
}

export async function completeDay(
  state: HabitState,
  payload: DailyReportPayload,
): Promise<{
  nextState: HabitState;
  report: DailySummaryReport;
  goalBonusAwarded: number;
  achievedGoalTarget: StreakGoalTarget | null;
}> {
  const completedTitles = payload.tasks
    .filter((t) => t.completedToday)
    .map((t) => t.title);
  const purchasedLabels = payload.purchasedItemsToday.map(
    (item) => `${item.title} (-${item.cost} XP)`,
  );

  const remote = await postJavaApi<{
    nextState: HabitState;
  }>('/api/engine/complete-day', {
    state,
    completedTasks: completedTitles,
    totalTasks: payload.tasks.length,
    xpEarnedToday: payload.xpEarnedToday,
    xpSpentToday: payload.xpSpentToday,
    purchasedRewardsToday: purchasedLabels,
  });

  if (remote?.nextState) {
    const goalBonusAwarded = Math.max(
      0,
      remote.nextState.xpBalance - state.xpBalance,
    );
    const achievedGoalTarget =
      goalBonusAwarded > 0 ? state.streakGoalTarget : null;
    return {
      nextState: remote.nextState,
      report: buildRichDailyReport(
        remote.nextState,
        { ...payload, achievedGoalTarget },
        goalBonusAwarded,
      ),
      goalBonusAwarded,
      achievedGoalTarget,
    };
  }

  return completeDayLocal(state, payload);
}

export async function simulateMissedDay(state: HabitState): Promise<{
  nextState: HabitState;
  requiresShieldConfirmation: boolean;
  promptMessage: string;
}> {
  const remote = await postJavaApi<{
    nextState: HabitState;
    requiresShieldConfirmation: boolean;
    promptMessage: string;
  }>('/api/engine/simulate-missed', state);

  return remote ?? simulateMissedDayLocal(state);
}

export async function decideShieldUsage(
  state: HabitState,
  confirmUseShield: boolean,
): Promise<HabitState> {
  const remote = await postJavaApi<HabitState>('/api/engine/shield-decision', {
    state,
    confirmUseShield,
  });
  return remote ?? applyShieldDecisionLocal(state, confirmUseShield);
}

export async function purchaseShopItem(
  state: HabitState,
  itemId: string,
  itemTitle: string,
  cost: number,
): Promise<{ success: boolean; message: string; nextState: HabitState }> {
  const remote = await postJavaApi<{
    success: boolean;
    message: string;
    nextState: HabitState;
  }>('/api/shop/purchase', { state, itemId, itemTitle, cost });

  return remote ?? purchaseShopItemLocal(state, itemId, itemTitle, cost);
}