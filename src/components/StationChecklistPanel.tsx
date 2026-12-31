import { useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Eye,
  EyeOff,
  HelpCircle,
  Info,
  NotebookPen,
  SlidersHorizontal,
} from 'lucide-react';
import type {
  ItemOutcome,
  OsceCase,
  PatientFact,
  PatientMoodSnapshot,
  RubricConfig,
  SessionMode,
} from '../types/osce';
import {
  getNextExpectedFact,
  getRubricSummary,
  getShortNextStepHint,
  type RubricState,
} from '../utils/rubricScorer';
import { extractAutoScratchpadItems } from '../utils/patientIdentity';
import {
  formatScore10,
  PATIENT_MOOD_META,
  scaleScoreTo10,
} from '../utils/patientState';
import { getStation2ThreeLevelLabel } from '../utils/station2Engine';
import { ScratchpadPanel } from './ScratchpadPanel';

export interface StationChecklistPanelProps {
  osceCase: OsceCase;
  rubricState: RubricState;
  rubricConfig: RubricConfig;
  /** True sau khi hết 6 phút hoặc nộp bài — mới hiện Tiến độ / Điểm / Đúng thứ tự / chi tiết */
  isSubmitted?: boolean;
  sessionMode?: SessionMode;
  scratchpadText?: string;
  onScratchpadChange?: (next: string) => void;
  patientMood?: PatientMoodSnapshot;
  className?: string;
}

const LATE_POLICY_LABELS: Record<RubricConfig['latePolicy'], string> = {
  deduct: 'Trừ điểm',
  ignore: 'Bỏ qua (0đ)',
  full: 'Đủ điểm',
};

const OUTCOME_DISPLAY: Record<
  ItemOutcome,
  { label: string; badgeClass: string }
> = {
  pending: {
    label: 'Chưa hỏi',
    badgeClass: 'border-slate-600/60 bg-slate-800/80 text-slate-300',
  },
  on_time: {
    label: 'Đúng thứ tự',
    badgeClass: 'border-emerald-400/40 bg-emerald-500/15 text-emerald-200',
  },
  skipped: {
    label: 'Bỏ sót / nhảy qua',
    badgeClass: 'border-amber-400/40 bg-amber-500/15 text-amber-200',
  },
  late_recovered: {
    label: 'Hỏi bù muộn',
    badgeClass: 'border-sky-400/40 bg-sky-500/15 text-sky-200',
  },
  out_of_order: {
    label: 'Sai thứ tự',
    badgeClass: 'border-orange-400/40 bg-orange-500/15 text-orange-200',
  },
  duplicate: {
    label: 'Hỏi lặp',
    badgeClass: 'border-slate-500/50 bg-slate-700/40 text-slate-300',
  },
};

