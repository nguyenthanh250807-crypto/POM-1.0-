import { useState } from 'react';
import { BookOpen, Eye, EyeOff, Play, Star, X } from 'lucide-react';
import { PROFESSIONALISM_BY_ID } from '../data/professionalism19';
import type { Station3Case } from '../data/station3Cases';

export interface Station3SampleModalProps {
  caseItem: Station3Case;
  onClose: () => void;
  onStartStudy: (c: Station3Case) => void;
}

export function Station3SampleModal({
  caseItem,
  onClose,
  onStartStudy,
}: Station3SampleModalProps) {
  const [showAnswers, setShowAnswers] = useState(false);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 p-3 backdrop-blur-sm sm:p-5"
      role="dialog"
      aria-modal="true"
      aria-labelledby="s3-sample-title"
      onClick={onClose}
    >
      <div
        className="flex max-h-[90vh] w-full max-w-3xl flex-col overflow-hidden rounded-2xl border border-slate-700 bg-[#0f1623] shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <header className="flex items-start justify-between gap-3 border-b border-slate-800 px-4 py-3.5 sm:px-5">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1 rounded-full border border-[#7DD1FF]/40 bg-[#7DD1FF]/15 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wide text-[#7DD1FF]">
                <BookOpen className="h-3 w-3" aria-hidden="true" />
                Trạm 3 · Kịch bản mẫu ({caseItem.code})
              </span>
              <span className="rounded bg-slate-800 px-1.5 py-0.5 text-[10px] text-amber-200">
                {caseItem.frequencyLabel}
              </span>
            </div>
            <h2 id="s3-sample-title" className="mt-1.5 text-sm font-bold text-slate-100 sm:text-base">
              {caseItem.title}
            </h2>
            <p className="mt-0.5 text-xs text-slate-400">{caseItem.context}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng kịch bản mẫu"
            className="shrink-0 rounded-lg border border-slate-700 bg-[#0b0f17] p-1.5 text-slate-400 hover:border-slate-500 hover:text-slate-100"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </header>

        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 bg-[#0b0f17]/70 px-4 py-2.5 sm:px-5">
          <p className="text-xs text-slate-300">
            Đọc trước tình huống &amp; đáp án tham khảo trước khi vào thực hành.
          </p>
          <button
            type="button"
            onClick={() => setShowAnswers((v) => !v)}
            className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-semibold transition ${
              showAnswers
                ? 'border-emerald-400/50 bg-emerald-500/15 text-emerald-200'
                : 'border-slate-700 bg-[#0f1623] text-slate-200 hover:border-[#7DD1FF]/50'
            }`}
          >
            {showAnswers ? (
              <>
                <EyeOff className="h-3.5 w-3.5" aria-hidden="true" />
                Ẩn đáp án tham khảo
              </>
            ) : (
              <>
                <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                Hiện đáp án tham khảo
              </>
            )}
          </button>
        </div>

        <div className="min-h-0 flex-1 space-y-4 overflow-y-auto px-4 py-4 text-xs sm:px-5">
          <section className="rounded-xl border border-slate-800 bg-[#0b0f17] p-3.5">
            <h3 className="mb-2 text-[11px] font-bold uppercase tracking-wide text-[#7DD1FF]">
              Đề bài tình huống
            </h3>
            <p className="leading-relaxed text-slate-200">
              {caseItem.sentences.map((s) => s.text).join(' ')}
            </p>
          </section>

          {showAnswers ? (
            <>
              <section className="rounded-xl border border-slate-800 bg-[#0b0f17] p-3.5">
                <h3 className="mb-2 font-bold text-slate-100">
                  Các TCN vi phạm ({caseItem.expectedViolations.length}) &amp; 2 TCN nổi bật nhất
                </h3>
                <div className="flex flex-wrap gap-1.5">
                  {caseItem.expectedViolations.map((id) => {
                    const t = PROFESSIONALISM_BY_ID[id];
                    const isTop = caseItem.top2Prominent.includes(id);
                    return (
                      <span
                        key={id}
                        className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-[11px] font-semibold ${
                          isTop
                            ? 'border-amber-400/50 bg-amber-500/15 text-amber-200'
                            : 'border-slate-700 bg-[#0f1623] text-slate-200'
                        }`}
                      >
                        {isTop ? <Star className="h-3 w-3 fill-amber-300 text-amber-300" aria-hidden="true" /> : null}
                        #{t.order} {t.name}
                      </span>
                    );
                  })}
                </div>
              </section>

              <section className="rounded-xl border border-slate-800 bg-[#0b0f17] p-3.5">
                <h3 className="mb-2 font-bold text-slate-100">Trích dẫn bằng chứng từ đề bài</h3>
                <ul className="space-y-2">
                  {caseItem.evidenceItems.map((ev) => {
                    const t = PROFESSIONALISM_BY_ID[ev.tcnId];
                    return (
                      <li key={ev.tcnId} className="rounded-lg border border-slate-800/90 bg-[#0f1623] p-2.5">
                        <div className="font-semibold text-[#7DD1FF]">
                          #{t.order} {t.shortName}
                        </div>
                        <p className="mt-1 italic text-slate-200">“{ev.quoteHint}”</p>
                        <p className="mt-0.5 text-[11px] text-slate-400">{ev.explanation}</p>
                      </li>
                    );
                  })}
                </ul>
              </section>

              <div className="grid gap-3 sm:grid-cols-2">
                <section className="rounded-xl border border-sky-500/30 bg-sky-950/20 p-3">
                  <h4 className="mb-1.5 font-bold text-sky-200">TRƯỚC khi xảy ra (Phòng ngừa)</h4>
                  <ul className="space-y-1 text-[11px] text-sky-50/90">
                    {caseItem.beforeHandlingSamples.map((b, i) => (
                      <li key={i}>• {b}</li>
                    ))}
                  </ul>
                </section>
                <section className="rounded-xl border border-emerald-500/30 bg-emerald-950/20 p-3">
                  <h4 className="mb-1.5 font-bold text-emerald-200">SAU khi xảy ra (Khắc phục)</h4>
                  <ul className="space-y-1 text-[11px] text-emerald-50/90">
                    {caseItem.afterHandlingSamples.map((a, i) => (
                      <li key={i}>• {a}</li>
                    ))}
                  </ul>
                </section>
              </div>
              <p className="text-[11px] text-slate-400">
                * [Tình huống luyện tập — chưa có đáp án chính thức từ bộ môn.]
              </p>
            </>
          ) : (
            <div className="rounded-xl border border-slate-800 bg-[#0b0f17] p-4 text-center text-slate-400">
              Đáp án tham khảo đang ẩn để bạn tự suy nghĩ trước. Bấm <strong>“Hiện đáp án tham khảo”</strong> ở trên nếu muốn xem.
            </div>
          )}
        </div>

        <footer className="flex items-center justify-end gap-2 border-t border-slate-800 bg-[#0f1623] px-4 py-3 sm:px-5">
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl border border-slate-700 bg-slate-900 px-3.5 py-2 text-xs font-medium text-slate-200 hover:bg-slate-800"
          >
            Đóng
          </button>
          <button
            type="button"
            onClick={() => {
              onClose();
              onStartStudy(caseItem);
            }}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#7DD1FF] px-4 py-2 text-xs font-bold text-slate-950 hover:bg-sky-300"
          >
            <Play className="h-3.5 w-3.5" aria-hidden="true" />
            Vào học ca này
          </button>
        </footer>
      </div>
    </div>
  );
}
