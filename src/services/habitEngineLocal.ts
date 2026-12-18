import type {
  DailySummaryReport,
  Difficulty,
  HabitState,
  HabitTask,
  ReportPurchaseItem,
  ReportTaskItem,
  StreakGoalTarget,
  XpCalcResponse,
} from '../types/habit';

export const MAX_SHIELDS = 3;
export const MAX_CONSECUTIVE_SHIELD_DAYS = 3;

export const STREAK_GOAL_TIERS: {
  target: StreakGoalTarget;
  label: string;
  rewardXp: number;
}[] = [
  { target: 3, label: '3 დღე ზედიზედ', rewardXp: 200 },
  { target: 7, label: '7 დღე ზედიზედ', rewardXp: 500 },
  { target: 30, label: '30 დღე (1 თვე) ზედიზედ', rewardXp: 2000 },
];

export function resolveStreakGoalReward(target: number): number {
  return STREAK_GOAL_TIERS.find((t) => t.target === target)?.rewardXp ?? 0;
}

export function normalizeStreakGoal(
  target: number | null | undefined,
): StreakGoalTarget | null {
  return target === 3 || target === 7 || target === 30 ? target : null;
}

const BASE_XP_BY_DIFFICULTY: Record<Difficulty, number> = {
  LIGHT: 20,
  STANDARD: 30,
  INTENSE: 45,
};

export function clampTemperature(temp: number): number {
  return Math.max(0, Math.min(100, Math.round(temp)));
}

export function resolveTemperatureMultiplier(temperature: number): number {
  const t = clampTemperature(temperature);
  if (t >= 95) return 1.15;
  if (t >= 70) return 1.0;
  if (t >= 40) return 0.85;
  return 0.6;
}

export function calculateDynamicXpLocal(
  difficulty: Difficulty,
  streakDays: number,
  temperature: number,
): XpCalcResponse {
  const baseXp = BASE_XP_BY_DIFFICULTY[difficulty] ?? 30;
  const streakBonus = Math.floor(Math.max(0, streakDays) / 5) * 2;
  const temperatureMultiplier = resolveTemperatureMultiplier(temperature);
  const earnedXp = Math.max(
    1,
    Math.round((baseXp + streakBonus) * temperatureMultiplier),
  );
  return { baseXp, streakBonus, temperatureMultiplier, earnedXp };
}

export interface DailyReportPayload {
  dayNumber: number;
  userEmail: string;
  tasks: HabitTask[];
  xpEarnedToday: number;
  xpSpentToday: number;
  purchasedItemsToday: ReportPurchaseItem[];
  dailyEvents: string[];
  achievedGoalTarget?: StreakGoalTarget | null;
}

