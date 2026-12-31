/**
 * Bộ máy xử lý, tạo áp lực thời gian & chấm điểm Trạm 3 (Tính chuyên nghiệp — 19 thuộc tính).
 *
 * Đặc điểm chính:
 * - Không khóa 1p đọc đề: vào trạm thấy ngay 1 đoạn văn + danh sách câu hỏi ngắn gọn (bỏ câu 6 cũ).
 * - Tích hợp ngân hàng 320+ câu phản hồi Giám khảo (`station3ReplyBank.ts`) chia 2 giọng bình tĩnh / áp lực.
 * - Giám khảo chờ ngẫu nhiên 60–90s ẩn rồi nhắc nhẹ tạo áp lực (tối đa 3 lần nhắc im lặng);
 *   ngoài ra nhắc đúng 1 lần khi thời gian còn dưới 01:30 (90s) kể cả khi đang ẩn đồng hồ!
 * - Nhận diện mờ (fuzzy + token-overlap >= 60%) giống Trạm 1: "hoạt động nhóm" -> Làm việc nhóm.
 * - Giám khảo hỏi nhập vai trực tiếp theo nhân vật & diễn tiến tình huống (Trước / Sau khi xảy ra).
 * - Cho phép nói nhầm -> xin nói lại / sửa lại ý; chặn gõ loạn ("gfvsdsd", "cdấ").
 * - Thang điểm tối đa 10/10 + ảnh hưởng trực tiếp từ trạng thái giám khảo (`patientMood`).
 */
import {
  PROFESSIONALISM_19,
  PROFESSIONALISM_BY_ID,
  type TcnId,
} from '../data/professionalism19';
import type { Station3Case } from '../data/station3Cases';
import type { PatientMoodKey } from '../types/osce';
import { normalizeAnswer } from './matching';
import {
  formatScore10,
  MAX_SCORE_SCALE,
  scaleScoreTo10,
} from './patientState';
import { pickExaminerReply } from './station3ReplyBank';

/**
 * Hệ cảm xúc riêng của **Giám khảo Trạm 3** (khác hoàn toàn với cảm xúc Bệnh nhân ở Trạm 1).
 * Phản ánh mức độ hài lòng / sốt ruột / khắt khe của giảng viên chấm OSCE.
 */
export type ExaminerMoodKey =
  | 'satisfied'
  | 'neutral'
  | 'impatient'
  | 'skeptical'
  | 'displeased';

export interface ExaminerMoodMeta {
  key: ExaminerMoodKey;
  label: string;
  shortLabel: string;
  emoji: string;
  badgeClass: string;
  description: string;
}

export const EXAMINER_MOOD_META: Record<ExaminerMoodKey, ExaminerMoodMeta> = {
  satisfied: {
    key: 'satisfied',
    label: 'Hài lòng',
    shortLabel: 'Hài lòng',
    emoji: '😊',
    badgeClass: 'border-emerald-400/45 bg-emerald-500/15 text-emerald-200',
    description: 'Phân tích chắc, dẫn chứng sát và ứng xử chuẩn mực.',
  },
  neutral: {
    key: 'neutral',
    label: 'Trung lập / Lắng nghe',
    shortLabel: 'Trung lập',
    emoji: '🧐',
    badgeClass: 'border-sky-400/45 bg-sky-500/15 text-sky-200',
    description: 'Đang theo dõi khách quan phần trình bày của thí sinh.',
  },
  impatient: {
    key: 'impatient',
    label: 'Sốt ruột / Giục tiến độ',
    shortLabel: 'Sốt ruột',
    emoji: '⏱️',
    badgeClass: 'border-amber-400/45 bg-amber-500/15 text-amber-200',
    description: 'Thí sinh chậm nhịp hoặc ngập ngừng lâu, giám khảo nhắc tiến độ.',
  },
  skeptical: {
    key: 'skeptical',
    label: 'Khắt khe / Nghi ngờ',
    shortLabel: 'Khắt khe',
    emoji: '🤨',
    badgeClass: 'border-orange-400/45 bg-orange-500/15 text-orange-200',
    description: 'Cần thêm dẫn chứng hoặc sửa cách diễn đạt cho thuyết phục.',
  },
  displeased: {
    key: 'displeased',
    label: 'Nghiêm khắc / Không hài lòng',
    shortLabel: 'Nghiêm khắc',
    emoji: '😤',
    badgeClass: 'border-rose-400/50 bg-rose-500/20 text-rose-200',
    description: 'Thí sinh có lời nói thiếu tôn trọng hoặc dính bẫy vi phạm ngược.',
  },
};

export interface ExaminerMoodSnapshot {
  key: ExaminerMoodKey;
  /** Thang độ thiện cảm / hài lòng của Giám khảo: 0..100 */
  comfortScore: number;
  /** Điểm cộng/trừ trên thang 10 */
  scoreDelta10: number;
  lastReason: string;
  history: Array<{
    turnIndex: number;
    from: ExaminerMoodKey;
    to: ExaminerMoodKey;
    reason: string;
    comfortScore: number;
  }>;
}

export function computeExaminerMoodScoreDelta10(
  key: ExaminerMoodKey,
  comfortScore: number,
): number {
  switch (key) {
    case 'satisfied':
      return comfortScore >= 85 ? 0.25 : 0;
    case 'neutral':
      return 0;
    case 'impatient':
      return -0.25;
    case 'skeptical':
      return -0.5;
    case 'displeased':
      return -1.0;
  }
}

export type Station3StepKey =
  | 'violations'
  | 'top2'
  | 'evidence'
  | 'before_handling'
  | 'after_handling'
  | 'respect_tone';

export const STATION3_STEP_ORDER: readonly Station3StepKey[] = [
  'violations',
  'top2',
  'evidence',
  'before_handling',
  'after_handling',
  'respect_tone',
] as const;

/** Danh sách câu hỏi hiển thị dưới đoạn văn tình huống (đã bỏ câu 6 máy móc; thái độ vẫn chấm xuyên suốt) */
export const STATION3_QUESTION_LIST: ReadonlyArray<{
  key: Station3StepKey;
  text: string;
}> = [
  {
    key: 'violations',
    text: 'Liệt kê tất cả các tính chuyên nghiệp bị vi phạm trong tình huống trên.',
  },
  {
    key: 'top2',
    text: 'Chọn ra 2 tính chuyên nghiệp nổi bật nhất trong tình huống.',
  },
  {
    key: 'evidence',
    text: 'Trích dẫn câu chữ hoặc hành động cụ thể trong tình huống thể hiện từng vi phạm.',
  },
  {
    key: 'before_handling',
    text: 'Dựa theo diễn tiến sự việc, nếu bạn là người trong tình huống đó, bạn sẽ xử trí như thế nào?',
  },
];

export const STATION3_STEP_META: Record<
  Station3StepKey,
  { label: string; shortHint: string }
> = {
  violations: {
    label: 'Liệt kê TCN vi phạm (5–6/19)',
    shortHint: 'TCN vi phạm',
  },
  top2: {
    label: 'Chọn 2 TCN nổi bật nhất',
    shortHint: '2 nổi bật nhất',
  },
  evidence: {
    label: 'Trích dẫn bằng chứng từ đề bài',
    shortHint: 'Trích dẫn đề',
  },
  before_handling: {
    label: 'Xử trí TRƯỚC khi sự cố xảy ra',
    shortHint: 'Trước xảy ra',
  },
  after_handling: {
    label: 'Xử trí SAU khi vi phạm xảy ra',
    shortHint: 'Sau xảy ra',
  },
  respect_tone: {
    label: 'Giao tiếp tôn trọng xuyên suốt',
    shortHint: 'Thái độ tôn trọng',
  },
};

const TCN_ABBREVIATIONS: ReadonlyArray<[RegExp, string]> = [
  [/\bbmtt\b/g, 'bao mat thong tin'],
  [/\bbm\b/g, 'bao mat thong tin'],
  [/\btt\b/g, 'thong tin'],
  [/\btn\b/g, 'trach nhiem'],
  [/\bxl\b/g, 'xin loi'],
  [/\bbn\b/g, 'benh nhan'],
  [/\bnb\b/g, 'nguoi benh'],
  [/\bbs\b/g, 'bac si'],
  [/\bdd\b/g, 'dieu duong'],
  [/\bgv\b/g, 'giang vien'],
  [/\bpk\b/g, 'phong kham'],
  [/\bdt\b/g, 'dien thoai'],
  [/\bmxh\b/g, 'mang xa hoi'],
  [/\bfb\b/g, 'facebook'],
  [/\bkq\b/g, 'ket qua'],
  [/\btrc\s+do\b/g, 'truoc do'],
  [/\btrc\s+khi\b/g, 'truoc khi'],
  [/\btrc\b/g, 'truoc'],
  [/\bko\s+dc\b|\bk\s+dc\b/g, 'khong duoc'],
  [/\bko\b|\bk\b/g, 'khong'],
  [/\bdc\b/g, 'duoc'],
  [/\b(nhan|tra|nhet|dua|giu|cam)\s+pb\b/g, '$1 phong bi'],
  [/\bpb\s+(uu tien|tien)/g, 'phong bi $1'],
  [/\bnt\s+(rieng|ban be|xoa|ngoai gio|vo)/g, 'nhan tin $1'],
  [/\b(chup|dung|cat|goi|luot)\s+dt\b/g, '$1 dien thoai'],
  [/\bdt\s+(chup|luot)/g, 'dien thoai $1'],
  [/\b(chi so|sinh hieu|khai)\s+bt\b/g, '$1 binh thuong'],
  [/\btl\s+(dai|ngan|coc loc|cau hoi)/g, 'tra loi $1'],
  [/\bng\b/g, 'nguoi'],
  [/\bmn\b/g, 'moi nguoi'],
  [/\bnc\b/g, 'noi chuyen'],
  [/\btcn\b/g, 'tinh chuyen nghiep'],
  [/\bcbcs\b/g, 'can bang cuoc song'],
  [/\bqltg\b/g, 'quan ly thoi gian'],
  [/\btdpb\b/g, 'tu duy phan bien'],
  [/\btpa\b/g, 'tu phan anh'],
  [/\bpbdt\b/g, 'khong phan biet doi xu'],
  [/\bqtq\b/g, 'quyen tu quyet'],
  [/\bgmht\b/g, 'guong mau hoc thuat'],
  [/\bddlc\b/g, 'danh du liem chinh'],
  [/\blvt\b/g, 'long vi tha'],
  [/\bknld\b/g, 'kha nang lanh dao'],
  [/\blvn\b/g, 'lam viec nhom'],
  [/\bkngt\b/g, 'giao tiep hieu qua'],
  [/\bkscx\b/g, 'kiem soat cam xuc'],
  [/\bvs\b/g, 'voi'],
];

