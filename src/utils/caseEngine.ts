import {
  type FactDirection,
  type ForbiddenRule,
  type ItemOutcome,
  type OsceCase,
  type OsceSessionRecord,
  type PatientFact,
  type PatientMoodSnapshot,
  type PenaltyEvent,
  type RubricConfig,
  type SessionTurn,
  DEFAULT_RUBRIC_CONFIG,
} from '../types/osce';
import {
  applyPatientMoodToReply,
  formatScore10,
  getInitialPatientMood,
  MAX_SCORE_SCALE,
  PATIENT_MOOD_META,
  scaleScoreTo10,
  updatePatientMood,
} from './patientState';
import {
  expandVietnameseAbbreviations,
  matchMessageToFacts,
  splitIntoClauses,
  type FactMatch,
} from './answerIdeaMatcher';
import { normalizeAnswer } from './matching';
import {
  evaluateEtiquetteRules,
  matchMainSymptomPresenceQuestion,
} from './etiquetteRules';
import {
  getVariedOpeningLine,
  renderVariedFactReply,
} from './factReplyVariants';
import {
  getPersonaVoice,
  matchEmbeddedGenderQuestion,
  matchUnexpectedQuestionFallback,
} from './unexpectedFallbacks';
import {
  applyPenaltyEvents,
  applyTurnMatches,
  createInitialRubricState,
  getFactMaxPoints,
  getRubricSummary,
  markSkippedFact,
  type RubricState,
  type RubricSummary,
  type RubricTurnOutcome,
} from './rubricScorer';
import {
  createInitialStation2Runtime,
  getStation2OpeningLine,
  processStation2DoctorMessage,
  type Station2RuntimeState,
} from './station2Engine';

export { DEFAULT_RUBRIC_CONFIG };

export const OUT_OF_SCRIPT_REPLY = 'Mong bác sĩ nói lại, tôi không nghe rõ ạ.';

const UNHEARD_REPLY_TEMPLATES: ReadonlyArray<(S: string, s: string, d: string, D: string) => string> = [
  (_S, s, d) => `Mong ${d} nói lại, ${s} không nghe rõ ạ.`,
  (_S, s, d) => `Xin lỗi ${d}, vừa rồi ${s} chưa nghe rõ, ${d} nhắc lại giúp ${s} nhé?`,
  (_S, s, _d, D) => `${D} nói chậm hơn một chút được không ạ, ${s} chưa kịp nghe rõ.`,
  (S, s, d) => `${S} nghe chưa rõ lắm, nhờ ${d} hỏi lại giúp ${s} với ạ.`,
  (_S, s, d) => `Ồ vừa rồi ${s} chưa bắt kịp ý, ${d} nói lại giúp ${s} được không?`,
  (_S, s, _d, D) => `${D} nhắc lại câu vừa rồi giúp ${s} nhé, ${s} nghe chưa rõ ạ.`,
  (_S, s, d) => `Nhờ ${d} nói rõ hơn một chút, ${s} chưa nghe kịp ạ.`,
  (S, s, d) => `${S} hơi mất tập trung nên chưa nghe rõ, ${d} hỏi lại giúp ${s} với.`,
  (_S, s, d) => `Vừa nãy ${s} nghe không rõ câu đó, ${d} lặp lại giúp ${s} nhé?`,
  (_S, s, _d, D) => `${D} ơi, ${s} chưa nghe rõ lắm, nói lại giúp ${s} nhé.`,
];

function capFirst(text: string): string {
  return text ? text.charAt(0).toUpperCase() + text.slice(1) : text;
}

/**
 * Tạo câu hỏi lại tự nhiên kiểu "Mong bác sĩ nói lại, tôi không nghe rõ" với 10 cách diễn đạt
 * xoay vòng theo `turnSeq` để tránh lặp câu liên tiếp khi người học nhắn nhiều câu bất thường.
 */
export function getVariedUnheardReply(osceCase: OsceCase, turnSeq: number): string {
  const voice = osceCase.isPool16
    ? getPersonaVoice(osceCase)
    : { selfPronoun: 'tôi', doctorPronoun: 'bác sĩ' };
  const s = voice.selfPronoun;
  const d = voice.doctorPronoun;
  const S = capFirst(s);
  const D = capFirst(d);
  // Mỗi lượt bác sĩ + bệnh nhân tăng turnSeq 2 đơn vị -> dùng floor(turnSeq/2) để xoay đều từng mẫu
  const idx = Math.abs(Math.floor(turnSeq / 2)) % UNHEARD_REPLY_TEMPLATES.length;
  return UNHEARD_REPLY_TEMPLATES[idx](S, s, d, D);
}

/** Kiểm tra xem câu trả lời có thuộc nhóm "chưa nghe rõ / xin nhắc lại" mặc định hay không. */
export function isUnheardFallbackReply(reply: string): boolean {
  if (!reply) return false;
  if (reply === OUT_OF_SCRIPT_REPLY) return true;
  return /(?:không nghe rõ|chưa nghe rõ|nghe chưa rõ|nghe không rõ|chưa kịp nghe rõ|chưa nghe kịp|chưa bắt kịp ý|nhắc lại câu vừa rồi|nhắc lại giúp)/i.test(
    reply,
  );
}

export const DEFAULT_PATIENT_MISS_REPLY =
  'Tôi nghe chưa rõ lắm, bác sĩ trả lời lại câu hỏi vừa rồi giúp tôi nhé?';

export interface CaseEngineState {
  sessionId: string;
  osceCase: OsceCase;
  rubricConfig: RubricConfig;
  startedAt: string;
  turns: SessionTurn[];
  rubricState: RubricState;
  outOfScriptQuestions: string[];
  turnSeq: number;
  /** Các mã mục `patient_asks` đã được bệnh nhân kích hoạt hỏi */
  triggeredPatientQuestionIds: string[];
  /** Hàng đợi các câu hỏi lại của bệnh nhân chờ lần lượt xuất hiện */
  pendingPatientQuestionIds: string[];
  /** Mã câu bệnh nhân vừa hỏi lại và đang chờ bác sĩ trả lời */
  activePatientQuestionId: string | null;
  /** Nhóm triệu chứng chính gần nhất BS đang khai thác ('tc1' | 'tc2') để hiểu câu hỏi nối tiếp không lặp lại tên triệu chứng */
  lastSymptomTopic?: 'tc1' | 'tc2' | null;
  /** Trạng thái cảm xúc / hợp tác hiện tại của bệnh nhân */
  patientMood: PatientMoodSnapshot;
  /** Trạng thái runtime riêng cho Trạm 2 (cung cấp thông tin) */
  station2Runtime?: Station2RuntimeState;
}

export interface CreateCaseStateOptions {
  sessionId?: string;
  startedAt?: string;
  includeOpeningTurn?: boolean;
}

export interface ProcessTurnResult {
  nextState: CaseEngineState;
  doctorTurn: SessionTurn | null;
  patientTurn: SessionTurn | null;
  /** Turn riêng khi bệnh nhân chủ động đặt câu hỏi lại cho bác sĩ */
  patientQuestionTurn?: SessionTurn | null;
  matches: FactMatch[];
  outcomes: RubricTurnOutcome[];
  penalties: PenaltyEvent[];
  outOfScript: boolean;
  patientReply: string;
  /** Số giây trừ thêm cho lượt trả lời của bệnh nhân (cố định theo phần khai thác) */
  replyTimeCostSec: number;
  activePatientQuestionId: string | null;
  answeredPatientQuestionId: string | null;
}

/** Trần thời gian tối đa cho 1 lượt trả lời của bệnh nhân (giây — nhẹ nhàng, không làm hụt giờ oan) */
export const MAX_PATIENT_REPLY_TIME_COST_SEC = 6;

/**
 * Thời gian chuẩn (giây) cho từng mục khai thác ở Trạm 1 và Trạm 2.
 * Mức nhẹ nhàng (1–3s/mục), nhất quán 100% theo phần khai thác — KHÔNG đổi theo độ dài biến thể ngẫu nhiên.
 */
export function getFactReplyTimeCostSec(factId: string): number {
  const id = factId.trim().toLowerCase();
  if (!id) return 0;

  // --- Trạm 2: Cung cấp thông tin / trả kết quả ---
  if (id.startsWith('s2_')) {
    if (
      id === 's2_chao_hoi' ||
      id === 's2_xac_nhan_tt' ||
      id === 's2_moi_hoi' ||
      id === 's2_ket_thuc_dung'
    ) {
      return 1;
    }
    if (
      id === 's2_thong_bao_chan_doan' ||
      id === 's2_huong_dieu_tri' ||
      id === 's2_kien_thuc_benh' ||
      id === 's2_teach_back'
    ) {
      return 3;
    }
    // s2_ly_do_san_sang, s2_nhac_trieu_chung_cls, s2_dong_cam, s2_tom_tat, s2_twist_*, s2_dynamic_*
    return 2;
  }

  // --- Trạm 1: Khai thác bệnh sử ---
  // Chào hỏi, giới thiệu, xin phép, bảo mật & hành chính ngắn
  if (
    id.startsWith('b1') ||
    id.startsWith('b2') ||
    id.startsWith('b3')
  ) {
    return 1;
  }
  // Lý do vào viện, tóm tắt/CLS & BS trả lời câu BN hỏi lại
  if (id.startsWith('b4') || id.startsWith('b_tom_tat') || id.includes('patient_ask')) {
    return 2;
  }
  // Khai thác linh hoạt & tiền sử
  if (id.startsWith('flex_') || id.startsWith('tiensu_')) {
    return 3;
  }
  // Triệu chứng: thời gian / số lần / vị trí ngắn -> 2s; tính chất / mức độ / diễn tiến -> 3s
  if (id.startsWith('tc1_') || id.startsWith('tc2_')) {
    if (
      id.includes('tinh_chat') ||
      id.includes('muc_do') ||
      id.includes('dien_tien')
    ) {
      return 3;
    }
    return 2;
  }

  // Fallback cố định cho các kịch bản demo cũ
  return 2;
}

