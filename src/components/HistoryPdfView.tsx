import { useMemo, useState } from 'react';
import {
  Calendar,
  CheckCircle2,
  Clock,
  FileDown,
  FileText,
  Flame,
  Search,
  Shield,
  Sparkles,
  Thermometer,
} from 'lucide-react';
import type { DailySummaryReport } from '../types/habit';

interface HistoryPdfViewProps {
  reports: DailySummaryReport[];
  onDownloadPdf: (report: DailySummaryReport) => void;
}

type HistoryFilter = 'all' | '7d' | '30d' | 'pdf';

function parseReportTimestamp(report: DailySummaryReport): number {
  const parsed = Date.parse(report.dateLabel);
  if (!Number.isNaN(parsed)) return parsed;
  return (report.dayNumber ?? 0) * 86_400_000;
}

export function HistoryPdfView({ reports, onDownloadPdf }: HistoryPdfViewProps) {
  const [filter, setFilter] = useState<HistoryFilter>('all');
  const [query, setQuery] = useState('');

  const filteredReports = useMemo(() => {
    const now = Date.now();
    const q = query.trim().toLowerCase();

    return reports.filter((report) => {
      const ts = parseReportTimestamp(report);
      if (filter === '7d' && now - ts > 7 * 86_400_000) return false;
      if (filter === '30d' && now - ts > 30 * 86_400_000) return false;
      if (filter === 'pdf' && !report.narrativeSummary && report.totalTasks === 0) {
        return false;
      }

      if (!q) return true;
      const dayLabel = `დღე #${report.dayNumber ?? 1}`.toLowerCase();
      return (
        dayLabel.includes(q) ||
        report.dateLabel.toLowerCase().includes(q) ||
        report.motivationStatus.toLowerCase().includes(q) ||
        report.narrativeSummary.toLowerCase().includes(q)
      );
    });
  }, [reports, filter, query]);

  const filterTabs: { id: HistoryFilter; label: string }[] = [
    { id: 'all', label: 'ყველა ანგარიში' },
    { id: '7d', label: 'ბოლო 7 დღე' },
    { id: '30d', label: 'ბოლო 30 დღე' },
    { id: 'pdf', label: 'მხოლოდ PDF' },
  ];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-white sm:text-3xl">
          დღის ანგარიშების ისტორია და PDF
        </h1>
        <p className="mt-1 text-sm text-purple-200/80">
          ყოველი დღის დახურვის შემდეგ გენერირებული ქართულენოვანი შეჯამებები და PDF არქივი.
        </p>
      </div>

      {/* Filter Pills + Search */}
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-wrap items-center gap-2">
          {filterTabs.map((tab) => {
            const active = filter === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setFilter(tab.id)}
                className={`cursor-pointer rounded-xl px-3.5 py-1.5 text-xs font-semibold transition ${
                  active
                    ? 'bg-gradient-to-r from-[#7C3AED] to-[#9333EA] text-white shadow-[0_6px_20px_rgba(124,58,237,0.45)]'
                    : 'border border-white/15 bg-[#2A1B4E]/75 text-purple-200/80 hover:border-violet-400/40 hover:bg-white/10 hover:text-white'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        <div className="relative w-full lg:w-72">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-purple-200/60" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="ძებნა თარიღით ან დღით..."
            className="w-full rounded-xl border border-white/15 bg-[#2A1B4E]/80 py-2 pl-10 pr-3.5 text-xs text-white placeholder:text-purple-200/45 transition focus:border-violet-400 focus:bg-[#32215C] focus:outline-none focus:ring-2 focus:ring-violet-500/35 sm:text-sm"
          />
        </div>
      </div>

      {/* Reports List */}
      {filteredReports.length === 0 ? (
        <div className="rounded-2xl border border-white/15 bg-[#2A1B4E]/75 p-10 text-center shadow-[0_16px_45px_rgba(9,4,26,0.45)] backdrop-blur-xl">
          <FileText className="mx-auto h-10 w-10 text-purple-200/70" />
          <p className="mt-3 text-sm font-medium text-purple-100/85">
            {reports.length === 0
              ? 'ისტორია ჯერ ცარიელია. დახურეთ დღე დაშბორდიდან პირველი PDF ანგარიშის შესაქმნელად.'
              : 'ამ ფილტრით ანგარიში ვერ მოიძებნა.'}
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {filteredReports.map((report) => {
            const remainingCount =
              report.remainingTaskDetails?.length ??
              Math.max(0, report.totalTasks - report.completedCount);

            return (
              <article
                key={report.id}
                className="rounded-2xl border border-white/15 bg-[#2A1B4E]/75 p-5 text-white shadow-[0_16px_45px_rgba(9,4,26,0.45)] backdrop-blur-xl transition hover:border-violet-400/40"
              >
                <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
                  <div className="space-y-3">
                    {/* Top Meta Pills */}
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="rounded-lg bg-gradient-to-r from-[#7C3AED] to-[#9333EA] px-2.5 py-1 text-xs font-bold tabular-nums text-white">
                        დღე #{report.dayNumber ?? 1}
                      </span>
                      <span className="inline-flex items-center gap-1.5 rounded-lg border border-white/10 bg-[#1B1136]/80 px-2.5 py-1 text-xs font-semibold tabular-nums text-purple-100">
                        <Calendar className="h-3.5 w-3.5 text-violet-300" />
                        {report.dateLabel}
                      </span>
                      <span className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-400/30 bg-emerald-500/15 px-2.5 py-1 text-xs font-semibold text-emerald-200">
                        <Flame className="h-3.5 w-3.5 text-amber-300" />
                        {report.motivationStatus}
                      </span>
                    </div>

                    {/* Narrative Summary */}
                    <p className="max-w-4xl text-xs leading-relaxed text-purple-100/85 sm:text-sm">
                      {report.narrativeSummary}
                    </p>

                    {/* Status Chips */}
                    <div className="flex flex-wrap items-center gap-2 text-xs tabular-nums">
                      <span className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-400/30 bg-emerald-500/15 px-2.5 py-1 font-semibold text-emerald-200">
                        <CheckCircle2 className="h-3.5 w-3.5 text-emerald-300" />
                        შესრულებული: {report.completedCount} / {report.totalTasks}
                      </span>
                      <span className="inline-flex items-center gap-1.5 rounded-lg border border-white/10 bg-[#1B1136]/80 px-2.5 py-1 font-semibold text-purple-200">
                        <Clock className="h-3.5 w-3.5 text-violet-300" />
                        დარჩენილი: {remainingCount}
                      </span>
                      <span className="inline-flex items-center gap-1.5 rounded-lg border border-amber-300/35 bg-amber-400/15 px-2.5 py-1 font-bold text-amber-200">
                        <Sparkles className="h-3.5 w-3.5 text-amber-300" />
                        XP: +{report.xpEarnedToday} / -{report.xpSpentToday}
                      </span>
                    </div>
                  </div>

                  {/* PDF Action Button */}
                  <button
                    type="button"
                    onClick={() => onDownloadPdf(report)}
                    className="inline-flex shrink-0 cursor-pointer items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#7C3AED] to-[#9333EA] px-4 py-2.5 text-xs font-bold text-white shadow-[0_8px_24px_rgba(124,58,237,0.45)] transition hover:from-[#8B5CF6] hover:to-[#A855F7]"
                  >
                    <FileDown className="h-4 w-4" />
                    <span>PDF-ის ნახვა / გადმოწერა</span>
                  </button>
                </div>

                {/* Footer Stats Row */}
                <div className="mt-4 grid grid-cols-2 gap-2.5 border-t border-white/10 pt-3 text-xs tabular-nums sm:grid-cols-4">
                  <div className="flex items-center gap-1.5 text-purple-200/80">
                    <Flame className="h-3.5 w-3.5 text-amber-300" />
                    <span>სტრიკი:</span>
                    <strong className="text-white">{report.streakDays} დღე</strong>
                  </div>
                  <div className="flex items-center gap-1.5 text-purple-200/80">
                    <Thermometer className="h-3.5 w-3.5 text-emerald-300" />
                    <span>ტემპერატურა:</span>
                    <strong className="text-white">{report.temperature}%</strong>
                  </div>
                  <div className="flex items-center gap-1.5 text-purple-200/80">
                    <Shield className="h-3.5 w-3.5 text-sky-300" />
                    <span>ფარები:</span>
                    <strong className="text-white">{report.shields} / 3</strong>
                  </div>
                  <div className="flex items-center gap-1.5 text-purple-200/80">
                    <Sparkles className="h-3.5 w-3.5 text-amber-300" />
                    <span>XP ბალანსი:</span>
                    <strong className="text-amber-200">{report.xpBalance} XP</strong>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}