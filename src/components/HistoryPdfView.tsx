import { FileDown, FileText } from 'lucide-react';
import type { DailySummaryReport } from '../types/habit';

interface HistoryPdfViewProps {
  reports: DailySummaryReport[];
  onDownloadPdf: (report: DailySummaryReport) => void;
}

export function HistoryPdfView({ reports, onDownloadPdf }: HistoryPdfViewProps) {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-white">დღის ანგარიშების ისტორია და PDF</h1>
        <p className="mt-1 text-sm text-purple-200/85">
          ყოველი დღის დახურვის შემდეგ გენერირებული ქართულენოვანი შეჯამებები და PDF არქივი.
        </p>
      </div>

      {reports.length === 0 ? (
        <div className="rounded-2xl border border-white/15 bg-white/10 p-8 text-center backdrop-blur-sm">
          <FileText className="mx-auto h-10 w-10 text-purple-200/75" />
          <p className="mt-3 text-sm font-medium text-purple-100">
            ისტორია ჯერ ცარიელია. დახურეთ დღე დაშბორდიდან პირველი PDF ანგარიშის შესაქმნელად.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {reports.map((report) => (
            <article
              key={report.id}
              className="rounded-2xl border border-purple-200/25 bg-white p-5 text-slate-900 shadow-xl"
            >
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="rounded-lg bg-[#3B1D7A] px-2.5 py-1 text-xs font-bold text-white">
                      დღე #{report.dayNumber ?? 1}
                    </span>
                    <span className="rounded-lg bg-[#F3EEFF] px-2.5 py-1 text-xs font-bold text-[#4F2B9E]">
                      {report.dateLabel}
                    </span>
                    <span className="text-xs font-semibold text-emerald-700">
                      {report.motivationStatus}
                    </span>
                  </div>
                  <p className="mt-2 text-sm leading-relaxed text-slate-700">
                    {report.narrativeSummary}
                  </p>
                  <div className="mt-2 flex flex-wrap gap-3 text-xs text-slate-500">
                    <span>
                      შესრულებული:{' '}
                      <strong className="text-emerald-700">
                        {report.completedCount} / {report.totalTasks}
                      </strong>
                    </span>
                    <span>
                      დარჩენილი:{' '}
                      <strong className="text-amber-700">
                        {report.remainingTaskDetails?.length ??
                          Math.max(0, report.totalTasks - report.completedCount)}
                      </strong>
                    </span>
                    <span>
                      XP: <strong className="text-[#4F2B9E]">+{report.xpEarnedToday}</strong> /{' '}
                      <strong className="text-rose-600">-{report.xpSpentToday}</strong>
                    </span>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => onDownloadPdf(report)}
                  className="inline-flex shrink-0 items-center gap-2 rounded-xl bg-gradient-to-r from-[#4F2B9E] to-[#6C42C8] px-4 py-2.5 text-xs font-bold text-white shadow-md transition hover:from-[#43238A] hover:to-[#5D36B4]"
                >
                  <FileDown className="h-4 w-4" />
                  <span>PDF-ის ნახვა / გადმოწერა</span>
                </button>
              </div>

              <div className="mt-4 grid grid-cols-2 gap-2.5 border-t border-purple-100 pt-3 text-xs sm:grid-cols-4">
                <div>
                  <span className="text-slate-400">სტრიკი:</span>{' '}
                  <strong className="text-slate-800">{report.streakDays} დღე</strong>
                </div>
                <div>
                  <span className="text-slate-400">ტემპერატურა:</span>{' '}
                  <strong className="text-slate-800">{report.temperature}%</strong>
                </div>
                <div>
                  <span className="text-slate-400">ფარები:</span>{' '}
                  <strong className="text-slate-800">{report.shields} / 3</strong>
                </div>
                <div>
                  <span className="text-slate-400">XP ბალანსი:</span>{' '}
                  <strong className="text-slate-800">{report.xpBalance} XP</strong>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
