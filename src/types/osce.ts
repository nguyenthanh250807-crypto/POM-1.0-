/**
 * Schema nền tảng cho repo pom1-osce.
 * Tuyệt đối không chứa dữ liệu y khoa giả; Trạm 3 chờ tài liệu gốc từ người dùng.
 */
export const DEFAULT_STATION_DURATION_SEC = 360; // 6 phút đếm ngược

export type StationNumber = 1 | 2 | 3;
export type SymptomKey =
  | 'dau_dau'
  | 'dau_nguc'
  | 'dau_bung'
  | 'ho'
  | 'sot'
  | 'non'
  | 'kho_tho'
  | 'tieu_chay';
export type SessionMode = 'study' | 'exam';
export type FactDirection = 'doctor_asks' | 'patient_asks';
export type LateOrderPolicy = 'deduct' | 'ignore' | 'full';

export type PatientMoodKey =
  | 'calm'
  | 'tired'
  | 'anxious'
  | 'guarded'
  | 'irritated';

export interface PatientMoodTransition {
  turnIndex: number;
  from: PatientMoodKey;
  to: PatientMoodKey;
  reason: string;
  comfortScore: number;
}

export interface PatientMoodSnapshot {
  key: PatientMoodKey;
  /** Độ tin cậy / thoải mái của bệnh nhân (0..100) */
  comfortScore: number;
  /** Điểm cộng/trừ trên thang 10 do trạng thái bệnh nhân gây ra */
  scoreDelta10: number;
  /** Lý do gần nhất khiến trạng thái thay đổi */
  lastReason?: string;
  /** Lịch sử các lần chuyển trạng thái trong phiên */
  history: PatientMoodTransition[];
}

export interface SymptomMeta {
  key: SymptomKey;
  label: string;
  askLocation: boolean;
  countOnlyNoDuration: boolean;
  shortNote: string;
}

export const SYMPTOM_ORDER: readonly SymptomKey[] = [
  'dau_dau',
  'dau_nguc',
  'dau_bung',
  'ho',
  'sot',
  'non',
  'kho_tho',
  'tieu_chay',
] as const;

export const SYMPTOM_META: Record<SymptomKey, SymptomMeta> = {
  dau_dau: {
    key: 'dau_dau',
    label: 'Đau đầu',
    askLocation: true,
    countOnlyNoDuration: false,
    shortNote: 'Nhóm đau — CÓ hỏi vị trí & hướng lan',
  },
  dau_nguc: {
    key: 'dau_nguc',
    label: 'Đau ngực',
    askLocation: true,
    countOnlyNoDuration: false,
    shortNote: 'Nhóm đau — CÓ hỏi vị trí & hướng lan',
  },
  dau_bung: {
    key: 'dau_bung',
    label: 'Đau bụng',
    askLocation: true,
    countOnlyNoDuration: false,
    shortNote: 'Nhóm đau — CÓ hỏi vị trí & hướng lan',
  },
  ho: {
    key: 'ho',
    label: 'Ho',
    askLocation: false,
    countOnlyNoDuration: false,
    shortNote: 'Toàn thân — KHÔNG hỏi vị trí',
  },
  sot: {
    key: 'sot',
    label: 'Sốt',
    askLocation: false,
    countOnlyNoDuration: false,
    shortNote: 'Toàn thân — KHÔNG hỏi vị trí',
  },
  non: {
    key: 'non',
    label: 'Nôn',
    askLocation: false,
    countOnlyNoDuration: true,
    shortNote: 'KHÔNG hỏi vị trí · CHỈ hỏi số lần',
  },
  kho_tho: {
    key: 'kho_tho',
    label: 'Khó thở',
    askLocation: false,
    countOnlyNoDuration: false,
    shortNote: 'Toàn thân — KHÔNG hỏi vị trí',
  },
  tieu_chay: {
    key: 'tieu_chay',
    label: 'Tiêu chảy',
    askLocation: false,
    countOnlyNoDuration: true,
    shortNote: 'KHÔNG hỏi vị trí · CHỈ hỏi số lần',
  },
};
export type ItemOutcome =
  | 'pending'
  | 'on_time'
  | 'skipped'
  | 'late_recovered'
  | 'out_of_order'
  | 'duplicate';

export interface StationMeta {
  station: StationNumber;
  label: string;
  description: string;
  hasOfficialTemplate: boolean;
}

