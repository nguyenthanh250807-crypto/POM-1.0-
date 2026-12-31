import type {
  OsceCase,
  OsceSessionRecord,
  PatientMoodSnapshot,
  PenaltyEvent,
  SessionTurn,
} from '../types/osce';
import {
  computeChecklistFromRecord,
  extractPenaltyEventsFromRecord,
  type ChecklistSnapshotItem,
} from './caseEngine';
import {
  formatScore10,
  MAX_SCORE_SCALE,
  PATIENT_MOOD_META,
  scaleScoreTo10,
} from './patientState';

export type DomainKey =
  | 'giao_tiep_mo_dau'
  | 'hanh_chinh'
  | 'ly_do'
  | 'trieu_chung_chinh'
  | 'boi_canh_linh_hoat'
  | 'tien_su'
  | 'ket_thuc';

export type DomainStatus = 'good' | 'partial' | 'missing';

export interface DomainEvaluation {
  key: DomainKey;
  label: string;
  earnedPoints: number;
  maxPoints: number;
  percent: number;
  totalItems: number;
  onTimeCount: number;
  lateOrOutOfOrderCount: number;
  missedCount: number;
  status: DomainStatus;
  missingItemStages: string[];
  suggestion: string;
}

export type TurnQualityKind =
  | 'good'
  | 'fair'
  | 'duplicate'
  | 'out_of_script'
  | 'bad';

export interface DoctorTurnEvaluation {
  kind: TurnQualityKind;
  shortLabel: string;
  detail: string;
  badgeClass: string;
}

export interface Station1EvaluationReport {
  overallScore: number;
  maxScore: number;
  /** Điểm quy đổi tối đa 10 (đã tính trạng thái BN) */
  score10: number;
  /** Điểm gốc quy đổi trên thang 10 (trước ảnh hưởng trạng thái BN) */
  baseScore10: number;
  /** Thang điểm tối đa (luôn là 10) */
  maxScore10: number;
  /** Điểm cộng/trừ trên thang 10 do trạng thái bệnh nhân */
  moodScoreDelta10: number;
  /** Trạng thái bệnh nhân cuối phiên */
  patientMood?: PatientMoodSnapshot;
  percentScore: number;
  sequenceAccuracy: number | null;
  duplicateCount: number;
  outOfScriptCount: number;
  penaltyTotal: number;
  penaltyEvents: PenaltyEvent[];
  replyTimeDeductedSec: number;
  domains: DomainEvaluation[];
  strengths: string[];
  gaps: string[];
  improvements: string[];
  overallVerdict: string;
  honestyNote: string;
}

const DOMAIN_ORDER: readonly DomainKey[] = [
  'giao_tiep_mo_dau',
  'hanh_chinh',
  'ly_do',
  'trieu_chung_chinh',
  'boi_canh_linh_hoat',
  'tien_su',
  'ket_thuc',
] as const;

const DOMAIN_META: Record<DomainKey, { label: string; suggestion: string }> = {
  giao_tiep_mo_dau: {
    label: 'Chào hỏi, Xin phép & Bảo mật',
    suggestion:
      'Mở đầu bằng chào hỏi đúng lứa tuổi, tự giới thiệu là NVYT/SV y, xin phép thăm khám/ghi chép và cam kết bảo mật thông tin.',
  },
  hanh_chinh: {
    label: 'Thông tin hành chính',
    suggestion:
      'Hỏi đủ họ tên, tuổi, nghề nghiệp và địa chỉ hiện tại. Nếu người bệnh đã nghỉ hưu, hỏi thêm công việc trước khi nghỉ hưu.',
  },
  ly_do: {
    label: 'Lý do vào viện',
    suggestion:
      'Đặt câu hỏi mở để nắm lý do đến khám chính trước khi đi sâu khai thác triệu chứng.',
  },
  trieu_chung_chinh: {
    label: 'Khai thác triệu chứng chính',
    suggestion:
      'Đi đủ thời gian xuất hiện, vị trí/hướng lan (CHỈ với đau đầu/ngực/bụng), diễn tiến/số lần (nôn & tiêu chảy CHỈ hỏi số lần), mức độ và tính chất.',
  },
  boi_canh_linh_hoat: {
    label: 'Liên kết TC, Xử trí, Ảnh hưởng & Dịch tễ',
    suggestion:
      'Khai thác thêm sự liên quan giữa các triệu chứng, cách xử trí trước đó (hỏi lịch sự, không trách móc), triệu chứng phụ, ảnh hưởng sinh hoạt và dịch tễ/yếu tố nguy cơ.',
  },
  tien_su: {
    label: 'Tiền sử bản thân & gia đình',
    suggestion:
      'Hỏi đủ đợt trước đã bị chưa, bệnh nền đang điều trị, tiền sử dị ứng và gia đình/người thân có ai bị tương tự không.',
  },
  ket_thuc: {
    label: 'Tóm tắt & Cận lâm sàng',
    suggestion:
      'Tóm tắt/tổng hợp lại thông tin vừa khai thác, mời người bệnh xác nhận bổ sung rồi hướng dẫn làm xét nghiệm/cận lâm sàng.',
  },
};

