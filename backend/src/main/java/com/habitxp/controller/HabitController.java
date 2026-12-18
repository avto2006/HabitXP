package com.habitxp.controller;

import com.habitxp.model.HabitModels.*;
import com.habitxp.service.DailyReportService;
import com.habitxp.service.HabitRuleEngineService;
import com.habitxp.service.XpShopService;
import java.util.Map;
import org.springframework.web.bind.annotation.CrossOrigin;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api")
@CrossOrigin(origins = "*")
public class HabitController {

  private final HabitRuleEngineService ruleEngine;
  private final XpShopService shopService;
  private final DailyReportService reportService;

  public HabitController(
      HabitRuleEngineService ruleEngine,
      XpShopService shopService,
      DailyReportService reportService
  ) {
    this.ruleEngine = ruleEngine;
    this.shopService = shopService;
    this.reportService = reportService;
  }

  @GetMapping("/health")
  public Map<String, String> health() {
    return Map.of("status", "ok", "engine", "habitxp-java17");
  }

  @PostMapping("/engine/xp")
  public XpCalcResponse calculateXp(@RequestBody XpCalcRequest req) {
    return ruleEngine.calculateDynamicXp(req);
  }

  @PostMapping("/engine/complete-day")
  public DayCloseResponse completeDay(@RequestBody DayCloseRequest req) {
    int completedCount = req.completedTasks() != null ? req.completedTasks().size() : 0;
    var engineResult = ruleEngine.applyCompleteDay(req.state(), completedCount);
    HabitState nextState = engineResult.nextState();
    DayCloseRequest enrichedReq = new DayCloseRequest(
        req.state(),
        req.completedTasks(),
        req.totalTasks(),
        req.xpEarnedToday() + engineResult.goalBonusAwarded(),
        req.xpSpentToday(),
        req.purchasedRewardsToday()
    );
    DailySummaryReport report = reportService.buildSummary(enrichedReq, nextState);
    return new DayCloseResponse(nextState, report);
  }

  @PostMapping("/engine/simulate-missed")
  public MissedDayResponse simulateMissedDay(@RequestBody HabitState state) {
    return ruleEngine.simulateMissedDay(state);
  }

  @PostMapping("/engine/shield-decision")
  public HabitState shieldDecision(@RequestBody ShieldDecisionRequest req) {
    return ruleEngine.applyShieldDecision(req);
  }

  @PostMapping("/shop/purchase")
  public ShopPurchaseResponse purchase(@RequestBody ShopPurchaseRequest req) {
    return shopService.purchase(req);
  }

  @PostMapping("/reports/daily")
  public DailySummaryReport dailyReport(@RequestBody DayCloseRequest req) {
    return reportService.buildSummary(req, req.state());
  }
}