export const STATION_META: Record<StationNumber, StationMeta> = {
  1: {
    station: 1,
    label: 'Trạm 1 · Khai thác bệnh sử',
    description:
      'Khai thác bệnh sử theo yêu cầu Trạm 1 (Untitled 2.md): B1–B4, 2 triệu chứng chính độc lập trong 8 triệu chứng (Đau đầu/ngực/bụng hỏi vị trí; Ho/Sốt/Nôn/Khó thở/Tiêu chảy không hỏi vị trí), nhóm linh hoạt, tiền sử, tóm tắt & đề xuất cận lâm sàng.',
    hasOfficialTemplate: true,
  },
  2: {
    station: 2,
    label: 'Trạm 2 · Cung cấp thông tin',
    description:
      'Kỹ năng cung cấp thông tin & trả kết quả cho bệnh nhân/người nhà qua 5 tình huống thi chính thức (TH2, TH4, TH5, TH7, TH10): đồng cảm, thông báo chẩn đoán dễ hiểu, hướng điều trị, Q&A 2 chiều (x2 điểm), Teach-back và kết thúc đúng hướng xử trí.',
    hasOfficialTemplate: true,
  },
  3: {
    station: 3,
    label: 'Trạm 3 · Tính chuyên nghiệp',
    description:
      'Đọc tình huống liền mạch kèm danh sách câu hỏi riêng, trình bày tự do (không bắt buộc thứ tự, nói nhầm được phép nói lại). Giám khảo theo dõi và tạo áp lực thời gian khi cần.',
    hasOfficialTemplate: true,
  },
};

export interface IntentGroup {
  /** Các cụm trong cùng nhóm có quan hệ OR; giữa các nhóm là AND */
  anyOf: string[];
}

export interface ForbiddenRule {
  id: string;
  label: string;
  /** Cụm từ vi phạm (so khớp chuẩn hóa không dấu trong từng mệnh đề) */
  patterns?: string[];
  /** Chỉ kích hoạt nếu cùng mệnh đề có ít nhất 1 từ khóa ngữ cảnh (vd: sốt, ho, nôn, khó thở, tiêu chảy) */
  contextKeywords?: string[];
  /** Regex chạy trên mệnh đề đã chuẩn hóa (không dấu, chữ thường) */
  regex?: string;
  /** Số điểm trừ (mỗi rule chỉ trừ tối đa 1 lần trong 1 phiên) */
  penalty: number;
  /** Lý do trừ điểm (chỉ hiện SAU KHI hết giờ / nộp bài) */
  reason: string;
  /** Lời đáp tự nhiên của bệnh nhân giả nếu lượt này không trúng mục hợp lệ nào (không lộ điểm) */
  patientNaturalReply?: string;
  sourceRef?: string;
}

export interface PenaltyEvent {
  ruleId: string;
  label: string;
  penalty: number;
  matchedClause: string;
  reason: string;
  sourceRef?: string;
}

export interface PatientFact {
  id: string;
  stage: string;
  order: number;
  /** Các mục có cùng orderGroup được phép đảo thứ tự cho nhau mà không bị tính bỏ qua/hỏi muộn */
  orderGroup?: string;
  /** Nếu true và có intentGroups: bỏ qua mở rộng đồng nghĩa chung & token_overlap rời để tránh khớp chéo giữa 2 triệu chứng */
  strictPatterns?: boolean;
  /** Các cụm loại trừ: nếu mệnh đề chứa 1 trong các cụm này thì bỏ qua không khớp fact này (vd: tránh "đau đầu ở đâu" khớp địa chỉ, "trước khi nghỉ hưu" khớp nghề hiện tại) */
  excludePhrases?: string[];
  /** Hướng giao tiếp: mặc định 'doctor_asks' (BS hỏi -> BN trả lời); 'patient_asks' (BN chủ động hỏi lại -> BS trả lời để chấm) */
  direction?: FactDirection;
  dependsOn?: string[];
  /** Chỉ dùng khi direction === 'patient_asks': câu hỏi nguyên văn BN chủ động hỏi lại BS */
  patientPrompt?: string;
  /** Chỉ dùng khi direction === 'patient_asks': tự kích hoạt sau khi BS hoàn tất các factId này */
  triggerAfterFactIds?: string[];
  /** Chỉ dùng khi direction === 'patient_asks': tự kích hoạt khi BS đạt tới bước order >= triggerAtOrder */
  triggerAtOrder?: number;
  /** Phản hồi trung lập của BN khi BS trả lời chưa đúng/chưa đủ ý câu BN hỏi lại */
  patientReplyOnMiss?: string;
  required: boolean;
  /** Điểm mục lấy từ bảng kiểm gốc (để trống nếu chưa có bảng kiểm chấm điểm) */
  points?: number;
  /** Số điểm trừ riêng khi hỏi bù (chỉ dùng khi policy === 'deduct') */
  latePenalty?: number;
  /** Gợi ý siêu ngắn (2–3 từ) chỉ hiện cho bước tiếp theo khi bật Gợi ý */
  shortHint?: string;
  /** Câu hỏi gợi ý — mặc định ẨN, chỉ hiện khi người học bật công tắc Gợi ý */
  promptHint?: string;
  /** Từ khóa / cụm câu hỏi BS (hoặc cụm ý chấm câu trả lời của BS khi direction === 'patient_asks') */
  questionPatterns: string[];
  /** Nhóm ý nâng cao (AND giữa nhóm, OR trong nhóm) */
  intentGroups?: IntentGroup[];
  /** Lời đáp nguyên văn của bệnh nhân (hoặc phản hồi tiếp nhận khi BS trả lời đạt câu BN hỏi lại) */
  patientReply: string;
  sourceRef?: string;
  note?: string;
}

