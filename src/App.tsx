import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  BookOpen,
  ChevronDown,
  ChevronUp,
  Clock,
  Download,
  Edit3,
  Eye,
  EyeOff,
  FileJson,
  FlaskConical,
  History,
  Play,
  Plus,
  Settings2,
  ShieldCheck,
  Shuffle,
  Stethoscope,
  Timer,
  Trash2,
} from 'lucide-react';
import { BundleShareModal } from './components/BundleShareModal';
import { CaseBuilderModal } from './components/CaseBuilderModal';
import { CaseLinterModal } from './components/CaseLinterModal';
import {
  ExamCircuitModal,
  ExamCircuitStatusBar,
  type CircuitPlan,
} from './components/ExamCircuitModal';
import { LabCompareModal } from './components/LabCompareModal';
import type { ManualReassignApplyResult } from './components/ManualReassignPanel';
import QuizPanelShell from './components/QuizPanelShell';
import {
  formatScore10,
  getInitialPatientMood,
  MAX_SCORE_SCALE,
  PATIENT_MOOD_META,
  scaleScoreTo10,
} from './utils/patientState';
import { RoleplayWorkspace } from './components/RoleplayWorkspace';
import { SampleScriptModal } from './components/SampleScriptModal';
import { Station2StudyModal } from './components/Station2StudyModal';
import { Station3SampleModal } from './components/Station3SampleModal';
import { Station3Workspace } from './components/Station3Workspace';
import { STATION2_STUDY_FEEDS } from './data/station2StudyFeed';
import { STATION3_CASES, type Station3Case } from './data/station3Cases';
import { StationChecklistPanel } from './components/StationChecklistPanel';
import { TranscriptReviewModal } from './components/TranscriptReviewModal';
import { WeakSpotsSummaryCard } from './components/WeakSpotsSummaryCard';
import { useQuizPanelLayout } from './hooks/useQuizPanelLayout';
import {
  DEFAULT_RUBRIC_CONFIG,
  DEFAULT_STATION_DURATION_SEC,
  STATION_META,
  SYMPTOM_META,
  SYMPTOM_ORDER,
  type LateOrderPolicy,
  type OsceCase,
  type RubricConfig,
  type SessionMode,
  type StationNumber,
  type SymptomKey,
} from './types/osce';
import {
  computeChecklistFromRecord,
  createInitialCaseState,
  extractOutOfScriptQuestions,
  extractPenaltyEventsFromRecord,
  formatClockSec,
  type CaseEngineState,
  type FinalizedSession,
} from './utils/caseEngine';
import {
  clearSessionRecords,
  deleteCustomCase,
  deleteSessionRecord,
  downloadJson,
  isValidOsceCase,
  loadOsceStore,
  saveOsceStore,
  saveSessionRecord,
  upsertCustomCase,
  type OsceStore,
} from './utils/osceStorage';
import {
  isSoundEnabled,
  playStationChime,
  setSoundEnabled,
} from './utils/stationChime';

interface BuiltinCaseIndexEntry {
  caseId: string;
  file: string;
}