export function StationChecklistPanel({
  osceCase,
  rubricState,
  rubricConfig,
  isSubmitted = false,
  sessionMode = 'study',
  scratchpadText = '',
  onScratchpadChange,
  patientMood,
  className = '',
}: StationChecklistPanelProps) {
  const [sideTab, setSideTab] = useState<'scratchpad' | 'rubric'>(
    isSubmitted ? 'rubric' : 'scratchpad',
  );
  const [showSubmittedDetails, setShowSubmittedDetails] = useState(
    rubricConfig.hintsEnabled,
  );

  useEffect(() => {
    if (isSubmitted) {
      setSideTab('rubric');
      setShowSubmittedDetails(true);
    }
  }, [isSubmitted]);

  const isExamMode = sessionMode === 'exam';
  const summary = useMemo(() => getRubricSummary(rubricState), [rubricState]);
  const moodMeta = patientMood ? PATIENT_MOOD_META[patientMood.key] : null;
  const scaled = useMemo(
    () =>
      scaleScoreTo10(
        summary.totalScore,
        summary.maxScore,
        patientMood?.scoreDelta10 ?? 0,
      ),
    [summary.totalScore, summary.maxScore, patientMood?.scoreDelta10],
  );

  const autoScratchpadItems = useMemo(
    () => extractAutoScratchpadItems(osceCase, rubricState),
    [osceCase, rubricState],
  );

  const nextExpectedFact = useMemo(
    () => getNextExpectedFact(rubricState, osceCase.facts),
    [rubricState, osceCase.facts],
  );

  const factsById = useMemo(() => {
    const map = new Map<string, PatientFact>();
    for (const fact of osceCase.facts) {
      map.set(fact.id, fact);
    }
    return map;
  }, [osceCase.facts]);

  const totalItems = rubricState.orderedFactIds.length;
  const askedCount =
    summary.onTimeIds.length +
    summary.lateRecoveredIds.length +
    summary.outOfOrderIds.length;
  const progressPercent =
    totalItems > 0 ? Math.min(100, Math.round((askedCount / totalItems) * 100)) : 0;

  return (
    <div
      className={`flex h-full min-h-0 flex-col overflow-hidden bg-[#0f1623] text-slate-100 ${className}`}
    >
      {/* Tab chuyển giữa Bản nháp cá nhân & Gợi ý / Kết quả (KHÔNG đặt slider quy tắc trong lúc thi) */}
      <div className="grid shrink-0 grid-cols-2 gap-1 border-b border-slate-800/90 bg-[#0b0f17] p-1.5">
        <button
          type="button"
          onClick={() => setSideTab('scratchpad')}
          className={`inline-flex items-center justify-center gap-1.5 rounded-lg px-2 py-1.5 text-xs font-semibold transition ${
            sideTab === 'scratchpad'
              ? 'bg-amber-500/20 text-amber-200 ring-1 ring-amber-400/50'
              : 'text-slate-400 hover:bg-slate-800/70 hover:text-slate-200'
          }`}
        >
          <NotebookPen className="h-3.5 w-3.5" aria-hidden="true" />
          Bản nháp
        </button>
        <button
          type="button"
          onClick={() => setSideTab('rubric')}
          className={`inline-flex items-center justify-center gap-1.5 rounded-lg px-2 py-1.5 text-xs font-semibold transition ${
            sideTab === 'rubric'
              ? 'bg-[#7DD1FF]/20 text-[#7DD1FF] ring-1 ring-[#7DD1FF]/50'
              : 'text-slate-400 hover:bg-slate-800/70 hover:text-slate-200'
          }`}
        >
          <SlidersHorizontal className="h-3.5 w-3.5" aria-hidden="true" />
          {isSubmitted ? 'Kết quả' : 'Gợi ý'}
        </button>
      </div>

      {sideTab === 'scratchpad' ? (
        <ScratchpadPanel
          value={scratchpadText}
          onChange={(next) => onScratchpadChange?.(next)}
          autoItems={autoScratchpadItems}
          sessionLabel={isExamMode ? 'Thi ẩn danh' : `Trạm ${osceCase.station}`}
          className="min-h-0 flex-1"
        />
      ) : (
        <div className="flex min-h-0 flex-1 flex-col overflow-y-auto">
          <div className="shrink-0 space-y-2.5 border-b border-slate-800/90 p-3">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-slate-300">
                <SlidersHorizontal
                  className="h-3.5 w-3.5 text-[#7DD1FF]"
                  aria-hidden="true"
                />
                {isSubmitted ? 'Kết quả bảng kiểm' : 'Trạng thái & Gợi ý'}
              </div>
              {isSubmitted ? (
                <button
                  type="button"
                  onClick={() => setShowSubmittedDetails((v) => !v)}
                  className="inline-flex items-center gap-1 rounded-full border border-slate-700 bg-[#0b0f17] px-2.5 py-1 text-[11px] font-medium text-slate-200 hover:border-[#7DD1FF]/50"
                >
                  {showSubmittedDetails ? (
                    <>
                      <Eye className="h-3 w-3 text-[#7DD1FF]" aria-hidden="true" />
                      Chi tiết: HIỆN
                    </>
                  ) : (
                    <>
                      <EyeOff className="h-3 w-3" aria-hidden="true" />
                      Chi tiết: ẨN
                    </>
                  )}
                </button>
              ) : null}
            </div>

            {isSubmitted ? (
              <>
                <div className="grid grid-cols-3 gap-1.5">
                  <div className="rounded-xl border border-slate-800 bg-[#0b0f17] px-2.5 py-2">
                    <div className="text-[10px] text-slate-400">Tiến độ</div>
                    <div className="mt-0.5 font-mono text-sm font-bold tabular-nums text-slate-100">
                      {askedCount}/{totalItems}
                    </div>
                  </div>
                  <div className="rounded-xl border border-slate-800 bg-[#0b0f17] px-2.5 py-2">
                    <div className="text-[10px] text-slate-400">Điểm (/10)</div>
                    <div className="mt-0.5 font-mono text-sm font-bold tabular-nums text-[#7DD1FF]">
                      {formatScore10(scaled.finalScore10)}/10
                    </div>
                  </div>
                  <div className="rounded-xl border border-slate-800 bg-[#0b0f17] px-2.5 py-2">
                    <div className="text-[10px] text-slate-400">Đúng thứ tự</div>
                    <div className="mt-0.5 font-mono text-sm font-bold tabular-nums text-emerald-300">
                      {summary.sequenceAccuracy !== null
                        ? `${summary.sequenceAccuracy}%`
                        : '—'}
                    </div>
                  </div>
                </div>

                <div>
                  <div className="mb-1 flex items-center justify-between text-[11px] text-slate-400">
                    <span>Hoàn thành câu hỏi</span>
                    <span className="font-mono tabular-nums">{progressPercent}%</span>
                  </div>
                  <div className="h-2 w-full overflow-hidden rounded-full bg-slate-800">
                    <div
                      className="h-full rounded-full bg-[#7DD1FF] transition-all duration-300"
                      style={{ width: `${progressPercent}%` }}
                    />
                  </div>
                </div>

                {moodMeta && patientMood ? (
                  <div className={`rounded-xl border px-2.5 py-2 text-[11px] ${moodMeta.badgeClass}`}>
                    <div className="flex items-center justify-between gap-2 font-semibold">
                      <span>{moodMeta.emoji} {moodMeta.label}</span>
                      <span className="font-mono">
                        {patientMood.scoreDelta10 !== 0
                          ? `${patientMood.scoreDelta10 > 0 ? '+' : ''}${patientMood.scoreDelta10}đ`
                          : '0đ'}
                      </span>
                    </div>
                    <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-black/30">
                      <div
                        className={`h-full rounded-full transition-all duration-300 ${moodMeta.barClass}`}
                        style={{ width: `${patientMood.comfortScore}%` }}
                      />
                    </div>
                  </div>
                ) : null}

                {summary.penaltyTotal > 0 ? (
                  <div className="rounded-xl border border-rose-400/40 bg-rose-500/10 px-2.5 py-2 text-[11px] text-rose-100">
                    <div className="flex items-center justify-between font-semibold text-rose-200">
                      <span>Vi phạm quy tắc ({summary.penaltyEvents.length})</span>
                      <span className="font-mono tabular-nums">
                        -{summary.penaltyTotal}đ
                      </span>
                    </div>
                    <ul className="mt-1 space-y-0.5 text-[10px] text-rose-200/90">
                      {summary.penaltyEvents.map((p) => (
                        <li key={p.ruleId}>
                          • {p.label} (-{p.penalty}đ)
                        </li>
                      ))}
                    </ul>
                  </div>
                ) : null}
              </>
            ) : (
              <div className="rounded-xl border border-slate-800 bg-[#0b0f17] p-3 text-xs text-slate-300">
                <div className="font-semibold text-slate-100">Đang trong giờ thi (06:00)</div>
                <p className="mt-1 text-[11px] leading-relaxed text-slate-400">
                  Mọi cài đặt quy tắc chấm được chỉnh <strong>ngoài màn hình trước khi thi</strong>. Điểm số, đúng thứ tự và lượt hỏi lặp chỉ hiện sau khi hết 6 phút hoặc bấm <strong>Kết thúc &amp; chấm điểm</strong>.
                </p>
                <div className="mt-2.5 space-y-1 border-t border-slate-800/90 pt-2 text-[11px] text-slate-300">
                  <div className="flex justify-between">
                    <span className="text-slate-400">Hỏi muộn:</span>
                    <strong className="text-slate-100">
                      {LATE_POLICY_LABELS[rubricConfig.latePolicy]}
                      {rubricConfig.latePolicy === 'deduct'
                        ? ` (-${Math.round(rubricConfig.defaultLatePenaltyRatio * 100)}%)`
                        : ''}
                    </strong>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-400">Đa ý / 1 tin:</span>
                    <strong className="text-slate-100">
                      {rubricConfig.allowMultiIntentPerMessage ? 'BẬT' : 'TẮT'}
                    </strong>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-400">Ngưỡng khớp:</span>
                    <strong className="font-mono text-slate-100">
                      {rubricConfig.matchThreshold.toFixed(2)}
                    </strong>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-400">Đồng hồ:</span>
                    <strong className="text-slate-100">
                      {rubricConfig.showTimer ? 'HIỆN' : 'ẨN'}
                    </strong>
                  </div>
                </div>
              </div>
            )}
          </div>

          <div className="min-h-0 flex-1 p-3">
            {!isSubmitted ? (
              isExamMode ? (
                <div className="rounded-xl border border-violet-400/35 bg-violet-500/10 p-3.5 text-xs leading-relaxed text-violet-100">
                  <div className="flex items-center gap-2 font-semibold">
                    <EyeOff className="h-4 w-4 text-violet-300" aria-hidden="true" />
                    Chế độ thi ẩn danh — khóa gợi ý
                  </div>
                  <p className="mt-1.5 text-[11px] text-violet-200/90">
                    Chuyển sang tab <strong>Bản nháp</strong> để ghi nhanh thông tin vừa khai thác được.
                  </p>
                </div>
              ) : rubricConfig.hintsEnabled ? (
                nextExpectedFact ? (
                  <div className="rounded-xl border border-[#7DD1FF]/40 bg-[#7DD1FF]/10 p-3.5 text-center">
                    <div className="text-[11px] text-slate-300">
                      Bước tiếp theo đúng thứ tự
                    </div>
                    <div className="mt-1.5 text-lg font-bold tracking-tight text-[#7DD1FF]">
                      {getShortNextStepHint(nextExpectedFact)}
                    </div>
                    <p className="mt-1.5 text-[10px] text-slate-400">
                      Chỉ gợi ý ngắn 2–3 từ (đã bật từ cài đặt trước khi vào ca).
                    </p>
                  </div>
                ) : (
                  <div className="rounded-xl border border-emerald-500/35 bg-emerald-500/10 p-3 text-center text-xs text-emerald-200">
                    Đã đi qua các bước chính. Bạn có thể bấm{' '}
                    <strong>Kết thúc &amp; chấm điểm</strong> để xem báo cáo!
                  </div>
                )
              ) : (
                <div className="rounded-xl border border-slate-800 bg-[#0b0f17] p-3.5 text-xs leading-relaxed text-slate-300">
                  <div className="flex items-center gap-2 font-semibold text-slate-100">
                    <EyeOff className="h-4 w-4 text-[#7DD1FF]" aria-hidden="true" />
                    Gợi ý đang TẮT
                  </div>
                  <p className="mt-1.5 text-[11px] text-slate-400">
                    Nếu muốn bật gợi ý 2–3 từ bước tiếp theo khi học, quay lại màn hình cài đặt ngoài <strong>Thư viện ca</strong> trước khi vào trạm.
                  </p>
                </div>
              )
            ) : !showSubmittedDetails ? (
              <div className="rounded-xl border border-slate-800 bg-[#0b0f17] p-3.5 text-xs text-slate-300">
                Bấm <strong>Chi tiết: ẨN</strong> ở trên để xem lại từng mục bảng kiểm.
                {summary.duplicateCount > 0 ? (
                  <p className="mt-2">
                    Lượt hỏi lặp đã ghi nhận:{' '}
                    <strong className="font-mono">{summary.duplicateCount}</strong>
                  </p>
                ) : null}
              </div>
            ) : totalItems === 0 ? (
              <div className="flex items-start gap-2 rounded-xl border border-slate-800 bg-[#0b0f17] p-3 text-xs text-slate-300">
                <Info
                  className="mt-0.5 h-4 w-4 shrink-0 text-[#7DD1FF]"
                  aria-hidden="true"
                />
                <span>
                  [Không có thông tin trong tài liệu / Chưa đủ dữ liệu xác thực] —
                  Ca bệnh hiện chưa có mục bảng kiểm nào.
                </span>
              </div>
            ) : (
              <div className="space-y-2">
                <div className="flex items-center justify-between text-[11px] text-slate-400">
                  <span className="font-medium uppercase tracking-wide">
                    Danh sách bước ({totalItems})
                  </span>
                  <span className="tabular-nums">
                    Đúng hạn: {summary.onTimeIds.length} · Bỏ sót:{' '}
                    {summary.skippedIds.length}
                  </span>
                </div>

                {rubricState.orderedFactIds.map((factId) => {
                  const item = rubricState.items[factId];
                  if (!item) {
                    return null;
                  }
                  const fact = factsById.get(factId);
                  const statusMeta = OUTCOME_DISPLAY[item.outcome];

                  return (
                    <article
                      key={factId}
                      className="rounded-xl border border-slate-800 bg-[#0b0f17] p-2.5 text-xs"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-1.5">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="inline-flex h-5 min-w-5 items-center justify-center rounded bg-slate-800 px-1 font-mono text-[10px] font-semibold text-slate-200 tabular-nums">
                            {item.order}
                          </span>
                          <span className="font-semibold text-slate-100">
                            {item.stage}
                          </span>
                          {item.orderGroup ? (
                            <span className="rounded border border-sky-400/35 bg-sky-500/10 px-1.5 py-0.5 text-[10px] font-medium text-sky-200">
                              Đảo tự do
                            </span>
                          ) : null}
                          {item.direction === 'patient_asks' ? (
                            <span className="rounded border border-violet-400/40 bg-violet-500/15 px-1.5 py-0.5 text-[10px] font-medium text-violet-200">
                              BN hỏi lại
                            </span>
                          ) : null}
                          <span
                            className={`rounded border px-1.5 py-0.5 text-[10px] font-medium ${
                              item.required
                                ? 'border-[#7DD1FF]/35 bg-[#7DD1FF]/10 text-[#7DD1FF]'
                                : 'border-slate-700 bg-slate-800/70 text-slate-400'
                            }`}
                          >
                            {item.required ? 'Bắt buộc' : 'Tùy chọn'}
                          </span>
                          {osceCase.station === 2 ? (() => {
                            const lvl = getStation2ThreeLevelLabel(
                              item.outcome,
                              item.awardedPoints,
                              item.maxPoints,
                            );
                            const cls =
                              lvl === 'Làm đạt'
                                ? 'border-emerald-400/40 bg-emerald-500/15 text-emerald-200'
                                : lvl === 'Làm không đạt'
                                  ? 'border-amber-400/40 bg-amber-500/15 text-amber-200'
                                  : 'border-slate-600/60 bg-slate-800/80 text-slate-300';
                            return (
                              <span className={`rounded border px-1.5 py-0.5 text-[10px] font-semibold ${cls}`}>
                                {lvl}
                              </span>
                            );
                          })() : null}
                        </div>

                        <span
                          className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-medium ${statusMeta.badgeClass}`}
                        >
                          {item.outcome === 'on_time' ? (
                            <CheckCircle2
                              className="h-3 w-3"
                              aria-hidden="true"
                            />
                          ) : item.outcome === 'pending' ? (
                            <HelpCircle className="h-3 w-3" aria-hidden="true" />
                          ) : (
                            <AlertCircle
                              className="h-3 w-3"
                              aria-hidden="true"
                            />
                          )}
                          {statusMeta.label}
                        </span>
                      </div>

                      {item.direction === 'patient_asks' &&
                      fact?.patientPrompt ? (
                        <p className="mt-1.5 rounded-lg border border-violet-400/30 bg-violet-500/10 px-2 py-1.5 text-[11px] leading-snug text-violet-100">
                          <span className="font-semibold text-violet-200">
                            BN hỏi:{' '}
                          </span>
                          {fact.patientPrompt}
                        </p>
                      ) : null}

                      {fact?.promptHint ? (
                        <p className="mt-1.5 rounded-lg border border-slate-800/90 bg-[#0f1623] px-2 py-1.5 text-[11px] leading-snug text-slate-200">
                          {fact.promptHint}
                        </p>
                      ) : null}

                      <div className="mt-1.5 flex flex-wrap items-center justify-between gap-1 text-[11px] text-slate-400">
                        <span className="font-mono text-[10px] text-slate-500">
                          {item.factId}
                        </span>
                        <span className="font-mono tabular-nums text-slate-200">
                          {item.awardedPoints}/{item.maxPoints} điểm
                          {item.askCount > 1
                            ? ` · hỏi ${item.askCount} lần`
                            : ''}
                        </span>
                      </div>

                      {fact?.dependsOn && fact.dependsOn.length > 0 ? (
                        <p className="mt-1 text-[10px] text-slate-400">
                          Tiên quyết:{' '}
                          <code className="text-slate-300">
                            {fact.dependsOn.join(', ')}
                          </code>
                        </p>
                      ) : null}

                      {item.reason ? (
                        <p className="mt-1 text-[11px] text-slate-300">
                          {item.reason}
                        </p>
                      ) : null}
                    </article>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
