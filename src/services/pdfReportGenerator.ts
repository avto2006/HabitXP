import { jsPDF } from 'jspdf';
import {
  normalizeStreakGoal,
  resolveStreakGoalReward,
} from './habitEngineLocal';
import type { DailySummaryReport } from '../types/habit';

let cachedRegularBase64: string | null = null;
let cachedBoldBase64: string | null = null;

function arrayBufferToBase64(buffer: ArrayBuffer): string {
  const bytes = new Uint8Array(buffer);
  let binary = '';
  const chunkSize = 0x8000;
  for (let i = 0; i < bytes.length; i += chunkSize) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunkSize));
  }
  return btoa(binary);
}

async function fetchFontBase64(urls: string[]): Promise<string> {
  for (const url of urls) {
    try {
      const res = await fetch(url);
      if (res.ok) {
        return arrayBufferToBase64(await res.arrayBuffer());
      }
    } catch {
      // Try next URL
    }
  }
  throw new Error('PDF შრიფტის ჩატვირთვა ვერ მოხერხდა.');
}

async function loadPdfFonts(doc: jsPDF): Promise<void> {
  if (!cachedRegularBase64) {
    cachedRegularBase64 = await fetchFontBase64([
      '/fonts/DejaVuSans.ttf',
      'https://cdn.jsdelivr.net/npm/dejavu-fonts-ttf@2.37.3/ttf/DejaVuSans.ttf',
    ]);
  }
  if (!cachedBoldBase64) {
    cachedBoldBase64 = await fetchFontBase64([
      '/fonts/DejaVuSans-Bold.ttf',
      'https://cdn.jsdelivr.net/npm/dejavu-fonts-ttf@2.37.3/ttf/DejaVuSans-Bold.ttf',
    ]);
  }

  doc.addFileToVFS('DejaVuSans.ttf', cachedRegularBase64);
  doc.addFont('DejaVuSans.ttf', 'HabitFont', 'normal');

  doc.addFileToVFS('DejaVuSans-Bold.ttf', cachedBoldBase64);
  doc.addFont('DejaVuSans-Bold.ttf', 'HabitFont', 'bold');
}

