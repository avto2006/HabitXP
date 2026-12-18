import { CheckCircle2, Clock, Play } from 'lucide-react';
import { CHALLENGE_TEMPLATES, DIFFICULTY_LABELS } from '../data/challengeTemplates';
import type { ChallengeTemplate } from '../types/habit';

interface ChallengesViewProps {
  activeChallengeIds: string[];
  onStartChallenge: (template: ChallengeTemplate) => void;
}

export function ChallengesView({
  activeChallengeIds,
  onStartChallenge,
}: ChallengesViewProps) {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-white">ჩელენჯების შაბლონები</h1>
        <p className="mt-1 text-sm text-purple-200/85">
          აირჩიე სტრუქტურირებული ჩელენჯი და დაამატე მისი ყოველდღიური წესები შენს ტრეკერში.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3">
        {CHALLENGE_TEMPLATES.map((tpl) => {
          const started = activeChallengeIds.includes(tpl.id);
          return (
            <article
              key={tpl.id}
              className="flex flex-col justify-between rounded-2xl border border-purple-200/25 bg-white p-5 text-slate-900 shadow-xl"
            >
              <div>
                <div className="flex items-start justify-between gap-2">
                  <span className="inline-flex items-center gap-1 rounded-lg bg-[#F3EEFF] px-2.5 py-1 text-xs font-bold text-[#4F2B9E]">
                    <Clock className="h-3.5 w-3.5" />
                    {tpl.durationLabel}
                  </span>
                  <span className="rounded-lg bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-600">
                    {DIFFICULTY_LABELS[tpl.difficulty]}
                  </span>
                </div>

                <h2 className="mt-3 text-lg font-bold text-[#3B1D7A]">{tpl.title}</h2>
                <p className="mt-1 text-xs text-slate-500">{tpl.summary}</p>

                <div className="mt-4 space-y-3 rounded-xl border border-purple-100 bg-[#FAF8FF] p-3.5">
                  {tpl.sections.map((section, sIdx) => (
                    <div key={sIdx}>
                      {section.subtitle && (
                        <h3 className="mb-1 text-xs font-bold uppercase tracking-wide text-[#4F2B9E]">
                          {section.subtitle}
                        </h3>
                      )}
                      <ul className="space-y-1 text-xs leading-relaxed text-slate-700">
                        {section.items.map((rule, rIdx) => (
                          <li key={rIdx}>{rule}</li>
                        ))}
                      </ul>
                    </div>
                  ))}
                </div>
              </div>

              <button
                type="button"
                onClick={() => onStartChallenge(tpl)}
                className={`mt-4 flex w-full items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-bold transition ${
                  started
                    ? 'border border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100'
                    : 'bg-gradient-to-r from-[#4F2B9E] to-[#6C42C8] text-white shadow-md hover:from-[#43238A] hover:to-[#5D36B4]'
                }`}
              >
                {started ? (
                  <>
                    <CheckCircle2 className="h-4 w-4" />
                    <span>ჩელენჯი აქტიურია (დამატება ხელახლა)</span>
                  </>
                ) : (
                  <>
                    <Play className="h-4 w-4" />
                    <span>ჩელენჯის დაწყება</span>
                  </>
                )}
              </button>
            </article>
          );
        })}
      </div>
    </div>
  );
}
