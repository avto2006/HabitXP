package com.habitxp.service;

import com.habitxp.model.HabitModels.*;
import java.util.ArrayList;
import java.util.List;
import org.springframework.stereotype.Service;

@Service
public class HabitRuleEngineService {

  public static final int MAX_SHIELDS = 3;
  public static final int MAX_CONSECUTIVE_SHIELD_DAYS = 3;

  public record DayCloseEngineResult(HabitState nextState, int goalBonusAwarded) {}

  public int resolveStreakGoalReward(int target) {
    return switch (target) {
      case 3 -> 200;
      case 7 -> 500;
      case 30 -> 2000;
      default -> 0;
    };
  }

  public Integer normalizeGoalTarget(Integer target) {
    return (target != null && (target == 3 || target == 7 || target == 30)) ? target : null;
  }

  public int clampTemperature(int temp) {
    return Math.max(0, Math.min(100, temp));
  }

  public double resolveTemperatureMultiplier(int temperature) {
    int temp = clampTemperature(temperature);
    if (temp >= 95) return 1.15;
    if (temp >= 70) return 1.0;
    if (temp >= 40) return 0.85;
    return 0.6;
  }

  public XpCalcResponse calculateDynamicXp(XpCalcRequest req) {
    Difficulty diff = req.difficulty() != null ? req.difficulty() : Difficulty.STANDARD;
    int baseXp = diff.getBaseXp();
    int streakBonus = (Math.max(0, req.streakDays()) / 5) * 2;
    double multiplier = resolveTemperatureMultiplier(req.temperature());
    int earnedXp = (int) Math.round((baseXp + streakBonus) * multiplier);
    return new XpCalcResponse(baseXp, streakBonus, multiplier, earnedXp);
  }

  public DayCloseEngineResult applyCompleteDay(HabitState state, int completedCount) {
    boolean keptStreak = completedCount > 0 || state.lightDayPassActive();
    int nextStreak = keptStreak ? state.streakDays() + 1 : 0;
    int nextTemp = completedCount > 0
        ? clampTemperature(state.temperature() + 5)
        : state.temperature();

    Integer target = normalizeGoalTarget(state.streakGoalTarget());
    List<Integer> awarded = nextStreak == 0
        ? new ArrayList<>()
        : new ArrayList<>(state.awardedGoalTargets() != null ? state.awardedGoalTargets() : List.of());

    int goalBonus = 0;
    Integer nextTarget = target;
    if (target != null && nextStreak >= target && !awarded.contains(target)) {
      goalBonus = resolveStreakGoalReward(target);
      awarded.add(target);
      nextTarget = null;
    }

    HabitState nextState = new HabitState(
        nextStreak,
        nextTemp,
        state.shields(),
        state.xpBalance() + goalBonus,
        0,
        false,
        state.unlockedBadges() != null ? state.unlockedBadges() : List.of(),
        nextTarget,
        awarded
    );
    return new DayCloseEngineResult(nextState, goalBonus);
  }

  public MissedDayResponse simulateMissedDay(HabitState state) {
    int droppedTemp = clampTemperature(state.temperature() - 20);
    boolean canOfferShield = state.shields() > 0
        && state.consecutiveShieldDays() < MAX_CONSECUTIVE_SHIELD_DAYS
        && state.streakDays() > 0;

    Integer target = normalizeGoalTarget(state.streakGoalTarget());
    List<Integer> awarded = canOfferShield && state.awardedGoalTargets() != null
        ? state.awardedGoalTargets()
        : List.of();

    HabitState intermediate = new HabitState(
        canOfferShield ? state.streakDays() : 0,
        droppedTemp,
        state.shields(),
        state.xpBalance(),
        canOfferShield ? state.consecutiveShieldDays() : 0,
        state.lightDayPassActive(),
        state.unlockedBadges() != null ? state.unlockedBadges() : List.of(),
        target,
        awarded
    );

    if (canOfferShield) {
      String msg = String.format(
          "სტრიკს საფრთხე ემუქრება! გამოვიყენოთ 1 ფარი სტრიკის გადასარჩენად? დარჩენილია %d ფარი",
          state.shields()
      );
      return new MissedDayResponse(intermediate, true, msg);
    }

    return new MissedDayResponse(
        intermediate,
        false,
        "დღე გამოტოვებულია. ტემპერატურა შემცირდა 20%-ით."
    );
  }

  public HabitState applyShieldDecision(ShieldDecisionRequest req) {
    HabitState state = req.state();
    boolean validShield = req.confirmUseShield()
        && state.shields() > 0
        && state.consecutiveShieldDays() < MAX_CONSECUTIVE_SHIELD_DAYS;

    Integer target = normalizeGoalTarget(state.streakGoalTarget());

    if (validShield) {
      return new HabitState(
          state.streakDays(),
          state.temperature(),
          state.shields() - 1,
          state.xpBalance(),
          state.consecutiveShieldDays() + 1,
          state.lightDayPassActive(),
          state.unlockedBadges() != null ? state.unlockedBadges() : List.of(),
          target,
          state.awardedGoalTargets() != null ? state.awardedGoalTargets() : List.of()
      );
    }

    return new HabitState(
        0,
        state.temperature(),
        state.shields(),
        state.xpBalance(),
        0,
        state.lightDayPassActive(),
        state.unlockedBadges() != null ? state.unlockedBadges() : List.of(),
        target,
        List.of()
    );
  }
}