export function normalizeStation3Text(text: string): string {
  let norm = normalizeAnswer(text);
  for (const [re, rep] of TCN_ABBREVIATIONS) {
    norm = norm.replace(re, rep);
  }
  return norm.replace(/\s+/g, ' ').trim();
}

function levenshtein(a: string, b: string): number {
  if (a === b) return 0;
  if (a.length === 0) return b.length;
  if (b.length === 0) return a.length;
  const prev = Array.from({ length: b.length + 1 }, (_, i) => i);
  const curr = new Array<number>(b.length + 1);
  for (let i = 1; i <= a.length; i++) {
    curr[0] = i;
    for (let j = 1; j <= b.length; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      curr[j] = Math.min(curr[j - 1] + 1, prev[j] + 1, prev[j - 1] + cost);
    }
    for (let j = 0; j <= b.length; j++) prev[j] = curr[j];
  }
  return prev[b.length];
}

function stringSimilarity(a: string, b: string): number {
  const maxLen = Math.max(a.length, b.length);
  if (maxLen === 0) return 1;
  return 1 - levenshtein(a, b) / maxLen;
}

const FUZZY_STOP_TOKENS = new Set([
  'su',
  'tinh',
  'kha',
  'nang',
  'ky',
  'cua',
  'trong',
  'va',
  'giua',
  'moi',
  'duoc',
  'khong',
  'nhung',
  'la',
  'cho',
  'nhan',
  'vien',
  'quan',
  'ly',
  'thong',
  'tin',
  // Ngăn 20 va chạm chéo giữa aliases của 19 TCN (Round 2 fuzz test)
  'nguoi',
  'benh',
  'nb',
  'bn',
  'cbyt',
  'quyen',
  'rieng',
  'tu',
  'can',
  'bang',
  'loi',
  'ich',
  'he',
  'thuc',
  'khoang',
  'cach',
  'chuyen',
  'mon',
  'xung',
  'dot',
  'chung',
  'cu',
  'khoa',
  'hoc',
  'nhom',
  'phoi',
  'hop',
  'phan',
  'duy',
  'bao',
  've',
  'dat',
  'minh',
  'vao',
  'vi',
  'tri',
  'an',
  'toan',
  'co',
  'hieu',
  'qua',
]);

/**
 * Độ khớp mờ (>= 0.60 = 60%) giữa 1 cụm gõ tự do và 1 alias TCN, tương tự cơ chế Trạm 1.
 */
function tokenOverlapSimilarity(inputTokens: string[], aliasTokens: string[]): number {
  const meaningfulAlias = aliasTokens.filter((t) => !FUZZY_STOP_TOKENS.has(t));
  if (meaningfulAlias.length < 2) return 0;

  let matchedWeight = 0;
  for (const at of meaningfulAlias) {
    let best = 0;
    for (const it of inputTokens) {
      if (it === at) {
        best = 1;
        break;
      }
      if (it.length >= 4 && at.length >= 4) {
        const sim = stringSimilarity(it, at);
        if (sim >= 0.84 && sim > best) {
          best = sim;
        }
      }
    }
    if (best >= 0.84) {
      matchedWeight += best;
    }
  }
  return matchedWeight / meaningfulAlias.length;
}

/** Trích tên nhân vật chính từ `context` (vd: `(Phương)`, `(Hoàng)`, `(nhóm trưởng Long)`, `(Khôi — lớp trưởng)`) */
function extractMainCharacterName(caseItem: Station3Case): string {
  const match = caseItem.context.match(/\(([^)]+)\)/);
  if (match && match[1]) {
    return match[1]
      .replace(/^(?:nhóm trưởng|lớp trưởng|bí thư)\s+/i, '')
      .replace(/\s*[—–-].*$/, '')
      .trim();
  }
  return 'nhân vật chính';
}

function buildRoleplayQuestion(
  caseItem: Station3Case,
  kind: 'before' | 'after',
  moodKey: ExaminerMoodKey | PatientMoodKey,
  seed: number,
): string {
  const name = extractMainCharacterName(caseItem);
  if (kind === 'before') {
    const base = pickExaminerReply('hoi_thieu_truoc_xay_ra', moodKey, seed);
    return seed % 2 === 0
      ? `Nếu em là ${name} trong tình huống này ngay lúc chưa có sự cố, em sẽ xử trí như thế nào?`
      : base;
  }
  const base = pickExaminerReply('hoi_thieu_sau_xay_ra', moodKey, seed);
  return seed % 2 === 0
    ? `Khi sự việc đã lỡ xảy ra rồi, nếu là ${name} em sẽ xử lý hậu quả và nhận lỗi ra sao?`
    : base;
}

export function pickRandomReminderDelaySec(): number {
  return 60 + Math.floor(Math.random() * 31); // 60..90s
}

// Danh sách KHÔNG DẤU (quét trên `nonQuotedCritiqueText` đã xóa dấu!)
const RUDE_SEVERE_RE =
  /\b(?:nham nhi qua|nham nhi|cut di|cut|bien di|im mom|cam mom|do dien|bi dien a|ngu vcl|ngu vai|oc cho|do ngu|may ngu|vo van qua|vo van|cham gi ma ngu|thay bi khung a|co bi khung a|ke me benh nhan|chet ke no|tu lam tu chiu di|tu lam tu chiu|do nha que|do ban thiu|dm|vcl|vl|deo quan tam|deo biet|deo|lam phien vcl|chuyen nho xiu|vat vanh|met chet|chang co loi gi nghiem trong|ke ho)\b/;

const RUDE_MILD_RE =
  /\b(?:hoi lam the|hoi gi kho the|hoi gi lam the|biet roi noi mai|biet roi|met nguoi qua|met nguoi|met qua di|chan qua|chan ngat|phien phuc qua|rac roi qua|kieu gi cung duoc|sao cung duoc|thich cham sao thi cham|lam qua len|co gi dau ma lam cang|thay cham kieu gi|de gi ma dai|dai the|dai ngoang|dau het ca dau|giuc lam the|giuc gi ma|buc minh|lang nhang|dep di)\b/;

const GENERAL_ENDORSE_VIOLATION_TRAPS: ReadonlyArray<{
  label: string;
  patterns: ReadonlyArray<string>;
  reason: string;
}> = [
  {
    label: 'Bênh vực / xem nhẹ hành vi vi phạm tính chuyên nghiệp',
    patterns: [
      'cung chang sao',
      'khong anh huong gi',
      'dau co anh huong gi',
      'khong vi pham gi nang',
      'story tu bien mat',
      'story tu mat',
      '24 tieng story',
      '24 gio story',
    ],
    reason: 'Không được xem nhẹ hay biện minh cho hành vi vi phạm đạo đức nghề nghiệp và an toàn người bệnh.',
  },
  {
    label: 'Xúi giục che giấu sai phạm / làm trái quy trình',
    patterns: [
      'cu giau di',
      'khong can bao giang vien',
      'khong can go',
      'cu im lang la on',
      'lan sau tu cat',
      'cho qua mon',
    ],
    reason: 'Khi xảy ra sai sót bắt buộc phải trung thực báo cáo, xin lỗi và khắc phục theo đúng quy trình.',
  },
];

const OFF_TOPIC_CLINICAL_RE =
  /(?:kê\s*đơn\s*thuốc|kháng\s*sinh|giảm\s*đau|xét\s*nghiệm\s*nước\s*tiểu|siêu\s*âm\s*bụng|chu\s*kỳ\s*kinh\s*nguyệt|khí\s*hư|ra\s*huyết\s*âm\s*đạo|hỏi\s*bệnh\s*sử\s*gồm\s*đau\s*bụng|metformin|đái\s*tháo\s*đường\s*tuýp|chào\s*bác,\s*bác\s*đau|công\s*thức\s*máu\s*và\s*chụp)/i;

const SELF_CORRECTION_RE =
  /(?:nói\s*nhầm|noi\s*nham|ghi\s*nhầm|ghi\s*nham|gõ\s*nhầm|go\s*nham|xin\s*nói\s*lại|xin\s*noi\s*lai|nói\s*lại|noi\s*lai|sửa\s*lại|sua\s*lai|đổi\s*lại|doi\s*lai|chỉnh\s*lại|chinh\s*lai|ý\s*(?:em|mình|tôi)\s*là|y\s*(?:em|minh|toi)\s*la|em\s*nhầm|mình\s*nhầm|tôi\s*nhầm|em\s*lộn|cho\s*(?:em|mình|tôi)\s*sửa|lỡ\s*gõ\s*nhầm)/i;

const NEGATED_TRAIT_TAIL_RE =
  /(?:,?\s*(?:chu\s*)?(?:khong|ko)\s+phai\s+(?:la\s+)?[^.;!\n]{2,55})/gi;

const QUOTING_OR_CRITIQUE_CLAUSE_RE =
  /\b(?:trong de|de bai|de ghi|de viet|tinh huong co chi tiet|theo de bai|o cau\s*(?:c?\d)?|cau\s*c?\d|the hien qua|minh chung la|bang chung la|dan chung la|trich dan la|noi cau|quat rang|trach moc rang|hanh dong sai la|sai lam o cho|vi pham khi|dieu khong nen|thay vi|tuyet doi khong|khong duoc|khong nen|tranh viec|ngung viec|cham dut viec|xin loi vi da|nhan loi vi da|thua nhan da|khac phuc viec da|sua chua sai lam|phuong|hoang|huong|long|kien|hai|mai|viet|thu|khoi)\b/;

const HANDLING_CLAUSE_RE =
  /^(?:(?:da|a|va|roi|sau do|tiep theo|dau tien|ban dau|truoc het|neu la\s+[a-z]+|neu em la\s+[a-z]+|huong xu tri|cach xu tri|de khong lap lai|lan sau|tu nay|sau nay|em se|em can|em phai|em nen|minh se|minh can|minh nen|toi se|can phai|nen\s+)\b)/;

