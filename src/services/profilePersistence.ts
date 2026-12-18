import type { User } from '@supabase/supabase-js';
import { supabase } from '../lib/supabaseClient';
import type { AppPersistedData, HabitState } from '../types/habit';

export const DEFAULT_HABIT_STATE: HabitState = {
  streakDays: 0,
  temperature: 100,
  shields: 3,
  xpBalance: 100,
  consecutiveShieldDays: 0,
  lightDayPassActive: false,
  unlockedBadges: [],
  streakGoalTarget: null,
  awardedGoalTargets: [],
};

export const DEFAULT_APP_DATA: AppPersistedData = {
  stats: DEFAULT_HABIT_STATE,
  tasks: [],
  activeChallengeIds: [],
  customRewards: [
    { id: 'sample-reward-1', title: '1 საათი თამაში / ფილმი', cost: 100 },
  ],
  purchaseHistory: [],
  reports: [],
  xpEarnedToday: 0,
  xpSpentToday: 0,
  purchasedRewardsToday: [],
  purchasedItemsToday: [],
  dailyEventsToday: [],
  recoveryQuestDoneToday: false,
};

function getLocalStorageKey(userId: string): string {
  return `habitxp_state_${userId}`;
}

function readLocalData(userId: string): AppPersistedData | null {
  try {
    const raw = window.localStorage.getItem(getLocalStorageKey(userId));
    if (!raw) return null;
    return JSON.parse(raw) as AppPersistedData;
  } catch {
    return null;
  }
}

function writeLocalData(userId: string, data: AppPersistedData): void {
  try {
    window.localStorage.setItem(getLocalStorageKey(userId), JSON.stringify(data));
  } catch {
    // Ignore storage quota issues
  }
}

export async function loadUserAppData(user: User): Promise<AppPersistedData> {
  const local = readLocalData(user.id);
  const baseData: AppPersistedData = local
    ? {
        ...DEFAULT_APP_DATA,
        ...local,
        stats: { ...DEFAULT_HABIT_STATE, ...local.stats },
      }
    : DEFAULT_APP_DATA;

  if (!supabase) return baseData;

  const { data: row, error } = await supabase
    .from('habit_profiles')
    .select('streak_days, temperature, shields, xp_balance, state_json')
    .eq('user_id', user.id)
    .maybeSingle();

  if (error) {
    // Fallback query without state_json in case table wasn't migrated yet
    const fallback = await supabase
      .from('habit_profiles')
      .select('streak_days, temperature, shields, xp_balance')
      .eq('user_id', user.id)
      .maybeSingle();

    if (fallback.data) {
      return {
        ...baseData,
        stats: {
          ...baseData.stats,
          streakDays: fallback.data.streak_days,
          temperature: fallback.data.temperature,
          shields: fallback.data.shields,
          xpBalance: fallback.data.xp_balance,
        },
      };
    }

    if (!fallback.error && !fallback.data) {
      await supabase.from('habit_profiles').insert({
        user_id: user.id,
        email: user.email ?? '',
        streak_days: DEFAULT_HABIT_STATE.streakDays,
        temperature: DEFAULT_HABIT_STATE.temperature,
        shields: DEFAULT_HABIT_STATE.shields,
        xp_balance: DEFAULT_HABIT_STATE.xpBalance,
      });
    }
    return baseData;
  }

  if (!row) {
    await supabase.from('habit_profiles').insert({
      user_id: user.id,
      email: user.email ?? '',
      streak_days: baseData.stats.streakDays,
      temperature: baseData.stats.temperature,
      shields: baseData.stats.shields,
      xp_balance: baseData.stats.xpBalance,
      state_json: baseData,
    });
    return baseData;
  }

  const remoteJson = (row.state_json ?? {}) as Partial<AppPersistedData>;
  const merged: AppPersistedData = {
    ...baseData,
    ...remoteJson,
    stats: {
      ...DEFAULT_HABIT_STATE,
      ...(remoteJson.stats ?? {}),
      streakDays: row.streak_days,
      temperature: row.temperature,
      shields: row.shields,
      xpBalance: row.xp_balance,
    },
  };

  writeLocalData(user.id, merged);
  return merged;
}

export async function saveUserAppData(
  user: User,
  data: AppPersistedData,
): Promise<void> {
  writeLocalData(user.id, data);
  if (!supabase) return;

  const payload = {
    user_id: user.id,
    email: user.email ?? '',
    streak_days: data.stats.streakDays,
    temperature: data.stats.temperature,
    shields: data.stats.shields,
    xp_balance: data.stats.xpBalance,
    state_json: data,
    updated_at: new Date().toISOString(),
  };

  const { error } = await supabase.from('habit_profiles').upsert(payload);
  if (error) {
    // Fallback upsert without state_json if column doesn't exist yet
    await supabase.from('habit_profiles').upsert({
      user_id: user.id,
      email: user.email ?? '',
      streak_days: data.stats.streakDays,
      temperature: data.stats.temperature,
      shields: data.stats.shields,
      xp_balance: data.stats.xpBalance,
      updated_at: new Date().toISOString(),
    });
  }
}
