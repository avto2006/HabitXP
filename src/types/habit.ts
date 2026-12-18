export type NavTab = 'dashboard' | 'challenges' | 'store' | 'history';

export type Difficulty = 'LIGHT' | 'STANDARD' | 'INTENSE';

export type StreakGoalTarget = 3 | 7 | 30;

export interface HabitState {
  streakDays: number;
  temperature: number;
  shields: number;
  xpBalance: number;
  consecutiveShieldDays: number;
  lightDayPassActive: boolean;
  unlockedBadges: string[];
  streakGoalTarget: StreakGoalTarget | null;
  awardedGoalTargets: number[];
}

export interface HabitTask {
  id: string;
  title: string;
  category: string;
  difficulty: Difficulty;
  sourceChallengeId?: string;
  completedToday: boolean;
  awardedXpToday: number;
}

export interface ChallengeSection {
  subtitle?: string;
  items: string[];
}

export interface ChallengeTemplate {
  id: string;
  title: string;
  durationDays: number;
  durationLabel: string;
  category: string;
  difficulty: Difficulty;
  summary: string;
  sections: ChallengeSection[];
  dailyTasks: string[];
}

export interface ShopItem {
  id: string;
  title: string;
  description: string;
  cost: number;
  kind: 'shield' | 'heat' | 'pass' | 'badge';
}

export interface CustomReward {
  id: string;
  title: string;
  cost: number;
}

export interface PurchaseRecord {
  id: string;
  title: string;
  cost: number;
  purchasedAt: string;
}

export interface ReportTaskItem {
  title: string;
  category: string;
  xpEarned: number;
}

export interface ReportPurchaseItem {
  title: string;
  cost: number;
}

export interface DailySummaryReport {
  id: string;
  dayNumber: number;
  dateLabel: string;
  userEmail?: string;
  streakDays: number;
  temperature: number;
  shields: number;
  xpBalance: number;
  xpEarnedToday: number;
  xpSpentToday: number;
  streakGoalTarget?: StreakGoalTarget | null;
  streakGoalBonusToday?: number;
  completedCount: number;
  totalTasks: number;
  completedTasks: string[];
  completedTaskDetails?: ReportTaskItem[];
  remainingTaskDetails?: ReportTaskItem[];
  purchasedRewardsToday: string[];
  purchasedItemsToday?: ReportPurchaseItem[];
  dailyEvents?: string[];
  motivationStatus: string;
  narrativeSummary: string;
}

export interface AppPersistedData {
  stats: HabitState;
  tasks: HabitTask[];
  activeChallengeIds: string[];
  customRewards: CustomReward[];
  purchaseHistory: PurchaseRecord[];
  reports: DailySummaryReport[];
  xpEarnedToday: number;
  xpSpentToday: number;
  purchasedRewardsToday: string[];
  purchasedItemsToday?: ReportPurchaseItem[];
  dailyEventsToday?: string[];
  recoveryQuestDoneToday: boolean;
}

export interface XpCalcResponse {
  baseXp: number;
  streakBonus: number;
  temperatureMultiplier: number;
  earnedXp: number;
}

export interface ShieldPromptState {
  pendingNextState: HabitState;
  message: string;
}