export interface ReplyTimeCostInput {
  kind: 'matched' | 'duplicate' | 'out_of_script' | 'penalty' | 'partial' | 'meta';
  matchedFactIds?: ReadonlyArray<string>;
  hasPatientFollowUpQuestion?: boolean;
  hasPenalty?: boolean;
  /** Lần hỏi lặp thứ mấy trong phiên (1 = lần đầu miễn trừ 0s; >= 2 mới trừ 2s) */
  duplicateOccurrence?: number;
}

/**
 * Tính số giây trừ cho lượt trả lời của bệnh nhân dựa trên PHẦN KHAI THÁC (nhẹ, cố định, dễ học).
 * - Lỡ hỏi lặp lần đầu (duplicateOccurrence <= 1): 0s (không trừ).
 * - Từ lần lặp thứ 2 trở đi: trừ 2s.
 * - Câu điều phối (meta): 0s; câu nói lửng (partial) / chưa khớp: 1s; vi phạm: 2s.
 */
export function computeStructuredReplyTimeCostSec(input: ReplyTimeCostInput): number {
  let total = 0;
  if (input.kind === 'matched') {
    const uniqueIds = Array.from(new Set(input.matchedFactIds ?? []));
    for (const id of uniqueIds) {
      total += getFactReplyTimeCostSec(id);
    }
    if (total === 0) total = 1;
    if (input.hasPenalty && total < 2) total = 2;
  } else if (input.kind === 'penalty') {
    total = 2;
  } else if (input.kind === 'duplicate') {
    total = (input.duplicateOccurrence ?? 1) <= 1 ? 0 : 2;
  } else if (input.kind === 'meta') {
    total = 0;
  } else {
    // 'partial' hoặc 'out_of_script'
    total = 1;
  }

  if (input.hasPatientFollowUpQuestion) {
    total += 2;
  }
  return Math.min(MAX_PATIENT_REPLY_TIME_COST_SEC, total);
}

/**
 * @deprecated Dùng `computeStructuredReplyTimeCostSec` để trừ giây cố định theo phần khai thác.
 * Giữ lại để tương thích ngược nếu còn nơi nào gọi trực tiếp.
 */
export function computePatientReplyTimeCostSec(replyText: string): number {
  const cleanLen = replyText.trim().length;
  if (cleanLen <= 0) return 0;
  const minCost = 5;
  const maxCost = 10;
  if (cleanLen <= 45) return minCost;
  if (cleanLen >= 245) return maxCost;
  const ratio = (cleanLen - 45) / (245 - 45);
  return Math.round(minCost + ratio * (maxCost - minCost));
}

export interface FinalizedSession {
  record: OsceSessionRecord;
  onTimeIds: string[];
  skippedIds: string[];
  lateRecoveredIds: string[];
  outOfOrderIds: string[];
  pendingIds: string[];
  duplicateCount: number;
  penaltyTotal: number;
  penaltyEvents: PenaltyEvent[];
  outOfScriptQuestions: string[];
  summary: RubricSummary;
  score10: number;
  maxScore10: number;
  baseScore10: number;
  moodScoreDelta10: number;
  patientMood: PatientMoodSnapshot;
}

/**
 * Kiểm tra các quy tắc cấm / bị trừ điểm trên từng mệnh đề con của câu Bác sĩ.
 * Mỗi `rule.id` chỉ trừ tối đa 1 lần trong 1 phiên.
 */
export function evaluateForbiddenRules(
  message: string,
  rules: ReadonlyArray<ForbiddenRule> | undefined,
  alreadyTriggeredRuleIds: ReadonlyArray<string>,
): { events: PenaltyEvent[]; fallbackPatientReplies: string[] } {
  if (!rules || rules.length === 0) {
    return { events: [], fallbackPatientReplies: [] };
  }

  const expandedMessage = expandVietnameseAbbreviations(message);
  const clauses = splitIntoClauses(expandedMessage);
  const candidateClauses = clauses.length > 0 ? clauses : [expandedMessage];
  const seen = new Set(alreadyTriggeredRuleIds);
  const events: PenaltyEvent[] = [];
  const fallbackPatientReplies: string[] = [];

  for (const rule of rules) {
    if (seen.has(rule.id)) {
      continue;
    }

    const normContexts = (rule.contextKeywords ?? [])
      .map((k) => normalizeAnswer(k))
      .filter(Boolean);
    const normPatterns = (rule.patterns ?? [])
      .map((p) => normalizeAnswer(p))
      .filter(Boolean);
    let compiledRegex: RegExp | null = null;
    if (rule.regex && rule.regex.trim().length > 0) {
      try {
        compiledRegex = new RegExp(rule.regex, 'i');
      } catch {
        compiledRegex = null;
      }
    }

    let matchedClause: string | null = null;
    for (const rawClause of candidateClauses) {
      const normClause = normalizeAnswer(rawClause);
      if (!normClause) continue;

      if (normContexts.length > 0) {
        const hasContext = normContexts.some((kw) =>
          ` ${normClause} `.includes(` ${kw} `),
        );
        if (!hasContext) continue;
      }

      const patternHit = normPatterns.some((p) =>
        ` ${normClause} `.includes(` ${p} `),
      );
      const regexHit = compiledRegex ? compiledRegex.test(normClause) : false;

      if (patternHit || regexHit) {
        matchedClause = rawClause;
        break;
      }
    }

    if (matchedClause !== null) {
      seen.add(rule.id);
      events.push({
        ruleId: rule.id,
        label: rule.label,
        penalty: Math.max(0, rule.penalty),
        matchedClause,
        reason: rule.reason,
        ...(rule.sourceRef ? { sourceRef: rule.sourceRef } : {}),
      });
      if (rule.patientNaturalReply?.trim()) {
        fallbackPatientReplies.push(rule.patientNaturalReply.trim());
      }
    }
  }

  return { events, fallbackPatientReplies };
}

export interface ChecklistSnapshotItem {
  factId: string;
  order: number;
  stage: string;
  direction: FactDirection;
  required: boolean;
  outcome: ItemOutcome;
  awardedPoints: number;
  maxPoints: number;
  duplicateCount: number;
  reason?: string;
  sourceRef?: string;
}

const OUTCOME_LABELS: Record<ItemOutcome, string> = {
  pending: 'Chưa hỏi (pending)',
  on_time: 'Đúng thứ tự (on_time)',
  skipped: 'Bỏ sót / nhảy qua (skipped)',
  late_recovered: 'Hỏi bù muộn (late_recovered)',
  out_of_order: 'Sai thứ tự tiên quyết (out_of_order)',
  duplicate: 'Hỏi lặp (duplicate)',
};

