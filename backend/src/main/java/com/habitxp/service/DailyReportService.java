package com.habitxp.service;

import com.habitxp.model.HabitModels.*;
import java.time.LocalDate;
import java.time.format.DateTimeFormatter;
import java.util.List;
import org.springframework.stereotype.Service;

@Service
public class DailyReportService {

  public DailySummaryReport buildSummary(DayCloseRequest req, HabitState nextState) {
    List<String> completed = req.completedTasks() != null ? req.completedTasks() : List.of();
    List<String> rewards = req.purchasedRewardsToday() != null ? req.purchasedRewardsToday() : List.of();

    String status;
    if (nextState.temperature() >= 95) {
      status = "პიკური ტემპი (100% ფოკუსი და სტაბილურობა)";
    } else if (nextState.temperature() >= 60) {
      status = "სტაბილური პროგრესი (კარგი რიტმი შენარჩუნებულია)";
    } else {
      status = "აღდგენის რეჟიმი (მცირე ნაბიჯებით ტემპის დაბრუნება)";
    }

    String narrative = String.format(
        "დღეს შესრულდა %d დავალება (%d-დან). მიმდინარე სტრიკი შეადგენს %d დღეს, "
            + "ტემპერატურაა %d%%, ხოლო დაცვის ფარების რაოდენობაა %d. "
            + "დღის განმავლობაში გამომუშავდა %d XP და დაიხარჯა %d XP (მიმდინარე ბალანსი: %d XP).",
        completed.size(),
        Math.max(req.totalTasks(), completed.size()),
        nextState.streakDays(),
        nextState.temperature(),
        nextState.shields(),
        req.xpEarnedToday(),
        req.xpSpentToday(),
        nextState.xpBalance()
    );

    return new DailySummaryReport(
        LocalDate.now().format(DateTimeFormatter.ISO_LOCAL_DATE),
        nextState.streakDays(),
        nextState.temperature(),
        nextState.shields(),
        nextState.xpBalance(),
        req.xpEarnedToday(),
        req.xpSpentToday(),
        completed.size(),
        Math.max(req.totalTasks(), completed.size()),
        completed,
        rewards,
        status,
        narrative
    );
  }
}