export function buildRichDailyReport(
  nextState: HabitState,
  payload: DailyReportPayload,
  goalBonusAwarded = 0,
): DailySummaryReport {
  const completedTaskDetails: ReportTaskItem[] = payload.tasks
    .filter((t) => t.completedToday)
    .map((t) => ({
      title: t.title,
      category: t.category,
      xpEarned: t.awardedXpToday,
    }));

  const remainingTaskDetails: ReportTaskItem[] = payload.tasks
    .filter((t) => !t.completedToday)
    .map((t) => ({
      title: t.title,
      category: t.category,
      xpEarned: 0,
    }));

  const completedCount = completedTaskDetails.length;
  const totalTasks = payload.tasks.length;
  const remainingCount = remainingTaskDetails.length;
  const totalXpEarnedToday = payload.xpEarnedToday + goalBonusAwarded;
  const goalTarget = normalizeStreakGoal(
    nextState.streakGoalTarget ?? payload.achievedGoalTarget ?? null,
  );
  const goalReward = goalTarget ? resolveStreakGoalReward(goalTarget) : 0;
  const goalProgress = goalTarget ? Math.min(nextState.streakDays, goalTarget) : 0;

  const dailyEvents = [...payload.dailyEvents];
  if (goalBonusAwarded > 0 && goalTarget) {
    dailyEvents.push(
      `სტრიკის მიზანი შესრულდა: ${goalTarget} დღე ზედიზედ (+${goalBonusAwarded} XP)`,
    );
  }

  const motivationStatus =
    nextState.temperature >= 95
      ? 'პიკური ტემპი (მაქსიმალური ფოკუსი და სტაბილურობა)'
      : nextState.temperature >= 60
        ? 'სტაბილური პროგრესი (კარგი რიტმი შენარჩუნებულია)'
        : 'აღდგენის რეჟიმი (მცირე ნაბიჯებით ტემპის დაბრუნება)';

  const sentences: string[] = [];

  if (totalTasks === 0) {
    sentences.push(
      `დღე #${payload.dayNumber}-ზე აქტიური დავალებები დამატებული არ ყოფილა.`,
    );
  } else {
    sentences.push(
      `დღე #${payload.dayNumber}-ის შედეგებით, დაგეგმილი ${totalTasks} დავალებიდან შესრულდა ${completedCount}.`,
    );

    if (remainingCount === 0 && nextState.temperature >= 100) {
      sentences.push(
        'ყველა დავალება სრულად და დროულად დაიხურა, ტემპერატურა კი 100%-იან პიკურ ნიშნულზეა — შესანიშნავი რიტმი და დისციპლინა შენარჩუნებულია.',
      );
    } else if (remainingCount === 0) {
      sentences.push(
        `ყველა დავალება წარმატებით შესრულდა, რაც ტემპერატურის ${nextState.temperature}%-მდე შენარჩუნებასა და გამყარებას უწყობს ხელს.`,
      );
    } else {
      const undonePreview = remainingTaskDetails
        .slice(0, 3)
        .map((t) => `„${t.title}“`)
        .join(', ');
      const extraNote =
        remainingCount > 3 ? ` და კიდევ ${remainingCount - 3} დავალება` : '';
      sentences.push(
        `შეუსრულებელი დარჩა ${remainingCount} დავალება (${undonePreview}${extraNote}), რაზეც შემდეგ დღეს ფოკუსირება დაგეხმარება ტემპის უკეთ გაძლიერებაში.`,
      );
    }
  }

  if (goalBonusAwarded > 0 && goalTarget) {
    sentences.push(
      `მიღწეულია არჩეული სტრიკის მიზანი (${goalTarget} დღე ზედიზედ) და დამატებით დაირიცხა +${goalBonusAwarded} XP ჯილდო!`,
    );
  } else if (goalTarget) {
    sentences.push(
      `არჩეული მიზნის პროგრესი შეადგენს ${goalProgress} / ${goalTarget} დღეს (+${goalReward} XP ჯილდოსთვის).`,
    );
  }

  sentences.push(
    `დღის განმავლობაში გამომუშავდა ${totalXpEarnedToday} XP და დაიხარჯა ${payload.xpSpentToday} XP, ხოლო მიმდინარე დასახარჯი ბალანსი ${nextState.xpBalance} XP-ს შეადგენს.`,
  );

  if (payload.purchasedItemsToday.length > 0) {
    const boughtTitles = payload.purchasedItemsToday
      .map((item) => `„${item.title}“ (${item.cost} XP)`)
      .join(', ');
    sentences.push(`XP PLUS მაღაზიაში შეძენილია: ${boughtTitles}.`);
  }

  sentences.push(
    `მიმდინარე სტრიკი შეადგენს ${nextState.streakDays} დღეს, ტემპერატურაა ${nextState.temperature}%, ხოლო დარჩენილი დაცვის ფარების რაოდენობაა ${nextState.shields} / ${MAX_SHIELDS}.`,
  );

  if (dailyEvents.length > 0) {
    sentences.push(`დღის ძირითადი მოვლენები: ${dailyEvents.join('; ')}.`);
  }

  return {
    id: crypto.randomUUID(),
    dayNumber: payload.dayNumber,
    dateLabel: new Date().toISOString().slice(0, 10),
    userEmail: payload.userEmail,
    streakDays: nextState.streakDays,
    temperature: nextState.temperature,
    shields: nextState.shields,
    xpBalance: nextState.xpBalance,
    xpEarnedToday: totalXpEarnedToday,
    xpSpentToday: payload.xpSpentToday,
    streakGoalTarget: goalTarget,
    streakGoalBonusToday: goalBonusAwarded,
    completedCount,
    totalTasks,
    completedTasks: completedTaskDetails.map((t) => t.title),
    completedTaskDetails,
    remainingTaskDetails,
    purchasedRewardsToday: payload.purchasedItemsToday.map(
      (item) => `${item.title} (-${item.cost} XP)`,
    ),
    purchasedItemsToday: payload.purchasedItemsToday,
    dailyEvents,
    motivationStatus,
    narrativeSummary: sentences.join(' '),
  };
}