export default function App() {
  const stageRef = useRef<HTMLElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const panelLayout = useQuizPanelLayout();

  const [store, setStore] = useState<OsceStore>(() => loadOsceStore());
  const [builtinCases, setBuiltinCases] = useState<OsceCase[]>([]);
  const [selectedStation, setSelectedStation] = useState<StationNumber>(1);
  const [station1Tab, setStation1Tab] = useState<'study' | 'exam'>('study');
  const [station2Tab, setStation2Tab] = useState<'study' | 'exam'>('study');
  const [station3Tab, setStation3Tab] = useState<'study' | 'exam'>('study');
  const [s2StudyCase, setS2StudyCase] = useState<OsceCase | null>(null);
  const [lastS2ExamId, setLastS2ExamId] = useState<string | null>(null);
  const [activeStation3Case, setActiveStation3Case] = useState<Station3Case | null>(null);
  const [activeStation3Mode, setActiveStation3Mode] = useState<SessionMode>('study');
  const [s3SampleCase, setS3SampleCase] = useState<Station3Case | null>(null);
  const [lastS3ExamId, setLastS3ExamId] = useState<string | null>(null);
  const [selectedSymptom, setSelectedSymptom] = useState<SymptomKey>('dau_dau');
  const [showLegacyDualCases, setShowLegacyDualCases] = useState(false);
  const [activeCaseId, setActiveCaseId] = useState<string | null>(null);
  const [activeSessionMode, setActiveSessionMode] = useState<SessionMode>('study');
  const [scratchpadText, setScratchpadText] = useState<string>('');
  const [lastExamCaseId, setLastExamCaseId] = useState<string | null>(null);
  const [engineState, setEngineState] = useState<CaseEngineState | null>(null);
  const [panelOpen, setPanelOpen] = useState(true);
  const [isDesktop, setIsDesktop] = useState<boolean>(() =>
    typeof window !== 'undefined' ? window.matchMedia('(min-width: 768px)').matches : true,
  );

  // Modals & notifications
  const [builderOpen, setBuilderOpen] = useState(false);
  const [editingCase, setEditingCase] = useState<OsceCase | null>(null);
  const [bundleOpen, setBundleOpen] = useState(false);
  const [linterCase, setLinterCase] = useState<OsceCase | null>(null);
  const [sampleScriptCase, setSampleScriptCase] = useState<OsceCase | null>(null);
  const [circuitModalOpen, setCircuitModalOpen] = useState(false);
  const [labCompareOpen, setLabCompareOpen] = useState(false);
  const [reviewOpen, setReviewOpen] = useState(false);
  const [reviewFinalized, setReviewFinalized] = useState<FinalizedSession | null>(null);
  const [reviewCaseOverride, setReviewCaseOverride] = useState<OsceCase | null>(null);
  const [reviewEndedByTimeout, setReviewEndedByTimeout] = useState(false);
  const [showAllSessions, setShowAllSessions] = useState(false);
  const [confirmClearSessions, setConfirmClearSessions] = useState(false);
  const [freeContinueMode, setFreeContinueMode] = useState(false);
  const [notice, setNotice] = useState<{ kind: 'ok' | 'err' | 'info'; text: string } | null>(null);

  // Exam Circuit (multi-station) state
  const [circuitPlan, setCircuitPlan] = useState<CircuitPlan | null>(null);
  const [circuitLegIndex, setCircuitLegIndex] = useState<number>(0);
  const [restRemainingSec, setRestRemainingSec] = useState<number | null>(null);
  const [soundOn, setSoundOn] = useState<boolean>(() => isSoundEnabled());

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const mq = window.matchMedia('(min-width: 768px)');
    const sync = () => setIsDesktop(mq.matches);
    sync();
    mq.addEventListener('change', sync);
    return () => mq.removeEventListener('change', sync);
  }, []);

  // Load any official cases registered in public/cases/index.json (if present)
  useEffect(() => {
    let cancelled = false;
    const base = import.meta.env.BASE_URL || '/';
    fetch(`${base}cases/index.json`, { cache: 'no-store' })
      .then((res) => (res.ok ? res.json() : null))
      .then(async (indexData: { cases?: BuiltinCaseIndexEntry[] } | null) => {
        if (!indexData || !Array.isArray(indexData.cases) || indexData.cases.length === 0) {
          return;
        }
        const loaded: OsceCase[] = [];
        for (const entry of indexData.cases) {
          if (!entry || typeof entry.file !== 'string') continue;
          try {
            const caseRes = await fetch(`${base}cases/${entry.file.replace(/^\/+/, '')}`, {
              cache: 'no-store',
            });
            if (!caseRes.ok) continue;
            const json: unknown = await caseRes.json();
            if (isValidOsceCase(json)) loaded.push(json);
          } catch {
            // Skip malformed optional built-in case
          }
        }
        if (!cancelled && loaded.length > 0) {
          setBuiltinCases(loaded);
        }
      })
      .catch(() => {
        // Offline or missing index is non-fatal
      });
    return () => {
      cancelled = true;
    };
  }, []);

  // Rest countdown timer between circuit legs
  useEffect(() => {
    if (restRemainingSec === null || restRemainingSec <= 0) return;
    const id = window.setInterval(() => {
      setRestRemainingSec((prev) => {
        if (prev === null || prev <= 1) {
          if (soundOn) playStationChime('transition');
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [restRemainingSec, soundOn]);

  const allCases = useMemo<OsceCase[]>(() => {
    const customIds = new Set(store.customCases.map((c) => c.caseId));
    return [
      ...store.customCases,
      ...builtinCases.filter((c) => !customIds.has(c.caseId)),
    ];
  }, [store.customCases, builtinCases]);

  const casesById = useMemo(() => {
    const map = new Map<string, OsceCase>();
    for (const c of allCases) map.set(c.caseId, c);
    return map;
  }, [allCases]);

  const customCaseIdSet = useMemo(
    () => new Set(store.customCases.map((c) => c.caseId)),
    [store.customCases],
  );

  const stationCases = useMemo(
    () => allCases.filter((c) => c.station === selectedStation),
    [allCases, selectedStation],
  );

  const pool16Cases = useMemo(
    () => allCases.filter((c) => c.station === 1 && c.isPool16 === true),
    [allCases],
  );

  const station2PoolCases = useMemo(
    () => allCases.filter((c) => c.station === 2 && c.isStation2Pool === true),
    [allCases],
  );

  const selectedSymptomCases = useMemo(
    () =>
      pool16Cases
        .filter((c) => c.primarySymptom === selectedSymptom)
        .sort((a, b) => (a.caseVariant ?? '').localeCompare(b.caseVariant ?? '')),
    [pool16Cases, selectedSymptom],
  );

  const legacyStation1Cases = useMemo(
    () => allCases.filter((c) => c.station === 1 && !c.isPool16),
    [allCases],
  );

  const activeCase = useMemo(
    () => allCases.find((c) => c.caseId === activeCaseId) ?? null,
    [allCases, activeCaseId],
  );

  const effectiveDockMode = isDesktop
    ? panelLayout.dockMode
    : panelLayout.dockMode === 'side'
      ? 'bottom'
      : panelLayout.dockMode;

  const handleRubricConfigChange = useCallback((nextConfig: RubricConfig) => {
    setStore((prev) => {
      const next: OsceStore = {
        ...prev,
        updatedAt: new Date().toISOString(),
        rubricConfig: nextConfig,
      };
      saveOsceStore(next);
      return next;
    });
    setEngineState((prev) => (prev ? { ...prev, rubricConfig: nextConfig } : prev));
  }, []);

  const startCaseSession = useCallback(
    (targetCase: OsceCase, mode: SessionMode = 'study') => {
      setSelectedStation(targetCase.station);
      setActiveCaseId(targetCase.caseId);
      setActiveSessionMode(mode);
      setScratchpadText('');
      setEngineState(createInitialCaseState(targetCase, store.rubricConfig));
      setReviewFinalized(null);
      setReviewOpen(false);
      setReviewEndedByTimeout(false);
      setFreeContinueMode(false);
      setPanelOpen(true);
      setNotice(null);
    },
    [store.rubricConfig],
  );

  const startRandomExamSession = useCallback(() => {
    if (pool16Cases.length === 0) {
      setNotice({ kind: 'err', text: 'Chưa nạp được ngân hàng 16 tình huống Trạm 1.' });
      return;
    }
    const candidates =
      pool16Cases.length > 1 && lastExamCaseId
        ? pool16Cases.filter((c) => c.caseId !== lastExamCaseId)
        : pool16Cases;
    const chosen = candidates[Math.floor(Math.random() * candidates.length)];
    setLastExamCaseId(chosen.caseId);
    startCaseSession(chosen, 'exam');
  }, [pool16Cases, lastExamCaseId, startCaseSession]);

  const startRandomStation2Exam = useCallback(() => {
    const pool = station2PoolCases.length > 0 ? station2PoolCases : allCases.filter((c) => c.station === 2);
    if (pool.length === 0) {
      setNotice({ kind: 'err', text: 'Chưa nạp được 5 tình huống Trạm 2.' });
      return;
    }
    const candidates =
      pool.length > 1 && lastS2ExamId
        ? pool.filter((c) => c.caseId !== lastS2ExamId)
        : pool;
    const chosen = candidates[Math.floor(Math.random() * candidates.length)];
    setLastS2ExamId(chosen.caseId);
    startCaseSession(chosen, 'exam');
  }, [station2PoolCases, allCases, lastS2ExamId, startCaseSession]);

  const handleStartCircuit = useCallback(
    (plan: CircuitPlan) => {
      setCircuitModalOpen(false);
      if (plan.legs.length === 0) return;
      setCircuitPlan(plan);
      setCircuitLegIndex(0);
      setRestRemainingSec(null);
      setSoundOn(plan.soundEnabled);
      setSoundEnabled(plan.soundEnabled);
      startCaseSession(plan.legs[0].caseItem);
    },
    [startCaseSession],
  );

  const handleNextCircuitStation = useCallback(() => {
    if (!circuitPlan) return;
    const nextIdx = circuitLegIndex + 1;
    if (nextIdx >= circuitPlan.legs.length) {
      setCircuitPlan(null);
      setCircuitLegIndex(0);
      setRestRemainingSec(null);
      setActiveCaseId(null);
      setEngineState(null);
      setNotice({ kind: 'ok', text: 'Đã hoàn tất chuỗi chạy trạm liên hoàn!' });
      return;
    }
    setCircuitLegIndex(nextIdx);
    setRestRemainingSec(null);
    if (soundOn) playStationChime('transition');
    startCaseSession(circuitPlan.legs[nextIdx].caseItem);
  }, [circuitPlan, circuitLegIndex, soundOn, startCaseSession]);

  // Auto-advance when rest countdown hits 0
  useEffect(() => {
    if (restRemainingSec === 0 && circuitPlan) {
      handleNextCircuitStation();
    }
  }, [restRemainingSec, circuitPlan, handleNextCircuitStation]);

  const handleExitCircuit = useCallback(() => {
    setCircuitPlan(null);
    setCircuitLegIndex(0);
    setRestRemainingSec(null);
  }, []);

  const handleResetSession = useCallback(() => {
    if (!activeCase) return;
    setScratchpadText('');
    setEngineState(createInitialCaseState(activeCase, store.rubricConfig));
    setReviewFinalized(null);
    setReviewOpen(false);
    setReviewEndedByTimeout(false);
    setFreeContinueMode(false);
  }, [activeCase, store.rubricConfig]);

  const handleSessionFinalized = useCallback(
    (finalized: FinalizedSession, endedByTimeout: boolean) => {
      setReviewFinalized(finalized);
      setReviewEndedByTimeout(endedByTimeout);
      setReviewOpen(true);
      setStore((prev) => saveSessionRecord(prev, finalized.record));
    },
    [],
  );

  const handleApplyReassign = useCallback((result: ManualReassignApplyResult) => {
    setReviewFinalized(result.reassignedSession);
    setStore((prev) => {
      const updatedCases = result.learnPattern
        ? [
            result.updatedCase,
            ...prev.customCases.filter((c) => c.caseId !== result.updatedCase.caseId),
          ]
        : prev.customCases;
      const updatedSessions = [
        result.reassignedSession.record,
        ...prev.sessions.filter(
          (s) => s.sessionId !== result.reassignedSession.record.sessionId,
        ),
      ];
      const next: OsceStore = {
        ...prev,
        updatedAt: new Date().toISOString(),
        customCases: updatedCases,
        sessions: updatedSessions,
      };
      saveOsceStore(next);
      return next;
    });
    setNotice({
      kind: 'ok',
      text: result.learnPattern
        ? `Đã gắn lại mục "${result.targetFactId}", chấm lại điểm và học mẫu câu mới.`
        : `Đã gắn lại mục "${result.targetFactId}" và chấm lại điểm phiên này.`,
    });
  }, []);

  const handleSaveCase = useCallback(
    (nextCase: OsceCase) => {
      const nextStore = upsertCustomCase(store, nextCase);
      setStore(nextStore);
      setBuilderOpen(false);
      setEditingCase(null);
      setSelectedStation(nextCase.station);
      setNotice({
        kind: 'ok',
        text: `Đã lưu tình huống "${nextCase.title}" (Trạm ${nextCase.station}, ${nextCase.facts.length} mục bảng kiểm).`,
      });
      if (activeCaseId === nextCase.caseId) {
        setEngineState(createInitialCaseState(nextCase, nextStore.rubricConfig));
      }
    },
    [store, activeCaseId],
  );

  const handleImportBundleCases = useCallback(
    (nextCases: OsceCase[], summaryText: string) => {
      setStore((prev) => {
        const next: OsceStore = {
          ...prev,
          updatedAt: new Date().toISOString(),
          customCases: nextCases,
        };
        saveOsceStore(next);
        return next;
      });
      setBundleOpen(false);
      setNotice({ kind: 'ok', text: summaryText });
    },
    [],
  );

  const handleImportCaseFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      const text = await file.text();
      const parsed: unknown = JSON.parse(text);
      if (!isValidOsceCase(parsed)) {
        setNotice({
          kind: 'err',
          text: 'File JSON chưa đúng schema OsceCase (cần caseId, station 1–3, title, durationSec, patientProfile, facts[]).',
        });
        return;
      }
      const nextStore = upsertCustomCase(store, parsed);
      setStore(nextStore);
      setSelectedStation(parsed.station);
      setNotice({
        kind: 'ok',
        text: `Đã nhập "${parsed.title}" (Trạm ${parsed.station}) — bấm "Vào trạm" để bắt đầu.`,
      });
    } catch {
      setNotice({ kind: 'err', text: 'Không đọc được file JSON. Kiểm tra cú pháp và thử lại.' });
    }
  };

  const handleDownloadTemplate = (station: StationNumber) => {
    const template: OsceCase = {
      caseId: `template_station_${station}`,
      station,
      title:
        station === 3
          ? '[Không có thông tin trong tài liệu / Chưa đủ dữ liệu xác thực]'
          : `Khuôn mẫu ${STATION_META[station].label} (chờ tài liệu gốc)`,
      durationSec: DEFAULT_STATION_DURATION_SEC,
      patientProfile: {
        displayName: '[Điền vai bệnh nhân theo ca bệnh gốc]',
        openingLine: '[Điền câu mở đầu nguyên văn]',
        personaNote: '',
      },
      facts:
        station === 3
          ? []
          : [
              {
                id: `s${station}_item_01`,
                stage: `[Tên bước 1 theo bảng kiểm Trạm ${station}]`,
                order: 1,
                direction: 'doctor_asks',
                required: true,
                points: 1,
                latePenalty: 0,
                promptHint: '[Câu hỏi mẫu — mặc định ẨN khi Gợi ý TẮT]',
                questionPatterns: [],
                intentGroups: [],
                patientReply: '[Lời đáp nguyên văn của bệnh nhân]',
                sourceRef: '',
                note: '',
              },
              {
                id: `s${station}_patient_q1`,
                stage: `[Câu bệnh nhân chủ động hỏi lại — Trạm ${station}]`,
                order: 2,
                direction: 'patient_asks',
                patientPrompt: '[Câu nguyên văn Bệnh nhân hỏi lại Bác sĩ theo kịch bản]',
                triggerAfterFactIds: [`s${station}_item_01`],
                patientReplyOnMiss: '',
                required: true,
                points: 1,
                latePenalty: 0,
                promptHint: '[Tiêu chí ý Bác sĩ cần trả lời — ẨN khi Gợi ý TẮT]',
                questionPatterns: [],
                intentGroups: [],
                patientReply: '[Phản hồi của Bệnh nhân khi Bác sĩ trả lời đạt]',
                sourceRef: '',
                note: '',
              },
            ],
      sourceFile: '',
    };
    downloadJson(`pom1-station${station}-template.json`, template);
  };

  const handleDeleteCase = (caseId: string) => {
    const nextStore = deleteCustomCase(store, caseId);
    setStore(nextStore);
    if (activeCaseId === caseId) {
      setActiveCaseId(null);
      setEngineState(null);
    }
    setNotice({ kind: 'info', text: 'Đã xóa tình huống khỏi bộ nhớ cục bộ.' });
  };

  const handleDeleteSession = (sessionId: string) => {
    const nextStore = deleteSessionRecord(store, sessionId);
    setStore(nextStore);
    if (reviewFinalized?.record.sessionId === sessionId) {
      setReviewOpen(false);
      setReviewFinalized(null);
      setReviewCaseOverride(null);
    }
    setNotice({ kind: 'info', text: 'Đã xóa phiên thi khỏi lịch sử.' });
  };

  const handleClearAllSessions = () => {
    const nextStore = clearSessionRecords(store);
    setStore(nextStore);
    setConfirmClearSessions(false);
    setReviewOpen(false);
    setReviewFinalized(null);
    setReviewCaseOverride(null);
    setNotice({ kind: 'info', text: 'Đã xóa toàn bộ lịch sử phiên thi.' });
  };

  const handleReviewPastSession = (record: OsceStore['sessions'][number]) => {
    const targetCase = casesById.get(record.caseId);
    if (!targetCase) {
      setNotice({
        kind: 'err',
        text: `Không tìm thấy dữ liệu ca "${record.caseId}" để mở lại báo cáo.`,
      });
      return;
    }
    const checklist = computeChecklistFromRecord(record, targetCase);
    const onTimeIds = checklist.filter((i) => i.outcome === 'on_time').map((i) => i.factId);
    const skippedIds = checklist.filter((i) => i.outcome === 'skipped').map((i) => i.factId);
    const lateRecoveredIds = checklist.filter((i) => i.outcome === 'late_recovered').map((i) => i.factId);
    const outOfOrderIds = checklist.filter((i) => i.outcome === 'out_of_order').map((i) => i.factId);
    const pendingIds = checklist.filter((i) => i.outcome === 'pending').map((i) => i.factId);
    const duplicateCount = checklist.reduce((sum, i) => sum + i.duplicateCount, 0);
    const penaltyEvents = extractPenaltyEventsFromRecord(record);
    const penaltyTotal = record.penaltyTotal ?? penaltyEvents.reduce((s, p) => s + p.penalty, 0);
    const answeredTotal = onTimeIds.length + lateRecoveredIds.length + outOfOrderIds.length;
    const patientQuestionIds = checklist
      .filter((i) => i.direction === 'patient_asks')
      .map((i) => i.factId);
    const patientAnsweredIds = checklist
      .filter(
        (i) =>
          i.direction === 'patient_asks' &&
          (i.outcome === 'on_time' ||
            i.outcome === 'late_recovered' ||
            i.outcome === 'out_of_order'),
      )
      .map((i) => i.factId);

    const fallbackMood = record.patientMood ?? getInitialPatientMood(targetCase);
    const scaledPast = scaleScoreTo10(
      record.totalScore,
      record.maxScore,
      record.moodScoreDelta10 ?? fallbackMood.scoreDelta10,
    );
    setReviewCaseOverride(targetCase);
    setReviewEndedByTimeout(record.timeRemainingSec === 0);
    setReviewFinalized({
      record,
      onTimeIds,
      skippedIds,
      lateRecoveredIds,
      outOfOrderIds,
      pendingIds,
      duplicateCount,
      penaltyTotal,
      penaltyEvents,
      outOfScriptQuestions: extractOutOfScriptQuestions(record),
      summary: {
        totalScore: record.totalScore,
        maxScore: record.maxScore,
        penaltyTotal,
        penaltyEvents,
        pendingIds,
        onTimeIds,
        skippedIds,
        lateRecoveredIds,
        outOfOrderIds,
        duplicateCount,
        sequenceAccuracy:
          answeredTotal > 0 ? Math.round((onTimeIds.length / answeredTotal) * 100) : null,
        patientQuestionIds,
        patientAnsweredIds,
      },
      score10: record.score10 ?? scaledPast.finalScore10,
      maxScore10: MAX_SCORE_SCALE,
      baseScore10: scaledPast.baseScore10,
      moodScoreDelta10: record.moodScoreDelta10 ?? scaledPast.moodDelta10,
      patientMood: fallbackMood,
    });
    setReviewOpen(true);
  };

  const stationMeta = STATION_META[selectedStation];

  return (
    <div className="flex h-dvh w-full flex-col overflow-hidden bg-[#0b0f17] text-slate-100">
      {/* Header */}
      <header className="flex min-h-12 shrink-0 flex-wrap items-center justify-between gap-2 border-b border-slate-800 bg-[#0f1623] px-3 py-1.5">
        <div className="flex min-w-0 items-center gap-2">
          {activeCase || activeStation3Case ? (
            <button
              type="button"
              onClick={() => {
                setActiveCaseId(null);
                setEngineState(null);
                setActiveStation3Case(null);
                setReviewOpen(false);
                setFreeContinueMode(false);
              }}
              className="inline-flex items-center gap-1 rounded-lg border border-slate-700 bg-[#0b0f17] px-2 py-1 text-xs font-medium text-slate-200 hover:border-[#7DD1FF]/50 hover:text-[#7DD1FF]"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Trang chủ</span>
            </button>
          ) : null}
          <button
            type="button"
            onClick={() => {
              setActiveCaseId(null);
              setEngineState(null);
              setActiveStation3Case(null);
              setReviewOpen(false);
              setFreeContinueMode(false);
            }}
            title="Về trang chủ & thoát trạm hiện tại"
            className="flex min-w-0 items-center gap-2 rounded-lg text-left transition hover:opacity-85"
          >
            <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[#7DD1FF]/15 text-[#7DD1FF] ring-1 ring-[#7DD1FF]/40">
              <Stethoscope className="h-4 w-4" />
            </div>
            <div className="min-w-0">
              <h1 className="truncate text-sm font-bold tracking-tight text-slate-100">
                POM 1 OSCE
              </h1>
              <p className="hidden truncate text-[10px] text-slate-400 sm:block">
                Chạy trạm giao tiếp 2 chiều BS ↔ BN · Chỉ gõ tự do · 06:00
              </p>
            </div>
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <input
            ref={fileInputRef}
            type="file"
            accept="application/json,.json"
            onChange={handleImportCaseFile}
            className="hidden"
          />
          {activeCase && !panelOpen ? (
            <button
              type="button"
              onClick={() => setPanelOpen(true)}
              className="inline-flex items-center gap-1 rounded-lg border border-[#7DD1FF]/40 bg-[#7DD1FF]/10 px-2.5 py-1.5 text-xs font-semibold text-[#7DD1FF] hover:bg-[#7DD1FF]/20"
            >
              <Settings2 className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Bảng kiểm</span>
            </button>
          ) : null}
        </div>
      </header>

      {/* Active Exam Circuit Status Bar */}
      {circuitPlan ? (
        <ExamCircuitStatusBar
          plan={circuitPlan}
          currentLegIndex={circuitLegIndex}
          restRemainingSec={restRemainingSec}
          isLastLegComplete={
            circuitLegIndex >= circuitPlan.legs.length - 1 && Boolean(reviewFinalized)
          }
          onNextStation={handleNextCircuitStation}
          onExitCircuit={handleExitCircuit}
          soundEnabled={soundOn}
          onToggleSound={(enabled) => {
            setSoundOn(enabled);
            setSoundEnabled(enabled);
          }}
        />
      ) : null}

      {/* Station tabs bar (shown in library view) */}
      {!activeCase && !activeStation3Case ? (
        <nav className="no-scrollbar flex shrink-0 items-center justify-between gap-2 overflow-x-auto border-b border-slate-800 bg-[#0f1623]/70 px-3 py-1.5">
          <div className="flex shrink-0 items-center gap-1.5">
            {([1, 2, 3] as StationNumber[]).map((st) => {
              const count =
                st === 3
                  ? STATION3_CASES.length
                  : st === 1 && !import.meta.env.DEV
                    ? allCases.filter((c) => c.station === 1 && c.isPool16).length
                    : allCases.filter((c) => c.station === st).length;
              const active = selectedStation === st;
              return (
                <button
                  key={st}
                  type="button"
                  onClick={() => setSelectedStation(st)}
                  className={`inline-flex shrink-0 items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold transition ${
                    active
                      ? 'border-[#7DD1FF]/70 bg-[#7DD1FF]/15 text-[#7DD1FF]'
                      : 'border-slate-700/80 bg-[#0b0f17] text-slate-300 hover:border-slate-600'
                  }`}
                >
                  <span>Trạm {st}</span>
                  <span className="rounded bg-slate-800 px-1.5 py-0.5 font-mono text-[10px] text-slate-300">
                    {count}
                  </span>
                </button>
              );
            })}
            <button
              type="button"
              onClick={() => setCircuitModalOpen(true)}
              title="Chạy liên hoàn 3 trạm"
              className="inline-flex shrink-0 items-center gap-1 rounded-full border border-amber-400/40 bg-amber-500/15 px-3 py-1 text-xs font-semibold text-amber-200 transition hover:bg-amber-500/25"
            >
              <Timer className="h-3.5 w-3.5" />
              <span>Chuỗi 3 trạm</span>
            </button>
          </div>
        </nav>
      ) : null}

      {/* Main Content */}
      {activeStation3Case ? (
        <main className="min-h-0 flex-1 overflow-hidden">
          <Station3Workspace
            caseItem={activeStation3Case}
            mode={activeStation3Mode}
            showTimer={store.rubricConfig.showTimer === true}
            hintsEnabled={store.rubricConfig.hintsEnabled}
            deductTimeOnReply={store.rubricConfig.deductTimeOnPatientReply !== false}
            onExit={() => setActiveStation3Case(null)}
          />
        </main>
      ) : activeCase && engineState ? (
        <section
          ref={stageRef}
          className={`relative flex min-h-0 flex-1 overflow-hidden ${
            panelOpen && effectiveDockMode === 'side' ? 'flex-row' : 'flex-col'
          }`}
        >
          <RoleplayWorkspace
            osceCase={activeCase}
            rubricConfig={store.rubricConfig}
            engineState={engineState}
            onEngineStateChange={setEngineState}
            onSessionFinalized={handleSessionFinalized}
            onResetSession={handleResetSession}
            sessionMode={activeSessionMode}
            scratchpadText={scratchpadText}
            isFreeContinueMode={freeContinueMode}
            isSubmitted={Boolean(reviewFinalized)}
            onOpenReview={reviewFinalized ? () => setReviewOpen(true) : undefined}
            onContinueFreeText={() => setFreeContinueMode(true)}
            className="min-h-0 min-w-0 flex-1"
          />

          {panelOpen ? (
            <QuizPanelShell
              dockMode={panelLayout.dockMode}
              effectiveDockMode={effectiveDockMode}
              collapsed={panelLayout.collapsed}
              sideWidth={panelLayout.sideWidth}
              bottomHeight={panelLayout.bottomHeight}
              floatRect={panelLayout.floatRect}
              containerRef={stageRef}
              title={reviewFinalized ? 'Bản nháp & Kết quả' : 'Bản nháp & Gợi ý'}
              compactSummary={
                reviewFinalized
                  ? `Trạm ${activeCase.station} · ${formatScore10(
                      scaleScoreTo10(
                        engineState.rubricState.totalScore,
                        engineState.rubricState.maxScore,
                        engineState.patientMood.scoreDelta10,
                      ).finalScore10,
                    )}/10đ`
                    : activeSessionMode === 'exam'
                    ? `Trạm ${activeCase.station} · Thi ngẫu nhiên`
                    : `Trạm ${activeCase.station} · Phần học`
              }
              onChangeDockMode={panelLayout.setDockMode}
              onToggleCollapsed={panelLayout.toggleCollapsed}
              onResizeSide={panelLayout.setSideWidth}
              onResizeBottom={panelLayout.setBottomHeight}
              onChangeFloatRect={panelLayout.setFloatRect}
              onResetLayout={panelLayout.resetPanelLayout}
              onClose={() => setPanelOpen(false)}
              closeTitle="Ẩn khung bên"
            >
              <StationChecklistPanel
                osceCase={activeCase}
                rubricState={engineState.rubricState}
                rubricConfig={store.rubricConfig}
                isSubmitted={Boolean(reviewFinalized)}
                sessionMode={activeSessionMode}
                scratchpadText={scratchpadText}
                onScratchpadChange={setScratchpadText}
                patientMood={engineState.patientMood}
              />
            </QuizPanelShell>
          ) : null}
        </section>
      ) : (
        <main className="min-h-0 flex-1 overflow-y-auto p-3 sm:p-5">
          <div className="mx-auto max-w-4xl space-y-4">
            {notice ? (
              <div
                className={`flex items-start justify-between gap-2 rounded-xl border px-3 py-2 text-xs ${
                  notice.kind === 'err'
                    ? 'border-rose-500/40 bg-rose-500/10 text-rose-200'
                    : notice.kind === 'ok'
                      ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-200'
                      : 'border-sky-500/40 bg-sky-500/10 text-sky-100'
                }`}
              >
                <span>{notice.text}</span>
                <button
                  type="button"
                  onClick={() => setNotice(null)}
                  className="shrink-0 text-[10px] font-semibold underline opacity-80 hover:opacity-100"
                >
                  Đóng
                </button>
              </div>
            ) : null}

            {/* Station Overview */}
            <div className="rounded-2xl border border-slate-800 bg-[#0f1623] p-4">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <h2 className="text-base font-bold text-slate-100">{stationMeta.label}</h2>
                  <p className="mt-1 text-xs text-slate-400">{stationMeta.description}</p>
                </div>
                <span className="rounded-full border border-[#7DD1FF]/35 bg-[#7DD1FF]/10 px-2.5 py-0.5 text-[11px] font-semibold text-[#7DD1FF]">
                  06:00 · Đồng hồ: {store.rubricConfig.showTimer ? 'HIỆN' : 'ẨN'} · BN trả lời: {store.rubricConfig.deductTimeOnPatientReply !== false ? 'theo mục' : '0s'} · GK: 0s
                </span>
              </div>
            </div>

            {/* Global Settings for ALL 3 Stations (set BEFORE entering a station) */}
            <section className="rounded-2xl border border-slate-800 bg-[#0f1623] p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-[#7DD1FF]">
                    <Settings2 className="h-3.5 w-3.5" />
                    Cài đặt chung cho cả 3 trạm (chọn trước khi thi)
                  </h3>
                  <p className="mt-0.5 text-[11px] text-slate-400">
                    Điểm số, đúng thứ tự và lượt hỏi lặp chỉ hiện sau khi hết 6 phút hoặc nộp bài; chính sách hỏi muộn luôn hiển thị nhắc trước.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => handleRubricConfigChange({ ...DEFAULT_RUBRIC_CONFIG })}
                  className="rounded-lg border border-slate-700 bg-[#0b0f17] px-2.5 py-1 text-[11px] text-slate-300 hover:border-[#7DD1FF]/50 hover:text-[#7DD1FF]"
                >
                  Đặt mặc định
                </button>
              </div>

              <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                <div className="space-y-1.5 rounded-xl border border-slate-800 bg-[#0b0f17] p-3">
                  <div className="text-[11px] font-semibold text-slate-200">
                    Chính sách hỏi muộn
                  </div>
                  <div className="grid grid-cols-3 gap-1">
                    {(
                      [
                        { value: 'deduct', label: 'Trừ điểm' },
                        { value: 'ignore', label: 'Bỏ qua' },
                        { value: 'full', label: 'Đủ điểm' },
                      ] as Array<{ value: LateOrderPolicy; label: string }>
                    ).map((opt) => (
                      <button
                        key={opt.value}
                        type="button"
                        onClick={() =>
                          handleRubricConfigChange({
                            ...store.rubricConfig,
                            latePolicy: opt.value,
                          })
                        }
                        className={`rounded-lg px-2 py-1.5 text-[11px] font-semibold transition ${
                          store.rubricConfig.latePolicy === opt.value
                            ? 'bg-[#7DD1FF]/20 text-[#7DD1FF] ring-1 ring-[#7DD1FF]/60'
                            : 'text-slate-400 hover:bg-slate-800 hover:text-slate-200'
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                  {store.rubricConfig.latePolicy === 'deduct' ? (
                    <label className="block pt-1">
                      <div className="flex justify-between text-[10px] text-slate-400">
                        <span>Tỉ lệ trừ khi hỏi muộn</span>
                        <span className="font-mono font-bold text-[#7DD1FF]">
                          -{Math.round(store.rubricConfig.defaultLatePenaltyRatio * 100)}%
                        </span>
                      </div>
                      <input
                        type="range"
                        min={0}
                        max={100}
                        step={5}
                        value={Math.round(store.rubricConfig.defaultLatePenaltyRatio * 100)}
                        onChange={(e) =>
                          handleRubricConfigChange({
                            ...store.rubricConfig,
                            defaultLatePenaltyRatio: Number(e.target.value) / 100,
                          })
                        }
                        className="mt-1 w-full accent-[#7DD1FF]"
                      />
                    </label>
                  ) : null}
                </div>

                <div className="space-y-2 rounded-xl border border-slate-800 bg-[#0b0f17] p-3 text-[11px]">
                  <label className="flex cursor-pointer items-center justify-between gap-2 text-slate-200">
                    <span className="inline-flex items-center gap-1.5">
                      {store.rubricConfig.showTimer ? (
                        <Eye className="h-3.5 w-3.5 text-[#7DD1FF]" aria-hidden="true" />
                      ) : (
                        <EyeOff className="h-3.5 w-3.5 text-slate-400" aria-hidden="true" />
                      )}
                      Hiện đồng hồ đếm ngược (06:00)
                    </span>
                    <input
                      type="checkbox"
                      checked={store.rubricConfig.showTimer === true}
                      onChange={(e) =>
                        handleRubricConfigChange({
                          ...store.rubricConfig,
                          showTimer: e.target.checked,
                        })
                      }
                      className="h-4 w-4 accent-[#7DD1FF]"
                    />
                  </label>
                  <label className="flex cursor-pointer items-center justify-between gap-2 text-slate-200">
                    <span className="inline-flex items-center gap-1.5">
                      <Clock className="h-3.5 w-3.5 text-amber-300" aria-hidden="true" />
                      BN trả lời trừ giây theo phần khai thác (GK: 0s)
                    </span>
                    <input
                      type="checkbox"
                      checked={store.rubricConfig.deductTimeOnPatientReply !== false}
                      onChange={(e) =>
                        handleRubricConfigChange({
                          ...store.rubricConfig,
                          deductTimeOnPatientReply: e.target.checked,
                        })
                      }
                      className="h-4 w-4 accent-[#7DD1FF]"
                    />
                  </label>
                  <label className="flex cursor-pointer items-center justify-between gap-2 text-slate-200">
                    <span>Cho phép nhiều ý / 1 tin nhắn</span>
                    <input
                      type="checkbox"
                      checked={store.rubricConfig.allowMultiIntentPerMessage}
                      onChange={(e) =>
                        handleRubricConfigChange({
                          ...store.rubricConfig,
                          allowMultiIntentPerMessage: e.target.checked,
                        })
                      }
                      className="h-4 w-4 accent-[#7DD1FF]"
                    />
                  </label>
                  <label className="flex cursor-pointer items-center justify-between gap-2 text-slate-200">
                    <span>Gợi ý bước tiếp theo (2–3 từ)</span>
                    <input
                      type="checkbox"
                      checked={store.rubricConfig.hintsEnabled}
                      onChange={(e) =>
                        handleRubricConfigChange({
                          ...store.rubricConfig,
                          hintsEnabled: e.target.checked,
                        })
                      }
                      className="h-4 w-4 accent-[#7DD1FF]"
                    />
                  </label>
                </div>

                <div className="flex flex-col justify-center rounded-xl border border-slate-800 bg-[#0b0f17] p-3">
                  <div className="flex items-center justify-between text-[11px]">
                    <span className="font-medium text-slate-200">Ngưỡng khớp từ khóa</span>
                    <span className="font-mono font-bold text-[#7DD1FF]">
                      {store.rubricConfig.matchThreshold.toFixed(2)}
                    </span>
                  </div>
                  <input
                    type="range"
                    min={0.3}
                    max={0.95}
                    step={0.05}
                    value={store.rubricConfig.matchThreshold}
                    onChange={(e) =>
                      handleRubricConfigChange({
                        ...store.rubricConfig,
                        matchThreshold: Number(e.target.value),
                      })
                    }
                    className="mt-2 w-full accent-[#7DD1FF]"
                  />
                  <span
                    className={`mt-1 text-[10px] ${
                      store.rubricConfig.matchThreshold < 0.5
                        ? 'font-semibold text-amber-300'
                        : 'text-slate-500'
                    }`}
                  >
                    {store.rubricConfig.matchThreshold < 0.5
                      ? 'Cảnh báo: ngưỡng < 0.50 dễ nhận nhầm ý! Bấm "Đặt mặc định" về 0.60.'
                      : 'Khuyên dùng: 0.55–0.60 (thấp quá dễ nhận nhầm).'}
                  </span>
                </div>
              </div>
            </section>

            {/* Station Cases */}
            {selectedStation === 1 ? (
              <div className="space-y-4">
                {/* Bộ chuyển Phần học (8 triệu chứng × 2 ca) vs Phần thi (Ngẫu nhiên 1/16 ẩn danh) */}
                <div className="grid grid-cols-2 gap-2 rounded-2xl border border-slate-800 bg-[#0f1623] p-1.5">
                  <button
                    type="button"
                    onClick={() => setStation1Tab('study')}
                    className={`flex flex-col items-center justify-center rounded-xl px-3 py-2.5 text-center transition ${
                      station1Tab === 'study'
                        ? 'bg-[#7DD1FF]/20 text-[#7DD1FF] ring-1 ring-[#7DD1FF]/60'
                        : 'text-slate-300 hover:bg-slate-800/60'
                    }`}
                  >
                    <span className="text-xs font-bold sm:text-sm">Phần học</span>
                    <span className="text-[10px] opacity-80">
                      Chọn 1 trong 8 triệu chứng (×2 ca khác biệt)
                    </span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setStation1Tab('exam')}
                    className={`flex flex-col items-center justify-center rounded-xl px-3 py-2.5 text-center transition ${
                      station1Tab === 'exam'
                        ? 'bg-violet-500/25 text-violet-200 ring-1 ring-violet-400/60'
                        : 'text-slate-300 hover:bg-slate-800/60'
                    }`}
                  >
                    <span className="inline-flex items-center gap-1.5 text-xs font-bold sm:text-sm">
                      <Shuffle className="h-3.5 w-3.5" aria-hidden="true" />
                      Phần thi
                    </span>
                    <span className="text-[10px] opacity-80">
                      Ngẫu nhiên ẩn danh 1 / {pool16Cases.length} tình huống
                    </span>
                  </button>
                </div>

                {station1Tab === 'exam' ? (
                  <section className="rounded-2xl border border-violet-400/40 bg-gradient-to-br from-violet-950/35 to-[#0f1623] p-5">
                    <div className="mx-auto max-w-xl space-y-4 text-center">
                      <span className="inline-flex items-center gap-1.5 rounded-full border border-violet-400/40 bg-violet-500/15 px-3 py-1 text-[11px] font-semibold text-violet-200">
                        <Shuffle className="h-3.5 w-3.5" aria-hidden="true" />
                        Chế độ thi thực tế · {pool16Cases.length} tình huống ẩn danh
                      </span>
                      <h3 className="text-lg font-bold text-slate-100">
                        Trạm 1 · Thi ngẫu nhiên (không biết trước đề)
                      </h3>
                      <p className="text-xs leading-relaxed text-slate-300">
                        Hệ thống sẽ bốc ngẫu nhiên <strong>1 trong 16 tình huống</strong> (8 triệu chứng × 2 ca A/B khác biệt hoàn toàn về tuổi, nghề, địa chỉ; mỗi ca có <strong>2 triệu chứng chính</strong> đi kèm hợp lý). Trong lúc thi bạn sẽ <strong>không thấy tên bệnh nhân hay triệu chứng</strong>, không có gợi ý, không tạm dừng. Đúng phút thứ <strong>06:00</strong> phiên tự động kết thúc, mở báo cáo đánh giá &amp; bật nhãn tốt/xấu/hỏi lặp ngay trên từng tin nhắn.
                      </p>

                      <div className="flex flex-wrap justify-center gap-2 pt-1">
                        <button
                          type="button"
                          onClick={() =>
                            handleRubricConfigChange({
                              ...store.rubricConfig,
                              showTimer: !store.rubricConfig.showTimer,
                            })
                          }
                          className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-semibold transition ${
                            store.rubricConfig.showTimer
                              ? 'border-[#7DD1FF]/55 bg-[#7DD1FF]/15 text-[#7DD1FF]'
                              : 'border-slate-700 bg-[#0b0f17] text-slate-200 hover:border-slate-500'
                          }`}
                        >
                          {store.rubricConfig.showTimer ? (
                            <>
                              <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                              Hiện đồng hồ: ĐANG BẬT
                            </>
                          ) : (
                            <>
                              <EyeOff className="h-3.5 w-3.5" aria-hidden="true" />
                              Ẩn đồng hồ (thi thực tế): MẶC ĐỊNH
                            </>
                          )}
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            handleRubricConfigChange({
                              ...store.rubricConfig,
                              deductTimeOnPatientReply:
                                store.rubricConfig.deductTimeOnPatientReply === false,
                            })
                          }
                          className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-semibold transition ${
                            store.rubricConfig.deductTimeOnPatientReply !== false
                              ? 'border-amber-400/50 bg-amber-500/15 text-amber-200'
                              : 'border-slate-700 bg-[#0b0f17] text-slate-400'
                          }`}
                        >
                          <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                          BN trả lời theo mục:{' '}
                          {store.rubricConfig.deductTimeOnPatientReply !== false ? 'BẬT' : 'TẮT'}
                        </button>
                      </div>

                      <div className="pt-2">
                        <button
                          type="button"
                          onClick={startRandomExamSession}
                          disabled={pool16Cases.length === 0}
                          className="inline-flex min-h-[46px] items-center justify-center gap-2 rounded-2xl bg-violet-400 px-6 py-3 text-sm font-bold text-slate-950 shadow-lg transition hover:bg-violet-300 disabled:opacity-45"
                        >
                          <Shuffle className="h-4 w-4" aria-hidden="true" />
                          Bắt đầu thi ngẫu nhiên (1/{pool16Cases.length})
                        </button>
                      </div>
                    </div>
                  </section>
                ) : (
                  <div className="space-y-4">
                    {/* Lưới chọn 1 trong 8 triệu chứng */}
                    <section className="space-y-2">
                      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                        <span className="font-semibold text-slate-200">
                          Chọn 1 trong 8 triệu chứng chính ({pool16Cases.length} ca)
                        </span>
                        <span className="text-[11px] text-slate-400">
                          Mỗi triệu chứng có 2 ca A/B khác biệt hoàn toàn hành chính &amp; bệnh cảnh
                        </span>
                      </div>
                      <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                        {SYMPTOM_ORDER.map((symKey) => {
                          const meta = SYMPTOM_META[symKey];
                          const active = selectedSymptom === symKey;
                          const count = pool16Cases.filter((c) => c.primarySymptom === symKey).length;
                          return (
                            <button
                              key={symKey}
                              type="button"
                              onClick={() => setSelectedSymptom(symKey)}
                              className={`flex flex-col items-start gap-1 rounded-xl border p-3 text-left transition ${
                                active
                                  ? 'border-[#7DD1FF]/70 bg-[#7DD1FF]/15 text-[#7DD1FF]'
                                  : 'border-slate-800 bg-[#0f1623] text-slate-200 hover:border-slate-600'
                              }`}
                            >
                              <div className="flex w-full items-center justify-between gap-1">
                                <span className="text-xs font-bold">{meta.label}</span>
                                <span className="rounded bg-slate-800/80 px-1.5 py-0.5 font-mono text-[10px] text-slate-300">
                                  {count} ca
                                </span>
                              </div>
                            </button>
                          );
                        })}
                      </div>
                    </section>

                    {/* 2 ca A & B của triệu chứng đang chọn */}
                    <div className="grid gap-3 sm:grid-cols-2">
                      {selectedSymptomCases.map((c) => {
                        const patientAskCount = c.facts.filter(
                          (f) => (f.direction ?? 'doctor_asks') === 'patient_asks',
                        ).length;
                        const isRetired = c.facts.some((f) => f.id === 'b3_nghe_truoc_huu');
                        const isCustom = customCaseIdSet.has(c.caseId);
                        return (
                          <article
                            key={c.caseId}
                            className="flex flex-col justify-between gap-3 rounded-2xl border border-slate-800 bg-[#0f1623] p-4 transition hover:border-[#7DD1FF]/45"
                          >
                            <div>
                              <div className="flex items-start justify-between gap-2">
                                <div className="flex flex-wrap items-center gap-1.5">
                                  <span className="rounded bg-[#7DD1FF]/15 px-1.5 py-0.5 font-mono text-[10px] font-bold text-[#7DD1FF]">
                                    Ca {c.caseVariant ?? '·'}
                                  </span>
                                  <h3 className="text-sm font-semibold text-slate-100">
                                    {SYMPTOM_META[selectedSymptom].label}
                                    {c.secondarySymptom
                                      ? ` + ${SYMPTOM_META[c.secondarySymptom].label}`
                                      : ''}{' '}
                                    · {c.patientProfile.displayName}
                                  </h3>
                                </div>
                                <span className="shrink-0 rounded bg-slate-800 px-1.5 py-0.5 font-mono text-[10px] text-slate-300">
                                  {formatClockSec(c.durationSec)}
                                </span>
                              </div>
                              <p className="mt-1.5 text-xs text-slate-400">
                                {c.patientProfile.personaNote}
                              </p>
                              <div className="mt-2 flex flex-wrap gap-1.5 text-[10px]">
                                <span className="rounded-full border border-slate-700 bg-[#0b0f17] px-2 py-0.5 text-slate-300">
                                  {c.facts.length} mục bảng kiểm
                                </span>
                                {isRetired ? (
                                  <span className="rounded-full border border-amber-400/40 bg-amber-500/15 px-2 py-0.5 text-amber-200">
                                    Nghỉ hưu (hỏi việc trước hưu)
                                  </span>
                                ) : null}
                                {patientAskCount > 0 ? (
                                  <span className="rounded-full border border-violet-400/40 bg-violet-500/15 px-2 py-0.5 text-violet-200">
                                    {patientAskCount} câu BN hỏi lại
                                  </span>
                                ) : null}
                                {c.forbiddenRules && c.forbiddenRules.length > 0 ? (
                                  <span className="rounded-full border border-rose-400/40 bg-rose-500/15 px-2 py-0.5 text-rose-200">
                                    Có quy tắc chống hỏi sai
                                  </span>
                                ) : null}
                              </div>
                            </div>

                            <div className="flex flex-wrap items-center gap-1.5 pt-1">
                              <button
                                type="button"
                                onClick={() => setSampleScriptCase(c)}
                                title="Đọc kịch bản mẫu & khung cần hỏi trước khi vào học"
                                className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-[#7DD1FF]/45 bg-[#7DD1FF]/10 px-3 py-2 text-xs font-semibold text-[#7DD1FF] transition hover:bg-[#7DD1FF]/20"
                              >
                                <BookOpen className="h-3.5 w-3.5" aria-hidden="true" />
                                Kịch bản mẫu
                              </button>
                              <button
                                type="button"
                                onClick={() => startCaseSession(c, 'study')}
                                className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-[#7DD1FF] px-3 py-2 text-xs font-bold text-slate-950 transition hover:bg-sky-300"
                              >
                                <Play className="h-3.5 w-3.5" />
                                Vào học Ca {c.caseVariant ?? ''}
                              </button>
                              {import.meta.env.DEV ? (
                                <>
                                  <button
                                    type="button"
                                    onClick={() => setLinterCase(c)}
                                    title="Kiểm tra lỗi bảng kiểm & Dry-run matcher"
                                    className="inline-flex items-center justify-center rounded-xl border border-slate-700 bg-[#0b0f17] p-2 text-emerald-300 hover:border-emerald-400/50"
                                  >
                                    <ShieldCheck className="h-3.5 w-3.5" />
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setEditingCase(c);
                                      setBuilderOpen(true);
                                    }}
                                    title="Chỉnh sửa ca bệnh / bảng kiểm"
                                    className="inline-flex items-center justify-center rounded-xl border border-slate-700 bg-[#0b0f17] p-2 text-slate-300 hover:border-[#7DD1FF]/50 hover:text-[#7DD1FF]"
                                  >
                                    <Edit3 className="h-3.5 w-3.5" />
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => downloadJson(`${c.caseId}.json`, c)}
                                    title="Xuất JSON"
                                    className="inline-flex items-center justify-center rounded-xl border border-slate-700 bg-[#0b0f17] p-2 text-slate-300 hover:border-[#7DD1FF]/50 hover:text-[#7DD1FF]"
                                  >
                                    <Download className="h-3.5 w-3.5" />
                                  </button>
                                </>
                              ) : null}
                              {isCustom ? (
                                <button
                                  type="button"
                                  onClick={() => handleDeleteCase(c.caseId)}
                                  title="Xóa tình huống"
                                  className="inline-flex items-center justify-center rounded-xl border border-slate-700 bg-[#0b0f17] p-2 text-slate-400 hover:border-rose-400/50 hover:text-rose-300"
                                >
                                  <Trash2 className="h-3.5 w-3.5" />
                                </button>
                              ) : null}
                            </div>
                          </article>
                        );
                      })}
                    </div>

                    {/* 4 tình huống ghép 2 triệu chứng tham khảo thêm (chỉ hiện khi chạy local) */}
                    {import.meta.env.DEV && legacyStation1Cases.length > 0 ? (
                      <section className="rounded-2xl border border-slate-800 bg-[#0f1623]/70">
                        <button
                          type="button"
                          onClick={() => setShowLegacyDualCases((v) => !v)}
                          className="flex w-full items-center justify-between px-4 py-3 text-left text-xs font-semibold text-slate-300 hover:text-slate-100"
                        >
                          <span>
                            Ca luyện tập bổ sung ngoài bộ 16 ca chính thức ({legacyStation1Cases.length} ca cũ — không vào phần thi ngẫu nhiên 1/16)
                          </span>
                          {showLegacyDualCases ? (
                            <ChevronUp className="h-4 w-4" aria-hidden="true" />
                          ) : (
                            <ChevronDown className="h-4 w-4" aria-hidden="true" />
                          )}
                        </button>
                        {showLegacyDualCases ? (
                          <div className="grid gap-3 border-t border-slate-800 p-3 sm:grid-cols-2">
                            {legacyStation1Cases.map((c) => {
                              const isCustom = customCaseIdSet.has(c.caseId);
                              return (
                                <article
                                  key={c.caseId}
                                  className="flex flex-col justify-between gap-2 rounded-xl border border-slate-800 bg-[#0b0f17] p-3"
                                >
                                  <div>
                                    <h4 className="text-xs font-semibold text-slate-100">{c.title}</h4>
                                    <p className="mt-0.5 text-[11px] text-slate-400">
                                      BN: {c.patientProfile.displayName} · {c.facts.length} mục
                                    </p>
                                  </div>
                                  <div className="flex items-center gap-1.5">
                                    <button
                                      type="button"
                                      onClick={() => startCaseSession(c, 'study')}
                                      className="inline-flex flex-1 items-center justify-center gap-1 rounded-lg bg-slate-800 px-2.5 py-1.5 text-[11px] font-semibold text-[#7DD1FF] hover:bg-slate-700"
                                    >
                                      <Play className="h-3 w-3" />
                                      Luyện ca này
                                    </button>
                                    {import.meta.env.DEV ? (
                                      <button
                                        type="button"
                                        onClick={() => downloadJson(`${c.caseId}.json`, c)}
                                        className="rounded-lg border border-slate-700 p-1.5 text-slate-300 hover:border-[#7DD1FF]/50"
                                      >
                                        <Download className="h-3 w-3" />
                                      </button>
                                    ) : null}
                                    {isCustom ? (
                                      <button
                                        type="button"
                                        onClick={() => handleDeleteCase(c.caseId)}
                                        className="rounded-lg border border-slate-700 p-1.5 text-slate-400 hover:text-rose-300"
                                      >
                                        <Trash2 className="h-3 w-3" />
                                      </button>
                                    ) : null}
                                  </div>
                                </article>
                              );
                            })}
                          </div>
                        ) : null}
                      </section>
                    ) : null}
                  </div>
                )}
              </div>
            ) : selectedStation === 2 ? (
              <div className="space-y-4">
                <div className="grid grid-cols-2 gap-2 rounded-2xl border border-slate-800 bg-[#0f1623] p-1.5">
                  <button
                    type="button"
                    onClick={() => setStation2Tab('study')}
                    className={`flex flex-col items-center justify-center rounded-xl px-3 py-2.5 text-center transition ${
                      station2Tab === 'study'
                        ? 'bg-[#7DD1FF]/20 text-[#7DD1FF] ring-1 ring-[#7DD1FF]/60'
                        : 'text-slate-300 hover:bg-slate-800/60'
                    }`}
                  >
                    <span className="text-xs font-bold sm:text-sm">Phần học</span>
                    <span className="text-[10px] opacity-80">
                      5 ca chính thức (TH2, TH4, TH5, TH7, TH10) · Hồ sơ &amp; Kịch bản mẫu
                    </span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setStation2Tab('exam')}
                    className={`flex flex-col items-center justify-center rounded-xl px-3 py-2.5 text-center transition ${
                      station2Tab === 'exam'
                        ? 'bg-violet-500/25 text-violet-200 ring-1 ring-violet-400/60'
                        : 'text-slate-300 hover:bg-slate-800/60'
                    }`}
                  >
                    <span className="inline-flex items-center gap-1.5 text-xs font-bold sm:text-sm">
                      <Shuffle className="h-3.5 w-3.5" aria-hidden="true" />
                      Phần thi
                    </span>
                    <span className="text-[10px] opacity-80">
                      Bốc ngẫu nhiên 1 / {station2PoolCases.length || stationCases.length} tình huống
                    </span>
                  </button>
                </div>

                {station2Tab === 'exam' ? (
                  <section className="rounded-2xl border border-violet-400/40 bg-gradient-to-br from-violet-950/35 to-[#0f1623] p-5">
                    <div className="mx-auto max-w-xl space-y-4 text-center">
                      <span className="inline-flex items-center gap-1.5 rounded-full border border-violet-400/40 bg-violet-500/15 px-3 py-1 text-[11px] font-semibold text-violet-200">
                        <Shuffle className="h-3.5 w-3.5" aria-hidden="true" />
                        Chế độ thi thực tế · {station2PoolCases.length} ca thi chính thức
                      </span>
                      <h3 className="text-lg font-bold text-slate-100">
                        Trạm 2 · Thi ngẫu nhiên (Cung cấp thông tin)
                      </h3>
                      <p className="text-xs leading-relaxed text-slate-300">
                        Hệ thống bốc ngẫu nhiên <strong>1 trong 5 tình huống thi chính thức</strong> (TH2, TH4, TH5, TH7, TH10). Vào phòng thi bạn đọc tình huống đề bài, giao tiếp tự do giải thích kết quả, xử lý câu hỏi xoáy &amp; 2 câu phát sinh của người bệnh (trọng số <strong>x2</strong>), kiểm tra <strong>Teach-back</strong> và kết thúc đúng hướng xử trí trong <strong>06:00</strong>.
                      </p>
                      <div className="flex flex-wrap justify-center gap-2 pt-1">
                        <button
                          type="button"
                          onClick={() =>
                            handleRubricConfigChange({
                              ...store.rubricConfig,
                              showTimer: !store.rubricConfig.showTimer,
                            })
                          }
                          className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-semibold transition ${
                            store.rubricConfig.showTimer
                              ? 'border-[#7DD1FF]/55 bg-[#7DD1FF]/15 text-[#7DD1FF]'
                              : 'border-slate-700 bg-[#0b0f17] text-slate-200 hover:border-slate-500'
                          }`}
                        >
                          {store.rubricConfig.showTimer ? (
                            <>
                              <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                              Hiện đồng hồ: ĐANG BẬT
                            </>
                          ) : (
                            <>
                              <EyeOff className="h-3.5 w-3.5" aria-hidden="true" />
                              Ẩn đồng hồ (thi thực tế): MẶC ĐỊNH
                            </>
                          )}
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            handleRubricConfigChange({
                              ...store.rubricConfig,
                              deductTimeOnPatientReply:
                                store.rubricConfig.deductTimeOnPatientReply === false,
                            })
                          }
                          className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-semibold transition ${
                            store.rubricConfig.deductTimeOnPatientReply !== false
                              ? 'border-amber-400/50 bg-amber-500/15 text-amber-200'
                              : 'border-slate-700 bg-[#0b0f17] text-slate-400'
                          }`}
                        >
                          <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                          BN trả lời theo mục:{' '}
                          {store.rubricConfig.deductTimeOnPatientReply !== false ? 'BẬT' : 'TẮT'}
                        </button>
                      </div>
                      <div className="pt-2">
                        <button
                          type="button"
                          onClick={startRandomStation2Exam}
                          disabled={station2PoolCases.length === 0 && stationCases.length === 0}
                          className="inline-flex min-h-[46px] items-center justify-center gap-2 rounded-2xl bg-violet-400 px-6 py-3 text-sm font-bold text-slate-950 shadow-lg transition hover:bg-violet-300 disabled:opacity-45"
                        >
                          <Shuffle className="h-4 w-4" aria-hidden="true" />
                          Bắt đầu thi ngẫu nhiên (1/{station2PoolCases.length || stationCases.length})
                        </button>
                      </div>
                    </div>
                  </section>
                ) : (
                  <div className="grid gap-3 sm:grid-cols-2">
                    {stationCases.map((c) => {
                      const code = c.station2Code;
                      const feed = code ? STATION2_STUDY_FEEDS[code] : null;
                      const patientAskCount = c.facts.filter(
                        (f) => (f.direction ?? 'doctor_asks') === 'patient_asks',
                      ).length;
                      return (
                        <article
                          key={c.caseId}
                          className="flex flex-col justify-between gap-3 rounded-2xl border border-slate-800 bg-[#0f1623] p-4 transition hover:border-[#7DD1FF]/45"
                        >
                          <div>
                            <div className="flex items-start justify-between gap-2">
                              <div className="flex flex-wrap items-center gap-1.5">
                                {code ? (
                                  <span className="rounded bg-[#7DD1FF]/15 px-1.5 py-0.5 font-mono text-[10px] font-bold text-[#7DD1FF]">
                                    {code}
                                  </span>
                                ) : null}
                                <h3 className="text-sm font-semibold text-slate-100">
                                  {c.title}
                                </h3>
                              </div>
                              <span className="shrink-0 rounded bg-slate-800 px-1.5 py-0.5 font-mono text-[10px] text-slate-300">
                                {formatClockSec(c.durationSec)}
                              </span>
                            </div>
                            <p className="mt-1.5 text-xs text-slate-300">
                              {feed ? feed.vitalMessage : c.patientProfile.personaNote}
                            </p>
                            <div className="mt-2 flex flex-wrap gap-1.5 text-[10px]">
                              <span className="rounded-full border border-slate-700 bg-[#0b0f17] px-2 py-0.5 text-slate-300">
                                {c.facts.length} mục bảng kiểm
                              </span>
                              {patientAskCount > 0 ? (
                                <span className="rounded-full border border-violet-400/40 bg-violet-500/15 px-2 py-0.5 text-violet-200">
                                  Q&amp;A x2 ({patientAskCount} câu hỏi lại)
                                </span>
                              ) : null}
                              <span className="rounded-full border border-amber-400/35 bg-amber-500/10 px-2 py-0.5 text-amber-200">
                                Bắt thuật ngữ &amp; lỗi kết thúc
                              </span>
                            </div>
                          </div>

                          <div className="flex flex-wrap items-center gap-1.5 pt-1">
                            {c.isStation2Pool ? (
                              <button
                                type="button"
                                onClick={() => setS2StudyCase(c)}
                                title="Đọc hồ sơ kiến thức 8 thẻ & kịch bản mẫu 13 lượt trước khi vào học"
                                className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-[#7DD1FF]/45 bg-[#7DD1FF]/10 px-3 py-2 text-xs font-semibold text-[#7DD1FF] transition hover:bg-[#7DD1FF]/20"
                              >
                                <BookOpen className="h-3.5 w-3.5" aria-hidden="true" />
                                Hồ sơ &amp; Mẫu
                              </button>
                            ) : null}
                            <button
                              type="button"
                              onClick={() => startCaseSession(c, 'study')}
                              className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-[#7DD1FF] px-3 py-2 text-xs font-bold text-slate-950 transition hover:bg-sky-300"
                            >
                              <Play className="h-3.5 w-3.5" />
                              Vào học
                            </button>
                          </div>
                        </article>
                      );
                    })}
                  </div>
                )}
              </div>
            ) : selectedStation === 3 ? (
              <div className="space-y-4">
                <div className="grid grid-cols-2 gap-2 rounded-2xl border border-slate-800 bg-[#0f1623] p-1.5">
                  <button
                    type="button"
                    onClick={() => setStation3Tab('study')}
                    className={`flex flex-col items-center justify-center rounded-xl px-3 py-2.5 text-center transition ${
                      station3Tab === 'study'
                        ? 'bg-[#7DD1FF]/20 text-[#7DD1FF] ring-1 ring-[#7DD1FF]/60'
                        : 'text-slate-300 hover:bg-slate-800/60'
                    }`}
                  >
                    <span className="text-xs font-bold sm:text-sm">Phần học</span>
                    <span className="text-[10px] opacity-80">
                      Ôn 19 TCN &amp; {STATION3_CASES.length} tình huống mới
                    </span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setStation3Tab('exam')}
                    className={`flex flex-col items-center justify-center rounded-xl px-3 py-2.5 text-center transition ${
                      station3Tab === 'exam'
                        ? 'bg-violet-500/25 text-violet-200 ring-1 ring-violet-400/60'
                        : 'text-slate-300 hover:bg-slate-800/60'
                    }`}
                  >
                    <span className="inline-flex items-center gap-1.5 text-xs font-bold sm:text-sm">
                      <Shuffle className="h-3.5 w-3.5" aria-hidden="true" />
                      Phần thi
                    </span>
                    <span className="text-[10px] opacity-80">
                      Bốc ngẫu nhiên 1 / {STATION3_CASES.length} tình huống
                    </span>
                  </button>
                </div>

                {station3Tab === 'exam' ? (
                  <section className="rounded-2xl border border-violet-400/40 bg-gradient-to-br from-violet-950/35 to-[#0f1623] p-5 text-center">
                    <div className="mx-auto max-w-xl space-y-3">
                      <span className="inline-flex items-center gap-1.5 rounded-full border border-violet-400/40 bg-violet-500/15 px-3 py-1 text-[11px] font-semibold text-violet-200">
                        <Shuffle className="h-3.5 w-3.5" aria-hidden="true" />
                        Thi ngẫu nhiên · 1 / {STATION3_CASES.length} tình huống
                      </span>
                      <h3 className="text-lg font-bold text-slate-100">
                        Trạm 3 · Thi thực tế
                      </h3>
                      <p className="text-xs leading-relaxed text-slate-300">
                        Hệ thống bốc ngẫu nhiên <strong>1 trong {STATION3_CASES.length} tình huống</strong>. Bạn đọc đoạn văn + câu hỏi và tự trình bày (không bắt buộc đúng thứ tự, nói nhầm có thể nói lại). Giám khảo theo dõi và tạo áp lực thời gian khi cần.
                      </p>
                      <button
                        type="button"
                        onClick={() => {
                          const pool = STATION3_CASES.filter((c) => c.caseId !== lastS3ExamId);
                          const pickPool = pool.length > 0 ? pool : STATION3_CASES;
                          const picked = pickPool[Math.floor(Math.random() * pickPool.length)];
                          setLastS3ExamId(picked.caseId);
                          setActiveStation3Mode('exam');
                          setActiveStation3Case(picked);
                        }}
                        className="inline-flex min-h-[46px] items-center justify-center gap-2 rounded-2xl bg-violet-400 px-6 py-3 text-sm font-bold text-slate-950 shadow-lg transition hover:bg-violet-300"
                      >
                        <Shuffle className="h-4 w-4" aria-hidden="true" />
                        Bắt đầu thi ngẫu nhiên (1/{STATION3_CASES.length})
                      </button>
                    </div>
                  </section>
                ) : (
                  <div className="grid gap-3 sm:grid-cols-2">
                    {STATION3_CASES.map((c) => (
                      <article
                        key={c.caseId}
                        className="flex flex-col justify-between gap-3 rounded-2xl border border-slate-800 bg-[#0f1623] p-4 transition hover:border-[#7DD1FF]/45"
                      >
                        <div>
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <span className="rounded bg-[#7DD1FF]/15 px-1.5 py-0.5 font-mono text-[10px] font-bold text-[#7DD1FF]">
                              {c.code}
                            </span>
                            <span className="rounded-full border border-amber-400/35 bg-amber-500/10 px-2 py-0.5 text-[10px] text-amber-200">
                              {c.frequencyLabel}
                            </span>
                          </div>
                          <h4 className="mt-2 text-sm font-semibold text-slate-100">{c.title}</h4>
                        </div>
                        <div className="flex items-center gap-2 pt-1">
                          <button
                            type="button"
                            onClick={() => setS3SampleCase(c)}
                            className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-700 bg-[#0b0f17] px-3 py-2 text-xs font-semibold text-slate-200 hover:border-[#7DD1FF]/50 hover:text-[#7DD1FF]"
                          >
                            <BookOpen className="h-3.5 w-3.5" aria-hidden="true" />
                            Kịch bản mẫu
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setActiveStation3Mode('study');
                              setActiveStation3Case(c);
                            }}
                            className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-[#7DD1FF] px-3 py-2 text-xs font-bold text-slate-950 hover:bg-sky-300"
                          >
                            <Play className="h-3.5 w-3.5" aria-hidden="true" />
                            Vào học
                          </button>
                        </div>
                      </article>
                    ))}
                  </div>
                )}
              </div>
            ) : stationCases.length > 0 ? (
              <div className="grid gap-3 sm:grid-cols-2">
                {stationCases.map((c) => {
                  const patientAskCount = c.facts.filter(
                    (f) => (f.direction ?? 'doctor_asks') === 'patient_asks',
                  ).length;
                  const isCustom = customCaseIdSet.has(c.caseId);
                  return (
                    <article
                      key={c.caseId}
                      className="flex flex-col justify-between gap-3 rounded-2xl border border-slate-800 bg-[#0f1623] p-4 transition hover:border-[#7DD1FF]/45"
                    >
                      <div>
                        <div className="flex items-start justify-between gap-2">
                          <h3 className="text-sm font-semibold text-slate-100">{c.title}</h3>
                          <span className="shrink-0 rounded bg-slate-800 px-1.5 py-0.5 font-mono text-[10px] text-slate-300">
                            {formatClockSec(c.durationSec)}
                          </span>
                        </div>
                        <p className="mt-1 line-clamp-2 text-xs text-slate-400">
                          BN: {c.patientProfile.displayName} — &ldquo;{c.patientProfile.openingLine}&rdquo;
                        </p>
                        <div className="mt-2 flex flex-wrap gap-1.5 text-[10px]">
                          <span className="rounded-full border border-slate-700 bg-[#0b0f17] px-2 py-0.5 text-slate-300">
                            {c.facts.length} mục bảng kiểm
                          </span>
                          {patientAskCount > 0 ? (
                            <span className="rounded-full border border-violet-400/40 bg-violet-500/15 px-2 py-0.5 text-violet-200">
                              {patientAskCount} câu BN hỏi lại
                            </span>
                          ) : null}
                          {c.forbiddenRules && c.forbiddenRules.length > 0 ? (
                            <span className="rounded-full border border-rose-400/40 bg-rose-500/15 px-2 py-0.5 text-rose-200">
                              {c.forbiddenRules.length} quy tắc trừ điểm
                            </span>
                          ) : null}
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center gap-1.5 pt-1">
                        <button
                          type="button"
                          onClick={() => startCaseSession(c)}
                          className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-[#7DD1FF] px-3 py-2 text-xs font-bold text-slate-950 transition hover:bg-sky-300"
                        >
                          <Play className="h-3.5 w-3.5" />
                          Vào trạm
                        </button>
                        {import.meta.env.DEV ? (
                          <>
                            <button
                              type="button"
                              onClick={() => setLinterCase(c)}
                              title="Kiểm tra lỗi bảng kiểm & Dry-run matcher"
                              className="inline-flex items-center justify-center rounded-xl border border-slate-700 bg-[#0b0f17] p-2 text-emerald-300 hover:border-emerald-400/50"
                            >
                              <ShieldCheck className="h-3.5 w-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setEditingCase(c);
                                setBuilderOpen(true);
                              }}
                              title="Chỉnh sửa ca bệnh / bảng kiểm"
                              className="inline-flex items-center justify-center rounded-xl border border-slate-700 bg-[#0b0f17] p-2 text-slate-300 hover:border-[#7DD1FF]/50 hover:text-[#7DD1FF]"
                            >
                              <Edit3 className="h-3.5 w-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => downloadJson(`${c.caseId}.json`, c)}
                              title="Xuất JSON"
                              className="inline-flex items-center justify-center rounded-xl border border-slate-700 bg-[#0b0f17] p-2 text-slate-300 hover:border-[#7DD1FF]/50 hover:text-[#7DD1FF]"
                            >
                              <Download className="h-3.5 w-3.5" />
                            </button>
                          </>
                        ) : null}
                        {isCustom ? (
                          <button
                            type="button"
                            onClick={() => handleDeleteCase(c.caseId)}
                            title="Xóa tình huống"
                            className="inline-flex items-center justify-center rounded-xl border border-slate-700 bg-[#0b0f17] p-2 text-slate-400 hover:border-rose-400/50 hover:text-rose-300"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        ) : null}
                      </div>
                    </article>
                  );
                })}
              </div>
            ) : (
              <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-slate-700/80 bg-[#0f1623]/40 px-4 py-10 text-center">
                <FileJson className="h-9 w-9 text-slate-500" />
                <p className="mt-2 text-sm font-semibold text-slate-200">
                  Chưa có tình huống nào cho Trạm {selectedStation}
                </p>
                <p className="mt-1 max-w-md text-xs text-slate-400">
                  Repo giữ trống để tuân thủ quy tắc trung thực y khoa (không tự bịa ca bệnh). Bấm <strong>Tạo ca</strong> để dán danh sách ý vào bộ lọc đa đáp án, <strong>Nhập JSON</strong>, hoặc bấm <strong>So sánh A/B/C</strong> ở thanh trên để thử nghiệm ngay 4 engine!
                </p>
                <div className="mt-4 flex flex-wrap justify-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setEditingCase(null);
                      setBuilderOpen(true);
                    }}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-[#7DD1FF] px-3.5 py-2 text-xs font-bold text-slate-950 hover:bg-sky-300"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    Tạo ca từ bộ lọc ý
                  </button>
                  <button
                    type="button"
                    onClick={() => setLabCompareOpen(true)}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-violet-400/40 bg-violet-500/15 px-3.5 py-2 text-xs font-semibold text-violet-200 hover:bg-violet-500/25"
                  >
                    <FlaskConical className="h-3.5 w-3.5" />
                    Mở thử nghiệm A/B/C/Prod
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDownloadTemplate(selectedStation)}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-slate-700 bg-[#0b0f17] px-3.5 py-2 text-xs font-medium text-slate-200 hover:border-[#7DD1FF]/50 hover:text-[#7DD1FF]"
                  >
                    <Download className="h-3.5 w-3.5" />
                    Tải khuôn mẫu JSON
                  </button>
                </div>
              </div>
            )}

            {/* Weak Spots Summary Card moved near bottom (thu gọn mặc định) */}
            <WeakSpotsSummaryCard
              sessions={store.sessions}
              casesById={casesById}
              hideWhenEmpty
              defaultExpanded={false}
              onClearHistory={handleClearAllSessions}
              onSelectCase={(cid) => {
                const found = casesById.get(cid);
                if (found) startCaseSession(found);
              }}
            />

            {/* Recent completed sessions (xem lại & xóa) */}
            {store.sessions.length > 0 ? (
              <section className="rounded-2xl border border-slate-800 bg-[#0f1623] p-4">
                <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2">
                  <h3 className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-slate-400">
                    <History className="h-3.5 w-3.5 text-[#7DD1FF]" />
                    Lịch sử thi &amp; luyện tập ({store.sessions.length})
                  </h3>
                  <div className="flex flex-wrap items-center gap-1.5">
                    {store.sessions.length > 5 ? (
                      <button
                        type="button"
                        onClick={() => setShowAllSessions((prev) => !prev)}
                        className="rounded-lg border border-slate-700 bg-[#0b0f17] px-2 py-1 text-[11px] font-medium text-slate-300 hover:border-[#7DD1FF]/50 hover:text-[#7DD1FF]"
                      >
                        {showAllSessions ? 'Thu gọn' : `Xem tất cả (${store.sessions.length})`}
                      </button>
                    ) : null}
                    <button
                      type="button"
                      onClick={() => {
                        if (!confirmClearSessions) {
                          setConfirmClearSessions(true);
                          window.setTimeout(() => setConfirmClearSessions(false), 3500);
                          return;
                        }
                        handleClearAllSessions();
                      }}
                      className={`inline-flex items-center gap-1 rounded-lg border px-2 py-1 text-[11px] font-medium transition ${
                        confirmClearSessions
                          ? 'border-rose-400/70 bg-rose-500/20 text-rose-100'
                          : 'border-slate-700 bg-[#0b0f17] text-slate-400 hover:border-rose-400/50 hover:text-rose-200'
                      }`}
                    >
                      <Trash2 className="h-3 w-3" />
                      {confirmClearSessions ? 'Bấm lần nữa để xóa hết' : 'Xóa tất cả'}
                    </button>
                  </div>
                </div>
                <div className="space-y-1.5">
                  {(showAllSessions ? store.sessions : store.sessions.slice(0, 5)).map((s) => (
                    <div
                      key={s.sessionId}
                      className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-800 bg-[#0b0f17] px-3 py-2 text-xs"
                    >
                      <div className="min-w-0 flex-1">
                        <span className="mr-1.5 rounded bg-slate-800 px-1.5 py-0.5 font-mono text-[10px] text-[#7DD1FF]">
                          Trạm {s.station}
                        </span>
                        {s.mode === 'exam' ? (
                          <span className="mr-1.5 rounded border border-violet-400/35 bg-violet-500/15 px-1.5 py-0.5 text-[10px] text-violet-200">
                            Thi
                          </span>
                        ) : null}
                        <span className="font-medium text-slate-200">{s.caseTitle}</span>
                      </div>
                      <div className="flex flex-wrap items-center gap-2 font-mono text-[11px] text-slate-400">
                        <span className="text-[#7DD1FF]">
                          {formatScore10(
                            s.score10 ??
                              scaleScoreTo10(s.totalScore, s.maxScore, s.moodScoreDelta10 ?? 0)
                                .finalScore10,
                          )}
                          /10đ
                        </span>
                        {s.patientMood ? (
                          <span className={`inline-flex items-center gap-1 rounded-full border px-1.5 py-0.5 font-sans text-[10px] ${PATIENT_MOOD_META[s.patientMood.key].badgeClass}`}>
                            {PATIENT_MOOD_META[s.patientMood.key].emoji} {PATIENT_MOOD_META[s.patientMood.key].shortLabel}
                          </span>
                        ) : null}
                        {s.replyTimeDeductedSec ? (
                          <span className="text-amber-300">BN -{s.replyTimeDeductedSec}s</span>
                        ) : null}
                        <span>còn {formatClockSec(s.timeRemainingSec)}</span>
                        <button
                          type="button"
                          onClick={() => handleReviewPastSession(s)}
                          className="inline-flex items-center gap-1 rounded-lg border border-[#7DD1FF]/35 bg-[#7DD1FF]/10 px-2 py-1 font-sans text-[11px] font-medium text-[#7DD1FF] hover:bg-[#7DD1FF]/20"
                        >
                          <Eye className="h-3 w-3" />
                          Xem lại
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteSession(s.sessionId)}
                          title="Xóa phiên này"
                          className="inline-flex items-center justify-center rounded-lg border border-slate-700 bg-[#0f1623] p-1 text-slate-400 hover:border-rose-400/50 hover:text-rose-300"
                        >
                          <Trash2 className="h-3 w-3" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </section>
            ) : null}
          </div>
        </main>
      )}

      {/* Case Builder Modal */}
      <CaseBuilderModal
        isOpen={builderOpen}
        onClose={() => {
          setBuilderOpen(false);
          setEditingCase(null);
        }}
        initialCase={editingCase}
        defaultStation={selectedStation}
        onSaveCase={handleSaveCase}
      />

      {/* Bundle Share Modal */}
      <BundleShareModal
        isOpen={bundleOpen}
        onClose={() => setBundleOpen(false)}
        cases={store.customCases}
        onImportCases={handleImportBundleCases}
      />

      {/* Case Linter & Dry-Run Modal */}
      <CaseLinterModal
        isOpen={linterCase !== null}
        onClose={() => setLinterCase(null)}
        osceCase={linterCase}
      />

      {sampleScriptCase ? (
        <SampleScriptModal
          osceCase={sampleScriptCase}
          onClose={() => setSampleScriptCase(null)}
          onStartStudy={(c) => startCaseSession(c, 'study')}
        />
      ) : null}

      {s2StudyCase ? (
        <Station2StudyModal
          osceCase={s2StudyCase}
          onClose={() => setS2StudyCase(null)}
          onStartStudy={(c) => startCaseSession(c, 'study')}
        />
      ) : null}

      {s3SampleCase ? (
        <Station3SampleModal
          caseItem={s3SampleCase}
          onClose={() => setS3SampleCase(null)}
          onStartStudy={(c) => {
            setActiveStation3Mode('study');
            setActiveStation3Case(c);
          }}
        />
      ) : null}

      {/* Exam Circuit Modal */}
      <ExamCircuitModal
        isOpen={circuitModalOpen}
        cases={allCases}
        onClose={() => setCircuitModalOpen(false)}
        onStartCircuit={handleStartCircuit}
      />

      {/* Live A/B/C/Prod Compare Modal */}
      <LabCompareModal
        isOpen={labCompareOpen}
        onClose={() => setLabCompareOpen(false)}
        activeCase={activeCase}
        rubricConfig={store.rubricConfig}
      />

      {/* Transcript Review Modal (with Timeline, Manual Reassign, Print/PDF) */}
      {(reviewCaseOverride ?? activeCase) ? (
        <TranscriptReviewModal
          isOpen={reviewOpen}
          onClose={() => {
            setReviewOpen(false);
            setReviewCaseOverride(null);
          }}
          finalized={reviewFinalized}
          osceCase={(reviewCaseOverride ?? activeCase)!}
          endedByTimeout={reviewEndedByTimeout}
          onContinueFreeText={
            reviewCaseOverride
              ? undefined
              : () => {
                  setFreeContinueMode(true);
                  setReviewOpen(false);
                }
          }
          onApplyReassign={reviewCaseOverride ? undefined : handleApplyReassign}
        />
      ) : null}
    </div>
  );
}