export function formatClockSec(seconds: number): string {
  const safe = Math.max(0, Math.floor(seconds));
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

function makeTurnId(sessionId: string, seq: number): string {
  return `${sessionId}_t${seq}`;
}

const CONTEXT_FALLBACK_EXCLUDE_PHRASES: ReadonlyArray<string> = [
  'thoi tiet',
  'gia xang',
  'ke don',
  'ung thu',
  'xet nghiem het',
  'bao nhieu tien',
  'chao',
  'xin phep',
  'bao mat',
  'dia chi',
  'nha o dau',
  'song o dau',
  'ten gi',
  'bao nhieu tuoi',
  'lam nghe',
  'nghe nghiep',
  'tien su',
  'gia dinh',
  'tom tat',
  'di ung',
  'thuoc gi',
  'tu mua thuoc',
];

const AMBIGUOUS_LOCATION_ONLY_PHRASES: ReadonlySet<string> = new Set([
  'o dau',
  'dau',
  'ben nao',
  'cho nao',
  'vung nao',
]);

function inferSymptomTopicFromFactId(factId: string): 'tc1' | 'tc2' | null {
  if (factId.startsWith('tc1_')) return 'tc1';
  if (factId.startsWith('tc2_')) return 'tc2';
  return null;
}

function isPainSymptomKey(prefix: 'tc1' | 'tc2', facts: PatientFact[]): boolean {
  return facts.some(
    (f) => f.id.startsWith(`${prefix}_dau_`) || f.id.includes(`_${prefix}_dau_`),
  );
}

/**
 * Fallback ngữ cảnh khi câu hỏi nối tiếp của Bác sĩ lược bỏ tên triệu chứng
 * (vd: sau khi hỏi "đau ngực ở đâu?", BS hỏi tiếp "bác đau nhiều lần trong ngày không ạ?",
 * "mỗi cơn kéo dài bao lâu?", "có lan đi đâu không?", "bị từ bao giờ?").
 * - Chỉ chạy khi khớp chuẩn trả về [] VÀ không có vi phạm forbiddenRules.
 * - Chỉ khớp CHÍNH XÁC cụm thuộc nhóm thuộc tính (`intentGroups[1]`) của đúng triệu chứng đang nói tới.
 */
function matchSymptomContextFallback(
  message: string,
  doctorFacts: PatientFact[],
  lastSymptomTopic: 'tc1' | 'tc2' | null | undefined,
): FactMatch[] {
  const expanded = expandVietnameseAbbreviations(message);
  const norm = normalizeAnswer(expanded);
  if (!norm) return [];

  for (const ex of CONTEXT_FALLBACK_EXCLUDE_PHRASES) {
    if (` ${norm} `.includes(` ${ex} `)) {
      return [];
    }
  }

  const tc1Pain = isPainSymptomKey('tc1', doctorFacts);
  const tc2Pain = isPainSymptomKey('tc2', doctorFacts);
  const hasDauWord = ` ${norm} `.includes(' dau ');
  const hasPainAttributeWord =
    hasDauWord &&
    /\b(?:lan|vi tri|vung nao|cho nao|am i|du doi|nhoi|nhuc|kieu|muc do|cuong do|tu the|nhieu lan|may lan|bao nhieu lan|keo dai|bao lau|tu bao gio|tu khi nao|tu luc nao|luc nao|do dau|tang|giam|lien tuc|tung con|thuong xuyen|de ep|bop nghet|nhu nao|the nao|ra sao|kieu gi|cam giac|tinh chat)\b/.test(
      norm,
    );

  // Nếu câu hỏi nhắc tường minh một triệu chứng khác (vd "nôn", "tiêu chảy", "khó thở", "sốt", "ho"),
  // KHÔNG được fallback chéo sang thuộc tính của triệu chứng còn lại!
  const allSymptomWordGroups: Array<{ match: (id: string) => boolean; regex: RegExp }> = [
    { match: (id) => id.includes('_non_'), regex: /\b(?:non|oi|mua)\b/ },
    { match: (id) => id.includes('_tieu_chay_'), regex: /\b(?:tieu chay|di ngoai|di cau|di tieu)\b/ },
    { match: (id) => id.includes('_kho_tho_'), regex: /\b(?:kho tho|hut hoi|ngat tho)\b/ },
    { match: (id) => id.includes('_sot_'), regex: /\bsot\b/ },
    { match: (id) => id.includes('_ho_'), regex: /\b(?:bi ho|con ho|khac dom)\b/ },
    { match: (id) => id.includes('_dau_dau_'), regex: /\b(?:dau dau|nhuc dau)\b/ },
    { match: (id) => id.includes('_dau_nguc_'), regex: /\b(?:dau nguc|tuc nguc)\b/ },
    { match: (id) => id.includes('_dau_bung_'), regex: /\b(?:dau bung)\b/ },
  ];
  const mentionedSymPreds = allSymptomWordGroups.filter((g) => g.regex.test(norm));

  // Xác định triệu chứng đích
  let candidatePrefixes: Array<'tc1' | 'tc2'> = [];
  if (mentionedSymPreds.length > 0) {
    const matchedPrefixes = (['tc1', 'tc2'] as const).filter((prefix) =>
      doctorFacts.some(
        (f) =>
          f.id.startsWith(`${prefix}_`) &&
          mentionedSymPreds.some((pred) => pred.match(f.id)),
      ),
    );
    if (matchedPrefixes.length === 0) {
      return [];
    }
    candidatePrefixes = matchedPrefixes;
  } else if (hasPainAttributeWord && tc1Pain !== tc2Pain) {
    candidatePrefixes = [tc1Pain ? 'tc1' : 'tc2'];
  } else if (lastSymptomTopic) {
    candidatePrefixes = [lastSymptomTopic];
  } else if (hasPainAttributeWord && tc1Pain) {
    candidatePrefixes = ['tc1'];
  } else {
    candidatePrefixes = ['tc1', 'tc2'];
  }

  const scored: Array<{ fact: PatientFact; phrase: string; prefix: 'tc1' | 'tc2' }> = [];

  for (const prefix of candidatePrefixes) {
    const groupFacts = doctorFacts.filter(
      (f) =>
        f.id.startsWith(`${prefix}_`) &&
        f.direction !== 'patient_asks' &&
        Array.isArray(f.intentGroups) &&
        f.intentGroups.length >= 2,
    );

    for (const fact of groupFacts) {
      const attrGroup = fact.intentGroups?.[1];
      if (!attrGroup || !Array.isArray(attrGroup.anyOf)) continue;

      let bestPhrase = '';
      for (const rawPhrase of attrGroup.anyOf) {
        const pNorm = normalizeAnswer(rawPhrase);
        if (!pNorm) continue;
        // Không dùng cụm vị trí mơ hồ ("o dau") trừ khi người hỏi rõ "đau"/"lan"/"vị trí"
        if (AMBIGUOUS_LOCATION_ONLY_PHRASES.has(pNorm) && !hasPainAttributeWord) {
          continue;
        }
        // Không dùng cụm 1 từ quá ngắn/mơ hồ để tránh false positive
        if (pNorm.split(' ').length === 1 && pNorm.length < 4) {
          continue;
        }
        // Chặn cụm "nguc"/"nhoi" đơn lẻ nếu không ở ngữ cảnh đau
        if (` ${norm} `.includes(` ${pNorm} `)) {
          // Bỏ qua phủ định ngược nghĩa trực tiếp (vd: "không kéo dài")
          const idx = ` ${norm} `.indexOf(` ${pNorm} `);
          const before = ` ${norm} `.slice(Math.max(0, idx - 10), idx);
          if (!/\b(?:khong|chua|dung|chang)\s*$/.test(before) || /\b(?:khong|chua)\b/.test(pNorm)) {
            if (pNorm.length > bestPhrase.length) {
              bestPhrase = pNorm;
            }
          }
        }
      }

      if (bestPhrase) {
        scored.push({ fact, phrase: bestPhrase, prefix });
      }
    }
  }

  if (scored.length === 0) return [];

  // Nếu chưa có topic cụ thể và chưa hỏi lý do vào viện (`b4_ly_do`),
  // không tự đoán câu hỏi thang điểm/thuộc tính vào một triệu chứng ẩn danh!
  if (!lastSymptomTopic && candidatePrefixes.length > 1) {
    const distinctPrefixes = new Set(scored.map((s) => s.prefix));
    if (distinctPrefixes.size > 1) {
      return [];
    }
    if (!hasPainAttributeWord && mentionedSymPreds.length === 0) {
      return [];
    }
  }

  scored.sort((a, b) => {
    if (b.phrase.length !== a.phrase.length) {
      return b.phrase.length - a.phrase.length;
    }
    return a.fact.order - b.fact.order;
  });

  const best = scored[0];
  return [
    {
      factId: best.fact.id,
      fact: best.fact,
      order: best.fact.order,
      stage: best.fact.stage,
      score: 0.85,
      confidence: 'medium',
      explanation: `Khớp theo ngữ cảnh triệu chứng đang hỏi ("${best.phrase}")`,
      method: 'intent_group',
      matchedClause: message,
      matchedPattern: best.phrase,
    },
  ];
}

function getFactDirection(fact: PatientFact): FactDirection {
  return fact.direction ?? 'doctor_asks';
}

function isFactCompleted(rubricState: RubricState, factId: string): boolean {
  const item = rubricState.items[factId];
  if (!item) return false;
  return (
    item.outcome === 'on_time' ||
    item.outcome === 'late_recovered' ||
    item.outcome === 'out_of_order'
  );
}

/**
 * Kiểm tra các mục `direction === 'patient_asks'` đủ điều kiện để Bệnh nhân chủ động hỏi lại Bác sĩ.
 * Điều kiện kích hoạt (ưu tiên theo thứ tự):
 * 1. `triggerAfterFactIds` (tất cả mục liệt kê đã được BS hoàn thành)
 * 2. `triggerAtOrder` (BS đã đạt tới bước `highestOrderReached >= triggerAtOrder`)
 * 3. Mặc định: toàn bộ mục `doctor_asks` có `order < fact.order` đã được BS hoàn thành
 */
export function evaluatePatientTriggers(
  osceCase: OsceCase,
  rubricState: RubricState,
  alreadyTriggeredIds: ReadonlyArray<string>,
): string[] {
  const triggeredSet = new Set(alreadyTriggeredIds);
  const doctorFacts = osceCase.facts.filter(
    (f) => getFactDirection(f) === 'doctor_asks',
  );
  const patientAskFacts = osceCase.facts
    .filter((f) => getFactDirection(f) === 'patient_asks')
    .sort((a, b) => (a.order !== b.order ? a.order - b.order : a.id.localeCompare(b.id)));

  const newlyTriggered: string[] = [];

  for (const fact of patientAskFacts) {
    if (triggeredSet.has(fact.id)) continue;

    let shouldTrigger = false;
    if (fact.triggerAfterFactIds && fact.triggerAfterFactIds.length > 0) {
      shouldTrigger = fact.triggerAfterFactIds.every((depId) =>
        isFactCompleted(rubricState, depId),
      );
    } else if (typeof fact.triggerAtOrder === 'number' && Number.isFinite(fact.triggerAtOrder)) {
      if (fact.triggerAtOrder === 0) {
        shouldTrigger = true;
      } else {
        shouldTrigger = rubricState.highestOrderReached >= fact.triggerAtOrder;
      }
    } else {
      const priorDoctorFacts = doctorFacts.filter((df) => df.order < fact.order);
      if (priorDoctorFacts.length > 0) {
        shouldTrigger = priorDoctorFacts.every((df) =>
          isFactCompleted(rubricState, df.id),
        );
      } else if (rubricState.turnCount > 0) {
        shouldTrigger = true;
      }
    }

    if (shouldTrigger) {
      newlyTriggered.push(fact.id);
    }
  }

  return newlyTriggered;
}

export function createInitialCaseState(
  osceCase: OsceCase,
  rubricConfig: RubricConfig = DEFAULT_RUBRIC_CONFIG,
  options?: CreateCaseStateOptions,
): CaseEngineState {
  const startedAt = options?.startedAt ?? new Date().toISOString();
  const sessionId = options?.sessionId ?? `osce_${osceCase.caseId}_${Date.now()}`;
  const turns: SessionTurn[] = [];
  let turnSeq = 0;

  const includeOpeningTurn = options?.includeOpeningTurn ?? true;
  const isStation2Official =
    osceCase.station === 2 && osceCase.isStation2Pool === true;
  const rawOpening = osceCase.patientProfile.openingLine.trim();
  const openingLine = isStation2Official
    ? getStation2OpeningLine(osceCase, sessionId)
    : osceCase.isPool16 && rawOpening.length > 0
      ? getVariedOpeningLine(osceCase, sessionId, rawOpening)
      : rawOpening;
  if (includeOpeningTurn && openingLine.length > 0) {
    turnSeq += 1;
    turns.push({
      id: makeTurnId(sessionId, turnSeq),
      timestampIso: startedAt,
      elapsedSec: 0,
      role: 'patient',
      text: openingLine,
    });
  }

  const rubricState = createInitialRubricState(osceCase.facts);
  const immediateTriggers = isStation2Official
    ? []
    : evaluatePatientTriggers(osceCase, rubricState, []);
  let activePatientQuestionId: string | null = null;
  let pendingPatientQuestionIds: string[] = [];

  if (immediateTriggers.length > 0) {
    activePatientQuestionId = immediateTriggers[0];
    pendingPatientQuestionIds = immediateTriggers.slice(1);
    const firstQ = osceCase.facts.find((f) => f.id === activePatientQuestionId);
    if (firstQ) {
      const qText = (firstQ.patientPrompt ?? firstQ.patientReply).trim();
      if (qText) {
        turnSeq += 1;
        turns.push({
          id: makeTurnId(sessionId, turnSeq),
          timestampIso: startedAt,
          elapsedSec: 0,
          role: 'patient',
          text: qText,
          isPatientQuestion: true,
          patientQuestionFactId: firstQ.id,
        });
      }
    }
  }

  return {
    sessionId,
    osceCase,
    rubricConfig: { ...rubricConfig },
    startedAt,
    turns,
    rubricState,
    outOfScriptQuestions: [],
    turnSeq,
    triggeredPatientQuestionIds: immediateTriggers,
    pendingPatientQuestionIds,
    activePatientQuestionId,
    lastSymptomTopic: null,
    patientMood: getInitialPatientMood(osceCase),
    ...(isStation2Official
      ? { station2Runtime: createInitialStation2Runtime(osceCase) }
      : {}),
  };
}

/**
 * Điều phối 1 lượt nhắn của Bác sĩ (hỗ trợ hai chiều BS -> BN và BN hỏi lại -> BS trả lời):
 * 1. Nếu đang có câu Bệnh nhân hỏi lại (`activePatientQuestionId`), ưu tiên chấm câu trả lời của BS
 *    theo bảng kiểm của mục đó. Nếu BS phớt lờ sang mục `doctor_asks` khác -> đánh dấu `skipped`.
 * 2. Khớp đa ý bằng `matchMessageToFacts` (sắp xếp theo đúng `order` bảng kiểm).
 * 3. Không khớp ý nào -> `outOfScript: true` và trả thông điệp trung lập bắt buộc (không bịa).
 * 4. Sau khi cập nhật bảng kiểm -> kiểm tra kích hoạt các mục `patient_asks` tiếp theo.
 */
export function processDoctorMessage(
  state: CaseEngineState,
  message: string,
  elapsedSec: number,
  timestampIso?: string,
): ProcessTurnResult {
  if (state.osceCase.station === 2 && state.osceCase.isStation2Pool === true) {
    return processStation2DoctorMessage(state, message, elapsedSec, timestampIso);
  }
  const trimmedMessage = message.trim();
  if (!trimmedMessage) {
    return {
      nextState: state,
      doctorTurn: null,
      patientTurn: null,
      patientQuestionTurn: null,
      matches: [],
      outcomes: [],
      penalties: [],
      outOfScript: false,
      patientReply: '',
      replyTimeCostSec: 0,
      activePatientQuestionId: state.activePatientQuestionId,
      answeredPatientQuestionId: null,
    };
  }

  const nowIso = timestampIso ?? new Date().toISOString();
  const safeElapsed = Math.max(0, elapsedSec);

  // Kiểm tra các quy tắc cấm / bị trừ điểm độc lập theo từng mệnh đề con
  const penaltyCheck = evaluateForbiddenRules(
    trimmedMessage,
    state.osceCase.forbiddenRules,
    state.rubricState.triggeredPenaltyRuleIds,
  );
  // Kiểm tra thêm cách xưng hô & ý thức hỏi lịch sự (giữ nguyên dấu tiếng Việt)
  const etiquetteCheck = evaluateEtiquetteRules(
    trimmedMessage,
    state.osceCase,
    [
      ...state.rubricState.triggeredPenaltyRuleIds,
      ...penaltyCheck.events.map((e) => e.ruleId),
    ],
  );
  const turnPenalties = [...penaltyCheck.events, ...etiquetteCheck.events];
  const combinedPenaltyReplies = [
    ...penaltyCheck.fallbackPatientReplies,
    ...etiquetteCheck.patientNaturalReplies,
  ];

  const factsById = new Map(state.osceCase.facts.map((f) => [f.id, f]));
  const doctorFacts = state.osceCase.facts.filter(
    (f) => getFactDirection(f) === 'doctor_asks',
  );
  const skippedPatientFacts = state.osceCase.facts.filter((f) => {
    if (getFactDirection(f) !== 'patient_asks') return false;
    if (f.id === state.activePatientQuestionId) return false;
    return state.rubricState.items[f.id]?.outcome === 'skipped';
  });

  const activeQuestionFact = state.activePatientQuestionId
    ? factsById.get(state.activePatientQuestionId) ?? null
    : null;

  let nextRubricState = state.rubricState;
  const collectedOutcomes: RubricTurnOutcome[] = [];
  let matchedList: FactMatch[] = [];
  let answeredPatientQuestionId: string | null = null;
  let nextActiveQuestionId = state.activePatientQuestionId;
  let nextPendingQuestionIds = [...state.pendingPatientQuestionIds];
  let nextTriggeredIds = [...state.triggeredPatientQuestionIds];

  // Nhánh A: Đang có câu Bệnh nhân hỏi lại chờ Bác sĩ trả lời
  if (activeQuestionFact) {
    const answerMatches = matchMessageToFacts(trimmedMessage, [activeQuestionFact], {
      allowMultiIntentPerMessage: false,
      matchThreshold: state.rubricConfig.matchThreshold,
    });

    if (answerMatches.length > 0) {
      answeredPatientQuestionId = activeQuestionFact.id;
      matchedList.push(...answerMatches);
      nextActiveQuestionId = null;

      // Nếu bật đa ý, kiểm tra xem Bác sĩ có hỏi kèm luôn 1 mục `doctor_asks` khác không
      if (state.rubricConfig.allowMultiIntentPerMessage) {
        const extraMatches = matchMessageToFacts(
          trimmedMessage,
          [...doctorFacts, ...skippedPatientFacts],
          {
            allowMultiIntentPerMessage: true,
            matchThreshold: state.rubricConfig.matchThreshold,
          },
        );
        matchedList.push(...extraMatches);
      }
    } else {
      // BS không trả lời câu BN hỏi -> kiểm tra xem BS có chuyển sang hỏi mục khác không
      const otherMatches = matchMessageToFacts(
        trimmedMessage,
        [...doctorFacts, ...skippedPatientFacts],
        {
          allowMultiIntentPerMessage: state.rubricConfig.allowMultiIntentPerMessage,
          matchThreshold: state.rubricConfig.matchThreshold,
        },
      );

      if (otherMatches.length > 0) {
        const highestNewOrder = Math.max(...otherMatches.map((m) => m.order));
        const skippedRes = markSkippedFact(
          nextRubricState,
          activeQuestionFact.id,
          'Bỏ qua câu hỏi của bệnh nhân khi chuyển sang mục khác',
          highestNewOrder,
        );
        nextRubricState = skippedRes.nextState;
        if (skippedRes.outcome) {
          collectedOutcomes.push(skippedRes.outcome);
        }
        nextActiveQuestionId = null;
        matchedList = otherMatches;
      } else {
        // Câu trả lời của BS chưa trúng ý bảng kiểm của câu BN hỏi lại:
        // Nếu BS vừa vi phạm quy tắc (vd: trách móc "tự mua uống làm gì", thô lỗ, phủ định bảo mật),
        // ưu tiên phản ứng tự nhiên đúng thái độ thay vì câu hỏi lại máy móc!
        const voice = state.osceCase.isPool16
          ? getPersonaVoice(state.osceCase)
          : { selfPronoun: 'tôi', doctorPronoun: 'bác sĩ' };
        const missReply =
          combinedPenaltyReplies.length > 0
            ? combinedPenaltyReplies.join('\n')
            : activeQuestionFact.patientReplyOnMiss?.trim() ||
              `Dạ ${voice.selfPronoun} nghe chưa rõ lắm, ${voice.doctorPronoun} trả lời lại câu hỏi vừa rồi giúp ${voice.selfPronoun} nhé?`;
        const missCostSec = computeStructuredReplyTimeCostSec({
          kind: turnPenalties.length > 0 ? 'penalty' : 'out_of_script',
        });
        const doctorSeq = state.turnSeq + 1;
        const patientSeq = state.turnSeq + 2;
        const penalizedState = applyPenaltyEvents(state.rubricState, turnPenalties);
        const nextMoodOnMiss = updatePatientMood({
          current: state.patientMood,
          doctorMessage: trimmedMessage,
          matchedFactIds: [],
          penalties: turnPenalties,
          hasDuplicate: false,
          outOfScript: true,
          answeredPatientQuestion: false,
          skippedConfidentialityOrPermission: false,
          turnIndex: Math.floor(doctorSeq / 2) + 1,
        });

        const doctorTurn: SessionTurn = {
          id: makeTurnId(state.sessionId, doctorSeq),
          timestampIso: nowIso,
          elapsedSec: safeElapsed,
          role: 'doctor',
          text: trimmedMessage,
          matchedFactIds: [],
          outOfScript: true,
          ...(turnPenalties.length > 0 ? { penalties: turnPenalties } : {}),
        };
        const patientTurn: SessionTurn = {
          id: makeTurnId(state.sessionId, patientSeq),
          timestampIso: nowIso,
          elapsedSec: safeElapsed,
          role: 'patient',
          text: missReply,
          matchedFactIds: [],
          outOfScript: true,
          replyTimeCostSec: missCostSec,
          patientQuestionFactId: activeQuestionFact.id,
        };

        return {
          nextState: {
            ...state,
            rubricState: penalizedState,
            turns: [...state.turns, doctorTurn, patientTurn],
            outOfScriptQuestions: [...state.outOfScriptQuestions, trimmedMessage],
            turnSeq: patientSeq,
            patientMood: nextMoodOnMiss,
          },
          doctorTurn,
          patientTurn,
          patientQuestionTurn: null,
          matches: [],
          outcomes: [],
          penalties: turnPenalties,
          outOfScript: true,
          patientReply: missReply,
          replyTimeCostSec: missCostSec,
          activePatientQuestionId: state.activePatientQuestionId,
          answeredPatientQuestionId: null,
        };
      }
    }
  } else {
    // Nhánh B: Không có câu BN đang chờ -> khớp các mục BS hỏi + các câu BN hỏi bị bỏ sót trước đó (để BS có thể trả lời bù)
    matchedList = matchMessageToFacts(
      trimmedMessage,
      [...doctorFacts, ...skippedPatientFacts],
      {
        allowMultiIntentPerMessage: state.rubricConfig.allowMultiIntentPerMessage,
        matchThreshold: state.rubricConfig.matchThreshold,
      },
    );

    // Fallback ngữ cảnh: nếu câu hỏi nối tiếp lược bỏ tên triệu chứng (vd: "đau nhiều lần trong ngày không?",
    // "mỗi cơn kéo dài bao lâu?", "bị từ bao giờ?") và không vi phạm forbiddenRules (kể cả rule đã lặp trước đó),
    // thử khớp với nhóm thuộc tính của triệu chứng đang khai thác để tránh lỗi chat máy móc.
    const hitsAnyForbiddenRule =
      turnPenalties.length > 0 ||
      evaluateForbiddenRules(trimmedMessage, state.osceCase.forbiddenRules, []).events.length > 0;
    if (matchedList.length === 0 && !hitsAnyForbiddenRule) {
      const bareNorm = normalizeAnswer(trimmedMessage);
      if (bareNorm === 'o') {
        const addrFact = doctorFacts.find((f) => f.id === 'b3d_dia_chi');
        if (addrFact) {
          matchedList = [
            {
              factId: addrFact.id,
              fact: addrFact,
              order: addrFact.order,
              stage: addrFact.stage,
              score: 0.9,
              confidence: 'medium',
              explanation: 'Khớp từ khóa ngắn địa chỉ ("ở")',
              method: 'exact_phrase',
              matchedClause: trimmedMessage,
              matchedPattern: 'o',
            },
          ];
        }
      } else if (bareNorm === 'trieu chung') {
        const reasonFact = doctorFacts.find((f) => f.id === 'b4_ly_do');
        if (reasonFact) {
          matchedList = [
            {
              factId: reasonFact.id,
              fact: reasonFact,
              order: reasonFact.order,
              stage: reasonFact.stage,
              score: 0.9,
              confidence: 'medium',
              explanation: 'Khớp từ khóa ngắn hỏi triệu chứng ("triệu chứng")',
              method: 'exact_phrase',
              matchedClause: trimmedMessage,
              matchedPattern: 'trieu chung',
            },
          ];
        }
      } else if (bareNorm === 'phan') {
        const stoolFact = doctorFacts.find((f) => /_tieu_chay_tinh_chat_phan$/.test(f.id));
        if (stoolFact) {
          matchedList = [
            {
              factId: stoolFact.id,
              fact: stoolFact,
              order: stoolFact.order,
              stage: stoolFact.stage,
              score: 0.9,
              confidence: 'medium',
              explanation: 'Khớp từ khóa ngắn tính chất phân ("phân")',
              method: 'exact_phrase',
              matchedClause: trimmedMessage,
              matchedPattern: 'phan',
            },
          ];
        }
      } else if (bareNorm === 'an gi') {
        const epiFact = doctorFacts.find((f) => f.id === 'flex_dich_te');
        if (epiFact) {
          matchedList = [
            {
              factId: epiFact.id,
              fact: epiFact,
              order: epiFact.order,
              stage: epiFact.stage,
              score: 0.9,
              confidence: 'medium',
              explanation: 'Khớp từ khóa ngắn ăn uống/dịch tễ ("ăn gì")',
              method: 'exact_phrase',
              matchedClause: trimmedMessage,
              matchedPattern: 'an gi',
            },
          ];
        }
      } else if (bareNorm === 'ngu') {
        const impactFact = doctorFacts.find((f) => f.id === 'flex_anh_huong');
        if (impactFact) {
          matchedList = [
            {
              factId: impactFact.id,
              fact: impactFact,
              order: impactFact.order,
              stage: impactFact.stage,
              score: 0.9,
              confidence: 'medium',
              explanation: 'Khớp từ khóa ngắn ảnh hưởng giấc ngủ ("ngủ")',
              method: 'exact_phrase',
              matchedClause: trimmedMessage,
              matchedPattern: 'ngu',
            },
          ];
        }
      } else if (/^ban manh(?:\s+(?:ko|k|khong))?$/.test(bareNorm)) {
        const nonFact = doctorFacts.find((f) => /_non_tinh_chat_muc_do$/.test(f.id));
        if (nonFact) {
          matchedList = [
            {
              factId: nonFact.id,
              fact: nonFact,
              order: nonFact.order,
              stage: nonFact.stage,
              score: 0.9,
              confidence: 'medium',
              explanation: 'Khớp từ khóa ngắn tính chất nôn ("bắn mạnh")',
              method: 'exact_phrase',
              matchedClause: trimmedMessage,
              matchedPattern: 'ban manh',
            },
          ];
        }
      } else if (/^neu\b.+\bthi sao$/.test(bareNorm)) {
        const linkFact = doctorFacts.find((f) => f.id === 'flex_lien_ket');
        if (linkFact) {
          matchedList = [
            {
              factId: linkFact.id,
              fact: linkFact,
              order: linkFact.order,
              stage: linkFact.stage,
              score: 0.85,
              confidence: 'medium',
              explanation: 'Khớp câu hỏi điều kiện liên kết ("nếu ... thì sao")',
              method: 'exact_phrase',
              matchedClause: trimmedMessage,
              matchedPattern: bareNorm,
            },
          ];
        }
      }
    }
    if (matchedList.length === 0 && !hitsAnyForbiddenRule) {
      matchedList = matchSymptomContextFallback(
        trimmedMessage,
        doctorFacts,
        state.lastSymptomTopic,
      );
    }
  }

  // Chặn va chạm bỏ dấu: "nghe" (lắng nghe / nghe tim phổi) ≠ "nghề" (nghề nghiệp)
  // Đặt TRƯỚC nhánh `matchedList.length === 0` để câu như "nghe tim phổi nhé" rơi đúng vào fallback!
  const rawLowerMsg = trimmedMessage.toLowerCase();
  const hasListenNgheOnly =
    /(?:^|[\s,.;:?!])nghe(?:$|[\s,.;:?!])/i.test(rawLowerMsg) &&
    !/(?:nghề|công\s+việc|làm\s+nghề|làm\s+gì|làm\s+việc|lam\s+nghe|nghe\s+nghiep|nghe\s+gi)/i.test(
      rawLowerMsg,
    );
  if (hasListenNgheOnly && matchedList.length > 0) {
    matchedList = matchedList.filter(
      (m) => !(m.factId === 'b3c_nghe_nghiep' && m.matchedPattern === 'nghe'),
    );
  }

  const doctorSeq = state.turnSeq + 1;
  const patientSeq = state.turnSeq + 2;

  if (matchedList.length === 0) {
    const penalizedState = applyPenaltyEvents(nextRubricState, turnPenalties);

    // Nếu bác sĩ chỉ gõ 1–2 từ thuộc tính mơ hồ (vd: "khi nào", "tần số", "mấy lần", "mức độ", "vị trí")
    // khi ca có 2 triệu chứng chính và chưa xác định đang hỏi cái nào, cho BN hỏi lại tự nhiên như người thật
    // (vẫn giữ `outOfScript: true` để không cộng điểm miễn phí).
    const normShort = normalizeAnswer(trimmedMessage);
    const isBareAmbiguousAttr =
      turnPenalties.length === 0 &&
      /^(?:khi nao|bao gio|tu khi nao|tu bao gio|luc nao|tan so|may lan|bao nhieu lan|muc do|vi tri|o dau|lan|lan ko|lan khong|co lan ko|co lan khong|kieu gi|tinh chat|thoi gian|dien tien|tang giam|bao lau|thuoc|dau)$/.test(
        normShort,
      );
    let clarifyReply: string | null = null;
    if (isBareAmbiguousAttr) {
      if (normShort === 'thuoc') {
        clarifyReply =
          'Bác sĩ đang hỏi tôi có uống thuốc trị bệnh gì lâu nay hay đợt này đã tự mua thuốc uống chưa ạ?';
      } else {
        const symLabels: Record<string, string> = {
          dau_dau: 'đau đầu',
          dau_nguc: 'đau ngực',
          dau_bung: 'đau bụng',
          ho: 'ho',
          sot: 'sốt',
          non: 'nôn',
          kho_tho: 'khó thở',
          tieu_chay: 'tiêu chảy',
        };
        const pLabel = state.osceCase.primarySymptom ? symLabels[state.osceCase.primarySymptom] : null;
        const sLabel = state.osceCase.secondarySymptom ? symLabels[state.osceCase.secondarySymptom] : null;
        const reasonAsked = Boolean(nextRubricState.items['b4_ly_do']?.askCount);
        if (reasonAsked && pLabel && sLabel) {
          clarifyReply = `Bác sĩ đang hỏi về cái ${pLabel} hay cái ${sLabel} ạ?`;
        } else {
          clarifyReply = 'Tôi chưa rõ bác sĩ muốn hỏi chuyện gì, bác sĩ nói rõ thêm giúp tôi nhé?';
        }
      }
    }

    const reasonAsked = Boolean(nextRubricState.items['b4_ly_do']?.askCount);
    const presenceHit =
      turnPenalties.length === 0 && !clarifyReply
        ? matchMainSymptomPresenceQuestion(trimmedMessage, state.osceCase)
        : null;
    const unexpectedFallback =
      turnPenalties.length === 0 && !clarifyReply && !presenceHit
        ? matchUnexpectedQuestionFallback(trimmedMessage, state.osceCase, {
            reasonAsked,
            turnSeq: state.turnSeq,
          })
        : null;

    const naturalReply =
      combinedPenaltyReplies.length > 0
        ? combinedPenaltyReplies.join('\n')
        : presenceHit?.reply ??
          clarifyReply ??
          unexpectedFallback?.reply ??
          getVariedUnheardReply(state.osceCase, state.turnSeq);
    const oosCostSec = computeStructuredReplyTimeCostSec({
      kind: turnPenalties.length > 0 ? 'penalty' : 'out_of_script',
    });

    const doctorTurn: SessionTurn = {
      id: makeTurnId(state.sessionId, doctorSeq),
      timestampIso: nowIso,
      elapsedSec: safeElapsed,
      role: 'doctor',
      text: trimmedMessage,
      matchedFactIds: [],
      outOfScript: true,
      ...(turnPenalties.length > 0 ? { penalties: turnPenalties } : {}),
    };
    const patientTurn: SessionTurn = {
      id: makeTurnId(state.sessionId, patientSeq),
      timestampIso: nowIso,
      elapsedSec: safeElapsed,
      role: 'patient',
      text: naturalReply,
      matchedFactIds: [],
      outOfScript: true,
      replyTimeCostSec: oosCostSec,
    };

    const nextMoodOnOos = updatePatientMood({
      current: state.patientMood,
      doctorMessage: trimmedMessage,
      matchedFactIds: [],
      penalties: turnPenalties,
      hasDuplicate: false,
      outOfScript: true,
      answeredPatientQuestion: false,
      skippedConfidentialityOrPermission: false,
      turnIndex: Math.floor(doctorSeq / 2) + 1,
    });

    const nextState: CaseEngineState = {
      ...state,
      rubricState: penalizedState,
      turns: [...state.turns, doctorTurn, patientTurn],
      outOfScriptQuestions: [...state.outOfScriptQuestions, trimmedMessage],
      turnSeq: patientSeq,
      patientMood: nextMoodOnOos,
      ...(presenceHit?.topic ? { lastSymptomTopic: presenceHit.topic } : {}),
    };

    return {
      nextState,
      doctorTurn,
      patientTurn,
      patientQuestionTurn: null,
      matches: [],
      outcomes: [],
      penalties: turnPenalties,
      outOfScript: true,
      patientReply: naturalReply,
      replyTimeCostSec: oosCostSec,
      activePatientQuestionId: nextActiveQuestionId,
      answeredPatientQuestionId: null,
    };
  }

  // Sắp xếp lại danh sách khớp theo order bảng kiểm (tránh trùng factId)
  const uniqueMatchesMap = new Map<string, FactMatch>();
  for (const m of matchedList) {
    if (!uniqueMatchesMap.has(m.factId)) {
      uniqueMatchesMap.set(m.factId, m);
    }
  }
  const orderedMatches = Array.from(uniqueMatchesMap.values()).sort((a, b) =>
    a.order !== b.order ? a.order - b.order : a.factId.localeCompare(b.factId),
  );

  const matchedFactIds = orderedMatches.map((m) => m.factId);
  const scoredRes = applyTurnMatches(
    nextRubricState,
    state.osceCase.facts,
    matchedFactIds,
    state.rubricConfig,
    safeElapsed,
  );
  nextRubricState = applyPenaltyEvents(scoredRes.nextState, turnPenalties);
  const allOutcomes = [...collectedOutcomes, ...scoredRes.outcomes];

  // Nếu BS vừa trả lời bù 1 câu BN bị `skipped` ở nhánh B, ghi nhận answeredPatientQuestionId
  if (!answeredPatientQuestionId) {
    const recoveredPatientQ = orderedMatches.find(
      (m) => getFactDirection(m.fact) === 'patient_asks',
    );
    if (recoveredPatientQ) {
      answeredPatientQuestionId = recoveredPatientQ.factId;
    }
  }

  const replyParts = orderedMatches.map((m) =>
    renderVariedFactReply(
      m.fact,
      state.osceCase,
      state.sessionId,
      nextRubricState.items[m.factId]?.askCount ?? 1,
      state.turnSeq,
    ),
  );
  // Nếu câu hỏi đa ý có kèm "giới tính gì" / "nam hay nữ" (vd: "anh chị bao nhiêu tuổi giới tính gì làm nghề"),
  // trả thêm câu giới tính tự nhiên nhưng KHÔNG cộng điểm sai bảng kiểm.
  const embeddedGenderReply = matchEmbeddedGenderQuestion(trimmedMessage, state.osceCase);
  if (embeddedGenderReply && !replyParts.includes(embeddedGenderReply)) {
    replyParts.push(embeddedGenderReply);
  }
  if (combinedPenaltyReplies.length > 0) {
    for (const extra of combinedPenaltyReplies) {
      if (!replyParts.includes(extra)) {
        replyParts.push(extra);
      }
    }
  }
  const hasDuplicateOutcome = allOutcomes.some((o) => o.outcome === 'duplicate');
  // Lỡ hỏi lặp lần đầu (chưa từng lặp ở các lượt trước) -> KHÔNG trừ mood / KHÔNG trừ giờ!
  // Từ lần lặp thứ 2 trở đi mới bắt đầu trừ.
  const priorDuplicateTurns = state.turns.filter(
    (t) => t.role === 'doctor' && (t.outcomes ?? []).some((o) => o.outcome === 'duplicate'),
  ).length;
  const duplicateOccurrence = hasDuplicateOutcome ? priorDuplicateTurns + 1 : 0;
  const shouldPenalizeDuplicate = duplicateOccurrence >= 2;
  const skippedPermissionOrConf = allOutcomes.some(
    (o) =>
      o.outcome === 'skipped' &&
      (o.factId === 'b2a_xin_phep' || o.factId === 'b2b_bao_mat'),
  );
  const nextMood = updatePatientMood({
    current: state.patientMood,
    doctorMessage: trimmedMessage,
    matchedFactIds,
    penalties: turnPenalties,
    hasDuplicate: shouldPenalizeDuplicate,
    outOfScript: false,
    answeredPatientQuestion: Boolean(answeredPatientQuestionId),
    skippedConfidentialityOrPermission: skippedPermissionOrConf,
    turnIndex: Math.floor(doctorSeq / 2) + 1,
  });

  const basePatientReply = replyParts.join('\n');
  const patientReply = applyPatientMoodToReply(
    basePatientReply,
    nextMood,
    state.osceCase,
    state.turnSeq,
    {
      isDuplicate: hasDuplicateOutcome,
      hasPenalty: turnPenalties.length > 0,
      isUnheard: false,
    },
  );

  const doctorTurn: SessionTurn = {
    id: makeTurnId(state.sessionId, doctorSeq),
    timestampIso: nowIso,
    elapsedSec: safeElapsed,
    role: 'doctor',
    text: trimmedMessage,
    matchedFactIds,
    outOfScript: false,
    ...(answeredPatientQuestionId ? { answeredPatientQuestionId } : {}),
    outcomes: allOutcomes.map((o) => ({ ...o })),
    ...(turnPenalties.length > 0 ? { penalties: turnPenalties } : {}),
  };
  const patientTurn: SessionTurn = {
    id: makeTurnId(state.sessionId, patientSeq),
    timestampIso: nowIso,
    elapsedSec: safeElapsed,
    role: 'patient',
    text: patientReply,
    matchedFactIds: [...matchedFactIds],
    outOfScript: false,
  };

  // Kiểm tra điều kiện kích hoạt Bệnh nhân chủ động hỏi lại sau khi cập nhật bảng kiểm
  const newlyTriggered = evaluatePatientTriggers(
    state.osceCase,
    nextRubricState,
    nextTriggeredIds,
  );
  if (newlyTriggered.length > 0) {
    nextTriggeredIds = [...nextTriggeredIds, ...newlyTriggered];
    nextPendingQuestionIds = [...nextPendingQuestionIds, ...newlyTriggered];
  }

  let nextTurnSeq = patientSeq;
  let patientQuestionTurn: SessionTurn | null = null;
  const nextTurns: SessionTurn[] = [...state.turns, doctorTurn, patientTurn];

  if (!nextActiveQuestionId && nextPendingQuestionIds.length > 0) {
    const nextQId = nextPendingQuestionIds[0];
    nextPendingQuestionIds = nextPendingQuestionIds.slice(1);
    const qFact = factsById.get(nextQId);
    if (qFact) {
      nextActiveQuestionId = qFact.id;
      const qText = (qFact.patientPrompt ?? qFact.patientReply).trim();
      if (qText) {
        nextTurnSeq += 1;
        patientQuestionTurn = {
          id: makeTurnId(state.sessionId, nextTurnSeq),
          timestampIso: nowIso,
          elapsedSec: safeElapsed,
          role: 'patient',
          text: qText,
          isPatientQuestion: true,
          patientQuestionFactId: qFact.id,
        };
        nextTurns.push(patientQuestionTurn);
      }
    }
  }

  const newFactIds = allOutcomes
    .filter((o) => o.outcome !== 'duplicate' && o.outcome !== 'skipped')
    .map((o) => o.factId);
  const replyTimeCostSec = computeStructuredReplyTimeCostSec(
    newFactIds.length > 0
      ? {
          kind: 'matched',
          matchedFactIds: newFactIds,
          hasPatientFollowUpQuestion: Boolean(patientQuestionTurn),
          hasPenalty: turnPenalties.length > 0,
        }
      : {
          kind: turnPenalties.length > 0 ? 'penalty' : 'duplicate',
          duplicateOccurrence,
          hasPatientFollowUpQuestion: Boolean(patientQuestionTurn),
        },
  );
  patientTurn.replyTimeCostSec = replyTimeCostSec;

  let nextLastSymptomTopic: 'tc1' | 'tc2' | null = state.lastSymptomTopic ?? null;
  for (const m of orderedMatches) {
    const inferred = inferSymptomTopicFromFactId(m.factId);
    if (inferred) {
      nextLastSymptomTopic = inferred;
    }
  }

  const nextState: CaseEngineState = {
    ...state,
    turns: nextTurns,
    rubricState: nextRubricState,
    turnSeq: nextTurnSeq,
    triggeredPatientQuestionIds: nextTriggeredIds,
    pendingPatientQuestionIds: nextPendingQuestionIds,
    activePatientQuestionId: nextActiveQuestionId,
    lastSymptomTopic: nextLastSymptomTopic,
    patientMood: nextMood,
  };

  return {
    nextState,
    doctorTurn,
    patientTurn,
    patientQuestionTurn,
    matches: orderedMatches,
    outcomes: allOutcomes,
    penalties: turnPenalties,
    outOfScript: false,
    patientReply,
    replyTimeCostSec,
    activePatientQuestionId: nextActiveQuestionId,
    answeredPatientQuestionId,
  };
}

export interface FinalizeSessionExtras {
  mode?: 'study' | 'exam';
  scratchpadText?: string;
  replyTimeDeductedSec?: number;
}

export function finalizeSession(
  state: CaseEngineState,
  timeRemainingSec: number,
  endedAt?: string,
  extras?: FinalizeSessionExtras,
): FinalizedSession {
  const safeRemaining = Math.max(
    0,
    Math.min(state.osceCase.durationSec, Math.round(timeRemainingSec)),
  );
  const summary = getRubricSummary(state.rubricState);
  const moodSnapshot = state.patientMood ?? getInitialPatientMood(state.osceCase);
  const hasDoctorTurns = state.turns.some((t) => t.role === 'doctor');
  const scaled =
    state.osceCase.station === 2 &&
    state.osceCase.isStation2Pool === true &&
    !hasDoctorTurns
      ? { baseScore10: 0, moodDelta10: 0, finalScore10: 0 }
      : scaleScoreTo10(
          summary.totalScore,
          summary.maxScore,
          moodSnapshot.scoreDelta10,
        );
  const computedReplyTimeDeducted = state.turns.reduce(
    (sum, t) => sum + (t.role === 'patient' && t.replyTimeCostSec ? t.replyTimeCostSec : 0),
    0,
  );
  const replyTimeDeductedSec =
    extras?.replyTimeDeductedSec !== undefined
      ? Math.max(0, Math.round(extras.replyTimeDeductedSec))
      : computedReplyTimeDeducted;
  const trimmedScratchpad = extras?.scratchpadText?.trim();

  const record: OsceSessionRecord = {
    sessionId: state.sessionId,
    caseId: state.osceCase.caseId,
    station: state.osceCase.station,
    caseTitle: state.osceCase.title,
    ...(extras?.mode ? { mode: extras.mode } : {}),
    startedAt: state.startedAt,
    endedAt: endedAt ?? new Date().toISOString(),
    durationSec: state.osceCase.durationSec,
    timeRemainingSec: safeRemaining,
    ...(replyTimeDeductedSec > 0 ? { replyTimeDeductedSec } : {}),
    ...(trimmedScratchpad ? { scratchpadText: extras?.scratchpadText } : {}),
    rubricConfig: { ...state.rubricConfig },
    totalScore: summary.totalScore,
    maxScore: summary.maxScore,
    score10: scaled.finalScore10,
    maxScore10: MAX_SCORE_SCALE,
    moodScoreDelta10: scaled.moodDelta10,
    patientMood: moodSnapshot,
    ...(summary.penaltyTotal > 0 ? { penaltyTotal: summary.penaltyTotal } : {}),
    turns: state.turns.map((turn) => ({
      ...turn,
      ...(turn.matchedFactIds
        ? { matchedFactIds: [...turn.matchedFactIds] }
        : {}),
      ...(turn.outcomes
        ? { outcomes: turn.outcomes.map((outcome) => ({ ...outcome })) }
        : {}),
      ...(turn.penalties
        ? { penalties: turn.penalties.map((p) => ({ ...p })) }
        : {}),
    })),
  };

  return {
    record,
    onTimeIds: summary.onTimeIds,
    skippedIds: summary.skippedIds,
    lateRecoveredIds: summary.lateRecoveredIds,
    outOfOrderIds: summary.outOfOrderIds,
    pendingIds: summary.pendingIds,
    duplicateCount: summary.duplicateCount,
    penaltyTotal: summary.penaltyTotal,
    penaltyEvents: summary.penaltyEvents,
    outOfScriptQuestions: [...state.outOfScriptQuestions],
    summary,
    score10: scaled.finalScore10,
    maxScore10: MAX_SCORE_SCALE,
    baseScore10: scaled.baseScore10,
    moodScoreDelta10: scaled.moodDelta10,
    patientMood: moodSnapshot,
  };
}

/**
 * Tái dựng trạng thái cuối cùng của từng mục bảng kiểm trực tiếp từ `OsceSessionRecord`
 * (phục vụ xuất Markdown và prompt nhận xét kể cả với bản ghi đã lưu `localStorage`).
 */
export function computeChecklistFromRecord(
  record: OsceSessionRecord,
  osceCase: OsceCase,
): ChecklistSnapshotItem[] {
  const sortedFacts = [...osceCase.facts].sort((a, b) => {
    if (a.order !== b.order) {
      return a.order - b.order;
    }
    return a.id.localeCompare(b.id);
  });

  const snapshotMap = new Map<string, ChecklistSnapshotItem>();
  for (const fact of sortedFacts) {
    snapshotMap.set(fact.id, {
      factId: fact.id,
      order: fact.order,
      stage: fact.stage,
      direction: fact.direction ?? 'doctor_asks',
      required: fact.required,
      outcome: 'pending',
      awardedPoints: 0,
      maxPoints: getFactMaxPoints(fact),
      duplicateCount: 0,
      ...(fact.sourceRef ? { sourceRef: fact.sourceRef } : {}),
    });
  }

  for (const turn of record.turns) {
    if (!turn.outcomes) {
      continue;
    }
    for (const outcome of turn.outcomes) {
      const entry = snapshotMap.get(outcome.factId);
      if (!entry) {
        continue;
      }
      if (outcome.outcome === 'duplicate') {
        entry.duplicateCount += 1;
        continue;
      }
      entry.outcome = outcome.outcome;
      entry.awardedPoints = outcome.awardedPoints;
      entry.maxPoints = outcome.maxPoints;
      if (outcome.reason !== undefined) {
        entry.reason = outcome.reason;
      }
    }
  }

  return Array.from(snapshotMap.values());
}

export function extractOutOfScriptQuestions(record: OsceSessionRecord): string[] {
  return record.turns
    .filter((turn) => turn.role === 'doctor' && turn.outOfScript === true)
    .map((turn) => turn.text);
}

export function extractPenaltyEventsFromRecord(record: OsceSessionRecord): PenaltyEvent[] {
  const seen = new Set<string>();
  const events: PenaltyEvent[] = [];
  for (const turn of record.turns) {
    if (!turn.penalties) continue;
    for (const p of turn.penalties) {
      if (seen.has(p.ruleId)) continue;
      seen.add(p.ruleId);
      events.push({ ...p });
    }
  }
  return events;
}

export function exportSessionJson(record: OsceSessionRecord): string {
  return JSON.stringify(record, null, 2);
}

function escapeMarkdownCell(text: string): string {
  return text.replace(/\|/g, '\\|').replace(/\r?\n/g, ' ');
}

export function exportTranscriptMarkdown(
  record: OsceSessionRecord,
  osceCase: OsceCase,
): string {
  const checklist = computeChecklistFromRecord(record, osceCase);
  const outOfScriptQuestions = extractOutOfScriptQuestions(record);

  const onTimeIds = checklist
    .filter((item) => item.outcome === 'on_time')
    .map((item) => item.factId);
  const skippedIds = checklist
    .filter((item) => item.outcome === 'skipped')
    .map((item) => item.factId);
  const lateRecoveredIds = checklist
    .filter((item) => item.outcome === 'late_recovered')
    .map((item) => item.factId);
  const outOfOrderIds = checklist
    .filter((item) => item.outcome === 'out_of_order')
    .map((item) => item.factId);
  const pendingIds = checklist
    .filter((item) => item.outcome === 'pending')
    .map((item) => item.factId);
  const totalDuplicates = checklist.reduce(
    (sum, item) => sum + item.duplicateCount,
    0,
  );
  const penaltyEvents = extractPenaltyEventsFromRecord(record);
  const penaltyTotal =
    record.penaltyTotal ?? penaltyEvents.reduce((sum, p) => sum + p.penalty, 0);

  const moodMeta = record.patientMood ? PATIENT_MOOD_META[record.patientMood.key] : null;
  const score10Val =
    typeof record.score10 === 'number'
      ? record.score10
      : scaleScoreTo10(record.totalScore, record.maxScore, record.moodScoreDelta10 ?? 0).finalScore10;
  const lines: string[] = [
    `# Transcript OSCE — ${record.caseTitle}`,
    '',
    `- **Mã ca bệnh:** \`${record.caseId}\` | **Trạm:** ${record.station}`,
    `- **Phiên:** \`${record.sessionId}\``,
    `- **Thời lượng:** ${formatClockSec(record.durationSec)} | **Còn lại:** ${formatClockSec(record.timeRemainingSec)}`,
    `- **Điểm số (thang 10):** **${formatScore10(score10Val)} / 10** (gốc ${record.totalScore} / ${record.maxScore}${
      record.moodScoreDelta10
        ? `, trạng thái BN: ${record.moodScoreDelta10 > 0 ? '+' : ''}${record.moodScoreDelta10}đ`
        : ''
    }${penaltyTotal > 0 ? `, đã trừ ${penaltyTotal}đ vi phạm quy tắc` : ''})`,
    ...(moodMeta && record.patientMood
      ? [
          `- **Trạng thái bệnh nhân cuối phiên:** ${moodMeta.emoji} ${moodMeta.label} (thoải mái: ${record.patientMood.comfortScore}/100)`,
        ]
      : []),
    `- **Cấu hình chấm:** \`latePolicy=${record.rubricConfig.latePolicy}\`, \`defaultLatePenaltyRatio=${record.rubricConfig.defaultLatePenaltyRatio}\`, \`allowMultiIntentPerMessage=${record.rubricConfig.allowMultiIntentPerMessage}\`, \`matchThreshold=${record.rubricConfig.matchThreshold}\`, \`hintsEnabled=${record.rubricConfig.hintsEnabled}\``,
    '',
    '## 1. Diễn biến hội thoại',
    '',
  ];

  if (record.turns.length === 0) {
    lines.push('_Chưa có lượt hội thoại nào._');
  } else {
    for (const turn of record.turns) {
      const roleLabel =
        turn.role === 'doctor'
          ? 'Bác sĩ'
          : turn.role === 'patient'
            ? `Bệnh nhân (${osceCase.patientProfile.displayName})`
            : 'Hệ thống';
      const outOfScriptTag =
        turn.role === 'doctor' && turn.outOfScript ? ' `[Ngoài kịch bản]`' : '';
      const patientQuestionTag = turn.isPatientQuestion ? ' `[Bệnh nhân hỏi lại]`' : '';
      lines.push(
        `### [${formatClockSec(turn.elapsedSec)}] ${roleLabel}${outOfScriptTag}${patientQuestionTag}`,
      );
      lines.push(turn.text);

      if (turn.outcomes && turn.outcomes.length > 0) {
        lines.push('');
        for (const outcome of turn.outcomes) {
          const reasonText = outcome.reason ? ` — ${outcome.reason}` : '';
          lines.push(
            `- \`${outcome.factId}\`: **${outcome.outcome}** (${outcome.awardedPoints}/${outcome.maxPoints})${reasonText}`,
          );
        }
      }
      lines.push('');
    }
  }

  lines.push('## 2. Kết quả bảng kiểm', '');
  if (checklist.length === 0) {
    lines.push('_Ca bệnh chưa có dữ kiện bảng kiểm._');
  } else {
    lines.push('| Bước | Hướng | Giai đoạn | Mã ý | Trạng thái | Điểm | Lặp | Ghi chú / Nguồn |');
    lines.push('| ---: | --- | --- | --- | --- | ---: | ---: | --- |');
    for (const item of checklist) {
      const dirLabel = item.direction === 'patient_asks' ? 'BN → BS' : 'BS → BN';
      const noteParts: string[] = [];
      if (item.reason) {
        noteParts.push(item.reason);
      }
      if (item.sourceRef) {
        noteParts.push(`Nguồn: ${item.sourceRef}`);
      }
      const noteText =
        noteParts.length > 0 ? escapeMarkdownCell(noteParts.join(' | ')) : '—';
      lines.push(
        `| ${item.order} | ${dirLabel} | ${escapeMarkdownCell(item.stage)} | \`${item.factId}\` | ${OUTCOME_LABELS[item.outcome]} | ${item.awardedPoints}/${item.maxPoints} | ${item.duplicateCount} | ${noteText} |`,
      );
    }
  }

  lines.push('', '## 3. Thống kê nhanh', '');
  lines.push(`- **Đúng thứ tự (\`on_time\`):** ${onTimeIds.length > 0 ? onTimeIds.join(', ') : 'Không có'}`);
  lines.push(`- **Bỏ sót / nhảy qua (\`skipped\`):** ${skippedIds.length > 0 ? skippedIds.join(', ') : 'Không có'}`);
  lines.push(`- **Hỏi bù muộn (\`late_recovered\`):** ${lateRecoveredIds.length > 0 ? lateRecoveredIds.join(', ') : 'Không có'}`);
  lines.push(`- **Sai thứ tự tiên quyết (\`out_of_order\`):** ${outOfOrderIds.length > 0 ? outOfOrderIds.join(', ') : 'Không có'}`);
  lines.push(`- **Chưa hỏi tới (\`pending\`):** ${pendingIds.length > 0 ? pendingIds.join(', ') : 'Không có'}`);
  lines.push(`- **Số lượt hỏi lặp (\`duplicate\`):** ${totalDuplicates}`);
  lines.push(
    `- **Câu hỏi ngoài kịch bản (${outOfScriptQuestions.length}):** ${
      outOfScriptQuestions.length > 0
        ? outOfScriptQuestions.map((q) => `"${q.replace(/\r?\n/g, ' ')}"`).join('; ')
        : 'Không có'
    }`,
  );
  if (penaltyEvents.length > 0) {
    lines.push('', `## 4. Vi phạm quy tắc bị trừ điểm (-${penaltyTotal}đ)`, '');
    for (const p of penaltyEvents) {
      lines.push(
        `- **${p.label}** (\`-${p.penalty}đ\`): mệnh đề \`${p.matchedClause}\` — ${p.reason}${p.sourceRef ? ` (Nguồn: ${p.sourceRef})` : ''}`,
      );
    }
  }

  if (record.scratchpadText && record.scratchpadText.trim().length > 0) {
    lines.push('', '## 5. Bản nháp của học viên', '', record.scratchpadText.trim());
  }

  return lines.join('\n');
}