export function completeDayLocal(
  state: HabitState,
  payload: DailyReportPayload,
): {
  nextState: HabitState;
  report: DailySummaryReport;
  goalBonusAwarded: number;
  achievedGoalTarget: StreakGoalTarget | null;
} {
  const completedCount = payload.tasks.filter((t) => t.completedToday).length;
  const keptStreak = completedCount > 0 || state.lightDayPassActive;
  const nextStreak = keptStreak ? state.streakDays + 1 : 0;
  const nextTemp =
    completedCount > 0
      ? clampTemperature(state.temperature + 5)
      : state.temperature;

  const target = normalizeStreakGoal(state.streakGoalTarget);
  const awarded = nextStreak === 0 ? [] : [...(state.awardedGoalTargets ?? [])];
  let goalBonusAwarded = 0;
  let achievedGoalTarget: StreakGoalTarget | null = null;
  let nextTarget: StreakGoalTarget | null = target;

  if (target !== null && nextStreak >= target && !awarded.includes(target)) {
    goalBonusAwarded = resolveStreakGoalReward(target);
    awarded.push(target);
    achievedGoalTarget = target;
    nextTarget = null;
  }

  const nextState: HabitState = {
    ...state,
    streakDays: nextStreak,
    temperature: nextTemp,
    xpBalance: state.xpBalance + goalBonusAwarded,
    consecutiveShieldDays: 0,
    lightDayPassActive: false,
    streakGoalTarget: nextTarget,
    awardedGoalTargets: awarded,
  };

  return {
    nextState,
    report: buildRichDailyReport(nextState, { ...payload, achievedGoalTarget }, goalBonusAwarded),
    goalBonusAwarded,
    achievedGoalTarget,
  };
}

export function simulateMissedDayLocal(state: HabitState): {
  nextState: HabitState;
  requiresShieldConfirmation: boolean;
  promptMessage: string;
} {
  const droppedTemp = clampTemperature(state.temperature - 20);
  const canOfferShield =
    state.shields > 0 &&
    state.consecutiveShieldDays < MAX_CONSECUTIVE_SHIELD_DAYS &&
    state.streakDays > 0;

  const nextState: HabitState = {
    ...state,
    temperature: droppedTemp,
    streakDays: canOfferShield ? state.streakDays : 0,
    consecutiveShieldDays: canOfferShield ? state.consecutiveShieldDays : 0,
    awardedGoalTargets: canOfferShield ? state.awardedGoalTargets : [],
  };

  if (canOfferShield) {
    return {
      nextState,
      requiresShieldConfirmation: true,
      promptMessage: `სტრიკს საფრთხე ემუქრება! გამოვიყენოთ 1 ფარი სტრიკის გადასარჩენად? დარჩენილია ${state.shields} ფარი`,
    };
  }

  return {
    nextState,
    requiresShieldConfirmation: false,
    promptMessage: 'დღე გამოტოვებულია. ტემპერატურა შემცირდა 20%-ით.',
  };
}

export function applyShieldDecisionLocal(
  state: HabitState,
  confirmUseShield: boolean,
): HabitState {
  const validShield =
    confirmUseShield &&
    state.shields > 0 &&
    state.consecutiveShieldDays < MAX_CONSECUTIVE_SHIELD_DAYS;

  if (validShield) {
    return {
      ...state,
      shields: state.shields - 1,
      consecutiveShieldDays: state.consecutiveShieldDays + 1,
    };
  }

  return {
    ...state,
    streakDays: 0,
    consecutiveShieldDays: 0,
    awardedGoalTargets: [],
  };
}

export function purchaseShopItemLocal(
  state: HabitState,
  itemId: string,
  itemTitle: string,
  cost: number,
): { success: boolean; message: string; nextState: HabitState } {
  const safeCost = Math.max(0, cost);
  if (state.xpBalance < safeCost) {
    return { success: false, message: 'არასაკმარისი XP ბალანსი.', nextState: state };
  }

  let { shields, temperature, lightDayPassActive } = state;
  const unlockedBadges = [...state.unlockedBadges];

  if (itemId === 'extra_shield') {
    if (shields >= MAX_SHIELDS) {
      return {
        success: false,
        message: 'ფარების მაქსიმალური რაოდენობა (3) უკვე შევსებულია.',
        nextState: state,
      };
    }
    shields += 1;
  } else if (itemId === 'heat_boost') {
    temperature = clampTemperature(temperature + 20);
  } else if (itemId === 'light_day_pass') {
    lightDayPassActive = true;
  } else if (itemId.startsWith('badge_')) {
    if (unlockedBadges.includes(itemTitle)) {
      return { success: false, message: 'ეს ბეჯი უკვე გახსნილია.', nextState: state };
    }
    unlockedBadges.push(itemTitle);
  }

  return {
    success: true,
    message: `შეძენა წარმატებით დასრულდა: ${itemTitle}`,
    nextState: {
      ...state,
      shields,
      temperature,
      lightDayPassActive,
      unlockedBadges,
      xpBalance: state.xpBalance - safeCost,
    },
  };
}