export interface OsceCase {
  caseId: string;
  station: StationNumber;
  title: string;
  durationSec: number;
  /** Triệu chứng chính thứ nhất cho ngân hàng 16 ca Trạm 1 (8 triệu chứng × 2 ca) */
  primarySymptom?: SymptomKey;
  /** Triệu chứng chính thứ hai đi kèm hợp lý (đủ 2 triệu chứng chính theo yêu cầu Trạm 1) */
  secondarySymptom?: SymptomKey;
  /** Biến thể ca A hoặc B của cùng triệu chứng */
  caseVariant?: 'A' | 'B';
  /** True nếu thuộc ngân hàng 16 tình huống thi ngẫu nhiên Trạm 1 */
  isPool16?: boolean;
  /** Mã tình huống chính thức Trạm 2 (TH2, TH4, TH5, TH7, TH10) */
  station2Code?: 'TH2' | 'TH4' | 'TH5' | 'TH7' | 'TH10';
  /** True nếu thuộc bộ 5 tình huống thi chính thức Trạm 2 */
  isStation2Pool?: boolean;
  /** Đề bài tình huống lâm sàng gốc hiển thị cho BS đọc trước/trong khi tư vấn (Trạm 2) */
  clinicalVignette?: string;
  patientProfile: {
    displayName: string;
    openingLine: string;
    personaNote?: string;
  };
  facts: PatientFact[];
  /** Các quy tắc cấm / câu hỏi bị trừ điểm (chỉ hiển thị phản hồi chấm sau khi hết giờ / nộp bài) */
  forbiddenRules?: ForbiddenRule[];
  sourceFile?: string;
}

export interface RubricConfig {
  latePolicy: LateOrderPolicy;
  /** Tỉ lệ trừ mặc định (0..1) khi latePolicy === 'deduct' và mục không có latePenalty riêng */
  defaultLatePenaltyRatio: number;
  allowMultiIntentPerMessage: boolean;
  matchThreshold: number;
  /** Mặc định TẮT gợi ý để giống chạy trạm thật */
  hintsEnabled: boolean;
  /** Mặc định TẮT (ẩn đồng hồ 06:00 khi thi thực tế, vẫn tự động tắt ở phút thứ 6) */
  showTimer?: boolean;
  /** Mặc định BẬT (mỗi lần bệnh nhân trả lời trừ giây cố định theo phần khai thác; giám khảo: 0s) */
  deductTimeOnPatientReply?: boolean;
}

export const DEFAULT_RUBRIC_CONFIG: RubricConfig = {
  latePolicy: 'deduct',
  defaultLatePenaltyRatio: 0.5,
  allowMultiIntentPerMessage: true,
  matchThreshold: 0.6,
  hintsEnabled: false,
  showTimer: false,
  deductTimeOnPatientReply: true,
};

export interface SessionTurn {
  id: string;
  timestampIso: string;
  elapsedSec: number;
  role: 'doctor' | 'patient' | 'system';
  text: string;
  matchedFactIds?: string[];
  outOfScript?: boolean;
  /** Số giây trừ thêm cho lượt trả lời của bệnh nhân (cố định theo phần khai thác; 0 cho giám khảo) */
  replyTimeCostSec?: number;
  /** True nếu lượt này là câu Bệnh nhân chủ động hỏi lại Bác sĩ */
  isPatientQuestion?: boolean;
  /** Mã mục bảng kiểm gắn với câu Bệnh nhân vừa hỏi lại */
  patientQuestionFactId?: string;
  /** Mã câu hỏi của Bệnh nhân mà lượt này của Bác sĩ đã trả lời */
  answeredPatientQuestionId?: string;
  outcomes?: Array<{
    factId: string;
    outcome: ItemOutcome;
    awardedPoints: number;
    maxPoints: number;
    reason?: string;
  }>;
  /** Các vi phạm quy tắc bị trừ điểm ở lượt này (ẩn trong khi thi, chỉ hiện sau khi nộp bài) */
  penalties?: PenaltyEvent[];
}

export interface OsceSessionRecord {
  sessionId: string;
  caseId: string;
  station: StationNumber;
  caseTitle: string;
  mode?: SessionMode;
  startedAt: string;
  endedAt: string;
  durationSec: number;
  timeRemainingSec: number;
  replyTimeDeductedSec?: number;
  scratchpadText?: string;
  rubricConfig: RubricConfig;
  totalScore: number;
  maxScore: number;
  /** Điểm quy đổi sang thang tối đa 10 (đã tính ảnh hưởng trạng thái BN) */
  score10?: number;
  /** Thang điểm tối đa quy đổi (luôn là 10) */
  maxScore10?: number;
  /** Điểm cộng/trừ trên thang 10 từ trạng thái bệnh nhân */
  moodScoreDelta10?: number;
  /** Trạng thái bệnh nhân ở cuối phiên (kèm lịch sử chuyển trạng thái) */
  patientMood?: PatientMoodSnapshot;
  penaltyTotal?: number;
  turns: SessionTurn[];
}
