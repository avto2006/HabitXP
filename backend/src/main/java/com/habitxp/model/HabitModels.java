package com.habitxp.model;

import java.util.List;

public final class HabitModels {
  private HabitModels() {}

  public enum Difficulty {
    LIGHT(20),
    STANDARD(30),
    INTENSE(45);

    private final int baseXp;

    Difficulty(int baseXp) {
      this.baseXp = baseXp;
    }

    public int getBaseXp() {
      return baseXp;
    }
  }

  public record HabitState(
      int streakDays,
      int temperature,
      int shields,
      int xpBalance,
      int consecutiveShieldDays,
      boolean lightDayPassActive,
      List<String> unlockedBadges,
      Integer streakGoalTarget,
      List<Integer> awardedGoalTargets
  ) {}

  public record XpCalcRequest(Difficulty difficulty, int streakDays, int temperature) {}

  public record XpCalcResponse(
      int baseXp,
      int streakBonus,
      double temperatureMultiplier,
      int earnedXp
  ) {}

  public record DayCloseRequest(
      HabitState state,
      List<String> completedTasks,
      int totalTasks,
      int xpEarnedToday,
      int xpSpentToday,
      List<String> purchasedRewardsToday
  ) {}

  public record DailySummaryReport(
      String dateLabel,
      int streakDays,
      int temperature,
      int shields,
      int xpBalance,
      int xpEarnedToday,
      int xpSpentToday,
      int completedCount,
      int totalTasks,
      List<String> completedTasks,
      List<String> purchasedRewardsToday,
      String motivationStatus,
      String narrativeSummary
  ) {}

  public record DayCloseResponse(HabitState nextState, DailySummaryReport report) {}

  public record MissedDayResponse(
      HabitState nextState,
      boolean requiresShieldConfirmation,
      String promptMessage
  ) {}

  public record ShieldDecisionRequest(HabitState state, boolean confirmUseShield) {}

  public record ShopPurchaseRequest(
      HabitState state,
      String itemId,
      String itemTitle,
      int cost
  ) {}

  public record ShopPurchaseResponse(
      boolean success,
      String message,
      HabitState nextState
  ) {}
}