export const HONESTY_SCORING_NOTE =
  'Ghi chú trung thực: Điểm số tối đa 10/10 được quy đổi từ trọng số luyện tập (1đ / 0.5đ / 2đ, trừ điểm vi phạm quy tắc) và trạng thái bệnh nhân dựa trên Untitled 2.md. Bảng kiểm lượng giá gốc trong PDF 3 chỉ chấm 3 mức định tính (Không làm / Làm không đạt / Làm đạt) và không có trọng số điểm bằng số.';

function roundPoints(v: number): number {
  return Math.round((v + Number.EPSILON) * 100) / 100;
}

export function classifyFactDomain(item: ChecklistSnapshotItem): DomainKey {
  const id = item.factId.toLowerCase();
  if (id.startsWith('b1') || id.startsWith('b2')) {
    return 'giao_tiep_mo_dau';
  }
  if (id.startsWith('b3')) {
    return 'hanh_chinh';
  }
  if (id.startsWith('b4')) {
    return 'ly_do';
  }
  if (id.startsWith('tc1_') || id.startsWith('tc2_')) {
    return 'trieu_chung_chinh';
  }
  if (id.startsWith('flex_')) {
    return 'boi_canh_linh_hoat';
  }
  if (id.startsWith('tiensu_')) {
    return 'tien_su';
  }
  if (id.startsWith('b_tom_tat') || id.startsWith('b5_') || id.startsWith('ket_')) {
    return 'ket_thuc';
  }
  return 'trieu_chung_chinh';
}

/**
 * Đánh giá chất lượng tổng quát (Tốt / Khá / Hỏi lặp / Ngoài kịch bản / Xấu) của 1 tin nhắn Bác sĩ.
 * Chỉ hiển thị SAU KHI hết 6 phút hoặc nộp bài!
 */
export function evaluateDoctorTurnQuality(turn: SessionTurn): DoctorTurnEvaluation {
  const penalties = turn.penalties ?? [];
  const outcomes = turn.outcomes ?? [];

  if (penalties.length > 0) {
    const ruleSummary = penalties.map((p) => p.label).join('; ');
    return {
      kind: 'bad',
      shortLabel: 'Xấu · Vi phạm quy tắc',
      detail: `Chứa câu hỏi bị trừ điểm: ${ruleSummary}.`,
      badgeClass: 'border-rose-400/50 bg-rose-500/20 text-rose-200',
    };
  }

  if (turn.outOfScript) {
    return {
      kind: 'out_of_script',
      shortLabel: 'Chưa khớp kịch bản',
      detail: 'Câu hỏi chưa trúng ý nào trong bảng kiểm của ca bệnh hiện tại.',
      badgeClass: 'border-amber-400/45 bg-amber-500/15 text-amber-200',
    };
  }

  const hasOnTime = outcomes.some((o) => o.outcome === 'on_time');
  const hasLate = outcomes.some((o) => o.outcome === 'late_recovered');
  const hasOutOfOrder = outcomes.some((o) => o.outcome === 'out_of_order');
  const hasDuplicate = outcomes.some((o) => o.outcome === 'duplicate');
  const hasSkippedWarning = outcomes.some((o) => o.outcome === 'skipped');

  if (hasOnTime && !hasLate && !hasOutOfOrder && !hasSkippedWarning) {
    return {
      kind: 'good',
      shortLabel: 'Tốt · Đúng ý & thứ tự',
      detail: 'Khai thác đúng nội dung và đúng trình tự bảng kiểm.',
      badgeClass: 'border-emerald-400/45 bg-emerald-500/15 text-emerald-200',
    };
  }

  if (hasLate || hasOutOfOrder) {
    return {
      kind: 'fair',
      shortLabel: hasOutOfOrder ? 'Khá · Sai thứ tự tiên quyết' : 'Khá · Hỏi bù muộn',
      detail: hasOutOfOrder
        ? 'Đúng nội dung nhưng chưa thỏa bước tiên quyết trước đó.'
        : 'Đúng nội dung nhưng hỏi bù sau khi đã nhảy qua bước này.',
      badgeClass: 'border-sky-400/45 bg-sky-500/15 text-sky-200',
    };
  }

  if (hasOnTime && hasSkippedWarning) {
    return {
      kind: 'fair',
      shortLabel: 'Khá · Có nhảy qua bước trước',
      detail: 'Đúng ý ở bước này nhưng đã nhảy qua một số mục trước đó.',
      badgeClass: 'border-amber-400/45 bg-amber-500/15 text-amber-200',
    };
  }

  if (hasDuplicate) {
    return {
      kind: 'duplicate',
      shortLabel: 'Hỏi lặp · Không cộng điểm',
      detail: 'Nội dung này đã được hỏi ở lượt trước đó.',
      badgeClass: 'border-slate-500/50 bg-slate-700/50 text-slate-200',
    };
  }

  return {
    kind: 'fair',
    shortLabel: 'Đã ghi nhận',
    detail: 'Tin nhắn đã được ghi nhận trong phiên.',
    badgeClass: 'border-slate-600/50 bg-slate-800/70 text-slate-300',
  };
}

