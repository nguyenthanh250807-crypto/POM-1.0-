import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type KeyboardEvent,
} from 'react';
import {
  AlertTriangle,
  Check,
  ChevronDown,
  ChevronUp,
  Clock,
  Copy,
  EyeOff,
  FileText,
  Flag,
  Info,
  Pause,
  Play,
  RotateCcw,
  Send,
  Stethoscope,
  User,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { useVoiceInput } from '../hooks/useVoiceInput';
import {
  isSoundEnabled,
  playStationChime,
  setSoundEnabled,
  unlockStationAudio,
} from '../utils/stationChime';
import { VoiceInputButton } from './VoiceInputButton';
import type {
  ItemOutcome,
  OsceCase,
  PatientFact,
  RubricConfig,
  SessionMode,
  SessionTurn,
} from '../types/osce';
import {
  OUT_OF_SCRIPT_REPLY,
  finalizeSession,
  formatClockSec,
  processDoctorMessage,
  type CaseEngineState,
  type FinalizedSession,
} from '../utils/caseEngine';
import { buildRoleplayPrompt } from '../utils/casePromptBuilder';
import {
  getNextExpectedFact,
  getRubricSummary,
  getShortNextStepHint,
} from '../utils/rubricScorer';
import { evaluateDoctorTurnQuality } from '../utils/station1Evaluator';
import { getProgressivePatientLabel } from '../utils/patientIdentity';
import {
  formatScore10,
  PATIENT_MOOD_META,
  scaleScoreTo10,
} from '../utils/patientState';

export interface RoleplayWorkspaceProps {
  osceCase: OsceCase;
  rubricConfig: RubricConfig;
  engineState: CaseEngineState;
  onEngineStateChange: (nextState: CaseEngineState) => void;
  onSessionFinalized: (
    finalized: FinalizedSession,
    endedByTimeout: boolean,
  ) => void;
  onResetSession?: () => void;
  sessionMode?: SessionMode;
  scratchpadText?: string;
  isFreeContinueMode?: boolean;
  /** True sau khi hết 6 phút hoặc bấm Kết thúc/Nộp bài — mới hiện badge chấm điểm */
  isSubmitted?: boolean;
  onOpenReview?: () => void;
  onContinueFreeText?: () => void;
  className?: string;
}

const OUTCOME_BADGE_META: Record<
  ItemOutcome,
  { shortLabel: string; className: string }
> = {
  pending: {
    shortLabel: 'Chưa hỏi',
    className: 'border-slate-600/60 bg-slate-800/70 text-slate-300',
  },
  on_time: {
    shortLabel: 'Đúng thứ tự',
    className: 'border-emerald-400/40 bg-emerald-500/15 text-emerald-200',
  },
  skipped: {
    shortLabel: 'Bỏ qua bước',
    className: 'border-amber-400/40 bg-amber-500/15 text-amber-200',
  },
  late_recovered: {
    shortLabel: 'Hỏi bù muộn',
    className: 'border-sky-400/40 bg-sky-500/15 text-sky-200',
  },
  out_of_order: {
    shortLabel: 'Sai thứ tự',
    className: 'border-orange-400/40 bg-orange-500/15 text-orange-200',
  },
  duplicate: {
    shortLabel: 'Hỏi lặp',
    className: 'border-slate-500/50 bg-slate-700/40 text-slate-300',
  },
};

async function copyTextToClipboard(text: string): Promise<boolean> {
  try {
    if (
      typeof navigator !== 'undefined' &&
      navigator.clipboard &&
      typeof navigator.clipboard.writeText === 'function'
    ) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    // Dự phòng bằng textarea ẩn khi clipboard API bị chặn trên trình duyệt di động.
  }

  try {
    const textarea = document.createElement('textarea');
    textarea.value = text;
    textarea.setAttribute('readonly', 'true');
    textarea.style.position = 'fixed';
    textarea.style.opacity = '0';
    textarea.style.left = '-9999px';
    document.body.appendChild(textarea);
    textarea.select();
    const ok = document.execCommand('copy');
    document.body.removeChild(textarea);
    return ok;
  } catch {
    return false;
  }
}

export function RoleplayWorkspace({
  osceCase,
  rubricConfig,
  engineState,
  onEngineStateChange,
  onSessionFinalized,
  onResetSession,
  sessionMode = 'study',
  scratchpadText = '',
  isFreeContinueMode = false,
  isSubmitted = false,
  onOpenReview,
  onContinueFreeText,
  className = '',
}: RoleplayWorkspaceProps) {
  const safeDuration = Math.max(0, Math.floor(osceCase.durationSec));
  const isExamMode = sessionMode === 'exam';
  const showTimer = rubricConfig.showTimer === true;
  const deductTimeOnReply = rubricConfig.deductTimeOnPatientReply !== false;

  const [timeRemainingSec, setTimeRemainingSec] = useState<number>(safeDuration);
  const [isRunning, setIsRunning] = useState<boolean>(isExamMode && safeDuration > 0);
  const [draft, setDraft] = useState<string>('');
  const [vignetteOpen, setVignetteOpen] = useState<boolean>(true);
  const [soundOn, setSoundOn] = useState<boolean>(() => isSoundEnabled());
  const [replyPenaltyToast, setReplyPenaltyToast] = useState<{ sec: number; seq: number } | null>(null);
  const [copyStatus, setCopyStatus] = useState<'idle' | 'copied' | 'error'>(
    'idle',
  );
  const voice = useVoiceInput({
    lang: 'vi-VN',
    onFinalTranscript: (text) => {
      setDraft((prev) => (prev.trim() ? `${prev.trim()} ${text.trim()}` : text.trim()));
    },
  });
  const chimePlayedRef = useRef<{ oneMin: boolean; thirtySec: boolean }>({
    oneMin: false,
    thirtySec: false,
  });

  const hasAutoFinalizedRef = useRef<boolean>(false);
  const hasStartedRef = useRef<boolean>(isExamMode && safeDuration > 0);
  const manuallyPausedRef = useRef<boolean>(false);
  const replyTimeDeductedRef = useRef<number>(0);
  const deductionSeqRef = useRef<number>(0);
  const deductionToastTimerRef = useRef<number | null>(null);
  const prevSessionIdRef = useRef<string>(engineState.sessionId);
  const copyTimerRef = useRef<number | null>(null);
  const messagesEndRef = useRef<HTMLDivElement | null>(null);

  const latestScratchpadRef = useRef<string>(scratchpadText);
  latestScratchpadRef.current = scratchpadText;

  const latestModeRef = useRef<SessionMode>(sessionMode);
  latestModeRef.current = sessionMode;

  const latestStateRef = useRef<CaseEngineState>({
    ...engineState,
    rubricConfig,
  });
  latestStateRef.current = {
    ...engineState,
    rubricConfig,
  };

  const onSessionFinalizedRef = useRef(onSessionFinalized);
  onSessionFinalizedRef.current = onSessionFinalized;

  const factsById = useMemo(() => {
    const map = new Map<string, PatientFact>();
    for (const fact of osceCase.facts) {
      map.set(fact.id, fact);
    }
    return map;
  }, [osceCase.facts]);

  // Đặt lại đồng hồ khi phiên làm việc thay đổi (đổi ca hoặc bấm Đặt lại).
  useEffect(() => {
    if (prevSessionIdRef.current !== engineState.sessionId) {
      prevSessionIdRef.current = engineState.sessionId;
      setTimeRemainingSec(safeDuration);
      setIsRunning(isExamMode && safeDuration > 0);
      setDraft('');
      setReplyPenaltyToast(null);
      hasAutoFinalizedRef.current = false;
      hasStartedRef.current = isExamMode && safeDuration > 0;
      manuallyPausedRef.current = false;
      replyTimeDeductedRef.current = 0;
      chimePlayedRef.current = { oneMin: false, thirtySec: false };
    }
  }, [engineState.sessionId, safeDuration, isExamMode]);

  // Dọn timer copy prompt & toast khi unmount.
  useEffect(() => {
    return () => {
      if (copyTimerRef.current !== null) {
        window.clearTimeout(copyTimerRef.current);
      }
      if (deductionToastTimerRef.current !== null) {
        window.clearTimeout(deductionToastTimerRef.current);
      }
    };
  }, []);

  // Vòng lặp đếm ngược 1 giây (luôn chạy ngầm dù UI đang ẩn thời gian).
  useEffect(() => {
    if (!isRunning || isSubmitted) {
      return;
    }
    const intervalId = window.setInterval(() => {
      setTimeRemainingSec((prev) => (prev <= 1 ? 0 : prev - 1));
    }, 1000);
    return () => window.clearInterval(intervalId);
  }, [isRunning, isSubmitted]);

  // Âm báo mốc 01:00 và 00:30 chỉ phát khi BẬT hiện đồng hồ (tránh lộ giờ còn lại khi ẩn đồng hồ).
  useEffect(() => {
    if (!isRunning || !soundOn || !showTimer) return;
    if (timeRemainingSec <= 60 && timeRemainingSec > 30 && !chimePlayedRef.current.oneMin) {
      chimePlayedRef.current.oneMin = true;
      playStationChime('one_min');
    } else if (timeRemainingSec <= 30 && timeRemainingSec > 0 && !chimePlayedRef.current.thirtySec) {
      chimePlayedRef.current.thirtySec = true;
      playStationChime('thirty_sec');
    }
  }, [timeRemainingSec, isRunning, soundOn, showTimer]);

  // Hết giờ 00:00 (phút thứ 6) -> tự động tắt, finalizeSession và mở báo cáo đúng 1 lần bất kể đang hỏi đến đâu.
  useEffect(() => {
    if (timeRemainingSec > 0 || safeDuration === 0) {
      return;
    }
    setIsRunning(false);
    if (!hasAutoFinalizedRef.current) {
      hasAutoFinalizedRef.current = true;
      if (soundOn) {
        playStationChime('timeout');
      }
      const finalized = finalizeSession(latestStateRef.current, 0, undefined, {
        mode: latestModeRef.current,
        scratchpadText: latestScratchpadRef.current,
        replyTimeDeductedSec: replyTimeDeductedRef.current,
      });
      onSessionFinalizedRef.current(finalized, true);
    }
  }, [timeRemainingSec, safeDuration, soundOn]);

  // Tự cuộn tới tin nhắn mới nhất.
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
  }, [engineState.turns.length]);

  const isExpired = timeRemainingSec === 0 && safeDuration > 0;
  const isRevealed = isSubmitted || isExpired;
  const isBlindHidden = isExamMode && !isRevealed;
  const isLockedAfterEnd = isRevealed && !isFreeContinueMode;
  const isDanger = showTimer && timeRemainingSec <= 30;
  const isWarning = showTimer && timeRemainingSec > 30 && timeRemainingSec <= 60;

  const timerToneClass = !showTimer
    ? 'border-slate-700 bg-[#0b0f17] text-slate-300'
    : isDanger
      ? 'border-rose-400/50 bg-rose-500/15 text-rose-200'
      : isWarning
        ? 'border-amber-400/45 bg-amber-500/15 text-amber-200'
        : 'border-[#7DD1FF]/35 bg-[#7DD1FF]/10 text-[#7DD1FF]';

  const summaryAfterEnd = useMemo(
    () => (isRevealed ? getRubricSummary(engineState.rubricState) : null),
    [isRevealed, engineState.rubricState],
  );
  const currentMood = engineState.patientMood;
  const moodMeta = PATIENT_MOOD_META[currentMood.key];
  const scaledAfterEnd = useMemo(
    () =>
      summaryAfterEnd
        ? scaleScoreTo10(
            summaryAfterEnd.totalScore,
            summaryAfterEnd.maxScore,
            currentMood.scoreDelta10,
          )
        : null,
    [summaryAfterEnd, currentMood.scoreDelta10],
  );

  const displayTitle = isBlindHidden
    ? osceCase.station === 2
      ? 'Trạm 2 · Tình huống thi ngẫu nhiên'
      : 'Trạm 1 · Tình huống thi ẩn danh'
    : osceCase.title;
  const displayPatientName = useMemo(
    () =>
      getProgressivePatientLabel(
        osceCase,
        engineState.rubricState,
        isExamMode,
        isRevealed,
      ),
    [osceCase, engineState.rubricState, isExamMode, isRevealed],
  );

  const handleToggleTimer = () => {
    if (isExpired || isSubmitted || isExamMode) {
      return;
    }
    if (isRunning) {
      manuallyPausedRef.current = true;
      setIsRunning(false);
    } else {
      unlockStationAudio();
      hasStartedRef.current = true;
      manuallyPausedRef.current = false;
      setIsRunning(true);
    }
  };

  const handleReset = () => {
    setTimeRemainingSec(safeDuration);
    setIsRunning(isExamMode && safeDuration > 0);
    setDraft('');
    setReplyPenaltyToast(null);
    hasAutoFinalizedRef.current = false;
    hasStartedRef.current = isExamMode && safeDuration > 0;
    manuallyPausedRef.current = false;
    replyTimeDeductedRef.current = 0;
    chimePlayedRef.current = { oneMin: false, thirtySec: false };
    if (onResetSession) {
      onResetSession();
    }
  };

  const handleFinishEarly = () => {
    setIsRunning(false);
    hasAutoFinalizedRef.current = true;
    const finalized = finalizeSession(
      latestStateRef.current,
      timeRemainingSec,
      undefined,
      {
        mode: latestModeRef.current,
        scratchpadText: latestScratchpadRef.current,
        replyTimeDeductedSec: replyTimeDeductedRef.current,
      },
    );
    onSessionFinalized(finalized, false);
  };

  const handleSend = () => {
    if (isLockedAfterEnd) {
      return;
    }
    const trimmed = draft.trim();
    if (!trimmed) {
      return;
    }
    const elapsedSec = Math.max(0, safeDuration - timeRemainingSec);
    const syncedState: CaseEngineState = {
      ...engineState,
      rubricConfig,
    };
    const result = processDoctorMessage(syncedState, trimmed, elapsedSec);

    // Trừ giây cố định theo phần khai thác khi bệnh nhân trả lời (giám khảo: 0s).
    // Cập nhật latestStateRef TRƯỚC khi setTimeRemainingSec để tránh race khi trừ chạm 0!
    latestStateRef.current = result.nextState;
    onEngineStateChange(result.nextState);
    setDraft('');

    if (!isFreeContinueMode && deductTimeOnReply && result.replyTimeCostSec > 0 && timeRemainingSec > 0) {
      const actualCost = Math.min(timeRemainingSec, result.replyTimeCostSec);
      replyTimeDeductedRef.current += actualCost;
      const nextRemaining = Math.max(0, timeRemainingSec - actualCost);
      setTimeRemainingSec(nextRemaining);

      if (showTimer) {
        deductionSeqRef.current += 1;
        setReplyPenaltyToast({ sec: actualCost, seq: deductionSeqRef.current });
        if (deductionToastTimerRef.current !== null) {
          window.clearTimeout(deductionToastTimerRef.current);
        }
        deductionToastTimerRef.current = window.setTimeout(() => {
          setReplyPenaltyToast(null);
        }, 1800);
      }

      if (!isRunning && !manuallyPausedRef.current && !hasStartedRef.current && nextRemaining > 0) {
        hasStartedRef.current = true;
        setIsRunning(true);
      }
      return;
    }

    if (
      !isFreeContinueMode &&
      !isRunning &&
      !manuallyPausedRef.current &&
      !hasStartedRef.current &&
      timeRemainingSec > 0
    ) {
      hasStartedRef.current = true;
      setIsRunning(true);
    }
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLTextAreaElement>) => {
    if (
      event.key === 'Enter' &&
      !event.shiftKey &&
      !event.nativeEvent.isComposing
    ) {
      event.preventDefault();
      handleSend();
    }
  };

  const handleCopyRoleplayPrompt = async () => {
    const prompt = buildRoleplayPrompt(osceCase);
    const ok = await copyTextToClipboard(prompt);
    setCopyStatus(ok ? 'copied' : 'error');
    if (copyTimerRef.current !== null) {
      window.clearTimeout(copyTimerRef.current);
    }
    copyTimerRef.current = window.setTimeout(() => {
      setCopyStatus('idle');
    }, 2200);
  };

  const renderTurnBadges = (turn: SessionTurn) => {
    if (turn.role !== 'doctor') {
      return null;
    }
    // Không hiện bất kỳ badge chấm điểm nào khi đang chạy trạm.
    // Chỉ hiển thị sau khi hết 6 phút hoặc người học đã bấm Kết thúc / Nộp bài.
    if (!isRevealed) {
      return null;
    }
    const quality = evaluateDoctorTurnQuality(turn);
    if (turn.outOfScript) {
      return (
        <div className="mt-2 flex flex-wrap gap-1.5">
          <span
            title={quality.detail}
            className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[11px] font-semibold ${quality.badgeClass}`}
          >
            <AlertTriangle className="h-3 w-3" aria-hidden="true" />
            {quality.shortLabel}
          </span>
        </div>
      );
    }

    const outcomes = turn.outcomes ?? [];
    const penalties = turn.penalties ?? [];
    if (outcomes.length === 0 && penalties.length === 0) {
      return null;
    }

    // Khi hintsEnabled === false: vẫn hiện nhãn đánh giá Tốt/Khá/Xấu/Hỏi lặp + badge trạng thái ngắn gọn,
    // không lộ promptHint hay lý do chi tiết bước chưa hỏi.
    if (!rubricConfig.hintsEnabled) {
      const counts = new Map<ItemOutcome, number>();
      for (const item of outcomes) {
        counts.set(item.outcome, (counts.get(item.outcome) ?? 0) + 1);
      }
      return (
        <div className="mt-2 flex flex-wrap gap-1.5">
          <span
            title={quality.detail}
            className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[11px] font-semibold ${quality.badgeClass}`}
          >
            {quality.shortLabel}
          </span>
          {Array.from(counts.entries()).map(([outcome, count]) => {
            const meta = OUTCOME_BADGE_META[outcome];
            return (
              <span
                key={outcome}
                className={`inline-flex items-center rounded-full border px-2 py-0.5 text-[11px] font-medium ${meta.className}`}
              >
                {meta.shortLabel}
                {count > 1 ? ` ×${count}` : ''}
              </span>
            );
          })}
          {penalties.length > 0 ? (
            <span className="inline-flex items-center gap-1 rounded-full border border-rose-400/45 bg-rose-500/15 px-2 py-0.5 text-[11px] font-medium text-rose-200">
              <AlertTriangle className="h-3 w-3" aria-hidden="true" />
              -{penalties.reduce((s, p) => s + p.penalty, 0)}đ
            </span>
          ) : null}
        </div>
      );
    }

    // Khi hintsEnabled === true: hiện đầy đủ đánh giá + chi tiết mã mục, giai đoạn, điểm và lý do.
    return (
      <div className="mt-2 flex flex-col gap-1.5">
        <div>
          <span
            title={quality.detail}
            className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[11px] font-semibold ${quality.badgeClass}`}
          >
            {quality.shortLabel}
          </span>
        </div>
        {outcomes.map((item, idx) => {
          const meta = OUTCOME_BADGE_META[item.outcome];
          const fact = factsById.get(item.factId);
          return (
            <div
              key={`${item.factId}-${item.outcome}-${idx}`}
              className={`rounded-lg border px-2.5 py-1.5 text-[11px] leading-snug ${meta.className}`}
            >
              <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 font-medium">
                <span>{meta.shortLabel}</span>
                <code className="rounded bg-black/25 px-1 py-0.5 text-[10px]">
                  {item.factId}
                </code>
                {fact ? (
                  <span className="opacity-85">
                    #{fact.order} · {fact.stage}
                  </span>
                ) : null}
                <span className="ml-auto tabular-nums">
                  {item.awardedPoints}/{item.maxPoints}đ
                </span>
              </div>
              {item.reason ? (
                <p className="mt-0.5 opacity-90">{item.reason}</p>
              ) : null}
            </div>
          );
        })}
        {penalties.map((p) => (
          <div
            key={p.ruleId}
            className="rounded-lg border border-rose-400/45 bg-rose-500/15 px-2.5 py-1.5 text-[11px] leading-snug text-rose-100"
          >
            <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 font-semibold text-rose-200">
              <span>Vi phạm: {p.label}</span>
              <span className="ml-auto font-mono tabular-nums">-{p.penalty}đ</span>
            </div>
            <p className="mt-0.5 opacity-90">{p.reason}</p>
          </div>
        ))}
      </div>
    );
  };

  return (
    <section
      className={`flex h-full min-h-0 flex-col overflow-hidden rounded-2xl border border-slate-800/90 bg-[#0b0f17] text-slate-100 ${className}`}
    >
      {/* Thanh tiêu đề & đồng hồ đếm ngược 06:00 */}
      <header className="shrink-0 border-b border-slate-800/90 bg-[#0f1623] px-3 py-2.5 sm:px-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex shrink-0 items-center rounded-md border border-[#7DD1FF]/35 bg-[#7DD1FF]/10 px-2 py-0.5 text-[11px] font-semibold tracking-wide text-[#7DD1FF]">
                Trạm {osceCase.station}
              </span>
              {isExamMode ? (
                <span className="inline-flex shrink-0 items-center rounded-md border border-violet-400/45 bg-violet-500/15 px-2 py-0.5 text-[10px] font-semibold text-violet-200">
                  {isRevealed ? 'Thi (đã mở đề)' : 'Thi ngẫu nhiên · Ẩn đề'}
                </span>
              ) : (
                <span className="inline-flex shrink-0 items-center rounded-md border border-emerald-400/35 bg-emerald-500/10 px-2 py-0.5 text-[10px] font-semibold text-emerald-200">
                  Phần học
                </span>
              )}
              <h2 className="truncate text-sm font-semibold text-slate-100 sm:text-[15px]">
                {displayTitle}
              </h2>
            </div>
            <p className="mt-0.5 truncate text-xs text-slate-400">
              Bệnh nhân:{' '}
              <span className="text-slate-200">{displayPatientName}</span>
            </p>
            <div className="mt-1 flex flex-wrap items-center gap-1.5">
              <span
                title={`${moodMeta.description} (Độ thoải mái: ${currentMood.comfortScore}/100${
                  currentMood.lastReason ? ` · ${currentMood.lastReason}` : ''
                })`}
                className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-semibold ${moodMeta.badgeClass}`}
              >
                <span aria-hidden="true">{moodMeta.emoji}</span>
                <span>{moodMeta.shortLabel}</span>
                <span className="font-mono opacity-85">{currentMood.comfortScore}%</span>
              </span>
              {currentMood.lastReason ? (
                <span className="truncate text-[10px] text-slate-400 max-w-[260px] sm:max-w-[380px]">
                  {currentMood.lastReason}
                </span>
              ) : null}
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-1.5">
            {showTimer && replyPenaltyToast ? (
              <span
                key={replyPenaltyToast.seq}
                className="rounded-lg border border-amber-400/45 bg-amber-500/15 px-2 py-1 font-mono text-xs font-semibold text-amber-200"
              >
                -{replyPenaltyToast.sec}s BN nói
              </span>
            ) : null}
            <div
              className={`inline-flex shrink-0 items-center gap-1.5 rounded-xl border px-3 py-1.5 text-sm font-semibold sm:text-[15px] ${timerToneClass} ${
                isDanger && isRunning ? 'animate-pulse' : ''
              }`}
              aria-live="polite"
              aria-label="Trạng thái thời gian"
            >
              {showTimer ? (
                <>
                  <Clock className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span className="font-mono text-base font-bold tabular-nums sm:text-lg">
                    {formatClockSec(timeRemainingSec)}
                  </span>
                </>
              ) : (
                <>
                  <EyeOff className="h-4 w-4 shrink-0 text-slate-400" aria-hidden="true" />
                  <span className="text-xs">
                    {isExpired
                      ? 'Hết 06:00'
                      : isSubmitted
                        ? 'Đã chốt bài'
                        : isRunning
                          ? 'Ẩn giờ · Đang thi'
                          : 'Ẩn giờ · Sẵn sàng'}
                  </span>
                </>
              )}
            </div>
          </div>
        </div>

        {/* Hàng nút điều khiển trạm */}
        <div className="mt-2.5 flex flex-wrap items-center gap-1.5 sm:gap-2">
          {!isExamMode ? (
            <button
              type="button"
              onClick={handleToggleTimer}
              disabled={isExpired || isSubmitted}
              className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border border-[#7DD1FF]/40 bg-[#7DD1FF]/15 px-2.5 py-1.5 text-xs font-medium text-[#7DD1FF] transition hover:bg-[#7DD1FF]/25 disabled:cursor-not-allowed disabled:opacity-45"
            >
              {isRunning ? (
                <>
                  <Pause className="h-3.5 w-3.5" aria-hidden="true" />
                  Tạm dừng
                </>
              ) : (
                <>
                  <Play className="h-3.5 w-3.5" aria-hidden="true" />
                  {hasStartedRef.current && !isExpired ? 'Tiếp tục' : 'Bắt đầu'}
                </>
              )}
            </button>
          ) : (
            <span className="inline-flex min-h-[36px] items-center gap-1 rounded-lg border border-violet-400/35 bg-violet-500/10 px-2.5 py-1.5 text-[11px] font-medium text-violet-200">
              {deductTimeOnReply
                ? 'BN trả lời: trừ theo phần khai thác'
                : 'Không trừ giây khi BN trả lời'}
            </span>
          )}

          <button
            type="button"
            onClick={handleReset}
            className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-800/80 px-2.5 py-1.5 text-xs font-medium text-slate-200 transition hover:border-slate-600 hover:bg-slate-800"
          >
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            Đặt lại
          </button>

          {!isRevealed ? (
            <button
              type="button"
              onClick={handleFinishEarly}
              className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border border-amber-400/40 bg-amber-500/15 px-2.5 py-1.5 text-xs font-medium text-amber-200 transition hover:bg-amber-500/25"
            >
              <Flag className="h-3.5 w-3.5" aria-hidden="true" />
              Kết thúc & chấm điểm
            </button>
          ) : null}

          <button
            type="button"
            onClick={() => {
              const next = !soundOn;
              setSoundOn(next);
              setSoundEnabled(next);
              if (next) unlockStationAudio();
            }}
            title={
              soundOn
                ? 'Tắt âm báo mốc thời gian'
                : 'Bật âm báo kết thúc 06:00'
            }
            aria-label={soundOn ? 'Tắt âm báo' : 'Bật âm báo'}
            className="inline-flex min-h-[36px] items-center gap-1 rounded-lg border border-slate-700 bg-slate-900/90 px-2.5 py-1.5 text-xs font-medium text-slate-200 transition hover:border-[#7DD1FF]/50 hover:text-[#7DD1FF]"
          >
            {soundOn ? (
              <Volume2 className="h-3.5 w-3.5 text-[#7DD1FF]" aria-hidden="true" />
            ) : (
              <VolumeX className="h-3.5 w-3.5 text-slate-500" aria-hidden="true" />
            )}
          </button>

          {!isBlindHidden ? (
            <button
              type="button"
              onClick={() => {
                void handleCopyRoleplayPrompt();
              }}
              className="ml-auto inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-900/90 px-2.5 py-1.5 text-xs font-medium text-slate-200 transition hover:border-[#7DD1FF]/50 hover:text-[#7DD1FF]"
            >
              {copyStatus === 'copied' ? (
                <>
                  <Check className="h-3.5 w-3.5 text-emerald-300" aria-hidden="true" />
                  Đã copy prompt
                </>
              ) : (
                <>
                  <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                  {copyStatus === 'error'
                    ? 'Lỗi copy — thử lại'
                    : 'Copy Prompt đóng vai'}
                </>
              )}
            </button>
          ) : null}
        </div>

        {isRevealed && summaryAfterEnd && scaledAfterEnd ? (
          <div className="mt-2 flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[#7DD1FF]/40 bg-[#7DD1FF]/10 px-2.5 py-1.5 text-xs text-slate-100">
            <span className="flex flex-wrap items-center gap-x-3 gap-y-0.5">
              <strong className="text-[#7DD1FF]">
                {isExpired ? 'Hết 06:00 — tự động chốt' : 'Đã chốt phiên'}
              </strong>
              <span className="font-mono font-bold tabular-nums">
                {formatScore10(scaledAfterEnd.finalScore10)}/10đ
              </span>
              <span className="text-[11px] text-slate-300 font-mono">
                (gốc {summaryAfterEnd.totalScore}/{summaryAfterEnd.maxScore})
              </span>
              <span className={`inline-flex items-center gap-1 rounded-full border px-1.5 py-0.5 text-[10px] font-semibold ${moodMeta.badgeClass}`}>
                {moodMeta.emoji} {moodMeta.shortLabel}
                {scaledAfterEnd.moodDelta10 !== 0
                  ? ` (${scaledAfterEnd.moodDelta10 > 0 ? '+' : ''}${scaledAfterEnd.moodDelta10}đ)`
                  : ''}
              </span>
              <span>
                Đúng thứ tự:{' '}
                <strong className="font-mono text-emerald-300">
                  {summaryAfterEnd.sequenceAccuracy !== null
                    ? `${summaryAfterEnd.sequenceAccuracy}%`
                    : '—'}
                </strong>
              </span>
              <span>
                Hỏi lặp: <strong className="font-mono">{summaryAfterEnd.duplicateCount}</strong>
              </span>
              {summaryAfterEnd.penaltyEvents.length > 0 ? (
                <span className="text-rose-300">
                  Vi phạm: <strong className="font-mono">{summaryAfterEnd.penaltyEvents.length} (-{summaryAfterEnd.penaltyTotal}đ)</strong>
                </span>
              ) : null}
              {replyTimeDeductedRef.current > 0 ? (
                <span className="text-amber-200">
                  BN trả lời: <strong className="font-mono">-{replyTimeDeductedRef.current}s</strong>
                </span>
              ) : null}
            </span>
            {onOpenReview ? (
              <button
                type="button"
                onClick={onOpenReview}
                className="inline-flex items-center gap-1 rounded-md border border-[#7DD1FF]/50 bg-[#7DD1FF]/20 px-2.5 py-1 text-[11px] font-semibold text-[#7DD1FF] hover:bg-[#7DD1FF]/30"
              >
                <FileText className="h-3 w-3" aria-hidden="true" />
                Mở báo cáo & hướng cải thiện
              </button>
            ) : null}
          </div>
        ) : null}

        {osceCase.facts.length === 0 ? (
          <div className="mt-2 flex items-start gap-2 rounded-lg border border-slate-700/90 bg-[#0b0f17] px-2.5 py-2 text-xs text-slate-300">
            <Info className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#7DD1FF]" aria-hidden="true" />
            <span>
              [Không có thông tin trong tài liệu / Chưa đủ dữ liệu xác thực] — Ca
              bệnh này chưa có dữ kiện <code>facts</code>. Mọi câu hỏi sẽ trả về:{' '}
              <code className="text-amber-200">{OUT_OF_SCRIPT_REPLY}</code>
            </span>
          </div>
        ) : null}

        {osceCase.station === 2 && osceCase.clinicalVignette ? (
          <div className="mt-2 rounded-xl border border-amber-400/35 bg-amber-500/10">
            <button
              type="button"
              onClick={() => setVignetteOpen((v) => !v)}
              className="flex w-full items-center justify-between gap-2 px-3 py-1.5 text-left text-xs font-semibold text-amber-200 hover:text-amber-100"
            >
              <span className="inline-flex items-center gap-1.5">
                <FileText className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                Tình huống đề bài (Trạm 2 — bấm để ẩn/hiện)
              </span>
              {vignetteOpen ? (
                <ChevronUp className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              ) : (
                <ChevronDown className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              )}
            </button>
            {vignetteOpen ? (
              <div className="max-h-36 overflow-y-auto border-t border-amber-400/20 px-3 py-2 text-xs leading-relaxed whitespace-pre-line text-slate-100">
                {osceCase.clinicalVignette}
              </div>
            ) : null}
          </div>
        ) : null}
      </header>

      {/* Vùng hội thoại gõ tự do */}
      <div className="min-h-0 flex-1 space-y-3 overflow-y-auto px-3 py-3 sm:px-4">
        {engineState.turns.length === 0 ? (
          <div className="flex h-full min-h-[140px] flex-col items-center justify-center rounded-xl border border-dashed border-slate-800 bg-[#0f1623]/60 px-4 py-6 text-center">
            <Stethoscope className="h-6 w-6 text-[#7DD1FF]/80" aria-hidden="true" />
            <p className="mt-2 text-sm font-medium text-slate-200">
              Bắt đầu hội thoại tự do
            </p>
            <p className="mt-1 max-w-md text-xs text-slate-400">
              Gõ câu hỏi hoặc nội dung tư vấn của Bác sĩ ở khung bên dưới. Bệnh
              nhân chỉ trả lời nguyên văn dữ kiện có trong kịch bản ca bệnh.
            </p>
          </div>
        ) : (
          engineState.turns.map((turn) => {
            const isDoctor = turn.role === 'doctor';
            const isSystem = turn.role === 'system';

            if (isSystem) {
              return (
                <div
                  key={turn.id}
                  className="mx-auto max-w-[92%] rounded-lg border border-slate-800 bg-[#0f1623] px-3 py-1.5 text-center text-xs text-slate-300"
                >
                  <span className="mr-1.5 font-mono text-[10px] text-slate-500">
                    [{formatClockSec(turn.elapsedSec)}]
                  </span>
                  {turn.text}
                </div>
              );
            }

            return (
              <div
                key={turn.id}
                className={`flex ${isDoctor ? 'justify-end' : 'justify-start'}`}
              >
                <article
                  className={`max-w-[90%] rounded-2xl border px-3.5 py-2.5 sm:max-w-[80%] ${
                    isDoctor
                      ? 'rounded-br-sm border-[#7DD1FF]/35 bg-[#7DD1FF]/12 text-slate-100'
                      : turn.isPatientQuestion
                        ? 'rounded-bl-sm border-violet-400/50 bg-violet-500/15 text-violet-50'
                        : turn.outOfScript
                          ? 'rounded-bl-sm border-amber-400/35 bg-amber-500/10 text-amber-100'
                          : 'rounded-bl-sm border-slate-800 bg-[#0f1623] text-slate-100'
                  }`}
                >
                  <div className="mb-1 flex flex-wrap items-center gap-1.5 text-[11px] font-medium text-slate-400">
                    {isDoctor ? (
                      <Stethoscope
                        className="h-3.5 w-3.5 text-[#7DD1FF]"
                        aria-hidden="true"
                      />
                    ) : (
                      <User
                        className={`h-3.5 w-3.5 ${
                          turn.isPatientQuestion ? 'text-violet-300' : 'text-emerald-300'
                        }`}
                        aria-hidden="true"
                      />
                    )}
                    <span className={isDoctor ? 'text-[#7DD1FF]' : 'text-slate-200'}>
                      {isDoctor ? 'Bác sĩ' : displayPatientName}
                    </span>
                    {turn.isPatientQuestion ? (
                      <span className="rounded-full border border-violet-400/45 bg-violet-500/20 px-1.5 py-0.5 text-[10px] font-semibold text-violet-200">
                        Bệnh nhân hỏi lại
                      </span>
                    ) : null}
                    {showTimer || isRevealed ? (
                      <span className="font-mono text-[10px] text-slate-500 tabular-nums">
                        {formatClockSec(turn.elapsedSec)}
                      </span>
                    ) : null}
                    {!isDoctor &&
                    turn.replyTimeCostSec &&
                    (showTimer || isRevealed) ? (
                      <span
                        title="Số giây cố định theo phần khai thác (không phụ thuộc độ dài câu thoại)"
                        className="rounded bg-slate-800/80 px-1.5 py-0.5 font-mono text-[10px] text-amber-300/90 tabular-nums"
                      >
                        -{turn.replyTimeCostSec}s
                      </span>
                    ) : null}
                  </div>

                  <p className="whitespace-pre-wrap break-words text-sm leading-relaxed">
                    {turn.text}
                  </p>

                  {renderTurnBadges(turn)}
                </article>
              </div>
            );
          })
        )}
        <div ref={messagesEndRef} />
      </div>

      {/* Thanh nhập tự do — luôn font-size 16px chống auto-zoom trên iOS */}
      <footer className="shrink-0 border-t border-slate-800/90 bg-[#0f1623] px-3 pt-2.5 pb-[max(0.75rem,env(safe-area-inset-bottom))] sm:px-4">
        {isLockedAfterEnd ? (
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-amber-400/35 bg-amber-500/10 px-3 py-2.5 text-xs text-amber-100">
            <span>
              <strong>{isExpired ? 'Đã hết 6 phút — phiên thi đã tự động dừng.' : 'Phiên thi đã kết thúc.'}</strong>{' '}
              Xem lại đánh giá ngay trên từng tin nhắn ở trên.
            </span>
            <div className="flex flex-wrap items-center gap-2">
              {onOpenReview ? (
                <button
                  type="button"
                  onClick={onOpenReview}
                  className="inline-flex items-center gap-1 rounded-lg bg-[#7DD1FF] px-3 py-1.5 text-xs font-semibold text-slate-950 hover:bg-sky-300"
                >
                  <FileText className="h-3.5 w-3.5" aria-hidden="true" />
                  Báo cáo đánh giá
                </button>
              ) : null}
              {onContinueFreeText ? (
                <button
                  type="button"
                  onClick={onContinueFreeText}
                  className="rounded-lg border border-amber-300/45 bg-amber-500/20 px-3 py-1.5 text-xs font-medium text-amber-100 hover:bg-amber-500/30"
                >
                  Tiếp tục gõ tự do
                </button>
              ) : null}
            </div>
          </div>
        ) : (
        <>
        {rubricConfig.hintsEnabled && !isRevealed && !isExamMode ? (() => {
          const nextFact = getNextExpectedFact(
            engineState.rubricState,
            osceCase.facts,
            engineState.activePatientQuestionId,
          );
          if (!nextFact) return null;
          return (
            <div className="mb-2 flex items-center gap-2 rounded-lg border border-[#7DD1FF]/35 bg-[#7DD1FF]/10 px-2.5 py-1 text-xs text-slate-200">
              <span className="text-[11px] text-slate-400">Gợi ý tiếp theo:</span>
              <strong className="font-semibold text-[#7DD1FF]">
                {getShortNextStepHint(nextFact)}
              </strong>
            </div>
          );
        })() : null}
        {engineState.activePatientQuestionId ? (
          <div className="mb-2 flex items-center gap-2 rounded-lg border border-violet-400/40 bg-violet-500/15 px-2.5 py-1.5 text-xs text-violet-100">
            <User className="h-3.5 w-3.5 shrink-0 text-violet-300" aria-hidden="true" />
            <span>
              <strong>Bệnh nhân vừa hỏi lại bạn</strong> — hãy gõ câu trả lời/giải thích cho bệnh nhân (nếu chuyển sang hỏi mục khác, câu hỏi của bệnh nhân sẽ bị tính là bỏ qua).
            </span>
          </div>
        ) : null}
        <div className="flex items-end gap-2">
          <textarea
            value={draft}
            onChange={(event) => setDraft(event.target.value)}
            onKeyDown={handleKeyDown}
            rows={2}
            placeholder={
              engineState.activePatientQuestionId
                ? 'Gõ câu trả lời của Bác sĩ cho câu hỏi bệnh nhân vừa nêu… (Enter gửi)'
                : 'Nhập câu hỏi hoặc lời tư vấn của Bác sĩ… (Enter gửi, Shift+Enter xuống dòng)'
            }
            className="min-h-[48px] max-h-36 min-w-0 flex-1 resize-y rounded-xl border border-slate-700/90 bg-[#0b0f17] px-3 py-2.5 text-[16px] leading-snug text-slate-100 placeholder:text-slate-500 focus:border-[#7DD1FF] focus:outline-none focus:ring-1 focus:ring-[#7DD1FF]/50"
          />
          <VoiceInputButton
            isSupported={voice.isSupported}
            isListening={voice.isListening}
            error={voice.error}
            interimText={voice.interimText}
            onToggle={voice.toggleListening}
          />
          <button
            type="button"
            onClick={handleSend}
            disabled={draft.trim().length === 0}
            aria-label="Gửi tin nhắn"
            className="inline-flex h-[48px] shrink-0 items-center justify-center gap-1.5 rounded-xl bg-[#7DD1FF] px-3.5 text-sm font-semibold text-[#0b0f17] transition hover:bg-[#99dcff] disabled:cursor-not-allowed disabled:opacity-40 sm:px-4"
          >
            <Send className="h-4 w-4" aria-hidden="true" />
            <span className="hidden sm:inline">Gửi</span>
          </button>
        </div>
        <div className="mt-1.5 flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-400">
          <span>
            Chế độ gõ tự do · Đồng hồ:{' '}
            <strong className="text-slate-200">
              {showTimer ? 'HIỆN' : 'ẨN (tự dừng phút 6)'}
            </strong>{' '}
            · BN nói:{' '}
            <strong className="text-slate-200">
              {deductTimeOnReply ? 'theo phần khai thác' : '0s'}
            </strong>
          </span>
          <span>
            Gợi ý:{' '}
            <strong
              className={
                rubricConfig.hintsEnabled && !isExamMode
                  ? 'text-[#7DD1FF]'
                  : 'text-slate-300'
              }
            >
              {isExamMode ? 'KHÓA KHI THI' : rubricConfig.hintsEnabled ? 'BẬT' : 'TẮT'}
            </strong>
          </span>
        </div>
        </>
        )}
      </footer>
    </section>
  );
}