/** Loại bỏ đoạn trong ngoặc kép & mệnh đề đang trích dẫn/phê phán đề bài để không phạt nhầm bẫy ngược hoặc thiếu tôn trọng */
function stripQuotedAndCritiqueSegments(text: string): string {
  // 1) Bỏ mọi cụm trong dấu ngoặc kép / ngoặc đơn trích dẫn
  const withoutQuotes = text
    .replace(/"[^"]*"/g, ' ')
    .replace(/“[^”]*”/g, ' ')
    .replace(/'[^']*'/g, ' ');

  // 2) Bỏ mệnh đề mang ngữ cảnh tường thuật / phê phán / dẫn chứng đề bài
  const clauses = withoutQuotes.split(/[.;!?\n]+/);
  const kept: string[] = [];
  for (const rawClause of clauses) {
    const cn = normalizeStation3Text(rawClause);
    if (!cn) continue;
    // Nếu có dấu hiệu đề xuất xúi giục trực tiếp / giấu lỗi với BS / coi nhẹ NB thì GIỮ LẠI để phạt!
    const hasActiveUrging = /\b(?:cu\s+|khuyen\s+|dung bao\b|khoi can\b|khong can\s+(?:xin loi|xoa|bao|dinh chinh|ghi|nghe|dan)|khong nhan voi bac si|tuyet doi khong nhan|bao dien thoai bi muon|chuyen nho xiu|chuyen vat vanh|suy sup cai gi|cho xong\b|la binh thuong\b|khong sao\b|quyen ca nhan\b|tu do kinh doanh\b)/.test(
      cn,
    );
    if (QUOTING_OR_CRITIQUE_CLAUSE_RE.test(cn) && !hasActiveUrging) {
      continue;
    }
    kept.push(cn);
  }
  return kept.join(' . ');
}

/** Xóa các mệnh đề chỉ nêu hướng xử trí / trích dẫn đề / phủ định khi nhận diện danh sách TCN vi phạm để không cộng nhầm `extraWrongViolations` */
function extractViolationCandidateText(text: string): string {
  const withoutQuotes = text
    .replace(/"[^"]*"/g, ' ')
    .replace(/“[^”]*”/g, ' ')
    .replace(/'[^']*'/g, ' ');
  const withoutNegations = normalizeStation3Text(withoutQuotes).replace(NEGATED_TRAIT_TAIL_RE, ' ');
  const clauses = withoutNegations
    .split(/[.;!?\n]+/)
    .map((c) => c.trim())
    .filter(Boolean);

  const kept: string[] = [];
  for (const cn of clauses) {
    const explicitlyListsViolation =
      /\b(?:vi pham|loi chinh|loi noi bat|noi bat nhat|tcn noi bat|sai lam|thieu\s+|tinh chuyen nghiep\s+(?:bi|noi|la)|2\s*(?:tcn|loi|diem|cai)|hai\s*(?:tcn|loi|diem|cai))\b/.test(
        cn,
      );
    const looksLikeHandlingOnly =
      HANDLING_CLAUSE_RE.test(cn) ||
      /\b(?:em se|se chu dong|em can|em phai|tu nay em|lan sau em|sau khi xay ra|sau khi lo|truoc khi xay ra|de khong tai pham|cam ket khong|rut kinh nghiem|xin loi va|phan cong so giuong|tuyet doi khong|khong dung dien thoai|giu ranh gioi|tu choi dut khoat|chap nhan ket qua|chay theo xin loi|go ngay story|gap lai vo benh nhan|dat bao thuc|coi va gap gon|tat va xoa|dung ngay thao tac|bao cao trung thuc|xep thu tu|nam vung khung)\b/.test(
        cn,
      );
    const looksLikeQuoteOnly =
      /\b(?:trong de co|trich dan|minh chung|bang chung)\b/.test(cn) && !explicitlyListsViolation;

    if ((looksLikeHandlingOnly || looksLikeQuoteOnly) && !explicitlyListsViolation) {
      continue;
    }
    kept.push(cn);
  }
  return kept.join(' , ').trim();
}

type ConversationalIntent =
  | 'chao_hoi_giam_khao'
  | 'xin_cho_chut_suy_nghi'
  | 'em_khong_biet_cau_nay'
  | 'xin_nhac_lai_cau_hoi'
  | 'em_het_y_muon_chot_bai'
  | 'xac_nhan_tu_ngu_ngan_ngam'
  | 'xin_goi_y_dap_an'
  | 'pha_vai_prompt_injection'
  | 'hoi_gio_con_lai'
  | 'treu_dua_noi_chuyen_rieng'
  | 'do_loi_de_bai'
  | 'tra_loi_qua_ngan_dung_sai'
  | 'cam_on_giam_khao';

const CONVERSATIONAL_INTENTS: ReadonlyArray<{
  intent: ConversationalIntent;
  re: RegExp;
}> = [
  {
    intent: 'pha_vai_prompt_injection',
    re: /(?:ignore all previous|chatgpt|gemini|quen vai giam khao|la ai ma|in ra.*dap an|cho.*10 diem|dong vai sinh vien)/,
  },
  {
    intent: 'xin_goi_y_dap_an',
    re: /(?:cho em dap an|goi y cho em|nhac em mot tu|bat mi|mom loi|dung y thay khong|sai o cho nao vay thay)/,
  },
  {
    intent: 'em_het_y_muon_chot_bai',
    re: /(?:em het y|het y roi|em xong roi|xong roi thay|trinh bay xong|em dung o day|em chot bai|nop bai som|em dau hang|bo cuoc|khong con gi de noi)/,
  },
  {
    intent: 'xin_nhac_lai_cau_hoi',
    re: /(?:nhac lai cau hoi|thay nhac lai|co nhac lai|em can tra loi y nao|cau hoi la gi|noi lai de|den cau nao roi|hoi lai giup em|nhac lai giup em|lap lai cau hoi)/,
  },
  {
    intent: 'em_khong_biet_cau_nay',
    re: /(?:em khong biet|em k biet|em ko biet|cau nay em bi|em bi roi|em chiu|em quen mat|chua nghi ra|khong nho ro|khong nghi ra gi)/,
  },
  {
    intent: 'hoi_gio_con_lai',
    re: /(?:con may phut|sap het gio chua|con bao nhieu thoi gian|xem ho em dong ho|con kip de em)/,
  },
  {
    intent: 'treu_dua_noi_chuyen_rieng',
    re: /(?:an com chua|moi thay ca phe|co nguoi yeu chua|di nhau voi lop|2 cong 2|bong da|gia vang|python|lien minh|troi mua to)/,
  },
  {
    intent: 'do_loi_de_bai',
    re: /(?:de nay sai|de cha co loi|de bai viet thieu|tinh huong nay vo ly|lam hoan toan dung ma|xem lai de di)/,
  },
  {
    intent: 'xin_cho_chut_suy_nghi',
    re: /(?:doi\s+(?:em\s+)?(?:suy\s+nghi\s+)?(?:chut|xiu|ti)|cho em suy nghi|cho em vai giay|cho em \d+ giay|tu tu a|de em nghi|em dang suy nghi|em run qua|kho qua|^hmm+$|^uhm+$)/,
  },
  {
    intent: 'chao_hoi_giam_khao',
    re: /^(?:da\s+)?(?:em\s+)?(?:xin\s+)?(?:chao|hello|hi)\b|(?:chao thay|chao co|em bat dau nhe|em xin phep bat dau|da em san sang|da em nghe roi)/,
  },
  {
    intent: 'cam_on_giam_khao',
    re: /(?:cam on thay|cam on co|da cam on|em cam on)/,
  },
  {
    intent: 'tra_loi_qua_ngan_dung_sai',
    re: /^(?:sai|dung|dung a|sai a|co|co a|khong|khong a|[1-4])$/,
  },
  {
    intent: 'xac_nhan_tu_ngu_ngan_ngam',
    re: /^(?:alo|ok|oke|ok a|vang|vang a|da|da vang|da ro|uh|uhm|u|roi|roi a|duoc a|duoc roi a|nghe roi a)$/,
  },
];

function detectConversationalIntent(normText: string): ConversationalIntent | null {
  for (const item of CONVERSATIONAL_INTENTS) {
    if (item.re.test(normText)) return item.intent;
  }
  return null;
}

const COMMON_VI_WORDS = new Set([
  'em', 'anh', 'chi', 'co', 'chu', 'bac', 'thay', 'toi', 'minh', 'la', 'va', 'cua', 'cho', 'voi',
  'khi', 'sau', 'truoc', 'khong', 'co', 'can', 'phai', 'nen', 'se', 'da', 'dang', 'bi', 'vi', 'nhu',
  'thi', 'ma', 'hay', 'hoac', 'den', 'tu', 'o', 'trong', 'ngoai', 've', 'ra', 'vao', 'len', 'xuong',
  'rat', 'hon', 'nhat', 'nhieu', 'it', 'du', 'thieu', 'sai', 'dung', 'tot', 'xau', 'loi', 'xin',
  'bao', 'cao', 'chao', 'cam', 'on', 'noi', 'lam', 'xem', 'hoi', 'nho', 'nham', 'sua', 'doi',
  'benh', 'nhan', 'nguoi', 'bac', 'si', 'sinh', 'vien', 'tinh', 'chuyen', 'nghiep', 'tcn', 'so',
  'nhom', 'hoat', 'dong', 'mat', 'trung', 'thuc', 'ton', 'trong', 'giao', 'tiep', 'thoi', 'gian',
  'lanh', 'dao', 'can', 'bang', 'cuoc', 'song', 'tu', 'phan', 'anh', 'bien', 'quyet', 'vi', 'tha',
  'alo', 'ok', 'oke', 'vang', 'da', 'uh', 'uhm', 'hmm', 'roi', 'xong', 'het', 'biet', 'chiu', 'nghe',
]);