export async function generateAndDownloadGeorgianPdf(
  report: DailySummaryReport,
  userEmail?: string,
): Promise<void> {
  const doc = new jsPDF({ unit: 'pt', format: 'a4' });
  await loadPdfFonts(doc);

  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const margin = 44;
  const contentWidth = pageWidth - margin * 2;
  const bottomLimit = pageHeight - 48;

  const ensureSpace = (needed: number, currentY: number): number => {
    if (currentY + needed > bottomLimit) {
      doc.addPage();
      return 48;
    }
    return currentY;
  };

  const displayEmail = report.userEmail || userEmail || 'avtobagaturia21@gmail.com';
  const dayNumber = report.dayNumber ?? 1;

  // Royal Purple Header Banner
  doc.setFillColor(59, 29, 122);
  doc.rect(0, 0, pageWidth, 96, 'F');

  doc.setTextColor(255, 255, 255);
  doc.setFont('HabitFont', 'bold');
  doc.setFontSize(19);
  doc.text('HabitXP — დღის შემაჯამებელი ანგარიში', margin, 44);

  doc.setFont('HabitFont', 'normal');
  doc.setFontSize(10.5);
  doc.setTextColor(221, 214, 254);
  doc.text(
    `დღე #${dayNumber}  |  თარიღი: ${report.dateLabel}  |  მომხმარებელი: ${displayEmail}`,
    margin,
    70,
  );

  let y = 124;

  // Top 4 Metric Cards (light-lavender rounded cards)
  const cardWidth = (contentWidth - 24) / 4;
  const statsCards = [
    { label: 'სტრიკი', value: `${report.streakDays} დღე` },
    { label: 'ტემპერატურა', value: `${report.temperature}%` },
    { label: 'ფარები', value: `${report.shields} / 3` },
    { label: 'XP ბალანსი', value: `${report.xpBalance} XP` },
  ];

  statsCards.forEach((card, idx) => {
    const x = margin + idx * (cardWidth + 8);
    doc.setFillColor(245, 240, 255);
    doc.setDrawColor(216, 180, 254);
    doc.roundedRect(x, y, cardWidth, 58, 8, 8, 'FD');

    doc.setFont('HabitFont', 'normal');
    doc.setFontSize(9.5);
    doc.setTextColor(79, 43, 158);
    doc.text(card.label, x + 10, y + 20);

    doc.setFont('HabitFont', 'bold');
    doc.setFontSize(13.5);
    doc.setTextColor(30, 14, 69);
    doc.text(card.value, x + 10, y + 43);
  });

  y += 84;

  // დღის სტატუსი და შეჯამება
  doc.setFont('HabitFont', 'bold');
  doc.setFontSize(12);
  doc.setTextColor(59, 29, 122);
  doc.text('დღის სტატუსი და შეჯამება', margin, y);
  y += 16;

  const summaryLines = doc.splitTextToSize(report.narrativeSummary, contentWidth - 24);
  const boxHeight = 42 + summaryLines.length * 15;
  y = ensureSpace(boxHeight + 16, y);

  doc.setFillColor(250, 248, 255);
  doc.setDrawColor(233, 213, 255);
  doc.roundedRect(margin, y, contentWidth, boxHeight, 8, 8, 'FD');

  doc.setFont('HabitFont', 'bold');
  doc.setFontSize(10.5);
  doc.setTextColor(79, 43, 158);
  doc.text(report.motivationStatus, margin + 12, y + 20);

  doc.setFont('HabitFont', 'normal');
  doc.setFontSize(9.5);
  doc.setTextColor(51, 65, 85);
  doc.text(summaryLines, margin + 12, y + 38);

  y += boxHeight + 22;

  // XP Activity Summary & Optional Streak Goal Progress
  const goalTarget = normalizeStreakGoal(report.streakGoalTarget);
  const goalReward = goalTarget ? resolveStreakGoalReward(goalTarget) : 0;
  const goalProgress = goalTarget ? Math.min(report.streakDays, goalTarget) : 0;
  const bonusText =
    report.streakGoalBonusToday && report.streakGoalBonusToday > 0
      ? `  •  ბონუსი: +${report.streakGoalBonusToday} XP`
      : '';

  y = ensureSpace(goalTarget ? 44 : 28, y);
  doc.setFont('HabitFont', 'bold');
  doc.setFontSize(10.5);
  doc.setTextColor(59, 29, 122);
  doc.text(
    `XP მოძრაობა: გამომუშავდა +${report.xpEarnedToday} XP  |  დაიხარჯა -${report.xpSpentToday} XP`,
    margin,
    y,
  );
  if (goalTarget) {
    y += 16;
    doc.setFont('HabitFont', 'normal');
    doc.setFontSize(10);
    doc.setTextColor(79, 43, 158);
    doc.text(
      `სტრიკის მიზანი: ${goalProgress} / ${goalTarget} დღე (+${goalReward} XP ჯილდო)${bonusText}`,
      margin,
      y,
    );
  }
  y += 22;

  const writeBulletedLines = (linesToPrint: string[], color: [number, number, number]) => {
    doc.setFont('HabitFont', 'normal');
    doc.setFontSize(10);
    doc.setTextColor(...color);
    for (const entry of linesToPrint) {
      const wrapped = doc.splitTextToSize(entry, contentWidth - 16);
      y = ensureSpace(wrapped.length * 15 + 6, y);
      doc.text(wrapped, margin + 8, y);
      y += wrapped.length * 15 + 4;
    }
  };

  // შესრულებული დავალებები (ONLY completed === true)
  const completedDetails =
    report.completedTaskDetails ??
    report.completedTasks.map((title) => ({
      title,
      category: 'ზოგადი',
      xpEarned: 0,
    }));

  y = ensureSpace(36, y);
  doc.setFont('HabitFont', 'bold');
  doc.setFontSize(12);
  doc.setTextColor(59, 29, 122);
  doc.text(
    `შესრულებული დავალებები (${completedDetails.length} / ${report.totalTasks})`,
    margin,
    y,
  );
  y += 18;

  if (completedDetails.length === 0) {
    writeBulletedLines(['• დღეს შესრულებული დავალებები არ არის.'], [71, 85, 105]);
  } else {
    writeBulletedLines(
      completedDetails.map((t) => `✓ ${t.title} — ${t.category} (+${t.xpEarned} XP)`),
      [30, 41, 59],
    );
  }

  // Remaining / Uncompleted Tasks (only when any exist)
  const remainingDetails = report.remainingTaskDetails ?? [];
  if (remainingDetails.length > 0) {
    y += 10;
    y = ensureSpace(36, y);
    doc.setFont('HabitFont', 'bold');
    doc.setFontSize(11.5);
    doc.setTextColor(180, 83, 9);
    doc.text(
      `შეუსრულებელი / დარჩენილი დავალებები (${remainingDetails.length})`,
      margin,
      y,
    );
    y += 18;

    writeBulletedLines(
      remainingDetails.map((t) => `• ${t.title} — ${t.category}`),
      [71, 85, 105],
    );
  }

  // XP PLUS Store Purchases (only when purchases actually occurred)
  const purchasedItems =
    report.purchasedItemsToday?.map((item) => `• ${item.title} (-${item.cost} XP)`) ??
    report.purchasedRewardsToday.map((label) => `• ${label}`);

  if (purchasedItems.length > 0) {
    y += 10;
    y = ensureSpace(36, y);
    doc.setFont('HabitFont', 'bold');
    doc.setFontSize(11.5);
    doc.setTextColor(59, 29, 122);
    doc.text('XP PLUS მაღაზიაში შეძენილი ჯილდოები', margin, y);
    y += 18;
    writeBulletedLines(purchasedItems, [30, 41, 59]);
  }

  // Shield & Temperature Events (when events occurred)
  const events = report.dailyEvents ?? [];
  if (events.length > 0) {
    y += 10;
    y = ensureSpace(36, y);
    doc.setFont('HabitFont', 'bold');
    doc.setFontSize(11.5);
    doc.setTextColor(59, 29, 122);
    doc.text('ფარისა და ტემპერატურის მოვლენები', margin, y);
    y += 18;
    writeBulletedLines(
      events.map((ev) => `• ${ev}`),
      [30, 41, 59],
    );
  }

  const safeDate = report.dateLabel.replace(/[/\\:\s]+/g, '-');
  doc.save(`HabitXP-Day${dayNumber}-${safeDate}.pdf`);
}