/**
 * Chạy script đánh giá tổng hợp sau phiên thi Trạm 1:
 * - Phân rã điểm theo từng nhóm kỹ năng (Hành chính, Thời gian/Vị trí/Triệu chứng, Tiền sử, Tóm tắt...).
 * - Liệt kê rõ phần đã làm tốt, phần còn thiếu, quy tắc vi phạm và hướng phát triển tiếp theo.
 */
export function evaluateStation1Session(
  record: OsceSessionRecord,
  osceCase: OsceCase,
): Station1EvaluationReport {
  const checklist = computeChecklistFromRecord(record, osceCase);
  const allOutOfScriptTurns = record.turns.filter(
    (t) => t.role === 'doctor' && t.outOfScript === true,
  );
  const outOfScriptQuestions = allOutOfScriptTurns
    .filter((t) => !(t.penalties && t.penalties.length > 0))
    .map((t) => t.text);
  const penaltyEvents = extractPenaltyEventsFromRecord(record);
  const penaltyTotal =
    record.penaltyTotal ?? penaltyEvents.reduce((sum, p) => sum + p.penalty, 0);

  const replyTimeDeductedSec =
    record.replyTimeDeductedSec ??
    record.turns.reduce(
      (sum, t) => sum + (t.role === 'patient' && t.replyTimeCostSec ? t.replyTimeCostSec : 0),
      0,
    );

  const grouped = new Map<DomainKey, ChecklistSnapshotItem[]>();
  for (const key of DOMAIN_ORDER) {
    grouped.set(key, []);
  }
  for (const item of checklist) {
    const key = classifyFactDomain(item);
    grouped.get(key)!.push(item);
  }

  const domains: DomainEvaluation[] = [];
  for (const key of DOMAIN_ORDER) {
    const items = grouped.get(key) ?? [];
    if (items.length === 0) continue;

    const maxPoints = roundPoints(items.reduce((sum, i) => sum + i.maxPoints, 0));
    const earnedPoints = roundPoints(items.reduce((sum, i) => sum + i.awardedPoints, 0));
    const percent = maxPoints > 0 ? Math.round((earnedPoints / maxPoints) * 100) : 100;
    const onTimeCount = items.filter((i) => i.outcome === 'on_time').length;
    const lateOrOutOfOrderCount = items.filter(
      (i) => i.outcome === 'late_recovered' || i.outcome === 'out_of_order',
    ).length;
    const missedItems = items.filter(
      (i) => i.outcome === 'pending' || i.outcome === 'skipped',
    );
    const status: DomainStatus =
      percent >= 80 ? 'good' : percent >= 40 ? 'partial' : 'missing';

    domains.push({
      key,
      label: DOMAIN_META[key].label,
      earnedPoints,
      maxPoints,
      percent,
      totalItems: items.length,
      onTimeCount,
      lateOrOutOfOrderCount,
      missedCount: missedItems.length,
      status,
      missingItemStages: missedItems.map((i) => i.stage),
      suggestion: DOMAIN_META[key].suggestion,
    });
  }

  const answeredItems = checklist.filter(
    (i) =>
      i.outcome === 'on_time' ||
      i.outcome === 'late_recovered' ||
      i.outcome === 'out_of_order',
  );
  const onTimeTotal = checklist.filter((i) => i.outcome === 'on_time').length;
  const sequenceAccuracy =
    answeredItems.length > 0
      ? Math.round((onTimeTotal / answeredItems.length) * 100)
      : null;

  const duplicateCount = checklist.reduce((sum, i) => sum + i.duplicateCount, 0);
  const moodDelta10 = record.moodScoreDelta10 ?? record.patientMood?.scoreDelta10 ?? 0;
  const scaled = scaleScoreTo10(record.totalScore, record.maxScore, moodDelta10);
  const percentScore = Math.round((scaled.finalScore10 / MAX_SCORE_SCALE) * 100);

  const strengths: string[] = [];
  const gaps: string[] = [];
  const improvements: string[] = [];

  for (const d of domains) {
    if (d.status === 'good') {
      strengths.push(
        `${d.label}: đạt ${d.earnedPoints}/${d.maxPoints}đ (${d.percent}%)${
          d.missedCount === 0 ? ', không bỏ sót mục nào' : ''
        }.`,
      );
    } else if (d.status === 'partial') {
      gaps.push(
        `${d.label}: mới đạt ${d.earnedPoints}/${d.maxPoints}đ (${d.percent}%), còn thiếu ${d.missedCount} mục.`,
      );
      improvements.push(`[${d.label}] ${d.suggestion}`);
    } else {
      gaps.push(
        `${d.label}: thiếu nhiều (${d.earnedPoints}/${d.maxPoints}đ, ${d.percent}%), bỏ sót ${d.missedCount}/${d.totalItems} mục.`,
      );
      improvements.push(`[Ưu tiên cao · ${d.label}] ${d.suggestion}`);
    }
  }

  if (sequenceAccuracy !== null && sequenceAccuracy >= 85 && duplicateCount === 0) {
    strengths.push(
      `Trình tự hỏi logic (${sequenceAccuracy}% đúng thứ tự) và không hỏi lặp câu nào.`,
    );
  }
  if (penaltyEvents.length === 0 && answeredItems.length > 0) {
    strengths.push(
      'Không vi phạm quy tắc cấm (không hỏi vị trí cho triệu chứng toàn thân, không hỏi kéo dài bao lâu với nôn/tiêu chảy, không hỏi trách móc).',
    );
  }

  if (penaltyEvents.length > 0) {
    for (const p of penaltyEvents) {
      gaps.push(`Vi phạm quy tắc "${p.label}" (-${p.penalty}đ): "${p.matchedClause}".`);
    }
    improvements.push(
      '[Tránh trừ điểm quy tắc] Rà soát lại 3 bẫy hay gặp: (1) KHÔNG hỏi vị trí với sốt, ho, nôn, khó thở, tiêu chảy; (2) Với nôn/tiêu chảy CHỈ hỏi số lần, không hỏi kéo dài bao lâu; (3) Tránh hỏi trách móc kiểu "vì sao không đi khám / tự mua thuốc".',
    );
  }

  if (duplicateCount > 0) {
    improvements.push(
      `[Giảm hỏi lặp (${duplicateCount} lượt)] Ghi nhanh các ý đã hỏi vào khung "Bản nháp" bên cạnh (lỡ lặp 1 lần đầu không bị trừ, nhưng từ lần lặp thứ 2 trở đi sẽ bị trừ thời gian và điểm cảm xúc).`,
    );
  }

  if (sequenceAccuracy !== null && sequenceAccuracy < 70) {
    improvements.push(
      `[Cải thiện thứ tự (${sequenceAccuracy}% đúng thứ tự)] Giữ vững khung xương: Chào/Giới thiệu → Xin phép & Bảo mật → Hành chính → Lý do vào viện → Triệu chứng chính → Nhóm linh hoạt → Tiền sử → Tóm tắt & CLS.`,
    );
  }

  if (outOfScriptQuestions.length > 2) {
    improvements.push(
      `[Câu hỏi ngoài kịch bản (${outOfScriptQuestions.length} câu)] Diễn đạt câu hỏi rõ ràng, ngắn gọn bám sát triệu chứng và bảng kiểm (hạn chế hỏi lan man để tiết kiệm 6 phút).`,
    );
  }

  if (record.patientMood) {
    const moodMeta = PATIENT_MOOD_META[record.patientMood.key];
    if (record.patientMood.key === 'calm' && scaled.moodDelta10 > 0) {
      strengths.push(
        `Giữ được thái độ giao tiếp tốt: bệnh nhân ${moodMeta.label} (${record.patientMood.comfortScore}/100, thưởng +${scaled.moodDelta10}đ thang 10).`,
      );
    } else if (scaled.moodDelta10 < 0) {
      gaps.push(
        `Trạng thái bệnh nhân cuối phiên: ${moodMeta.label} (${record.patientMood.comfortScore}/100, trừ ${scaled.moodDelta10}đ thang 10).`,
      );
      improvements.push(
        `[Trạng thái bệnh nhân: ${moodMeta.shortLabel}] ${moodMeta.description} Hãy chú ý chào hỏi, xin phép, cam kết bảo mật, xưng hô đúng lứa tuổi và tránh trách móc.`,
      );
    }
  }

  let overallVerdict = 'Cần luyện thêm khung hỏi cơ bản';
  if (scaled.finalScore10 >= 8.5 && penaltyEvents.length === 0) {
    overallVerdict = 'Rất tốt — bám sát quy trình khai thác bệnh sử';
  } else if (scaled.finalScore10 >= 6.5) {
    overallVerdict = 'Khá — đã nắm khung chính, cần lấp các mục còn thiếu';
  } else if (scaled.finalScore10 >= 4) {
    overallVerdict = 'Trung bình — cần củng cố thêm thứ tự và chi tiết triệu chứng';
  }

  return {
    overallScore: record.totalScore,
    maxScore: record.maxScore,
    score10: scaled.finalScore10,
    baseScore10: scaled.baseScore10,
    maxScore10: MAX_SCORE_SCALE,
    moodScoreDelta10: scaled.moodDelta10,
    ...(record.patientMood ? { patientMood: record.patientMood } : {}),
    percentScore,
    sequenceAccuracy,
    duplicateCount,
    outOfScriptCount: outOfScriptQuestions.length,
    penaltyTotal,
    penaltyEvents,
    replyTimeDeductedSec,
    domains,
    strengths,
    gaps,
    improvements,
    overallVerdict,
    honestyNote: HONESTY_SCORING_NOTE,
  };
}