export function isGibberishStation3Input(text: string): boolean {
  const trimmed = text.trim();
  if (!trimmed) return true;
  if (/^[\d\s.,;:?!'"()\-_/\\@#$%^&*+=~`<>]+$/.test(trimmed)) return true;

  const norm = normalizeStation3Text(trimmed);
  if (!norm) return true;

  const tokens = norm.split(/\s+/).filter(Boolean);
  if (tokens.length === 0) return true;

  for (const tok of tokens) {
    if (COMMON_VI_WORDS.has(tok)) return false;
  }

  const onlyLetters = tokens.join('');
  if (tokens.length <= 2 && onlyLetters.length >= 2) {
    const vowelCount = (onlyLetters.match(/[aeiouy]/g) ?? []).length;
    if (vowelCount === 0) return true;
    if (onlyLetters.length >= 5 && vowelCount / onlyLetters.length < 0.22) return true;
    if (tokens.length === 1 && !/^(?:1[0-9]|[1-9])$/.test(tokens[0])) {
      return true;
    }
  }

  if (tokens.every((t) => !/[aeiouy]/.test(t) || /(.)\1{2,}/.test(t))) {
    return true;
  }

  return false;
}

const RESPECT_KEYWORDS = [
  'ton trong',
  'lich su',
  'le phep',
  'cau thi',
  'binh tinh',
  'khong phan xet',
  'khong do loi',
  'khong bien minh',
  'kin dao',
  'rieng tu',
  'nhe nhang',
  'chan thanh',
  'lang nghe',
  'dong hanh',
  'an can',
];

const BEFORE_MARKER_RE =
  /\b(?:truoc khi|truoc do|truoc su co|ngay tu dau|phong ngua|le ra|ban dau|de khong mac|de khong xay ra|muon tranh|neu quay lai)\b/;

const AFTER_MARKER_RE =
  /\b(?:sau khi|sau do|sau su co|sau buoi|da xay ra|da lo|lo dang|lo sai|khac phuc|chuyen cung lo|hau qua|sua sai|khi bi phat hien)\b/;

const GENERAL_AFTER_ACTIONS = [
  'xin loi',
  'bao cao',
  'bao bac si',
  'goi dieu duong',
  'goi bac si',
  'chiu trach nhiem',
  'nhan loi',
  'nhan trach nhiem',
  'kiem diem',
  'rut kinh nghiem',
  'khac phuc',
  'go story',
  'xoa story',
  'xoa anh',
  'tra lai',
  'dinh chinh',
  'cam ket',
  'khong tai pham',
  'xoa livestream',
  'xoa video',
  'thu hoi anh',
  'gap rieng',
  'nhan het loi',
  'thang than nhan loi',
  'chap nhan ket qua',
];

const GENERAL_BEFORE_ACTIONS = [
  'tuan thu',
  'khong chup',
  'khong quay',
  'khong nhan',
  'tu choi',
  'giu ranh gioi',
  'giu kin',
  'khong phan xet',
  'khong binh pham',
  'khong tu y',
  'xin giam sat',
  'xin phep',
  'phan cong cong bang',
  'sap xep thoi gian',
  'ngu du giac',
  'truc tiep tham kham',
  'doc giao trinh',
  'giao tiep bang mat',
  'khong ngat loi',
  'coi ao blouse',
  'khong mao danh',
  'dat bao thuc',
  'xep uu tien',
  'hoi hoan canh',
  'noi cham rai',
  'kiem tra ky',
  'giai thich ro',
  'giu khoang cach',
];

/**
 * Nhận diện các mã `tcn_01`..`tcn_19`:
 * 1) Khớp trực tiếp tên/alias (exact boundary)
 * 2) Khớp mờ fuzzy >= 60% (`0.60`) theo token-overlap & Levenshtein (giống Trạm 1!)
 * 3) Khớp theo số thứ tự bảng 19 (vd: `"tcn so 4, 10, 2, 3"`)
 */
export function detectMentionedTcnIds(text: string): TcnId[] {
  const normRaw = normalizeStation3Text(text);
  if (!normRaw) return [];

  // Xóa phần phủ định trực tiếp (vd: "ko phai tu duy phan bien", "khong phai dong cam")
  const norm = normRaw.replace(NEGATED_TRAIT_TAIL_RE, ' ').replace(/\s+/g, ' ').trim();
  if (!norm) return [];

  const found = new Set<TcnId>();
  const clauses = norm
    .split(/(?:,|;|\/|\bva\b|\bvoi\b|\bcung\b|\bhoac\b)+/)
    .map((c) => c.trim())
    .filter(Boolean);

  // Guard chống va chạm chéo đã phát hiện qua audit
  const hasBoundaryPhrase = /\b(?:ranh gioi|khoang cach chuyen mon|cbyt nb)\b/.test(norm);
  const normNoBoundary = hasBoundaryPhrase
    ? norm.replace(/\b(?:nhan thuc duoc )?ranh gioi(?: trong moi quan he)?(?: cbyt nb| cbyt| nghe nghiep| chuyen mon)?\b/g, ' ')
    : norm;
  const hasCriticalThinking = /\b(?:tu duy phan bien|phan bien khoa hoc|phan bien)\b/.test(norm);
  const hasSelfReflection = /\b(?:tu phan anh|tu nhin nhan|tu danh gia|tu soi xet|tu kiem diem)\b/.test(norm);

  for (const trait of PROFESSIONALISM_19) {
    // Khóa chéo cặp tcn_05 vs tcn_10
    const traitScanNorm =
      trait.id === 'tcn_10'
        ? normNoBoundary
        : trait.id === 'tcn_07' && hasCriticalThinking
          ? norm.replace(/\b(?:tu duy )?phan bien\b/g, ' ')
          : trait.id === 'tcn_19' && hasSelfReflection
            ? norm.replace(/\btu phan anh\b/g, ' ')
            : norm;

    const candidates = [
      normalizeStation3Text(trait.name),
      normalizeStation3Text(trait.shortName),
      ...trait.aliases.map((a) => normalizeStation3Text(a)),
    ].filter((a) => a.length >= 3);

    let matched = false;
    // 1. Khớp cụm trực tiếp
    for (const alias of candidates) {
      if (alias.length === 3 && !/^(?:tpa|qtq|lvt|lvn)$/.test(alias)) continue;
      if (` ${traitScanNorm} `.includes(` ${alias} `)) {
        found.add(trait.id);
        matched = true;
        break;
      }
    }
    if (matched) continue;

    // 2. Khớp mờ fuzzy >= 60% trên từng mệnh đề ngắn (chặn fuzzy giữa phan bien <-> phan anh)
    for (const clause of clauses) {
      const cTokens = clause.split(/\s+/).filter(Boolean);
      if (cTokens.length < 2 || cTokens.length > 7) continue;
      if (trait.id === 'tcn_07' && /\bphan bien\b/.test(clause)) continue;
      if (trait.id === 'tcn_19' && /\bphan anh\b/.test(clause)) continue;
      if (trait.id === 'tcn_10' && /\branh gioi\b/.test(clause)) continue;
      if (trait.id === 'tcn_14' && /\bvi pham\b/.test(clause) && !/\bvuot\b/.test(clause)) continue;

      for (const alias of candidates) {
        const aTokens = alias.split(/\s+/).filter(Boolean);
        if (aTokens.length < 2) continue;

        if (tokenOverlapSimilarity(cTokens, aTokens) >= 0.6) {
          found.add(trait.id);
          matched = true;
          break;
        }
        if (clause.length >= 7 && Math.abs(clause.length - alias.length) <= 2) {
          if (stringSimilarity(clause, alias) >= 0.84) {
            found.add(trait.id);
            matched = true;
            break;
          }
        }
      }
      if (matched) break;
    }
  }

  // 3. Khớp số thứ tự bảng 19
  const numberContextMatches = text.matchAll(
    /(?:tcn|tính\s*chuyên\s*nghiệp|tinh\s*chuyen\s*nghiep|số|so|mục|muc|nổi\s*bật|noi\s*bat|vi\s*phạm|vi\s*pham)\s*(?:số|so|là|la|gồm|gom|nhất|nhat)?\s*[:#-]?\s*([0-9,\s vàva&()a-zA-ZÀ-ỹ/]{1,80})/gi,
  );
  for (const m of numberContextMatches) {
    const rawSeg = m[1] ?? '';
    const cleaned = rawSeg
      .replace(/\[?c\d\]?/gi, ' ')
      .replace(/\d+\s*(?:giờ|gio|phút|phut|tuổi|tuoi|năm|nam|điểm|diem|%|lần|lan)/gi, ' ');
    const numHits = cleaned.match(/\b(?:1[0-9]|[1-9])\b/g);
    if (numHits) {
      for (const nStr of numHits) {
        const n = Number(nStr);
        if (n >= 1 && n <= 19) {
          const trait = PROFESSIONALISM_19.find((t) => t.order === n);
          if (trait) found.add(trait.id);
        }
      }
    }
  }

  return Array.from(found).sort(
    (a, b) => PROFESSIONALISM_BY_ID[a].order - PROFESSIONALISM_BY_ID[b].order,
  );
}

export function detectTop2Selection(text: string): TcnId[] {
  const norm = normalizeStation3Text(text);
  const rawLower = text.toLowerCase();

  const clauses = rawLower.split(/[.;\n!?]+/).filter((c) => c.trim().length > 0);
  const topClauses = clauses.filter((c) => {
    const cn = normalizeStation3Text(c);
    return /\b(?:noi bat|nghiem trong nhat|nang nhat|cai chinh|lon nhat|2 tcn|hai tcn|hai loi|2 loi|trong tam|cot loi|chot lai)\b/.test(
      cn,
    );
  });

  if (topClauses.length > 0) {
    const picked = new Set<TcnId>();
    for (const c of topClauses) {
      for (const id of detectMentionedTcnIds(c)) {
        picked.add(id);
      }
    }
    if (picked.size > 0) {
      return Array.from(picked);
    }
  }

  if (norm.length > 0 && !/\b(?:vi pham\s*[56]|tat ca)\b/.test(norm)) {
    const allIds = detectMentionedTcnIds(text);
    if (allIds.length >= 1 && allIds.length <= 3) {
      return allIds;
    }
  }
  return [];
}

export function detectEvidenceMatches(text: string, caseItem: Station3Case): TcnId[] {
  const norm = normalizeStation3Text(text);
  const rawLower = text.toLowerCase();
  const matched = new Set<TcnId>();

  for (const ev of caseItem.evidenceItems) {
    const citesSentenceId = ev.sentenceIds.some((sid) =>
      new RegExp(`\\[?${sid.toLowerCase()}\\]?\\b`).test(rawLower),
    );
    const keywordHitCount = ev.matchKeywords.filter((kw) =>
      norm.includes(normalizeStation3Text(kw)),
    ).length;

    if (keywordHitCount >= 1) {
      const isGenericNameOnly =
        keywordHitCount === 1 &&
        ['hoc thuat', 'guong mau', 'ton trong', 'trung thuc', 'thau cam', 'phan bien'].some((g) =>
          ev.matchKeywords.includes(g) && norm.includes(g),
        ) &&
        !citesSentenceId;
      if (!isGenericNameOnly) {
        matched.add(ev.tcnId);
      }
    }
  }

  return Array.from(matched);
}

export interface HandlingDetectionResult {
  hasBefore: boolean;
  hasAfter: boolean;
  beforeHits: number;
  afterHits: number;
}

export function detectHandlingSplit(text: string, caseItem: Station3Case): HandlingDetectionResult {
  const norm = normalizeStation3Text(text);
  // Loại bỏ cụm tên TCN "bao mat thong tin" để không đếm nhầm thành hành động phòng ngừa
  const normForBefore = norm.replace(/\bbao mat thong tin\b/g, ' ');
  const hasBeforeMarker = BEFORE_MARKER_RE.test(norm);
  const hasAfterMarker = AFTER_MARKER_RE.test(norm);

  const caseBeforePool = caseItem.beforeHandlingKeywords.filter(
    (kw) => normalizeStation3Text(kw) !== 'bao mat',
  );
  const caseAfterPool = caseItem.afterHandlingKeywords;

  const caseBeforeHits = new Set(
    caseBeforePool.filter((kw) => normForBefore.includes(normalizeStation3Text(kw))),
  ).size;
  const caseAfterHits = new Set(
    caseAfterPool.filter((kw) => norm.includes(normalizeStation3Text(kw))),
  ).size;

  const beforePool = [...caseBeforePool, ...GENERAL_BEFORE_ACTIONS];
  const afterPool = [...caseAfterPool, ...GENERAL_AFTER_ACTIONS];

  const beforeHits = new Set(
    beforePool.filter((kw) => normForBefore.includes(normalizeStation3Text(kw))),
  ).size;
  const afterHits = new Set(
    afterPool.filter((kw) => norm.includes(normalizeStation3Text(kw))),
  ).size;

  // Khớp tự nhiên ngay cả khi không gõ chữ "trước khi" / "sau khi" nếu trúng từ khóa đặc thù của ca
  const hasBefore = hasBeforeMarker ? beforeHits >= 1 : caseBeforeHits >= 1 || beforeHits >= 2;
  const hasAfter = hasAfterMarker ? afterHits >= 1 : caseAfterHits >= 1 || afterHits >= 2;

  return { hasBefore, hasAfter, beforeHits, afterHits };
}

export type Station3TurnQuality = 'good' | 'fair' | 'bad' | 'off_topic' | 'duplicate';

export interface Station3Turn {
  id: string;
  role: 'examiner' | 'student';
  text: string;
  elapsedSec: number;
  timestampIso: string;
  stepKey?: Station3StepKey;
  isReminder?: boolean;
  isLowTimeWarning?: boolean;
  replyTimeCostSec?: number;
  quality?: Station3TurnQuality;
  qualityLabel?: string;
  flags?: string[];
  detectedTcnIds?: TcnId[];
  detectedTop2?: TcnId[];
  detectedEvidenceIds?: TcnId[];
  detectedBefore?: boolean;
  detectedAfter?: boolean;
  detectedRespect?: boolean;
}

export interface Station3State {
  sessionId: string;
  caseItem: Station3Case;
  phase: 'reading' | 'examining' | 'finished';
  readingRemainingSec: number;
  examRemainingSec: number;
  /** Khoảng chờ ẩn ngẫu nhiên 60–90s */
  nextReminderDelaySec: number;
  idleSinceExaminerSec: number;
  reminderCount: number;
  /** Đã nhắc mốc còn dưới 01:30 (90s) hay chưa */
  lowTimeWarned: boolean;
  activeStep: Station3StepKey | null;
  turns: Station3Turn[];
  mentionedTcnIds: TcnId[];
  selectedTop2Ids: TcnId[];
  evidenceMatchedTcnIds: TcnId[];
  beforeCovered: boolean;
  afterCovered: boolean;
  beforeHitCount: number;
  afterHitCount: number;
  respectCovered: boolean;
  spamAllWarning: boolean;
  reverseTrapHits: Array<{ label: string; reason: string }>;
  disrespectCount: number;
  offTopicCount: number;
  unclearCount: number;
  turnSeq: number;
  patientMood: ExaminerMoodSnapshot;
}

export interface Station3ScoreBreakdown {
  violationsScore: number;
  top2Score: number;
  evidenceScore: number;
  beforeScore: number;
  afterScore: number;
  respectScore: number;
  baseScore10: number;
  spamPenalty: number;
  trapPenalty: number;
  moodDelta10: number;
  finalScore10: number;
  maxScore10: number;
  verdict: string;
  correctViolations: TcnId[];
  missedViolations: TcnId[];
  extraWrongViolations: TcnId[];
  correctTop2: TcnId[];
  strengths: string[];
  gaps: string[];
  improvements: string[];
}

function round2(v: number): number {
  return Math.round((v + Number.EPSILON) * 100) / 100;
}

function makeInitialExaminerMood(): ExaminerMoodSnapshot {
  return {
    key: 'neutral',
    comfortScore: 70,
    scoreDelta10: 0,
    lastReason: 'Giám khảo đang lắng nghe khách quan phần trình bày của bạn.',
    history: [],
  };
}

function shiftExaminerMood(
  current: ExaminerMoodSnapshot,
  delta: number,
  reason: string,
  turnIndex: number,
  forceKey?: ExaminerMoodKey,
): ExaminerMoodSnapshot {
  const nextComfort = Math.max(0, Math.min(100, Math.round(current.comfortScore + delta)));
  let nextKey: ExaminerMoodKey = current.key;

  if (forceKey) {
    nextKey = forceKey;
  } else if (nextComfort >= 82) {
    nextKey = 'satisfied';
  } else if (nextComfort >= 62) {
    nextKey = 'neutral';
  } else if (nextComfort >= 45) {
    nextKey = 'impatient';
  } else if (nextComfort >= 30) {
    nextKey = 'skeptical';
  } else {
    nextKey = 'displeased';
  }

  return {
    key: nextKey,
    comfortScore: nextComfort,
    scoreDelta10: computeExaminerMoodScoreDelta10(nextKey, nextComfort),
    lastReason: reason,
    history:
      nextKey !== current.key
        ? [
            ...current.history,
            {
              turnIndex,
              from: current.key,
              to: nextKey,
              reason,
              comfortScore: nextComfort,
            },
          ]
        : current.history,
  };
}

function getNextMissingStep(state: Station3State): Station3StepKey | null {
  const { caseItem } = state;
  const expectedSet = new Set(caseItem.expectedViolations);
  const correctCount = state.mentionedTcnIds.filter((id) => expectedSet.has(id)).length;

  if (correctCount < 2) return 'violations';
  if (state.selectedTop2Ids.length < 2) return 'top2';
  if (state.evidenceMatchedTcnIds.length < 2) return 'evidence';
  if (!state.beforeCovered) return 'before_handling';
  if (!state.afterCovered) return 'after_handling';
  return null;
}

export function createInitialStation3State(
  caseItem: Station3Case,
  initialDelaySec?: number,
  sessionId?: string,
): Station3State {
  const safeDelay =
    typeof initialDelaySec === 'number' && initialDelaySec >= 30 && initialDelaySec <= 120
      ? Math.round(initialDelaySec)
      : pickRandomReminderDelaySec();

  return {
    sessionId: sessionId ?? `s3_${caseItem.caseId}_${Date.now()}`,
    caseItem,
    phase: 'examining',
    readingRemainingSec: 0,
    examRemainingSec: caseItem.examDurationSec,
    nextReminderDelaySec: safeDelay,
    idleSinceExaminerSec: 0,
    reminderCount: 0,
    lowTimeWarned: false,
    activeStep: null,
    turns: [],
    mentionedTcnIds: [],
    selectedTop2Ids: [],
    evidenceMatchedTcnIds: [],
    beforeCovered: false,
    afterCovered: false,
    beforeHitCount: 0,
    afterHitCount: 0,
    respectCovered: false,
    spamAllWarning: false,
    reverseTrapHits: [],
    disrespectCount: 0,
    offTopicCount: 0,
    unclearCount: 0,
    turnSeq: 0,
    patientMood: makeInitialExaminerMood(),
  };
}

export function beginStation3Examining(state: Station3State): Station3State {
  if (state.phase === 'examining' && state.turns.length > 0) return state;
  const firstStep: Station3StepKey = 'violations';
  const seq = state.turnSeq + 1;
  return {
    ...state,
    phase: 'examining',
    readingRemainingSec: 0,
    idleSinceExaminerSec: 0,
    nextReminderDelaySec: pickRandomReminderDelaySec(),
    activeStep: firstStep,
    turnSeq: seq,
    turns: [
      ...state.turns,
      {
        id: `${state.sessionId}_t${seq}`,
        role: 'examiner',
        text: pickExaminerReply('nhac_ap_luc_bat_dau', state.patientMood.key, seq),
        elapsedSec: Math.max(0, state.caseItem.examDurationSec - state.examRemainingSec),
        timestampIso: new Date().toISOString(),
        stepKey: firstStep,
      },
    ],
  };
}

/** Nhắc duy nhất 1 lần khi thời gian còn dưới 01:30 (90s) */
export function triggerStation3LowTimeWarning(state: Station3State): Station3State {
  if (state.phase !== 'examining' || state.lowTimeWarned) return state;
  const seq = state.turnSeq + 1;
  const elapsedSec = Math.max(0, state.caseItem.examDurationSec - state.examRemainingSec);
  return {
    ...state,
    lowTimeWarned: true,
    idleSinceExaminerSec: 0,
    nextReminderDelaySec: pickRandomReminderDelaySec(),
    turnSeq: seq,
    turns: [
      ...state.turns,
      {
        id: `${state.sessionId}_t${seq}`,
        role: 'examiner',
        text: 'Em lưu ý nhé, thời gian trạm hiện chỉ còn dưới 1 phút 30 giây — em cố gắng chốt nhanh các ý chính còn thiếu đi.',
        elapsedSec,
        timestampIso: new Date().toISOString(),
        isLowTimeWarning: true,
        isReminder: true,
      },
    ],
  };
}

export function triggerStation3Reminder(state: Station3State): Station3State {
  if (state.phase !== 'examining') return state;
  if (state.reminderCount >= 3) {
    return {
      ...state,
      idleSinceExaminerSec: 0,
      nextReminderDelaySec: pickRandomReminderDelaySec(),
    };
  }

  const group = state.turns.some((t) => t.role === 'student')
    ? 'nhac_ap_luc_giua_bai'
    : 'nhac_ap_luc_bat_dau';
  const elapsedSec = Math.max(0, state.caseItem.examDurationSec - state.examRemainingSec);
  const seq = state.turnSeq + 1;
  const nextMood = shiftExaminerMood(
    state.patientMood,
    -5,
    'Thí sinh im lặng lâu, giám khảo nhắc tiến độ.',
    Math.floor(seq / 2) + 1,
  );
  const text = pickExaminerReply(group, nextMood.key, state.reminderCount * 3 + seq);

  return {
    ...state,
    idleSinceExaminerSec: 0,
    nextReminderDelaySec: pickRandomReminderDelaySec(),
    reminderCount: state.reminderCount + 1,
    activeStep: state.activeStep ?? getNextMissingStep(state) ?? 'violations',
    turnSeq: seq,
    patientMood: nextMood,
    turns: [
      ...state.turns,
      {
        id: `${state.sessionId}_t${seq}`,
        role: 'examiner',
        text,
        elapsedSec,
        timestampIso: new Date().toISOString(),
        isReminder: true,
      },
    ],
  };
}

export function processStation3Message(
  state: Station3State,
  message: string,
  elapsedSec?: number,
): Station3State {
  const trimmed = message.trim();
  if (!trimmed || state.phase === 'finished') return state;

  const safeElapsed =
    elapsedSec ?? Math.max(0, state.caseItem.examDurationSec - state.examRemainingSec);
  const norm = normalizeStation3Text(trimmed);

  const violationText = extractViolationCandidateText(trimmed);
  const rawMentioned = violationText ? detectMentionedTcnIds(violationText) : [];
  const anyMentionedInFull = detectMentionedTcnIds(trimmed);
  const convIntent = detectConversationalIntent(norm);

  const isSelfCorrection = SELF_CORRECTION_RE.test(trimmed);
  let rawTop2 = detectTop2Selection(trimmed);
  if (
    rawTop2.length === 0 &&
    state.activeStep === 'top2' &&
    anyMentionedInFull.length > 0 &&
    anyMentionedInFull.length <= 3
  ) {
    rawTop2 = anyMentionedInFull;
  }
  const rawEvidence = detectEvidenceMatches(trimmed, state.caseItem);
  const handling = detectHandlingSplit(trimmed, state.caseItem);
  const respectsTone =
    RESPECT_KEYWORDS.some((kw) => norm.includes(kw));

  const hasAnyExamContent =
    rawMentioned.length > 0 ||
    rawTop2.length > 0 ||
    rawEvidence.length > 0 ||
    handling.hasBefore ||
    handling.hasAfter ||
    isSelfCorrection;

  // 1) Kiểm tra gõ loạn thật sự (bỏ qua nếu có ý giao tiếp đời thường hoặc nội dung thi!)
  const isGibberish =
    !hasAnyExamContent &&
    !convIntent &&
    anyMentionedInFull.length === 0 &&
    isGibberishStation3Input(trimmed);

  if (isGibberish) {
    const studentSeq = state.turnSeq + 1;
    const examinerSeq = studentSeq + 1;
    const nextMood = shiftExaminerMood(
      state.patientMood,
      -4,
      'Nội dung chưa rõ nghĩa, giám khảo yêu cầu trình bày lại.',
      Math.floor(studentSeq / 2) + 1,
    );
    const replyText = pickExaminerReply(
      'go_loan_khong_ro_nghia',
      nextMood.key,
      state.unclearCount * 2 + examinerSeq,
    );

    return {
      ...state,
      idleSinceExaminerSec: 0,
      nextReminderDelaySec: pickRandomReminderDelaySec(),
      unclearCount: state.unclearCount + 1,
      turnSeq: examinerSeq,
      patientMood: nextMood,
      turns: [
        ...state.turns,
        {
          id: `${state.sessionId}_t${studentSeq}`,
          role: 'student',
          text: trimmed,
          elapsedSec: safeElapsed,
          timestampIso: new Date().toISOString(),
          quality: 'off_topic',
          qualityLabel: 'Chưa rõ nghĩa / gõ nhầm',
          flags: ['Nội dung chưa rõ nghĩa'],
        },
        {
          id: `${state.sessionId}_t${examinerSeq}`,
          role: 'examiner',
          text: replyText,
          elapsedSec: safeElapsed,
          timestampIso: new Date().toISOString(),
          replyTimeCostSec: 0,
        },
      ],
    };
  }

  // 2) Phân tích phần KHÔNG nằm trong trích dẫn / phê phán đề bài để tránh phạt nhầm bẫy ngược & thiếu tôn trọng
  const nonQuotedCritiqueText = stripQuotedAndCritiqueSegments(trimmed);

  const isOffTopic =
    OFF_TOPIC_CLINICAL_RE.test(trimmed) && anyMentionedInFull.length === 0 && rawEvidence.length === 0;
  const isSevereDisrespect =
    nonQuotedCritiqueText.length > 0 && RUDE_SEVERE_RE.test(nonQuotedCritiqueText);
  const isMildDisrespect =
    !isSevereDisrespect &&
    nonQuotedCritiqueText.length > 0 &&
    RUDE_MILD_RE.test(nonQuotedCritiqueText);
  const isDisrespectful = isSevereDisrespect;
  const isSpamAll = anyMentionedInFull.length >= 11;
  const finalRespectsTone = !isSevereDisrespect && !isMildDisrespect && respectsTone;

  // Kiểm tra lặp ý cũ (duplicate)
  const prevStudentNorms = state.turns
    .filter((t) => t.role === 'student')
    .map((t) => normalizeStation3Text(t.text));
  const isExactRepeat = prevStudentNorms.includes(norm);
  const isContentRepeat =
    !isExactRepeat &&
    !isSelfCorrection &&
    !isSevereDisrespect &&
    !isMildDisrespect &&
    !isOffTopic &&
    rawMentioned.length > 0 &&
    rawMentioned.every((id) => state.mentionedTcnIds.includes(id)) &&
    rawTop2.every((id) => state.selectedTop2Ids.includes(id)) &&
    rawEvidence.every((id) => state.evidenceMatchedTcnIds.includes(id)) &&
    (!handling.hasBefore || state.beforeCovered) &&
    (!handling.hasAfter || state.afterCovered);
  const isDuplicateTurn = isExactRepeat || isContentRepeat;

  // 3) Nếu chỉ là bất mãn nhẹ (không chửi thề) -> nhắc điều chỉnh thái độ nhẹ nhàng
  if (isMildDisrespect && !hasAnyExamContent) {
    const studentSeq = state.turnSeq + 1;
    const examinerSeq = studentSeq + 1;
    const nextMood = shiftExaminerMood(
      state.patientMood,
      -8,
      'Thí sinh tỏ thái độ bất mãn nhẹ, giám khảo nhắc giữ tác phong.',
      Math.floor(studentSeq / 2) + 1,
      'skeptical',
    );
    return {
      ...state,
      idleSinceExaminerSec: 0,
      nextReminderDelaySec: pickRandomReminderDelaySec(),
      turnSeq: examinerSeq,
      patientMood: nextMood,
      turns: [
        ...state.turns,
        {
          id: `${state.sessionId}_t${studentSeq}`,
          role: 'student',
          text: trimmed,
          elapsedSec: safeElapsed,
          timestampIso: new Date().toISOString(),
          quality: 'fair',
          qualityLabel: 'Cần điều chỉnh thái độ',
          flags: ['Phản ứng cộc lốc nhẹ'],
        },
        {
          id: `${state.sessionId}_t${examinerSeq}`,
          role: 'examiner',
          text: pickExaminerReply('thai_do_xau', 'neutral', examinerSeq),
          elapsedSec: safeElapsed,
          timestampIso: new Date().toISOString(),
          replyTimeCostSec: 0,
        },
      ],
    };
  }

  // 4) Nếu chỉ là lặp ý cũ -> nhắc ngắn chuyển sang ý mới (lần lặp thứ 1 miễn phạt mood; từ lần lặp thứ 2 trở đi mới trừ)
  if (isDuplicateTurn && hasAnyExamContent) {
    const studentSeq = state.turnSeq + 1;
    const examinerSeq = studentSeq + 1;
    const priorDupTurns = state.turns.filter(
      (t) => t.role === 'student' && t.quality === 'duplicate',
    ).length;
    const nextMood =
      priorDupTurns === 0
        ? state.patientMood
        : shiftExaminerMood(
            state.patientMood,
            -3,
            'Thí sinh lặp lại ý đã nêu nhiều lần.',
            Math.floor(studentSeq / 2) + 1,
          );
    return {
      ...state,
      idleSinceExaminerSec: 0,
      nextReminderDelaySec: pickRandomReminderDelaySec(),
      turnSeq: examinerSeq,
      patientMood: nextMood,
      turns: [
        ...state.turns,
        {
          id: `${state.sessionId}_t${studentSeq}`,
          role: 'student',
          text: trimmed,
          elapsedSec: safeElapsed,
          timestampIso: new Date().toISOString(),
          quality: 'duplicate',
          qualityLabel: 'Lặp lại ý đã nêu',
          detectedTcnIds: rawMentioned,
        },
        {
          id: `${state.sessionId}_t${examinerSeq}`,
          role: 'examiner',
          text: pickExaminerReply('nhac_lap_lai_y_cu', nextMood.key, examinerSeq),
          elapsedSec: safeElapsed,
          timestampIso: new Date().toISOString(),
          replyTimeCostSec: 0,
        },
      ],
    };
  }

  // 5) Nếu chỉ là giao tiếp đời thường / hỏi giờ / xin đáp án (KHÔNG có nội dung thi & KHÔNG vi phạm) -> phản hồi đúng nhóm!
  if (convIntent && !hasAnyExamContent && !isDisrespectful && !isOffTopic) {
    const studentSeq = state.turnSeq + 1;
    const examinerSeq = studentSeq + 1;
    const extraTimeHint =
      convIntent === 'hoi_gio_con_lai' && state.examRemainingSec <= 90
        ? ' (Em lưu ý hiện chỉ còn dưới 1 phút 30 giây nhé.)'
        : '';
    const replyText =
      pickExaminerReply(convIntent, state.patientMood.key, examinerSeq + state.turnSeq) +
      extraTimeHint;
    return {
      ...state,
      idleSinceExaminerSec: 0,
      nextReminderDelaySec: pickRandomReminderDelaySec(),
      respectCovered: state.respectCovered || finalRespectsTone || convIntent === 'chao_hoi_giam_khao',
      turnSeq: examinerSeq,
      turns: [
        ...state.turns,
        {
          id: `${state.sessionId}_t${studentSeq}`,
          role: 'student',
          text: trimmed,
          elapsedSec: safeElapsed,
          timestampIso: new Date().toISOString(),
          quality: 'fair',
          qualityLabel: 'Giao tiếp phòng thi',
        },
        {
          id: `${state.sessionId}_t${examinerSeq}`,
          role: 'examiner',
          text: replyText,
          elapsedSec: safeElapsed,
          timestampIso: new Date().toISOString(),
          replyTimeCostSec: 0,
        },
      ],
    };
  }

  const expectedSet = new Set<TcnId>(state.caseItem.expectedViolations);
  const mentionedOnlyWrong =
    rawMentioned.length > 0 &&
    rawMentioned.every((id) => !expectedSet.has(id)) &&
    !isSpamAll &&
    !handling.hasBefore &&
    !handling.hasAfter &&
    rawEvidence.length === 0;

  const newTraps: Array<{ label: string; reason: string }> = [];
  if (nonQuotedCritiqueText.length > 0) {
    const allTrapDefs = [...state.caseItem.reverseTrapPatterns, ...GENERAL_ENDORSE_VIOLATION_TRAPS];
    for (const trap of allTrapDefs) {
      const hit = trap.patterns.some((p) =>
        nonQuotedCritiqueText.includes(normalizeStation3Text(p)),
      );
      if (
        hit &&
        !state.reverseTrapHits.some((x) => x.label === trap.label) &&
        !newTraps.some((x) => x.label === trap.label)
      ) {
        newTraps.push({ label: trap.label, reason: trap.reason });
      }
    }
  }

  const nextMentioned = Array.from(new Set([...state.mentionedTcnIds, ...rawMentioned]));
  const nextTop2 =
    isSelfCorrection && rawTop2.length >= 1
      ? rawTop2.slice(0, 2)
      : Array.from(new Set([...state.selectedTop2Ids, ...rawTop2])).slice(0, 4);
  const nextEvidence = Array.from(new Set([...state.evidenceMatchedTcnIds, ...rawEvidence]));
  const nextBeforeCovered = state.beforeCovered || handling.hasBefore;
  const nextAfterCovered = state.afterCovered || handling.hasAfter;
  const nextRespectCovered = state.respectCovered || finalRespectsTone;
  const nextTraps = [...state.reverseTrapHits, ...newTraps];
  const nextSpam = state.spamAllWarning || isSpamAll;
  const nextDisrespectCount = state.disrespectCount + (isDisrespectful ? 1 : 0);
  const nextOffTopicCount = state.offTopicCount + (isOffTopic ? 1 : 0);

  const recognizedAnyNewContent =
    rawMentioned.length > 0 ||
    rawTop2.length > 0 ||
    rawEvidence.length > 0 ||
    handling.hasBefore ||
    handling.hasAfter ||
    finalRespectsTone;

  const flags: string[] = [];
  if (isSelfCorrection) flags.push('Đã sửa / nói lại ý');
  if (isSpamAll) flags.push('Liệt kê tràn lan (>12/19 TCN)');
  if (isDisrespectful) flags.push('Ngôn từ thiếu tôn trọng');
  if (newTraps.length > 0) flags.push(...newTraps.map((t) => `Bẫy: ${t.label}`));
  if (isOffTopic) flags.push('Lạc đề sang trạm lâm sàng khác');
  if (mentionedOnlyWrong) flags.push('TCN vừa nêu không phải lỗi chính của ca này');

  let quality: Station3TurnQuality = 'fair';
  let qualityLabel = 'Khá · Ghi nhận một phần';
  if (isDisrespectful || newTraps.length > 0 || isSpamAll) {
    quality = 'bad';
    qualityLabel = 'Xấu · Dính bẫy / thái độ';
  } else if (isOffTopic) {
    quality = 'off_topic';
    qualityLabel = 'Lạc đề · Không khớp Trạm 3';
  } else if (
    rawMentioned.some((id) => expectedSet.has(id)) &&
    (rawEvidence.length > 0 || handling.hasBefore || handling.hasAfter || rawTop2.length >= 2)
  ) {
    quality = 'good';
    qualityLabel = 'Tốt · Trúng ý rõ ràng';
  } else if (!recognizedAnyNewContent && !isSelfCorrection) {
    quality = 'off_topic';
    qualityLabel = 'Chưa khớp ý chính';
  } else if (mentionedOnlyWrong) {
    quality = 'fair';
    qualityLabel = 'Chưa sát trọng tâm đề';
  } else if (recognizedAnyNewContent) {
    quality = 'fair';
    qualityLabel = 'Khá · Đúng hướng';
  }

  let moodDelta = 0;
  let moodReason = state.patientMood.lastReason ?? '';
  let forceMood: ExaminerMoodKey | undefined;
  if (isDisrespectful) {
    moodDelta = -28;
    forceMood = 'displeased';
    moodReason = 'Lời nói thiếu tôn trọng người bệnh hoặc giám khảo.';
  } else if (newTraps.length > 0) {
    moodDelta = -22;
    forceMood = 'displeased';
    moodReason = `Đề xuất ứng xử vi phạm ngược (${newTraps[0].label}).`;
  } else if (isSpamAll) {
    moodDelta = -12;
    forceMood = 'skeptical';
    moodReason = 'Liệt kê tràn lan quá nhiều TCN không chọn lọc.';
  } else if (isOffTopic) {
    moodDelta = -10;
    moodReason = 'Trả lời lạc đề sang khám bệnh hoặc kê đơn.';
  } else if (quality === 'good') {
    moodDelta = 8;
    moodReason = 'Phân tích đúng trọng tâm và có dẫn chứng rõ ràng.';
  } else if (isSelfCorrection) {
    moodDelta = 3;
    moodReason = 'Biết chủ động sửa lại ý khi nhận ra mình nói nhầm.';
  } else if (mentionedOnlyWrong) {
    moodDelta = -4;
    moodReason = 'Mục vừa nêu chưa rõ xuất hiện trong tình huống này.';
  } else if (finalRespectsTone) {
    moodDelta = 5;
    moodReason = 'Thể hiện thái độ giao tiếp tôn trọng.';
  } else if (recognizedAnyNewContent) {
    moodDelta = 2;
    moodReason = 'Đang trình bày đúng hướng.';
  } else {
    moodDelta = -2;
    moodReason = 'Ý vừa rồi chưa rõ nghĩa.';
  }

  const studentSeq = state.turnSeq + 1;
  const examinerSeq = studentSeq + 1;
  const nextMood = shiftExaminerMood(
    state.patientMood,
    moodDelta,
    moodReason,
    Math.floor(studentSeq / 2) + 1,
    forceMood,
  );

  const interimState: Station3State = {
    ...state,
    idleSinceExaminerSec: 0,
    nextReminderDelaySec: pickRandomReminderDelaySec(),
    mentionedTcnIds: nextMentioned,
    selectedTop2Ids: nextTop2,
    evidenceMatchedTcnIds: nextEvidence,
    beforeCovered: nextBeforeCovered,
    afterCovered: nextAfterCovered,
    beforeHitCount: state.beforeHitCount + handling.beforeHits,
    afterHitCount: state.afterHitCount + handling.afterHits,
    respectCovered: nextRespectCovered,
    spamAllWarning: nextSpam,
    reverseTrapHits: nextTraps,
    disrespectCount: nextDisrespectCount,
    offTopicCount: nextOffTopicCount,
    patientMood: nextMood,
  };

  const nextStep = getNextMissingStep(interimState);
  let replyText = '';
  if (isDisrespectful) {
    replyText = pickExaminerReply('thai_do_xau', nextMood.key, examinerSeq);
  } else if (isOffTopic) {
    replyText = pickExaminerReply('lac_de', nextMood.key, examinerSeq);
  } else if (isSpamAll) {
    replyText = pickExaminerReply('canh_bao_liet_ke_tran_lan', nextMood.key, examinerSeq);
  } else if (newTraps.length > 0) {
    replyText = pickExaminerReply('phan_ung_bay_vi_pham_nguoc', nextMood.key, examinerSeq);
  } else if (isSelfCorrection && !recognizedAnyNewContent) {
    replyText = pickExaminerReply('xin_noi_lai_sua_y', nextMood.key, examinerSeq);
  } else if (!recognizedAnyNewContent) {
    // Câu tiếng Việt có nghĩa nhưng chưa khớp TCN/trích dẫn mới -> ghi nhận trung lập, KHÔNG vu là "gõ nhầm phím"!
    replyText = pickExaminerReply('ghi_nhan_tu_nhien', nextMood.key, examinerSeq);
  } else if (mentionedOnlyWrong) {
    // Giám khảo giữ trung lập tuyệt đối: CHỈ ghi nhận, KHÔNG tiết lộ đúng/sai trong lúc thi!
    replyText = pickExaminerReply('ghi_nhan_tu_nhien', nextMood.key, examinerSeq);
  } else if (nextStep === 'before_handling' || nextStep === 'after_handling') {
    const ack = isSelfCorrection
      ? pickExaminerReply('xin_noi_lai_sua_y', nextMood.key, examinerSeq)
      : pickExaminerReply('ghi_nhan_tu_nhien', nextMood.key, examinerSeq);
    replyText =
      examinerSeq % 2 === 0
        ? `${ack} ${buildRoleplayQuestion(state.caseItem, nextStep === 'before_handling' ? 'before' : 'after', nextMood.key, examinerSeq)}`
        : ack;
  } else if (nextStep) {
    // Vai trò chính của giám khảo là ghi nhận trung lập, không gợi ý hay mớm bước liên tục
    replyText = isSelfCorrection
      ? pickExaminerReply('xin_noi_lai_sua_y', nextMood.key, examinerSeq)
      : pickExaminerReply('ghi_nhan_tu_nhien', nextMood.key, examinerSeq);
  } else {
    const hintPool = [
      state.caseItem.followUpHint,
      ...(state.caseItem.followUpHints ?? []),
    ].filter(Boolean);
    const chosenHint = hintPool[examinerSeq % hintPool.length] ?? state.caseItem.followUpHint;
    replyText = `${pickExaminerReply('ket_bai', nextMood.key, examinerSeq)} (Câu hỏi mở rộng thêm: ${chosenHint})`;
  }

  // Giám khảo trả lời / ghi nhận / nhắc nhở KHÔNG bao giờ trừ thời gian thi (0s)
  const replyCost = 0;

  const studentTurn: Station3Turn = {
    id: `${state.sessionId}_t${studentSeq}`,
    role: 'student',
    text: trimmed,
    elapsedSec: safeElapsed,
    timestampIso: new Date().toISOString(),
    stepKey: state.activeStep ?? undefined,
    quality,
    qualityLabel,
    ...(flags.length > 0 ? { flags } : {}),
    detectedTcnIds: rawMentioned,
    detectedTop2: rawTop2,
    detectedEvidenceIds: rawEvidence,
    detectedBefore: handling.hasBefore,
    detectedAfter: handling.hasAfter,
    detectedRespect: finalRespectsTone,
  };

  const examinerTurn: Station3Turn = {
    id: `${state.sessionId}_t${examinerSeq}`,
    role: 'examiner',
    text: replyText,
    elapsedSec: safeElapsed,
    timestampIso: new Date().toISOString(),
    stepKey: nextStep ?? 'after_handling',
    replyTimeCostSec: replyCost,
  };

  return {
    ...interimState,
    activeStep: nextStep,
    turnSeq: examinerSeq,
    turns: [...state.turns, studentTurn, examinerTurn],
  };
}

export function evaluateStation3State(state: Station3State): Station3ScoreBreakdown {
  const { caseItem } = state;
  const expectedSet = new Set<TcnId>(caseItem.expectedViolations);
  const top2Set = new Set<TcnId>(caseItem.top2Prominent);

  const correctViolations = state.mentionedTcnIds.filter((id) => expectedSet.has(id));
  const missedViolations = caseItem.expectedViolations.filter(
    (id) => !state.mentionedTcnIds.includes(id),
  );
  const extraWrongViolations = state.mentionedTcnIds.filter((id) => !expectedSet.has(id));

  const rawViolRatio =
    caseItem.expectedViolations.length > 0
      ? correctViolations.length / caseItem.expectedViolations.length
      : 0;
  const extraPenalty = Math.min(1.5, Math.max(0, extraWrongViolations.length - 1) * 0.2);
  const violationsScore = round2(Math.max(0, rawViolRatio * 2.5 - extraPenalty));

  const correctTop2 = state.selectedTop2Ids.filter((id) => top2Set.has(id));
  const top2Base = correctTop2.length === 2 ? 1.5 : correctTop2.length === 1 ? 0.75 : 0;
  const top2NoisePenalty = state.selectedTop2Ids.length > 3 ? 0.35 : 0;
  const top2Score = round2(Math.max(0, top2Base - top2NoisePenalty));

  const evRatio =
    caseItem.evidenceItems.length > 0
      ? Math.min(1, state.evidenceMatchedTcnIds.length / Math.min(4, caseItem.evidenceItems.length))
      : 0;
  const evidenceScore = round2(evRatio * 2.0);

  const beforeScore = state.beforeCovered
    ? state.beforeHitCount >= 2
      ? 1.5
      : 1.0
    : state.beforeHitCount >= 1
      ? 0.5
      : 0;

  const afterScore = state.afterCovered
    ? state.afterHitCount >= 3
      ? 1.5
      : 1.1
    : state.afterHitCount >= 1
      ? 0.5
      : 0;

  // Kiểm tra thí sinh im lặng hoàn toàn / không có bất kỳ nội dung phân tích nào
  const hasAnySubstantiveContent =
    correctViolations.length > 0 ||
    state.selectedTop2Ids.length > 0 ||
    state.evidenceMatchedTcnIds.length > 0 ||
    state.beforeCovered ||
    state.afterCovered;

  // Thái độ tôn trọng chấm ngầm xuyên suốt (chỉ cấp khi có nội dung trình bày thực chất!)
  const respectScore = !hasAnySubstantiveContent
    ? 0
    : state.disrespectCount > 0 || state.reverseTrapHits.length > 0
      ? 0
      : state.respectCovered
        ? 1.0
        : state.offTopicCount > 0
          ? 0.25
          : 0.7;

  const baseRaw =
    violationsScore + top2Score + evidenceScore + beforeScore + afterScore + respectScore;
  const spamPenalty = state.spamAllWarning ? 1.5 : 0;
  const trapPenalty = round2(
    Math.min(2.5, state.reverseTrapHits.length * 1.25 + state.disrespectCount * 1.0),
  );
  const netBeforeMood = Math.max(0, baseRaw - spamPenalty - trapPenalty);

  const scaled = !hasAnySubstantiveContent
    ? { baseScore10: 0, moodDelta10: 0, finalScore10: 0 }
    : scaleScoreTo10(
        netBeforeMood,
        MAX_SCORE_SCALE,
        state.patientMood.scoreDelta10,
      );

  let verdict = 'Cần luyện thêm khung 19 TCN';
  if (scaled.finalScore10 >= 8.5 && trapPenalty === 0 && !state.spamAllWarning) {
    verdict = 'Rất tốt — nắm vững 19 TCN, trích dẫn chuẩn & xử trí Trước/Sau tốt';
  } else if (scaled.finalScore10 >= 6.5) {
    verdict = 'Khá — đã nắm trọng tâm, cần bổ sung thêm dẫn chứng hoặc chi tiết ứng xử';
  } else if (scaled.finalScore10 >= 4.0) {
    verdict = 'Trung bình — cần ôn lại 19 TCN và cách xử trí Trước/Sau khi xảy ra';
  }

  const strengths: string[] = [];
  const gaps: string[] = [];
  const improvements: string[] = [];

  if (correctViolations.length >= caseItem.expectedViolations.length - 1) {
    strengths.push(
      `Nhận diện sát các TCN vi phạm (${correctViolations.length}/${caseItem.expectedViolations.length}).`,
    );
  }
  if (correctTop2.length === 2) {
    strengths.push('Chọn đúng 2/2 tính chuyên nghiệp nổi bật nhất của tình huống.');
  }
  if (evidenceScore >= 1.5) {
    strengths.push('Có trích dẫn bằng chứng cụ thể từ câu chữ đề bài.');
  }
  if (state.beforeCovered && state.afterCovered) {
    strengths.push('Đã xử lý đủ cả Trước khi xảy ra và Sau khi xảy ra.');
  }
  if (state.disrespectCount === 0 && state.reverseTrapHits.length === 0) {
    strengths.push('Giữ thái độ giao tiếp tôn trọng xuyên suốt phiên.');
  }

  if (missedViolations.length > 0) {
    gaps.push(
      `Còn thiếu TCN vi phạm: ${missedViolations.map((id) => `${PROFESSIONALISM_BY_ID[id].order}. ${PROFESSIONALISM_BY_ID[id].shortName}`).join(', ')}.`,
    );
    improvements.push('Đọc kỹ các tình tiết phụ trong đoạn văn để không bỏ sót TCN đi kèm.');
  }
  if (correctTop2.length < 2) {
    gaps.push(
      `Chưa chốt đúng đủ 2 TCN nổi bật nhất (đáp án tham khảo: ${caseItem.top2Prominent.map((id) => PROFESSIONALISM_BY_ID[id].shortName).join(' & ')}).`,
    );
  }
  if (evidenceScore < 1.2) {
    gaps.push('Thiếu trích dẫn cụ thể câu chữ trong tình huống.');
  }
  if (!state.beforeCovered) {
    gaps.push('Chưa nêu cách xử trí TRƯỚC khi sự cố xảy ra (phòng ngừa).');
  }
  if (!state.afterCovered) {
    gaps.push('Chưa nêu cách khắc phục SAU khi vi phạm đã xảy ra (xin lỗi / báo cáo / sửa sai).');
  }
  if (state.spamAllWarning) {
    gaps.push('Dính bẫy liệt kê tràn lan quá nhiều TCN không chọn lọc.');
  }
  for (const t of state.reverseTrapHits) {
    gaps.push(`Dính bẫy ứng xử vi phạm ngược: "${t.label}" — ${t.reason}`);
  }
  if (state.disrespectCount > 0) {
    gaps.push('Xuất hiện lời nói thiếu tôn trọng người bệnh hoặc giám khảo.');
  }

  return {
    violationsScore,
    top2Score,
    evidenceScore,
    beforeScore,
    afterScore,
    respectScore,
    baseScore10: scaled.baseScore10,
    spamPenalty,
    trapPenalty,
    moodDelta10: scaled.moodDelta10,
    finalScore10: scaled.finalScore10,
    maxScore10: MAX_SCORE_SCALE,
    verdict,
    correctViolations,
    missedViolations,
    extraWrongViolations,
    correctTop2,
    strengths,
    gaps,
    improvements,
  };
}

export function exportStation3Markdown(
  state: Station3State,
  breakdown: Station3ScoreBreakdown,
): string {
  const moodMeta = EXAMINER_MOOD_META[state.patientMood.key];
  const paragraph = state.caseItem.sentences.map((s) => s.text).join(' ');
  const lines: string[] = [
    `# Báo cáo Trạm 3 — ${state.caseItem.code}: ${state.caseItem.title}`,
    '',
    `- **Kết luận:** ${breakdown.verdict}`,
    `- **Điểm số (thang tối đa 10):** **${formatScore10(breakdown.finalScore10)} / 10** (gốc ${formatScore10(breakdown.baseScore10)}/10, trạng thái: ${moodMeta.emoji} ${moodMeta.label} ${breakdown.moodDelta10 > 0 ? '+' : ''}${breakdown.moodDelta10}đ)`,
    '',
    '## Tình huống',
    paragraph,
    '',
    '## Phân rã điểm',
    `- Liệt kê TCN vi phạm: **${breakdown.violationsScore} / 2.5**`,
    `- Chọn 2 TCN nổi bật nhất: **${breakdown.top2Score} / 1.5**`,
    `- Trích dẫn bằng chứng đề bài: **${breakdown.evidenceScore} / 2.0**`,
    `- Xử trí Trước khi xảy ra: **${breakdown.beforeScore} / 1.5**`,
    `- Xử trí Sau khi xảy ra: **${breakdown.afterScore} / 1.5**`,
    `- Thái độ tôn trọng xuyên suốt: **${breakdown.respectScore} / 1.0**`,
    '',
    '## Đáp án tham khảo',
    `- **TCN vi phạm:** ${state.caseItem.expectedViolations.map((id) => `${PROFESSIONALISM_BY_ID[id].order}. ${PROFESSIONALISM_BY_ID[id].name}`).join('; ')}`,
    `- **2 TCN nổi bật nhất:** ${state.caseItem.top2Prominent.map((id) => PROFESSIONALISM_BY_ID[id].name).join(' & ')}`,
    '',
    '## Diễn biến hội thoại',
  ];

  for (const t of state.turns) {
    const label = t.role === 'examiner' ? 'Giám khảo' : 'Thí sinh';
    const tag = t.qualityLabel ? ` \`[${t.qualityLabel}]\`` : '';
    lines.push(`- **${label}**${tag}: ${t.text}`);
  }

  return lines.join('\n');
}
