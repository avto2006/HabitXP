package com.habitxp.service;

import com.habitxp.model.HabitModels.*;
import java.util.ArrayList;
import java.util.List;
import org.springframework.stereotype.Service;

@Service
public class XpShopService {

  private final HabitRuleEngineService ruleEngine;

  public XpShopService(HabitRuleEngineService ruleEngine) {
    this.ruleEngine = ruleEngine;
  }

  public ShopPurchaseResponse purchase(ShopPurchaseRequest req) {
    HabitState s = req.state();
    int cost = Math.max(0, req.cost());
    if (s.xpBalance() < cost) {
      return new ShopPurchaseResponse(false, "არასაკმარისი XP ბალანსი.", s);
    }

    int shields = s.shields();
    int temp = s.temperature();
    boolean lightPass = s.lightDayPassActive();
    List<String> badges = new ArrayList<>(s.unlockedBadges() != null ? s.unlockedBadges() : List.of());

    switch (req.itemId()) {
      case "extra_shield" -> {
        if (shields >= HabitRuleEngineService.MAX_SHIELDS) {
          return new ShopPurchaseResponse(false, "ფარების მაქსიმალური რაოდენობა (3) უკვე შევსებულია.", s);
        }
        shields += 1;
      }
      case "heat_boost" -> temp = ruleEngine.clampTemperature(temp + 20);
      case "light_day_pass" -> lightPass = true;
      case "badge_flame", "badge_iron", "badge_winter" -> {
        if (badges.contains(req.itemTitle())) {
          return new ShopPurchaseResponse(false, "ეს ბეჯი უკვე გახსნილია.", s);
        }
        badges.add(req.itemTitle());
      }
      default -> {
        // Custom real-life reward redemption
      }
    }

    HabitState nextState = new HabitState(
        s.streakDays(),
        temp,
        shields,
        s.xpBalance() - cost,
        s.consecutiveShieldDays(),
        lightPass,
        badges,
        ruleEngine.normalizeGoalTarget(s.streakGoalTarget()),
        s.awardedGoalTargets() != null ? s.awardedGoalTargets() : List.of()
    );
    return new ShopPurchaseResponse(true, "შეძენა წარმატებით დასრულდა: " + req.itemTitle(), nextState);
  }
}