/**
 * Xuất phần đánh giá phát triển ra văn bản Markdown ngắn gọn.
 */
export function formatEvaluationMarkdown(
  report: Station1EvaluationReport,
  osceCase: OsceCase,
): string {
  const moodLine = report.patientMood
    ? `- **Trạng thái bệnh nhân cuối phiên:** ${PATIENT_MOOD_META[report.patientMood.key].emoji} ${PATIENT_MOOD_META[report.patientMood.key].label} (thoải mái ${report.patientMood.comfortScore}/100, ảnh hưởng điểm: ${report.moodScoreDelta10 > 0 ? '+' : ''}${report.moodScoreDelta10}đ)`
    : null;
  const lines: string[] = [
    `## Đánh giá & Hướng phát triển — ${osceCase.title}`,
    `- **Kết luận chung:** ${report.overallVerdict}`,
    `- **Tổng điểm luyện tập (thang 10):** **${formatScore10(report.score10)}/10đ** (gốc ${report.overallScore}/${report.maxScore}đ = ${formatScore10(report.baseScore10)}/10${
      report.moodScoreDelta10 !== 0
        ? `, trạng thái BN: ${report.moodScoreDelta10 > 0 ? '+' : ''}${report.moodScoreDelta10}đ`
        : ''
    }${report.penaltyTotal > 0 ? ` · Đã trừ -${report.penaltyTotal}đ vi phạm` : ''})`,
    ...(moodLine ? [moodLine] : []),
    `- **Đúng thứ tự:** ${report.sequenceAccuracy !== null ? `${report.sequenceAccuracy}%` : '—'} | **Hỏi lặp:** ${report.duplicateCount} | **Ngoài kịch bản:** ${report.outOfScriptCount}`,
    `- **Thời gian BN trả lời (ước tính):** -${report.replyTimeDeductedSec}s`,
    '',
    '### Điểm theo từng mảng kỹ năng',
    '| Mảng kỹ năng | Điểm | Tỉ lệ | Còn thiếu |',
    '| --- | ---: | ---: | --- |',
  ];

  for (const d of report.domains) {
    lines.push(
      `| ${d.label} | ${d.earnedPoints}/${d.maxPoints} | ${d.percent}% | ${
        d.missedCount > 0 ? `${d.missedCount} mục` : 'Đủ'
      } |`,
    );
  }

  if (report.strengths.length > 0) {
    lines.push('', '### Điểm làm tốt', ...report.strengths.map((s) => `- ${s}`));
  }
  if (report.gaps.length > 0) {
    lines.push('', '### Còn thiếu / Cần lưu ý', ...report.gaps.map((g) => `- ${g}`));
  }
  if (report.improvements.length > 0) {
    lines.push('', '### Gợi ý cải thiện lần sau', ...report.improvements.map((i) => `- ${i}`));
  }
  lines.push('', `> ${report.honestyNote}`);
  return lines.join('\n');
}
