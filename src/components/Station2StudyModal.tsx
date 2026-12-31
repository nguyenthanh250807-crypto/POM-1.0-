import { useEffect, useState } from 'react';
import {
  AlertTriangle,
  BookOpen,
  CheckCircle2,
  FileText,
  HeartPulse,
  MessageSquare,
  Play,
  ShieldAlert,
  Sparkles,
  X,
} from 'lucide-react';
import type { OsceCase } from '../types/osce';
import { STATION2_STUDY_FEEDS } from '../data/station2StudyFeed';
import type { Station2CaseCode } from '../utils/station2Jargon';

export interface Station2StudyModalProps {
  osceCase: OsceCase;
  onClose: () => void;
  onStartStudy: (c: OsceCase) => void;
}

function resolveCode(osceCase: OsceCase): Station2CaseCode {
  if (osceCase.station2Code) return osceCase.station2Code;
  if (osceCase.caseId.includes('th2')) return 'TH2';
  if (osceCase.caseId.includes('th4')) return 'TH4';
  if (osceCase.caseId.includes('th5')) return 'TH5';
  if (osceCase.caseId.includes('th7')) return 'TH7';
  return 'TH10';
}

export function Station2StudyModal({
  osceCase,
  onClose,
  onStartStudy,
}: Station2StudyModalProps) {
  const [tab, setTab] = useState<'feed' | 'script'>('feed');
  const code = resolveCode(osceCase);
  const feed = STATION2_STUDY_FEEDS[code];

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-2.5 backdrop-blur-sm sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="s2-study-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="flex max-h-[92vh] w-full max-w-4xl flex-col overflow-hidden rounded-2xl border border-slate-800 bg-[#0b0f17] text-slate-100 shadow-2xl">
        {/* Header */}
        <header className="flex items-start justify-between gap-3 border-b border-slate-800 bg-[#0f1623] px-4 py-3 sm:px-5">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded bg-[#7DD1FF]/15 px-2 py-0.5 font-mono text-[11px] font-bold text-[#7DD1FF]">
                Trạm 2 · {feed.code}
              </span>
              <span className="rounded-full border border-emerald-400/35 bg-emerald-500/10 px-2 py-0.5 text-[10px] font-semibold text-emerald-200">
                Hồ sơ học nhanh &amp; Kịch bản mẫu
              </span>
            </div>
            <h2
              id="s2-study-modal-title"
              className="mt-1 text-base font-bold text-slate-100 sm:text-lg"
            >
              {feed.shortTitle}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng"
            className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-slate-700 bg-[#0b0f17] text-slate-400 hover:border-slate-500 hover:text-slate-100"
          >
            <X className="h-4 w-4" />
          </button>
        </header>

        {/* Tabs */}
        <div className="grid shrink-0 grid-cols-2 gap-1.5 border-b border-slate-800 bg-[#0f1623]/70 px-4 py-2 sm:px-5">
          <button
            type="button"
            onClick={() => setTab('feed')}
            className={`inline-flex items-center justify-center gap-1.5 rounded-xl px-3 py-2 text-xs font-semibold transition ${
              tab === 'feed'
                ? 'bg-[#7DD1FF]/20 text-[#7DD1FF] ring-1 ring-[#7DD1FF]/60'
                : 'text-slate-300 hover:bg-slate-800/70'
            }`}
          >
            <BookOpen className="h-3.5 w-3.5" aria-hidden="true" />
            Hồ sơ kiến thức ca bệnh (8 thẻ)
          </button>
          <button
            type="button"
            onClick={() => setTab('script')}
            className={`inline-flex items-center justify-center gap-1.5 rounded-xl px-3 py-2 text-xs font-semibold transition ${
              tab === 'script'
                ? 'bg-emerald-500/20 text-emerald-200 ring-1 ring-emerald-400/60'
                : 'text-slate-300 hover:bg-slate-800/70'
            }`}
          >
            <MessageSquare className="h-3.5 w-3.5" aria-hidden="true" />
            Kịch bản mẫu hội thoại ({feed.sampleScript.length} lượt)
          </button>
        </div>

        {/* Body */}
        <div className="min-h-0 flex-1 overflow-y-auto px-4 py-4 sm:px-5">
          {tab === 'feed' ? (
            <div className="space-y-4 text-xs leading-relaxed">
              {/* Đề bài gốc */}
              {osceCase.clinicalVignette ? (
                <section className="rounded-xl border border-amber-400/35 bg-amber-500/10 p-3.5">
                  <div className="mb-1 flex items-center gap-1.5 font-bold uppercase tracking-wide text-amber-200">
                    <FileText className="h-3.5 w-3.5" />
                    Nguyên văn đề bài tình huống
                  </div>
                  <p className="whitespace-pre-line text-slate-100">
                    {osceCase.clinicalVignette}
                  </p>
                </section>
              ) : null}

              {/* 1. Thẻ tóm tắt nhanh 15 giây */}
              <section className="rounded-xl border border-[#7DD1FF]/35 bg-[#0f1623] p-3.5">
                <h3 className="flex items-center gap-1.5 font-bold text-[#7DD1FF]">
                  <Sparkles className="h-3.5 w-3.5" />
                  1. Thẻ tóm tắt nhanh (đọc 15 giây)
                </h3>
                <div className="mt-2 grid gap-2 sm:grid-cols-2">
                  <div className="rounded-lg bg-[#0b0f17] p-2.5">
                    <span className="text-slate-400">Người nghe tin:</span>{' '}
                    <strong className="text-slate-100">{feed.listener}</strong>
                  </div>
                  <div className="rounded-lg bg-[#0b0f17] p-2.5">
                    <span className="text-slate-400">Xưng hô chuẩn:</span>{' '}
                    <strong className="text-slate-100">{feed.pronouns}</strong>
                  </div>
                  <div className="rounded-lg bg-[#0b0f17] p-2.5">
                    <span className="text-slate-400">Cảm xúc ban đầu:</span>{' '}
                    <span className="text-amber-200">{feed.initialEmotion}</span>
                  </div>
                  <div className="rounded-lg bg-[#0b0f17] p-2.5">
                    <span className="text-slate-400">Xử trí bắt buộc:</span>{' '}
                    <strong className="text-emerald-200">{feed.mandatoryAction}</strong>
                  </div>
                </div>
                <div className="mt-2 rounded-lg border border-emerald-500/30 bg-emerald-500/10 p-2.5 text-emerald-100">
                  <strong>Thông điệp sống còn:</strong> {feed.vitalMessage}
                </div>
                <div className="mt-2 grid gap-2 sm:grid-cols-2">
                  <div className="rounded-lg border border-slate-800 bg-[#0b0f17] p-2.5 text-[11px] text-slate-300">
                    <strong className="text-[#7DD1FF]">Chọn 1 ý sâu:</strong>{' '}
                    {feed.priorityTip1Deep}
                  </div>
                  <div className="rounded-lg border border-slate-800 bg-[#0b0f17] p-2.5 text-[11px] text-slate-300">
                    <strong className="text-[#7DD1FF]">Chọn 2 ý vừa phải:</strong>{' '}
                    {feed.priorityTip2Balanced}
                  </div>
                </div>
              </section>

              {/* 2. Bức tranh lâm sàng & diễn tiến */}
              <section className="rounded-xl border border-slate-800 bg-[#0f1623] p-3.5">
                <h3 className="flex items-center gap-1.5 font-bold text-slate-100">
                  <HeartPulse className="h-3.5 w-3.5 text-[#7DD1FF]" />
                  2. Liên kết triệu chứng → Chẩn đoán &amp; Diễn tiến nếu không xử trí đúng
                </h3>
                <div className="mt-2 overflow-x-auto">
                  <table className="w-full border-collapse text-left text-[11px]">
                    <thead>
                      <tr className="border-b border-slate-700 text-slate-400">
                        <th className="py-1.5 pr-3">Chi tiết trong đề</th>
                        <th className="py-1.5">Ý nghĩa lâm sàng</th>
                      </tr>
                    </thead>
                    <tbody>
                      {feed.clinicalLinks.map((row, idx) => (
                        <tr key={idx} className="border-b border-slate-800/80">
                          <td className="py-1.5 pr-3 font-medium text-slate-200">{row.detail}</td>
                          <td className="py-1.5 text-slate-300">{row.meaning}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                <div className="mt-2.5 rounded-lg border border-rose-400/25 bg-rose-500/10 p-2.5">
                  <div className="font-semibold text-rose-200">Nếu không xử trí đúng:</div>
                  <ul className="mt-1 list-disc space-y-0.5 pl-4 text-[11px] text-rose-100/90">
                    {feed.naturalProgression.map((item, idx) => (
                      <li key={idx}>{item}</li>
                    ))}
                  </ul>
                </div>
              </section>

              {/* 3. Q&A kiến thức nền */}
              <section className="rounded-xl border border-slate-800 bg-[#0f1623] p-3.5">
                <h3 className="font-bold text-slate-100">
                  3. Kiến thức nền hay bị hỏi vặn (kèm cách nói đời thường)
                </h3>
                <div className="mt-2 space-y-2">
                  {feed.quickQA.map((qa, idx) => (
                    <div key={idx} className="rounded-lg border border-slate-800 bg-[#0b0f17] p-2.5">
                      <div className="font-semibold text-[#7DD1FF]">{qa.question}</div>
                      <p className="mt-1 text-[11px] text-slate-300">
                        <strong>Cốt lõi:</strong> {qa.coreKnowledge}
                      </p>
                      <p className="mt-1 rounded bg-emerald-500/10 px-2 py-1 text-[11px] text-emerald-100">
                        <strong>Nói bình dân:</strong> &ldquo;{qa.plainLanguage}&rdquo;
                      </p>
                      <div className="mt-1 text-[10px] text-slate-500">Nguồn: {qa.source}</div>
                    </div>
                  ))}
                </div>
              </section>

              {/* 4. Bảng dịch thuật ngữ */}
              <section className="rounded-xl border border-slate-800 bg-[#0f1623] p-3.5">
                <h3 className="font-bold text-slate-100">
                  4. Dịch thuật ngữ chuyên ngành → Câu nói bình dân
                </h3>
                <div className="mt-2 overflow-x-auto">
                  <table className="w-full border-collapse text-left text-[11px]">
                    <thead>
                      <tr className="border-b border-slate-700 text-slate-400">
                        <th className="py-1.5 pr-3">Từ dễ lỡ nói</th>
                        <th className="py-1.5 pr-3">Nên nói thay bằng</th>
                        <th className="py-1.5">Lý do</th>
                      </tr>
                    </thead>
                    <tbody>
                      {feed.jargonTable.map((row, idx) => (
                        <tr key={idx} className="border-b border-slate-800/80">
                          <td className="py-1.5 pr-3 font-semibold text-amber-200">{row.avoidTerm}</td>
                          <td className="py-1.5 pr-3 text-emerald-200">{row.plainAlternative}</td>
                          <td className="py-1.5 text-slate-400">{row.whyChange}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </section>

              {/* 5. Nên nói / Không nên nói */}
              <section className="rounded-xl border border-slate-800 bg-[#0f1623] p-3.5">
                <h3 className="font-bold text-slate-100">
                  5. Đối chiếu: Nên nói vs Không nên nói
                </h3>
                <div className="mt-2 space-y-2">
                  {feed.doDontList.map((row, idx) => (
                    <div key={idx} className="grid gap-2 sm:grid-cols-2">
                      <div className="rounded-lg border border-emerald-500/30 bg-emerald-500/10 p-2.5 text-[11px] text-emerald-100">
                        <div className="mb-0.5 flex items-center gap-1 font-semibold text-emerald-300">
                          <CheckCircle2 className="h-3 w-3" /> Nên nói
                        </div>
                        &ldquo;{row.doSay}&rdquo;
                      </div>
                      <div className="rounded-lg border border-rose-500/30 bg-rose-500/10 p-2.5 text-[11px] text-rose-100">
                        <div className="mb-0.5 flex items-center gap-1 font-semibold text-rose-300">
                          <AlertTriangle className="h-3 w-3" /> Tránh nói (mất điểm / lỗi nặng)
                        </div>
                        &ldquo;{row.dontSay}&rdquo;
                      </div>
                    </div>
                  ))}
                </div>
              </section>

              {/* 6 & 7. Dấu hiệu nguy hiểm + Chăm sóc/Dinh dưỡng/Phòng ngừa */}
              <div className="grid gap-3 sm:grid-cols-2">
                <section className="rounded-xl border border-rose-500/30 bg-[#0f1623] p-3.5">
                  <h3 className="font-bold text-rose-200">
                    6. Dấu hiệu nguy hiểm cần dặn theo dõi
                  </h3>
                  <ul className="mt-2 list-disc space-y-1 pl-4 text-[11px] text-slate-200">
                    {feed.redFlags.map((flag, idx) => (
                      <li key={idx}>{flag}</li>
                    ))}
                  </ul>
                </section>
                <section className="rounded-xl border border-sky-500/30 bg-[#0f1623] p-3.5">
                  <h3 className="font-bold text-[#7DD1FF]">
                    7. Chăm sóc, Dinh dưỡng &amp; Phòng ngừa
                  </h3>
                  <ul className="mt-2 list-disc space-y-1 pl-4 text-[11px] text-slate-200">
                    {feed.careAndPrevention.map((item, idx) => (
                      <li key={idx}>{item}</li>
                    ))}
                  </ul>
                </section>
              </div>

              {/* 8. 3 Bẫy tâm lý kinh điển */}
              <section className="rounded-xl border border-amber-400/30 bg-[#0f1623] p-3.5">
                <h3 className="flex items-center gap-1.5 font-bold text-amber-200">
                  <ShieldAlert className="h-3.5 w-3.5" />
                  8. 3 bẫy tâm lý &amp; lỗi hay mất điểm nhất
                </h3>
                <div className="mt-2 space-y-1.5">
                  {feed.classicTraps.map((trap, idx) => (
                    <div key={idx} className="rounded-lg bg-[#0b0f17] p-2.5 text-[11px]">
                      <div className="font-semibold text-amber-100">
                        {idx + 1}. {trap.title}
                      </div>
                      <div className="mt-0.5 text-slate-300">
                        → Cách tránh: {trap.howToAvoid}
                      </div>
                    </div>
                  ))}
                </div>
              </section>

              {/* Nguồn & kiểm chứng */}
              <section className="rounded-xl border border-slate-800 bg-[#0b0f17] p-3 text-[11px] text-slate-400">
                <div className="font-semibold text-slate-300">Nguồn y văn tham khảo:</div>
                <ul className="mt-1 list-disc space-y-0.5 pl-4">
                  {feed.sources.map((s, idx) => (
                    <li key={idx}>{s}</li>
                  ))}
                </ul>
                {feed.verifyNotes.length > 0 ? (
                  <p className="mt-1.5 text-amber-300/90">
                    Lưu ý kiểm chứng: {feed.verifyNotes.join(' ')}
                  </p>
                ) : null}
              </section>
            </div>
          ) : (
            <div className="space-y-2.5">
              <p className="rounded-xl border border-slate-800 bg-[#0f1623] px-3 py-2 text-xs text-slate-300">
                Đọc lướt kịch bản mẫu bên dưới để nắm trình tự giao tiếp Trạm 2 (chào → xác nhận → đồng cảm → sẵn sàng nghe → báo chẩn đoán dễ hiểu → điều trị &amp; kiến thức → tóm tắt → trả lời câu xoáy &amp; câu phát sinh → Teach-back → kết thúc đúng thủ tục).
              </p>
              {feed.sampleScript.map((turn, idx) => {
                const isDoctor = turn.role === 'BS';
                return (
                  <div
                    key={idx}
                    className={`rounded-xl border p-3 text-xs leading-relaxed ${
                      isDoctor
                        ? 'border-[#7DD1FF]/30 bg-[#7DD1FF]/10 text-slate-100'
                        : 'border-slate-800 bg-[#0f1623] text-slate-200'
                    }`}
                  >
                    <div className="mb-1 flex flex-wrap items-center gap-2 text-[11px]">
                      <strong className={isDoctor ? 'text-[#7DD1FF]' : 'text-emerald-300'}>
                        {isDoctor ? 'Bác sĩ' : feed.listener}
                      </strong>
                      {turn.stepTag ? (
                        <span className="rounded-full border border-slate-700 bg-[#0b0f17] px-2 py-0.5 text-[10px] text-amber-200">
                          {turn.stepTag}
                        </span>
                      ) : null}
                    </div>
                    <p>{turn.text}</p>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Footer */}
        <footer className="flex items-center justify-between gap-2 border-t border-slate-800 bg-[#0f1623] px-4 py-3 sm:px-5">
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl border border-slate-700 bg-[#0b0f17] px-4 py-2 text-xs font-medium text-slate-300 hover:border-slate-500 hover:text-slate-100"
          >
            Đóng
          </button>
          <button
            type="button"
            onClick={() => {
              onClose();
              onStartStudy(osceCase);
            }}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#7DD1FF] px-5 py-2 text-xs font-bold text-slate-950 hover:bg-sky-300"
          >
            <Play className="h-3.5 w-3.5" />
            Vào học ca này ngay
          </button>
        </footer>
      </div>
    </div>
  );
}
