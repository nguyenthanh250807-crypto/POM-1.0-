import { useMemo, useState } from 'react';
import { BookOpen, Eye, EyeOff, Search, X } from 'lucide-react';
import { PROFESSIONALISM_19 } from '../data/professionalism19';
import { normalizeAnswer } from '../utils/matching';

export interface ProfessionalismReferenceModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export function ProfessionalismReferenceModal({
  isOpen,
  onClose,
}: ProfessionalismReferenceModalProps) {
  const [query, setQuery] = useState('');
  const [hideSigns, setHideSigns] = useState(false);
  const [revealedIds, setRevealedIds] = useState<Set<string>>(() => new Set());

  const filtered = useMemo(() => {
    const q = normalizeAnswer(query);
    if (!q) return PROFESSIONALISM_19;
    return PROFESSIONALISM_19.filter((t) => {
      const hay = normalizeAnswer(
        [
          String(t.order),
          t.name,
          t.shortName,
          ...t.aliases,
          ...t.recognitionKeywords,
          ...t.expectedSigns,
          ...t.violationSigns,
        ].join(' '),
      );
      return hay.includes(q);
    });
  }, [query]);

  if (!isOpen) return null;

  const toggleReveal = (id: string) => {
    setRevealedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 p-3 backdrop-blur-sm sm:p-5"
      role="dialog"
      aria-modal="true"
      aria-labelledby="prof19-modal-title"
      onClick={onClose}
    >
      <div
        className="flex max-h-[90vh] w-full max-w-4xl flex-col overflow-hidden rounded-2xl border border-slate-700 bg-[#0f1623] shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <header className="flex items-start justify-between gap-3 border-b border-slate-800 px-4 py-3.5 sm:px-5">
          <div>
            <span className="inline-flex items-center gap-1 rounded-full border border-[#7DD1FF]/40 bg-[#7DD1FF]/15 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wide text-[#7DD1FF]">
              <BookOpen className="h-3 w-3" aria-hidden="true" />
              Trạm 3 · Học thuộc 19 Tính chuyên nghiệp
            </span>
            <h2 id="prof19-modal-title" className="mt-1.5 text-sm font-bold text-slate-100 sm:text-base">
              Dấu hiệu VI PHẠM vs KHÔNG VI PHẠM (không thi chu trình Gibbs)
            </h2>
            <p className="mt-0.5 text-[11px] text-slate-400">
              Tên & thứ tự 1–19 nguyên văn Bảng kiểm sách tr. 164; hành vi Đúng/Sai bám sách tr. 54–58 (mục mở rộng gắn nhãn [Tham chiếu luyện tập]).
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng bảng 19 TCN"
            className="shrink-0 rounded-lg border border-slate-700 bg-[#0b0f17] p-1.5 text-slate-400 hover:border-slate-500 hover:text-slate-100"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </header>

        <div className="flex flex-wrap items-center gap-2 border-b border-slate-800 bg-[#0b0f17]/70 px-4 py-2.5 sm:px-5">
          <div className="relative min-w-[200px] flex-1">
            <Search className="pointer-events-none absolute top-1/2 left-2.5 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" aria-hidden="true" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Tìm theo tên, số 1–19, từ khóa (vd: bảo mật, zalo, phong bì...)"
              className="w-full rounded-lg border border-slate-700 bg-[#0f1623] py-1.5 pr-3 pl-8 text-xs text-slate-100 placeholder:text-slate-500 focus:border-[#7DD1FF] focus:outline-none"
            />
          </div>
          <button
            type="button"
            onClick={() => {
              setHideSigns((v) => !v);
              setRevealedIds(new Set());
            }}
            className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold transition ${
              hideSigns
                ? 'border-amber-400/50 bg-amber-500/15 text-amber-200'
                : 'border-slate-700 bg-[#0f1623] text-slate-200 hover:border-[#7DD1FF]/50'
            }`}
          >
            {hideSigns ? (
              <>
                <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                Chế độ tự kiểm tra (đang ẩn dấu hiệu)
              </>
            ) : (
              <>
                <EyeOff className="h-3.5 w-3.5" aria-hidden="true" />
                Ẩn dấu hiệu để tự nhẩm
              </>
            )}
          </button>
        </div>

        <div className="min-h-0 flex-1 space-y-2.5 overflow-y-auto px-4 py-4 sm:px-5">
          {filtered.map((trait) => {
            const isHidden = hideSigns && !revealedIds.has(trait.id);
            return (
              <article
                key={trait.id}
                className="rounded-xl border border-slate-800 bg-[#0b0f17] p-3.5 text-xs"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="inline-flex h-6 min-w-6 items-center justify-center rounded bg-[#7DD1FF]/15 px-1.5 font-mono text-[11px] font-bold text-[#7DD1FF]">
                      #{trait.order}
                    </span>
                    <h3 className="text-sm font-bold text-slate-100">{trait.name}</h3>
                    {trait.isReferenceExtension ? (
                      <span className="rounded-full border border-violet-400/40 bg-violet-500/15 px-2 py-0.5 text-[10px] font-medium text-violet-200">
                        Tham chiếu luyện tập
                      </span>
                    ) : null}
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="text-[10px] text-slate-500">{trait.sourceRef}</span>
                    {hideSigns ? (
                      <button
                        type="button"
                        onClick={() => toggleReveal(trait.id)}
                        className="rounded-md border border-slate-700 bg-[#0f1623] px-2 py-0.5 text-[10px] font-semibold text-[#7DD1FF] hover:border-[#7DD1FF]"
                      >
                        {isHidden ? 'Hiện đáp án' : 'Ẩn lại'}
                      </button>
                    ) : null}
                  </div>
                </div>

                {!isHidden ? (
                  <div className="mt-2.5 grid gap-2 sm:grid-cols-2">
                    <div className="rounded-lg border border-emerald-500/25 bg-emerald-950/15 p-2.5">
                      <div className="mb-1 text-[10px] font-bold uppercase tracking-wide text-emerald-300">
                        Không vi phạm (Đúng)
                      </div>
                      <ul className="space-y-1 text-[11px] leading-relaxed text-emerald-50/90">
                        {trait.expectedSigns.map((s, idx) => (
                          <li key={idx}>• {s}</li>
                        ))}
                      </ul>
                    </div>
                    <div className="rounded-lg border border-rose-500/25 bg-rose-950/15 p-2.5">
                      <div className="mb-1 text-[10px] font-bold uppercase tracking-wide text-rose-300">
                        Dấu hiệu vi phạm (Sai)
                      </div>
                      <ul className="space-y-1 text-[11px] leading-relaxed text-rose-50/90">
                        {trait.violationSigns.map((s, idx) => (
                          <li key={idx}>• {s}</li>
                        ))}
                      </ul>
                    </div>
                  </div>
                ) : (
                  <p className="mt-2 text-[11px] italic text-slate-500">
                    Tự nhẩm dấu hiệu vi phạm &amp; không vi phạm rồi bấm “Hiện đáp án” để kiểm tra.
                  </p>
                )}

                <div className="mt-2 flex flex-wrap items-center gap-1.5">
                  <span className="text-[10px] text-slate-500">Từ khóa đề bài:</span>
                  {trait.recognitionKeywords.map((kw) => (
                    <span
                      key={kw}
                      className="rounded border border-slate-700/80 bg-[#0f1623] px-1.5 py-0.5 text-[10px] text-slate-300"
                    >
                      {kw}
                    </span>
                  ))}
                </div>
              </article>
            );
          })}
        </div>
      </div>
    </div>
  );
}
