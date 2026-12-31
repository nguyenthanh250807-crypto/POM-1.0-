import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type KeyboardEvent,
} from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Clock,
  Download,
  EyeOff,
  Flag,
  NotebookPen,
  Printer,
  RotateCcw,
  Send,
  Star,
  User,
} from 'lucide-react';
import { PROFESSIONALISM_BY_ID } from '../data/professionalism19';
import type { Station3Case } from '../data/station3Cases';
import type { SessionMode } from '../types/osce';
import { formatClockSec } from '../utils/caseEngine';
import { formatScore10 } from '../utils/patientState';
import {
  createInitialStation3State,
  evaluateStation3State,
  EXAMINER_MOOD_META,
  exportStation3Markdown,
  processStation3Message,
  STATION3_QUESTION_LIST,
  STATION3_STEP_META,
  triggerStation3LowTimeWarning,
  triggerStation3Reminder,
  type Station3ScoreBreakdown,
  type Station3State,
} from '../utils/station3Engine';

export interface Station3WorkspaceProps {
  caseItem: Station3Case;
  mode: SessionMode;
  showTimer: boolean;
  hintsEnabled: boolean;
  deductTimeOnReply: boolean;
  onExit: () => void;
  onFinishToCircuit?: (score10: number) => void;
}

function downloadMarkdown(filename: string, content: string): void {
  const blob = new Blob([content], { type: 'text/markdown;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export function Station3Workspace({
  caseItem,
  mode,
  showTimer,
  hintsEnabled,
  deductTimeOnReply: _deductTimeOnReply,
  onExit,
  onFinishToCircuit,
}: Station3WorkspaceProps) {
  const [state, setState] = useState<Station3State>(() =>
    createInitialStation3State(caseItem),
  );
  const [draft, setDraft] = useState('');
  const [scratchpad, setScratchpad] = useState('');
  const [sideTab, setSideTab] = useState<'draft' | 'result'>('draft');
  const [showScenarioExpanded, setShowScenarioExpanded] = useState(true);
  const [breakdown, setBreakdown] = useState<Station3ScoreBreakdown | null>(null);
  const messagesEndRef = useRef<HTMLDivElement | null>(null);
  const stateRef = useRef(state);
  stateRef.current = state;

  useEffect(() => {
    setState(createInitialStation3State(caseItem));
    setDraft('');
    setScratchpad('');
    setSideTab('draft');
    setShowScenarioExpanded(true);
    setBreakdown(null);
  }, [caseItem]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
  }, [state.turns.length]);

  const isExamMode = mode === 'exam';
  const isFinished = state.phase === 'finished';

  const scenarioParagraph = useMemo(
    () => caseItem.sentences.map((s) => s.text).join(' '),
    [caseItem.sentences],
  );

  const finalize = (cur: Station3State) => {
    const doneState: Station3State = { ...cur, phase: 'finished' };
    const evalRes = evaluateStation3State(doneState);
    setState(doneState);
    setBreakdown(evalRes);
    setSideTab('result');
    if (onFinishToCircuit) {
      onFinishToCircuit(evalRes.finalScore10);
    }
  };

  // Đếm ngược 06:00 + giám khảo chờ ngẫu nhiên 60–90s (ẩn hoàn toàn trên UI) rồi nhắc tạo áp lực
  useEffect(() => {
    if (state.phase === 'finished') return;
    const id = window.setInterval(() => {
      setState((prev) => {
        if (prev.phase !== 'examining') return prev;
        const nextRemaining = prev.examRemainingSec <= 1 ? 0 : prev.examRemainingSec - 1;
        if (nextRemaining === 0) {
          const done: Station3State = { ...prev, examRemainingSec: 0, phase: 'finished' };
          setBreakdown(evaluateStation3State(done));
          setSideTab('result');
          return done;
        }
        const nextIdle = prev.idleSinceExaminerSec + 1;
        // Khi còn <= 90 giây (1p30s) -> nhắc đúng 1 lần dù đang ẩn đồng hồ!
        if (nextRemaining <= 90 && !prev.lowTimeWarned) {
          return triggerStation3LowTimeWarning({
            ...prev,
            examRemainingSec: nextRemaining,
            idleSinceExaminerSec: nextIdle,
          });
        }
        if (nextIdle >= prev.nextReminderDelaySec) {
          return triggerStation3Reminder({
            ...prev,
            examRemainingSec: nextRemaining,
            idleSinceExaminerSec: nextIdle,
          });
        }
        return {
          ...prev,
          examRemainingSec: nextRemaining,
          idleSinceExaminerSec: nextIdle,
        };
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [state.phase]);

  const moodMeta = EXAMINER_MOOD_META[state.patientMood.key];
  const activeHint =
    !isExamMode && hintsEnabled && state.activeStep && !isFinished
      ? STATION3_STEP_META[state.activeStep].shortHint
      : null;

  const autoProgressItems = useMemo(() => {
    return [
      {
        label: 'TCN vi phạm đã nêu',
        value:
          state.mentionedTcnIds.length > 0
            ? state.mentionedTcnIds.map((id) => `#${PROFESSIONALISM_BY_ID[id].order}`).join(', ')
            : 'Chưa nêu',
      },
      {
        label: '2 TCN nổi bật nhất',
        value:
          state.selectedTop2Ids.length > 0
            ? state.selectedTop2Ids.map((id) => PROFESSIONALISM_BY_ID[id].shortName).join(' · ')
            : 'Chưa chọn',
      },
      {
        label: 'Bằng chứng trích dẫn',
        value: `${state.evidenceMatchedTcnIds.length} mục đã có trích dẫn`,
      },
      {
        label: 'Ứng xử TRƯỚC / SAU',
        value: `${state.beforeCovered ? '✓ Trước' : '○ Trước'} · ${state.afterCovered ? '✓ Sau' : '○ Sau'}`,
      },
      {
        label: 'Giao tiếp tôn trọng',
        value: state.disrespectCount > 0 ? '⚠ Có lời chưa chuẩn' : state.respectCovered ? '✓ Đã nêu' : 'Đang theo dõi',
      },
    ];
  }, [state]);

  const handleSend = () => {
    if (isFinished) return;
    const text = draft.trim();
    if (!text) return;
    const next = processStation3Message(stateRef.current, text);
    // Giám khảo trả lời / nhắc nhở KHÔNG trừ thời gian thi (0s) để thí sinh dễ phân bổ nhịp làm bài.
    void _deductTimeOnReply;
    setState(next);
    setDraft('');
    setShowScenarioExpanded(false);
  };

  const handleKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) {
      e.preventDefault();
      handleSend();
    }
  };

  const handleReset = () => {
    setState(createInitialStation3State(caseItem));
    setDraft('');
    setBreakdown(null);
    setSideTab('draft');
    setShowScenarioExpanded(true);
  };

  const handleExportMd = () => {
    if (!breakdown) return;
    const md = exportStation3Markdown(state, breakdown);
    downloadMarkdown(`${caseItem.caseId}_${state.sessionId}.md`, md);
  };

  return (
    <section className="flex h-full min-h-0 flex-col gap-3 overflow-hidden p-3 sm:p-4 lg:flex-row">
      {/* Cột trái: Đoạn văn tình huống + List câu hỏi riêng + Hội thoại */}
      <div className="flex min-h-0 flex-1 flex-col overflow-hidden rounded-2xl border border-slate-800/90 bg-[#0b0f17] text-slate-100">
        <header className="shrink-0 border-b border-slate-800/90 bg-[#0f1623] px-3 py-2.5 sm:px-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="min-w-0 flex-1">
              <h2 className="truncate text-sm font-semibold text-slate-100 sm:text-[15px]">
                {caseItem.code} · {caseItem.title}
              </h2>
              <div className="mt-1 flex flex-wrap items-center gap-1.5">
                <span
                  className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-semibold ${moodMeta.badgeClass}`}
                >
                  <span>{moodMeta.emoji}</span>
                  <span>Giám khảo: {moodMeta.shortLabel}</span>
                  <span className="font-mono">{state.patientMood.comfortScore}%</span>
                </span>
              </div>
            </div>

            <div
              className={`inline-flex shrink-0 items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-semibold ${
                showTimer
                  ? state.examRemainingSec <= 30
                    ? 'border-rose-400/50 bg-rose-500/15 font-mono text-rose-200'
                    : 'border-[#7DD1FF]/35 bg-[#7DD1FF]/10 font-mono text-[#7DD1FF]'
                  : 'border-slate-700 bg-[#0b0f17] text-slate-300'
              }`}
            >
              {showTimer ? (
                <>
                  <Clock className="h-4 w-4" aria-hidden="true" />
                  {formatClockSec(state.examRemainingSec)}
                </>
              ) : (
                <>
                  <EyeOff className="h-4 w-4 text-slate-400" aria-hidden="true" />
                  {isFinished ? 'Đã chốt bài' : 'Ẩn giờ · Đang thi'}
                </>
              )}
            </div>
          </div>

          <div className="mt-2 flex flex-wrap items-center gap-1.5">
            {!isFinished ? (
              <button
                type="button"
                onClick={() => finalize(state)}
                className="inline-flex items-center gap-1.5 rounded-lg border border-amber-400/40 bg-amber-500/15 px-2.5 py-1.5 text-xs font-medium text-amber-200 hover:bg-amber-500/25"
              >
                <Flag className="h-3.5 w-3.5" aria-hidden="true" />
                Kết thúc &amp; chấm điểm
              </button>
            ) : null}
            <button
              type="button"
              onClick={handleReset}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-800/80 px-2.5 py-1.5 text-xs font-medium text-slate-200 hover:bg-slate-800"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              Đặt lại
            </button>
            <button
              type="button"
              onClick={onExit}
              className="ml-auto rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-1.5 text-xs text-slate-300 hover:text-white"
            >
              Quay lại
            </button>
          </div>
        </header>

        {/* Đề bài liền mạch 1 đoạn văn + phần danh sách câu hỏi riêng */}
        <div className="shrink-0 border-b border-slate-800/90 bg-[#0d1421] px-3 py-2 sm:px-4">
          <button
            type="button"
            onClick={() => setShowScenarioExpanded((v) => !v)}
            className="flex w-full items-center justify-between text-left text-xs font-semibold text-[#7DD1FF]"
          >
            <span>Tình huống &amp; câu hỏi</span>
            {showScenarioExpanded ? (
              <ChevronUp className="h-4 w-4" aria-hidden="true" />
            ) : (
              <ChevronDown className="h-4 w-4" aria-hidden="true" />
            )}
          </button>
          {showScenarioExpanded ? (
            <div className="mt-2 max-h-60 space-y-2.5 overflow-y-auto pr-1 text-xs">
              <div className="rounded-xl border border-slate-800 bg-[#0b0f17] p-3 leading-relaxed text-slate-200">
                {scenarioParagraph}
              </div>
              <div className="rounded-xl border border-slate-800/90 bg-[#0b0f17] p-3">
                <div className="mb-1.5 text-[11px] font-semibold text-amber-200">
                  Câu hỏi cần trình bày (không bắt buộc theo thứ tự):
                </div>
                <ol className="list-decimal space-y-1 pl-4 text-slate-200">
                  {STATION3_QUESTION_LIST.map((q) => (
                    <li key={q.key}>{q.text}</li>
                  ))}
                </ol>
              </div>
            </div>
          ) : null}
        </div>

        {/* Luồng hội thoại Giám khảo ↔ Thí sinh */}
        <div className="min-h-0 flex-1 space-y-3 overflow-y-auto px-3 py-3 sm:px-4">
          {state.turns.length === 0 ? (
            <p className="rounded-xl border border-dashed border-slate-800 bg-[#0f1623]/40 px-3.5 py-3 text-center text-xs text-slate-400">
              Đọc kỹ tình huống và câu hỏi phía trên rồi bắt đầu trình bày bất kỳ ý nào trước (nếu lỡ nói nhầm bạn vẫn có thể nói lại).
            </p>
          ) : null}

          {state.turns.map((turn) => {
            const isStudent = turn.role === 'student';
            return (
              <div
                key={turn.id}
                className={`flex ${isStudent ? 'justify-end' : 'justify-start'}`}
              >
                <article
                  className={`max-w-[90%] rounded-2xl border px-3.5 py-2.5 text-xs leading-relaxed sm:max-w-[82%] ${
                    isStudent
                      ? 'border-[#7DD1FF]/35 bg-[#7DD1FF]/15 text-slate-100'
                      : turn.isReminder
                        ? 'border-amber-400/40 bg-amber-500/10 text-amber-50'
                        : 'border-slate-800 bg-[#0f1623] text-slate-200'
                  }`}
                >
                  <div className="mb-1 flex flex-wrap items-center gap-2 text-[10px] font-semibold opacity-80">
                    <span className="inline-flex items-center gap-1">
                      <User className="h-3 w-3" aria-hidden="true" />
                      {isStudent ? 'Thí sinh' : 'Giám khảo'}
                    </span>
                    {showTimer || isFinished ? (
                      <span className="font-mono">{formatClockSec(turn.elapsedSec)}</span>
                    ) : null}
                  </div>
                  <p className="whitespace-pre-wrap break-words">{turn.text}</p>
                  {isStudent && isFinished && turn.qualityLabel ? (
                    <div className="mt-2 flex flex-wrap gap-1.5">
                      <span
                        className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-semibold ${
                          turn.quality === 'good'
                            ? 'border-emerald-400/45 bg-emerald-500/15 text-emerald-200'
                            : turn.quality === 'bad'
                              ? 'border-rose-400/45 bg-rose-500/20 text-rose-200'
                              : turn.quality === 'off_topic'
                                ? 'border-amber-400/45 bg-amber-500/15 text-amber-200'
                                : 'border-sky-400/45 bg-sky-500/15 text-sky-200'
                        }`}
                      >
                        {turn.quality === 'bad' ? (
                          <AlertTriangle className="h-3 w-3" aria-hidden="true" />
                        ) : null}
                        {turn.qualityLabel}
                      </span>
                      {turn.flags?.map((f) => (
                        <span
                          key={f}
                          className="rounded-full border border-rose-400/40 bg-rose-500/15 px-2 py-0.5 text-[10px] text-rose-200"
                        >
                          {f}
                        </span>
                      ))}
                    </div>
                  ) : null}
                </article>
              </div>
            );
          })}
          <div ref={messagesEndRef} />
        </div>

        {/* Ô nhập gõ tự do */}
        <footer className="shrink-0 border-t border-slate-800/90 bg-[#0f1623] p-3">
          {!isFinished ? (
            <div className="flex items-end gap-2">
              <textarea
                rows={2}
                value={draft}
                onChange={(e) => setDraft(e.target.value)}
                onKeyDown={handleKeyDown}
                placeholder="Trình bày tự do theo ý bạn (không cần đúng thứ tự; nói nhầm có thể nói lại). Enter để gửi..."
                className="min-h-[44px] flex-1 resize-none rounded-xl border border-slate-700 bg-[#0b0f17] px-3 py-2 text-xs text-slate-100 placeholder:text-slate-500 focus:border-[#7DD1FF] focus:outline-none sm:text-sm"
              />
              <button
                type="button"
                onClick={handleSend}
                disabled={!draft.trim()}
                className="inline-flex h-[44px] shrink-0 items-center gap-1.5 rounded-xl bg-[#7DD1FF] px-4 text-xs font-bold text-slate-950 transition hover:bg-sky-300 disabled:opacity-40"
              >
                <Send className="h-4 w-4" aria-hidden="true" />
                Gửi
              </button>
            </div>
          ) : (
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
              <span className="text-slate-300">
                Điểm tối đa 10:{' '}
                <strong className="font-mono text-[#7DD1FF]">
                  {breakdown ? `${formatScore10(breakdown.finalScore10)}/10đ` : '—'}
                </strong>
              </span>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-900 px-3 py-1.5 font-medium text-slate-200 hover:border-[#7DD1FF]/50"
                >
                  <Printer className="h-3.5 w-3.5" aria-hidden="true" />
                  In / Lưu PDF
                </button>
                <button
                  type="button"
                  onClick={handleExportMd}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-900 px-3 py-1.5 font-medium text-slate-200 hover:border-[#7DD1FF]/50"
                >
                  <Download className="h-3.5 w-3.5" aria-hidden="true" />
                  Tải Markdown
                </button>
              </div>
            </div>
          )}
        </footer>
      </div>

      {/* Cột phải: Bản nháp tự điền & Kết quả /10 */}
      <aside className="flex max-h-[38vh] w-full shrink-0 flex-col overflow-hidden rounded-2xl border border-slate-800 bg-[#0f1623] lg:max-h-none lg:w-96">
        <div className="grid shrink-0 grid-cols-2 gap-1 border-b border-slate-800 bg-[#0b0f17] p-1.5">
          <button
            type="button"
            onClick={() => setSideTab('draft')}
            className={`inline-flex items-center justify-center gap-1.5 rounded-lg py-1.5 text-xs font-semibold ${
              sideTab === 'draft'
                ? 'bg-amber-500/20 text-amber-200 ring-1 ring-amber-400/50'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <NotebookPen className="h-3.5 w-3.5" aria-hidden="true" />
            Bản nháp
          </button>
          <button
            type="button"
            onClick={() => setSideTab('result')}
            className={`inline-flex items-center justify-center gap-1.5 rounded-lg py-1.5 text-xs font-semibold ${
              sideTab === 'result'
                ? 'bg-[#7DD1FF]/20 text-[#7DD1FF] ring-1 ring-[#7DD1FF]/50'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
            {isFinished ? 'Kết quả /10' : 'Gợi ý'}
          </button>
        </div>

        <div className="min-h-0 flex-1 overflow-y-auto p-3 text-xs">
          {sideTab === 'draft' ? (
            <div className="space-y-3">
              <div className="rounded-xl border border-slate-800 bg-[#0b0f17] p-2.5">
                <div className="mb-1.5 text-[10px] font-bold uppercase tracking-wide text-amber-300">
                  Tự động ghi nhận
                </div>
                <ul className="space-y-1.5 text-[11px]">
                  {autoProgressItems.map((it) => (
                    <li key={it.label} className="flex justify-between gap-2">
                      <span className="text-slate-400">{it.label}:</span>
                      <span className="text-right font-medium text-slate-100">{it.value}</span>
                    </li>
                  ))}
                </ul>
              </div>
              <div>
                <label className="mb-1 block text-[11px] font-semibold text-slate-300">
                  Tờ nháp cá nhân
                </label>
                <textarea
                  rows={8}
                  value={scratchpad}
                  onChange={(e) => setScratchpad(e.target.value)}
                  placeholder="Ghi nhanh các ý cần nói, trích dẫn, Trước/Sau..."
                  className="w-full resize-y rounded-xl border border-slate-700 bg-[#0b0f17] p-2.5 text-xs text-slate-100 placeholder:text-slate-500 focus:border-amber-400 focus:outline-none"
                />
              </div>
            </div>
          ) : !isFinished || !breakdown ? (
            <div className="space-y-3">
              {activeHint ? (
                <div className="rounded-xl border border-[#7DD1FF]/40 bg-[#7DD1FF]/10 p-3.5 text-center">
                  <div className="text-[11px] text-slate-300">Bước gợi ý</div>
                  <div className="mt-1 text-lg font-bold text-[#7DD1FF]">{activeHint}</div>
                </div>
              ) : (
                <div className="rounded-xl border border-slate-800 bg-[#0b0f17] p-3 text-slate-400">
                  {isExamMode
                    ? 'Chế độ thi — khóa gợi ý.'
                    : 'Gợi ý đang tắt. Điểm /10 hiện sau khi kết thúc.'}
                </div>
              )}
            </div>
          ) : (
            <div className="space-y-3">
              <div className="rounded-xl border border-[#7DD1FF]/40 bg-[#7DD1FF]/10 p-3 text-center">
                <div className="text-[11px] text-slate-300">Điểm Trạm 3 (/10)</div>
                <div className="mt-1 font-mono text-2xl font-bold text-[#7DD1FF]">
                  {formatScore10(breakdown.finalScore10)} / 10
                </div>
                <div className="mt-0.5 text-[11px] text-slate-300">{breakdown.verdict}</div>
                <div className="mt-1 text-[10px] text-slate-400">
                  Giám khảo: {moodMeta.emoji} {moodMeta.shortLabel} ({breakdown.moodDelta10 > 0 ? '+' : ''}
                  {breakdown.moodDelta10}đ)
                </div>
              </div>

              <div className="space-y-1.5 rounded-xl border border-slate-800 bg-[#0b0f17] p-2.5 text-[11px]">
                <div className="flex justify-between"><span>1. Liệt kê TCN vi phạm</span><strong className="font-mono">{breakdown.violationsScore}/2.5</strong></div>
                <div className="flex justify-between"><span>2. 2 TCN nổi bật nhất</span><strong className="font-mono">{breakdown.top2Score}/1.5</strong></div>
                <div className="flex justify-between"><span>3. Trích dẫn bằng chứng</span><strong className="font-mono">{breakdown.evidenceScore}/2.0</strong></div>
                <div className="flex justify-between"><span>4. Trước khi xảy ra</span><strong className="font-mono">{breakdown.beforeScore}/1.5</strong></div>
                <div className="flex justify-between"><span>5. Sau khi xảy ra</span><strong className="font-mono">{breakdown.afterScore}/1.5</strong></div>
                <div className="flex justify-between"><span>6. Giao tiếp tôn trọng</span><strong className="font-mono">{breakdown.respectScore}/1.0</strong></div>
              </div>

              {breakdown.gaps.length > 0 ? (
                <div className="rounded-xl border border-rose-500/30 bg-rose-950/20 p-2.5 text-[11px] text-rose-100">
                  <div className="mb-1 font-bold text-rose-200">Còn thiếu / Cần sửa</div>
                  <ul className="space-y-1">
                    {breakdown.gaps.map((g, i) => (
                      <li key={i}>• {g}</li>
                    ))}
                  </ul>
                </div>
              ) : null}

              <div className="rounded-xl border border-slate-800 bg-[#0b0f17] p-2.5 text-[11px]">
                <div className="mb-1.5 font-bold text-slate-100">Đáp án tham khảo ({caseItem.code})</div>
                <div className="flex flex-wrap gap-1">
                  {caseItem.expectedViolations.map((id) => {
                    const isTop = caseItem.top2Prominent.includes(id);
                    return (
                      <span
                        key={id}
                        className={`inline-flex items-center gap-0.5 rounded-full border px-2 py-0.5 text-[10px] ${
                          isTop
                            ? 'border-amber-400/45 bg-amber-500/15 font-semibold text-amber-200'
                            : 'border-slate-700 bg-[#0f1623] text-slate-300'
                        }`}
                      >
                        {isTop ? <Star className="h-2.5 w-2.5 fill-amber-300 text-amber-300" aria-hidden="true" /> : null}
                        #{PROFESSIONALISM_BY_ID[id].order} {PROFESSIONALISM_BY_ID[id].shortName}
                      </span>
                    );
                  })}
                </div>
              </div>
            </div>
          )}
        </div>
      </aside>
    </section>
  );
}
