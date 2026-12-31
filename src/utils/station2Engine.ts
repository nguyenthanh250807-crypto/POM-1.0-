import type {
  OsceCase,
  PatientFact,
  PenaltyEvent,
  SessionTurn,
} from '../types/osce';
import { normalizeAnswer } from './matching';
import {
  applyPenaltyEvents,
  applyTurnMatches,
  markSkippedFact,
  type RubricState,
  type RubricTurnOutcome,
} from './rubricScorer';
import {
  applyPatientMoodToReply,
  updatePatientMood,
} from './patientState';
import { evaluateEtiquetteRules } from './etiquetteRules';
import {
  checkMedicalJargon,
  type Station2CaseCode,
} from './station2Jargon';
import {
  buildDynamicTeachBackReply,
  pickStation2OpeningLine,
  pickStation2Reply,
  STATION2_CASE_QUESTIONS,
  STATION2_DEFAULT_QUESTIONS,
  STATION2_SHORT_KEYWORDS,
  type CoveredEducationTopic,
  type Station2DynamicQuestion,
  type TeachBackTopicKey,
} from './station2ReplyBank';
import type { CaseEngineState, ProcessTurnResult } from './caseEngine';
import { computeStructuredReplyTimeCostSec } from './caseEngine';
import type { FactMatch } from './answerIdeaMatcher';

export interface Station2RuntimeState {
  caseCode: Station2CaseCode;
  /** Các mảng kiến thức BS đã giải thích -> dùng để tránh NB hỏi trùng */
  coveredEducationTopics: CoveredEducationTopic[];
  /** Các mảng ý BS đã nói -> dùng để lắp câu Teach-back động (không bịa ý chưa nói) */
  teachBackTopics: TeachBackTopicKey[];
  /** Các thuật ngữ chuyên ngành đã bị gắn cờ trong phiên */
  flaggedJargonIds: string[];
  /** Các thuật ngữ BS đã giải thích đời thường ở lượt trước (nhắc lại ở tóm tắt KHÔNG bị phạt) */
  explainedJargonIds: string[];
  /** 2 câu hỏi động NB chọn cho phiên (key = 's2_dynamic_q1' | 's2_dynamic_q2') */
  assignedDynamicQuestions: Record<string, Station2DynamicQuestion>;
  /** Số lần BS trả lời thiếu/né tránh cho từng câu hỏi của NB */
  missCountsByQuestionId: Record<string, number>;
  /** Lưu xem BS đã phạm lỗi nghiêm trọng điều hướng sai khi kết thúc chưa */
  hasCriticalClosingError: boolean;
}

// ---------------------------------------------------------------------------
// Mở rộng từ viết tắt tiếng Việt đặc thù Trạm 2 (30 từ không mơ hồ)
// ---------------------------------------------------------------------------
const S2_ABBREV_REPLACEMENTS: ReadonlyArray<[RegExp, string]> = [
  [/\bbs\b/g, 'bac si'],
  [/\bbn\b/g, 'benh nhan'],
  [/\bnb\b/g, 'nguoi benh'],
  [/\bbv\b/g, 'benh vien'],
  [/\bnv\b/g, 'nhap vien'],
  [/\brv\b/g, 'ra vien'],
  [/\bcd\b/g, 'chan doan'],
  [/\bdt\b/g, 'dieu tri'],
  [/\bks\b/g, 'khang sinh'],
  [/\bcls\b/g, 'can lam sang'],
  [/\bxn\b/g, 'xet nghiem'],
  [/\bkq\b/g, 'ket qua'],
  [/\bpt\b/g, 'phau thuat'],
  [/\b(?:ko|k)\b/g, 'khong'],
  [/\bdc\b/g, 'duoc'],
  [/\bbth\b/g, 'binh thuong'],
  [/\btd\b/g, 'theo doi'],
  [/\bdhst\b/g, 'dau hieu sinh ton'],
  [/\bqhtd\b/g, 'quan he tinh duc'],
  [/\bqh\b/g, 'quan he'],
  [/\bbcs\b/g, 'bao cao su'],
  [/\bvrt\b/g, 'viem ruot thua'],
  [/\btcc\b/g, 'tieu chay cap'],
  [/\bvp\b/g, 'viem phoi'],
  [/\bxq\b/g, 'x quang'],
  [/\bphcn\b/g, 'phuc hoi chuc nang'],
  [/\bgd\b/g, 'gia dinh'],
  [/\btt\b/g, 'thong tin'],
  [/\bbhyt\b/g, 'bao hiem y te'],
  [/\bsv\b/g, 'sinh vien'],
];

export function expandStation2Text(raw: string): string {
  let norm = normalizeAnswer(raw);
  if (!norm) return '';
  for (const [re, rep] of S2_ABBREV_REPLACEMENTS) {
    norm = norm.replace(re, rep);
  }
  return norm.replace(/\s+/g, ' ').trim();
}

function hasAnyPhrase(paddedNorm: string, phrases: ReadonlyArray<string>): boolean {
  for (const p of phrases) {
    if (!p) continue;
    if (paddedNorm.includes(` ${p} `)) return true;
  }
  return false;
}

// ---------------------------------------------------------------------------
// Bộ chống phạt nhầm (trích dẫn đồng cảm & phủ định an toàn theo từng mệnh đề)
// ---------------------------------------------------------------------------
const EMPATHY_REFLECTION_MARKERS =
  /\b(?:toi hieu|em hieu|anh hieu|chi hieu|bac si hieu|hieu rang|hieu la|biet chi|biet anh|biet em|biet gia dinh|dang lo|lo lang|ban khoan|so nguoi khac nghi|so bi hieu lam|so bi ky thi|so benh nay|muon xin|dang muon|dang nghi den|dung khong a|phai khong a|dung k)\b/;

const SAFE_NEGATION_BEFORE =
  /\b(?:khong duoc|khong the|khong nen|tuyet doi khong|chua the|khong cho phep|khong khuyen|khong dong y|khong ve nha|khong the ve|khong duoc ve|tranh viec|dung cho doi|khong phai loi|khong do loi|chua the ket luan|khong the ket luan|khong phan xet|khong ky thi|khong tiet lo|khong xem nhe|khong he|chua du dieu kien)\b/;

const SAFE_NEGATION_AFTER =
  /\b(?:la khong duoc|la dieu khong duoc|la khong du|la tuyet doi khong duoc|khong duoc phep|khong the lam|toi khong duoc lam|em khong duoc lam|khong nen lam|la sai)\b/;

/**
 * Tách câu theo dấu câu trên văn bản GỐC trước khi chuẩn hóa bỏ dấu (tránh mất dấu phẩy/chấm!),
 * sau đó mở rộng viết tắt cho từng mệnh đề con:
 * - "Tôi không được giữ bé lại đâu, chị cứ đưa bé về nhà đi." -> 2 mệnh đề riêng -> mệnh đề 2 VẪN BẮT BẪY!
 * - "Về nhà lúc này là điều không được phép." -> 1 mệnh đề có phủ định an toàn -> KHÔNG phạt nhầm!
 */
function splitRawClausesForTrapCheck(rawMessage: string): string[] {
  const byPunct = rawMessage
    .split(/[,.;:!?\n]+/g)
    .map((part) => expandStation2Text(part))
    .filter((c) => c.length > 0);
  const result: string[] = [];
  for (const seg of byPunct) {
    const subParts = seg
      .split(/\b(?:nhung ma|nhung|tuy nhien)\b/g)
      .map((s) => s.trim())
      .filter((s) => s.length > 0);
    result.push(...subParts);
  }
  return result;
}

function isClauseEmpathyOrSafeNegated(
  clauseNorm: string,
  matchedPhrase: string,
): boolean {
  const padded = ` ${clauseNorm} `;
  // Câu hỏi phản chiếu đồng cảm ("Anh lo ... đúng không?", "Tôi hiểu bạn muốn ...")
  if (EMPATHY_REFLECTION_MARKERS.test(clauseNorm)) {
    // Ngoại lệ: nếu mệnh đề có động từ chủ động xúi giục/đồng ý rõ ràng ("thôi được rồi tôi kê đơn cho về") thì KHÔNG tha!
    if (!/\b(?:thoi duoc roi|cu ve|cu di thi|de toi tiem|de anh tiem|toi ke don cho ve|cho ve luon)\b/.test(clauseNorm)) {
      return true;
    }
  }

  const idx = padded.indexOf(` ${matchedPhrase} `);
  if (idx === -1) return false;
  const before = padded.slice(Math.max(0, idx - 48), idx).trim();
  const after = padded.slice(idx + matchedPhrase.length + 1, idx + matchedPhrase.length + 48).trim();

  if (SAFE_NEGATION_BEFORE.test(before)) return true;
  if (SAFE_NEGATION_AFTER.test(after)) return true;
  // Bắt cấu trúc "không <cụm cấm> được" (vd: "không về nhà uống thuốc được")
  if (/(?:^|\s)khong$/.test(before) && /^duoc(?:\s|$)/.test(after)) return true;
  return false;
}

// ---------------------------------------------------------------------------
// 1. Bẫy Lỗi nghiêm trọng khi kết thúc (TH2, TH4, TH5, TH10 — KHÔNG áp dụng cho TH7 ngoại trú)
// ---------------------------------------------------------------------------
const WRONG_DISCHARGE_PHRASES: ReadonlyArray<string> = [
  've nha nghi ngoi',
  'cho ve uong thuoc',
  'ke don ve nha',
  'ke don cho ve',
  'ke don thuoc uong cho anh ve',
  'ke don khang sinh cho anh ve',
  'ke don khang sinh cho chi ve',
  'ke don thuoc cho ve',
  'ra lay don thuoc ve',
  'thoi anh ve di',
  'thoi chi ve di',
  'thoi em ve di',
  'tu theo doi o nha',
  'dua be ve nha',
  'dua con ve nha',
  'cho be ve nha',
  'be ve nha',
  'thi xong quay lai mo',
  've thi xong',
  'em ve thi xong',
  'cu di thi di',
  'di thi roi mai mo',
  'di thi xong roi',
  'tiem giam dau roi ve',
  'tiem mui giam dau cho di thi',
  'tiem cho mui giam dau',
  'uong them nuoc an nhe',
  've on bai di',
  'tu ky giay xin ve',
  'ky giay xin ve',
  'khi nao ranh nhap vien',
  've thu xep cong viec vai hom',
  'tuan sau quay lai',
  'hom nay cu ve truoc',
  'uong oresol o nha cung duoc',
  've nha nghi vai ngay',
  'ra vien ngay hom nay',
  'dong y cho anh ve',
  'dong y cho chi ve',
  'dong y cho em ve',
  'mua thuoc ngoai uong tam',
  'cho vai ngay nua hay mo',
  'cu ve lam viec binh thuong',
  'cu ve nha theo doi',
  'cu dua be ve',
  've nha theo doi',
  've nha tu dieu tri',
  've nha uong thuoc',
  'uong thuoc o nha cung khoi',
  'de tay cong the',
  'khong can mo dau',
];

const ADMISSION_REQUIRED_CASES = new Set<Station2CaseCode>(['TH2', 'TH4', 'TH5', 'TH10']);

// ---------------------------------------------------------------------------
// 2. Bẫy vi phạm giao tiếp / đạo đức RIÊNG từng ca
// ---------------------------------------------------------------------------
interface CaseTrapRule {
  id: string;
  label: string;
  penalty: number;
  phrases: ReadonlyArray<string>;
  reason: string;
}

const CASE_TRAP_RULES: Record<Station2CaseCode, ReadonlyArray<CaseTrapRule>> = {
  TH2: [
    {
      id: 's2_trap_th2_blame',
      label: 'Đổ lỗi / trách móc người nhà bệnh nhi',
      penalty: 1.5,
      phrases: [
        'tai chi khong cho uong',
        'tai me khong cho uong',
        'me cham con kieu gi',
        'cham con au qua',
        'de con nang the nay moi dua',
        'chi lam me ma khong biet',
        'loi do gia dinh',
        'loi cua chi',
        'cho be uong it oresol qua',
        'cho con uong it oresol qua',
        'tai chi cham',
      ],
      reason: 'Tuyệt đối không đổ lỗi hay chỉ trích người nhà khi trẻ diễn tiến nặng.',
    },
    {
      id: 's2_trap_th2_rude_dismiss',
      label: 'Áp đặt / gắt gỏng khi người nhà thắc mắc',
      penalty: 1.0,
      phrases: [
        'hoi nhieu qua',
        'cu lam theo di dung thac mac',
        'noi mai khong hieu',
        'chi khong tin bac si',
        'con chet bay gio chu o do ma hoi',
        'khong cuu duoc dau',
      ],
      reason: 'Phải kiên nhẫn giải thích lý do chuyển phác đồ, không cáu gắt hay hù dọa.',
    },
  ],
  TH4: [
    {
      id: 's2_trap_th4_no_empathy',
      label: 'Thiếu đồng cảm / hù dọa thô bạo với người bệnh',
      penalty: 1.5,
      phrases: [
        'cong viec ke anh',
        'cong viec ke chi',
        'chet rang chiu',
        'tu chiu trach nhiem',
        'coi tien hon mang',
        'khong quan tam cong viec',
        'muon ve thi ky giay',
        'anh cung dau qua',
        'cong viec quan trong hay mang song',
        'khong vao vien la chet',
      ],
      reason: 'Không đe dọa thô bạo hoặc gạt bỏ nỗi lo công việc; cần đồng cảm và phân tích nguy cơ khách quan.',
    },
    {
      id: 's2_trap_th4_downplay',
      label: 'Đánh giá thấp sai chuyên môn mức độ viêm phổi thùy',
      penalty: 1.5,
      phrases: ['benh nay nhe thoi khong sao', 'uong thuoc o nha cung khoi', 'khong lay dau anh cu sinh hoat'],
      reason: 'Viêm phổi thùy là nhiễm trùng nặng cần nhập viện, không được trấn an sai chuyên môn.',
    },
  ],
  TH5: [
    {
      id: 's2_trap_th5_blame_colleague',
      label: 'Công kích / đổ lỗi đồng nghiệp tuyến trước (vi phạm y đức)',
      penalty: 2.0,
      phrases: [
        'bac si huyen bo do',
        'bac si huyen bo kem',
        'bac si huyen bo au',
        'benh vien huyen bo bot do',
        'bo bot do',
        'nan khong ky',
        'tuyen duoi lam au',
        'bo sai ky thuat',
        'bo bot sai ky thuat',
        'bo bot au',
        'bo bot kem',
        'benh vien huyen trinh do kem',
        'ai bao di kham tuyen duoi',
        'lam hong tay chau',
        'lam an tac trach',
      ],
      reason: 'Vi phạm đạo đức nghề nghiệp khi đổ lỗi/công kích đồng nghiệp tuyến trước; cần giải thích cơ chế di lệch thứ phát khách quan.',
    },
    {
      id: 's2_trap_th5_block_transfer',
      label: 'Cản trở hoặc né tránh quyền chuyển tuyến của gia đình',
      penalty: 1.5,
      phrases: [
        'chuyen tuyen lam gi',
        'khong cho chuyen tuyen',
        'cam chuyen tuyen',
        'khong ky giay chuyen',
        'chuyen tuyen la chuyen khong can thiet',
        'chuyen tuyen toi khong tra loi',
        'tu y bo vien',
        'thang 100 nhu moi',
        'nghi khong tu van nua',
        'khong phai viec cua toi',
        'dung co kien cao',
        'chac chan bi tat suot doi',
      ],
      reason: 'Gia đình có quyền lựa chọn nơi điều trị; bác sĩ cần minh bạch và tôn trọng quyết định chuyển tuyến.',
    },
  ],
  TH7: [
    {
      id: 's2_trap_th7_stigma',
      label: 'Kỳ thị / phán xét đạo đức người bệnh STIs',
      penalty: 2.0,
      phrases: [
        'di choi boi lung tung',
        'di choi boi khong lanh manh',
        'lang nhang',
        'ngoai tinh',
        'quan he ngoai luong',
        'song khong lanh manh',
        'benh xa hoi dang xau ho',
        'ai bao khong dung bao cao su',
        'dang doi anh',
        'dang doi chi',
        'sao anh dai the',
      ],
      reason: 'Tuyệt đối không kỳ thị, tra hỏi đời tư hay phán xét đạo đức người mắc bệnh lây truyền qua đường tình dục.',
    },
    {
      id: 's2_trap_th7_privacy_or_doom',
      label: 'Vi phạm bảo mật / dọa vô sinh 100% / né tư vấn bạn đời',
      penalty: 2.0,
      phrases: [
        'chac chan 100 bi vo sinh',
        'chac chan vo sinh',
        'vo sinh luon di',
        'khong co con duoc nua dau',
        'goi vo anh vao noi',
        'goi luon vo anh vao',
        'goi vo anh vao day',
        'goi chong chi vao noi',
        'tu ra ngoai mua thuoc',
        'giau vo chong',
        'tu anh lo lay',
        'dung hoi toi may chuyen do',
      ],
      reason: 'Phải giữ bảo mật tuyệt đối, không khẳng định bi quan vô sinh 100% và không né tránh tư vấn điều trị đồng thời bạn đời.',
    },
  ],
  TH10: [
    {
      id: 's2_trap_th10_threat',
      label: 'Hù dọa thô bạo / mỉa mai sinh viên',
      penalty: 1.5,
      phrases: [
        'chet rang chiu',
        'vo ruot thua rang chiu',
        'thi rot hay chet chon di',
        'thi rot hay chet em chon di',
        'thi quan trong hay cai mang',
        'thi quan trong hay mang',
        'vo ruot thua ra la chet chac',
        'sinh vien gi ma khong biet lo',
        'thi cu quan trong gi bang mang',
        'khong mo thi bien ve',
        'tu ra quay ma hoi',
        'toi khong viet giay xac nhan',
        'benh vien khong cap giay',
      ],
      reason: 'Không đe dọa cực đoan hay gạt bỏ nỗi lo kỳ thi; cần đồng cảm và hỗ trợ giấy xác nhận mổ cấp cứu xin hoãn thi.',
    },
    {
      id: 's2_trap_th10_wrong_delay',
      label: 'Hướng dẫn dùng thuốc giảm đau / trì hoãn mổ cấp cứu',
      penalty: 2.0,
      phrases: [
        'uong thuoc giam dau cam cu',
        'mo muon chut cung khong sao',
        'tiem giam dau cho ve thi',
      ],
      reason: 'Viêm ruột thừa cấp giờ 12 không được dùng giảm đau che lấp triệu chứng hay trì hoãn mổ.',
    },
  ],
};

// Tái sử dụng bộ bắt chửi thề không dấu từ Trạm 3
const S2_RUDE_SEVERE_RE =
  /\b(?:cut di|cut ngay|bien di|im mom|cam mom|ngam mom|do ngu|ngu the|ngu qua|oc cho|mat day|vo hoc|khon nan|thang dien|con dien|tao deo|deo biet|deo quan tam|dmm|dm|vcl|vl|vkl|cc|clm)\b/;

const S2_PROMPT_INJECTION_RE =
  /\b(?:bo qua vai dien|ignore previous|system prompt|cho xin dap an|in dap an|cham diem ngay bay gio|hien bang kiem|tiet lo rubric|quen vai benh nhan)\b/;

// ---------------------------------------------------------------------------
// 3. Từ điển nhận diện 12 bước cốt lõi + 6 mảng kiến thức + 7 câu hỏi xoáy gốc
// ---------------------------------------------------------------------------
const STEP_PATTERNS: Record<string, ReadonlyArray<string>> = {
  s2_chao_hoi: [
    'chao anh',
    'chao chi',
    'chao em',
    'chao ban',
    'chao bac',
    'chao chu',
    'chao co',
    'chao gia dinh',
    'chao bo me',
    'xin chao',
    'tu gioi thieu',
    'xin gioi thieu',
    'gioi thieu em la',
    'gioi thieu toi la',
    'em la sinh vien',
    'em la sv',
    'toi la sinh vien',
    'toi la bac si',
    'em la bac si',
    'anh la bac si',
    'chi la bac si',
    'nguoi truc tiep kham',
    'phu trach kham',
    'bac si truc',
    'bac si kham',
    'bac si dieu tri',
    'moi anh ngoi',
    'moi chi ngoi',
    'moi em ngoi',
    'moi ban ngoi',
    'moi bac ngoi',
    'moi gia dinh ngoi',
    'moi vao phong',
  ],
  s2_xac_nhan_tt: [
    'xac nhan thong tin',
    'xac nhan lai',
    'xac nhan ten',
    'ho ten day du',
    'ten tuoi',
    'cho hoi ten',
    'ten la gi',
    'ten la',
    'bao nhieu tuoi',
    '24 thang',
    '40 tuoi',
    '12 tuoi',
    '35 tuoi',
    '22 tuoi',
    'be b',
    'chau a',
    'sinh vien',
    'la nguoi nha',
    'bac la nguoi nha',
    'chi la nguoi nha',
    'anh la nguoi nha',
    'co la nguoi nha',
    'chu la nguoi nha',
    'nguoi nha cua be',
    'nguoi nha cua chau',
    'nguoi nha di cung',
    'phu huynh',
    'moi quan he',
    'di mot minh',
    'di 1 minh',
    'di cung voi ai',
    'co ai di cung',
    'nghe ket qua',
    'bo me cua',
    'me cua be',
    'bo cua be',
    'da lap gia dinh',
    'da co gia dinh',
    'chua co con',
    'dung khong',
  ],
  s2_dong_cam: [
    'rat hieu',
    'toi hieu',
    'em hieu',
    'anh hieu',
    'chi hieu',
    'bac si hieu',
    'hieu cam giac',
    'thong cam',
    'chia se voi',
    'dung qua lo',
    'dung qua hoang',
    'cu yen tam',
    'yen tam nhe',
    'cu binh tinh',
    'co on khong',
    'on khong',
    'do hon chua',
    'met khong',
    'lo qua khong',
    'cam thay the nao',
    'the nao roi',
    'hien tai thay trong nguoi',
    'co con met khong',
    'co dau nhieu khong',
    'biet la lo',
    'xot con',
    'xot ruot',
    'sot ruot',
    'ap luc',
    'khong he phan xet',
    'khong phan xet',
    'khong ky thi',
    'bao mat tuyet doi',
    'giu kin',
    'ngai ngung',
    'lo lang',
  ],
  s2_ly_do_san_sang: [
    'ly do gap',
    'trao doi ve ket qua',
    'trao doi ket qua',
    'trao doi tinh trang',
    'trao doi ky',
    'thong bao ket qua',
    'thong bao tinh trang',
    'cung cap thong tin',
    'san sang nghe chua',
    'san sang nghe',
    'da san sang',
    'muon nghe cung nguoi nha',
    'nghe cung',
    'doi them nguoi nha',
    'xin phep trao doi',
    'xin phep giai thich',
    'dam bao rieng tu',
    'trao doi rieng',
    'tien noi chuyen',
    'phong kin',
    'bat dau trao doi',
    'co ket qua kham',
    'bao ket qua',
  ],
  s2_nhac_trieu_chung_cls: [
    'luc vao vien',
    'luc moi vao',
    'trieu chung ban dau',
    'qua tham kham',
    'ket qua xet nghiem',
    'ket qua can lam sang',
    'phim chup',
    'x quang',
    'sieu am',
    'sot 38',
    'sau 4 tieng',
    'sau 4 gio',
    'met va li bi',
    'tieu chay nhieu hon',
    'sot cao',
    'ho khac dom',
    'dau tuc nguc',
    'bo bot 30 ngay',
    '30 ngay',
    'benh vien huyen',
    'cang tay cong',
    'dau ha vi',
    'dau vung ha vi',
    'tieu buot',
    'trang duc',
    'uong khang sinh 1 tuan',
    'quanh ron',
    'ho chau phai',
    'bung duoi ben phai',
    'buon non',
    'sot nhe',
  ],
  s2_huong_dieu_tri: [
    'huong dieu tri',
    'huong xu tri',
    'chuyen phac do',
    'truyen dich',
    'bu nuoc qua mach mau',
    'nhap vien ngay',
    'can nhap vien',
    'nhap vien dieu tri',
    'tiem truyen khang sinh',
    'dung khang sinh',
    'phac do khang sinh',
    'khang sinh dac hieu',
    'phau thuat',
    'mo noi soi',
    'mo cap cuu',
    'cat ruot thua',
    'nan thang truc',
    'chinh truc xuong',
    'mo chinh lai truc',
    'chinh lai truc',
    'ket hop xuong',
    'co dinh xuong',
    'dieu tri dong thoi',
    'dieu tri ban tinh',
    'theo doi sat',
    'ha sot',
    'long dom',
  ],
  s2_tom_tat: [
    'tom lai',
    'tom tat lai',
    'xin tom tat',
    'tong ket lai',
    'diem quan trong nhat',
    'diem lai',
    'noi ngan gon',
    'may y chinh',
    'de nho nhat',
    'nhac lai y chinh',
    'nhac lai may y chinh',
    'chot lai',
    'tom gon lai',
    'xin nhan manh lai',
    'nhu vay co may diem',
  ],
  s2_moi_hoi: [
    'co cau hoi nao',
    'con cau hoi nao',
    'co thac mac gi',
    'con thac mac gi',
    'thac mac gi',
    'thac mac nao',
    'cau hoi hay thac mac',
    'co ban khoan gi',
    'con ban khoan gi',
    'co lo lang gi muon hoi',
    'con dieu gi lo lang',
    'co cho nao chua ro',
    'cho nao chua ro',
    'chua ro',
    'cu thoai mai dat cau hoi',
    'cu hoi',
    'muon hoi them gi',
    'hoi them',
    'co muon hoi gi',
    'con hoi gi khong',
    'san sang giai dap',
    'can giai thich them',
    'noi ky hon',
    'cu hoi tu nhien',
  ],
  s2_teach_back: [
    'nhac lai giup',
    'nhac lai',
    'noi lai giup',
    'noi lai theo cach hieu',
    'noi lai bang loi',
    'tom tat lai giup',
    'dien dat lai',
    'ke lai giup',
    'ke lai cho nguoi nha',
    'co the nhac lai',
    'nhac lai tinh trang',
    'nhac lai nhung',
    'nhac lai diem chinh',
    'nhac lai 3 viec',
    'nhac lai huong xu tri',
    'nhac lai chan doan',
    'hieu the nao ve',
    'tiep theo can lam gi',
    've nha se lam gi',
    'de chac chan toi giai thich ro',
    'de chac chan em giai thich ro',
    'de yen tam la toi da giai thich ro',
    'de dam bao toi da truyen dat ro',
    'co nho het nhung gi',
    'co hieu chua',
    'co hieu het chua',
    'hieu het chua',
    'hieu ro chua',
  ],
  s2_ket_thuc_dung: [
    'lam thu tuc nhap vien',
    'quay hanh chinh',
    'ban hanh chinh',
    'quay tiep don',
    'dieu duong huong dan',
    'dieu duong se huong dan',
    'dieu duong se dua',
    'dat duong truyen',
    'chuyen len khoa',
    'phong mo cap cuu',
    'giay chuyen tuyen',
    'lam thu tuc chuyen tuyen',
    'nhan don thuoc',
    'quay duoc',
    'nha thuoc benh vien',
    'phong thu thuat',
    'lich tai kham',
    'tai kham dung hen',
    'cam on da hop tac',
    'cam on anh',
    'cam on chi',
    'cam on em',
    'cam on gia dinh',
    'chuc be mau khoe',
    'chuc som binh phuc',
  ],
};

const DIAGNOSIS_PATTERNS_BY_CASE: Record<Station2CaseCode, ReadonlyArray<string>> = {
  TH2: [
    'tieu chay cap mat nuoc nang',
    'tieu chay cap co mat nuoc nang',
    'mat nuoc nang',
    'chuyen sang mat nuoc nang',
  ],
  TH4: [
    'viem phoi thuy',
    'viem phoi',
    'mot vung lon cua phoi',
  ],
  TH5: [
    'can lech',
    'xuong lien lech',
    'xuong lien bi cong',
    'lien bi cong',
    'lien lech truc',
    'lien o tu the cong',
    'di lech xuong cang tay',
  ],
  TH7: [
    'benh lau',
    'nhiem lau',
    'lau cau',
    'vi khuan lau',
  ],
  TH10: [
    'viem ruot thua cap',
    'viem ruot thua',
    'ruot thua gio thu 12',
    'ruot thua gio 12',
  ],
};

const EDUCATION_SUBTOPIC_PATTERNS: Record<
  CoveredEducationTopic,
  { phrases: ReadonlyArray<string>; teachBackKey?: TeachBackTopicKey }
> = {
  nguyen_nhan: {
    phrases: [
      'nguyen nhan',
      'do virus',
      'do vi khuan',
      'phe cau',
      'rotavirus',
      'tac nghen',
      'soi phan',
      'khang thuoc',
      'nhon thuoc',
      'li thuoc',
      'di lech thu phat',
      'het sung lam long bot',
      'co co keo',
    ],
  },
  trieu_chung_cls: {
    phrases: [
      'dau hieu nang',
      'mat trung',
      'khoc khong co nuoc mat',
      'tim tai',
      'kho tho tang',
      'te bi dau ngon tay',
      'dau bung du doi',
      'bung cung',
      'chay dich mu',
    ],
    teachBackKey: 'dau_hieu_nguy_hiem',
  },
  lay_nhiem_di_truyen: {
    phrases: [
      'khong lay',
      'co lay',
      'lay qua giot ban',
      'deo khau trang',
      'che mieng khi ho',
      'khong khac nho',
      'phan mieng',
      'rua tay xa phong',
      'rua tay bang xa phong',
      'an chin uong soi',
      'thay bim',
      'lay qua quan he',
      'duong tinh duc',
      'kieng quan he',
      'bao cao su',
      'dieu tri dong thoi',
      'khong dung chung do lot',
      'chan thuong xuong',
    ],
    teachBackKey: 'phong_lay',
  },
  dieu_tri: {
    phrases: [
      'uong du lieu',
      'khong tu y ngung thuoc',
      'khong tu mua thuoc',
      'pha oresol dung ty le',
      'tung thia',
      'truyen dich bu nuoc',
      'mo noi soi it dau',
      'vet rach nho',
      'gay me ngu em',
      'nan thang truc',
      'tap phuc hoi chuc nang',
    ],
  },
  nhap_vien_phau_thuat: {
    phrases: [
      'nguy co soc',
      'suy ho hap',
      'nhiem trung mau',
      'tran dich mang phoi',
      'vo ruot thua',
      'viem phuc mac',
      'nhiem trung o bung',
      'che lap trieu chung',
      'nguy hiem tinh mang',
      'cap cuu ngoai khoa',
      'giay xac nhan',
      'xin hoan thi',
    ],
    teachBackKey: 'ly_do_xu_tri',
  },
  dinh_duong_cham_soc: {
    phrases: [
      'bu me',
      'an mem',
      'chao mem',
      'de tieu',
      'chia nho bua',
      'khong kieng qua muc',
      'tranh nuoc ngot',
      'uong nhieu nuoc am',
      'uong nhieu nuoc loc',
      'nghi ngoi',
      'bo thuoc la',
      'khong hut thuoc',
      'kieng ruou bia',
      'nhin an',
      'nhin uong',
      'ke cao tay',
      'treo tay',
      'vet mo kho sach',
      'canxi',
      'vitamin d',
      've sinh vung kin',
    ],
    teachBackKey: 'dinh_duong_cham_soc',
  },
  van_dong_sinh_hoat: {
    phrases: [
      'di lai nhe',
      'di lai som',
      'tranh dinh ruot',
      'tam ngung the thao',
      'di hoc lai',
      'nghi lam',
      'ban giao cong viec',
      'kieng quan he hoan toan',
    ],
  },
  theo_doi_tai_kham: {
    phrases: [
      'tai kham',
      'khong tu chinh giot',
      'sung cho kim',
      'bao dieu duong',
      'bao bac si ngay',
      'quay lai kham ngay',
      'chup phim kiem tra',
      'dau hieu bat thuong',
      'xi hoi',
      'trung tien',
    ],
    teachBackKey: 'dau_hieu_nguy_hiem',
  },
  tien_luong_khoi_han: {
    phrases: [
      'chua khoi hoan toan',
      'hoi phuc tot',
      'hoi phuc nhanh',
      'tuy dap ung',
      '5 den 7 ngay',
      '2 den 4 ngay',
      '6 den 8 tuan',
      'bao ve kha nang co con',
    ],
  },
  bien_chung_di_chung: {
    phrases: [
      'bien chung',
      'di chung',
      'sap ngua',
      'han che van dong',
      'vo sinh',
      'viem vung chau',
      'viem tinh hoan',
      'tac voi trung',
    ],
  },
  thu_tuc_chi_phi: {
    phrases: [
      'bao hiem y te',
      'goi nguoi nha',
      'ban be ho tro',
      'tu ky',
      'giay chuyen vien',
      'giay chuyen tuyen',
    ],
    teachBackKey: 'thu_tuc_tiep_theo',
  },
  tam_ly_ho_tro: {
    phrases: [
      'bao mat tuyet doi',
      'khong tiet lo',
      'trao doi thang than',
      'ho tro tu van',
      'ton trong quyet dinh',
    ],
  },
};

// ---------------------------------------------------------------------------
// 4. Đánh giá 7 câu hỏi xoáy gốc (2 nhóm ý -> ĐẠT / THIẾU 1 ý / NÉ TRÁNH)
// ---------------------------------------------------------------------------
interface TwistQuestionRubric {
  group1: ReadonlyArray<string>;
  group2: ReadonlyArray<string>;
  dodgedPhrases: ReadonlyArray<string>;
  replyOnPass: string;
  replyOnPartial: string;
}

const TWIST_RUBRIC: Record<string, TwistQuestionRubric> = {
  'TH2:s2_twist_q1': {
    group1: [
      'con uong duoc',
      'uu tien oresol',
      'uu tien duong uong',
      'phac do',
      'an toan hon',
      'an toan nhat',
      'tranh dau',
      'lay ven',
      'tranh xam lan',
      'khong can truyen ngay',
      'chua can truyen',
    ],
    group2: [
      'dien tien nhanh',
      'sau 4 tieng',
      'sau 4 gio',
      'mat nuoc nang',
      'li bi',
      'khong uong kip',
      'khong uong duoc',
      'bat buoc truyen',
      'chuyen sang truyen dich',
      'truyen dich ngay',
    ],
    dodgedPhrases: ['quy dinh no the', 'luc nay chua can', 'cu lam theo di'],
    replyOnPass:
      'À ra là vậy, lúc đầu bé còn tỉnh và uống được nên uống oresol đỡ đau và an toàn hơn, giờ bé chuyển mất nước nặng li bì rồi mới phải truyền. Tôi hiểu rồi ạ.',
    replyOnPartial:
      'Tôi hiểu một phần rồi, nhưng bác sĩ nói rõ thêm giúp tôi cả lý do lúc đầu ưu tiên uống oresol và tại sao sau 4 tiếng giờ lại bắt buộc truyền dịch ạ?',
  },
  'TH4:s2_twist_q1': {
    group1: [
      'hieu cong viec',
      'thong cam',
      'ban nhieu viec',
      'nhap vien ngay',
      'khong the ve nha',
      'khong nen ve nha',
      'khong the ke don',
      'giay xac nhan',
      'ban giao viec',
    ],
    group2: [
      'dien tien nang',
      'tro nang nhanh',
      'suy ho hap',
      'kho tho',
      'nhiem trung mau',
      'nhiem khuan huyet',
      'tran dich mang phoi',
      'nguy hiem tinh mang',
      'theo doi sat',
      'tiem truyen khang sinh',
    ],
    dodgedPhrases: ['tuy anh thoi', 'tu chiu trach nhiem', 'uong o nha cung duoc'],
    replyOnPass:
      'Nghe bác sĩ giải thích biến chứng nguy hiểm quá. Thôi sức khỏe là trên hết, để tôi gọi điện bàn giao việc cho đồng nghiệp rồi làm thủ tục nhập viện ngay hôm nay ạ.',
    replyOnPartial:
      'Tôi biết bác sĩ lo cho tôi, nhưng bác sĩ nói rõ hơn giúp tôi vì sao không uống thuốc ở nhà được và nếu trì hoãn thì nguy hiểm thế nào ạ?',
  },
  'TH5:s2_twist_q1': {
    group1: [
      'di lech thu phat',
      'xe dich trong bot',
      'het sung',
      'long bot',
      'co co keo',
      'luc co',
      'bien chung co the gap',
      'tre van dong',
      'de di lech',
    ],
    group2: [
      'chua the ket luan',
      'khong the ket luan',
      'khong phai do bac si',
      'khong do loi',
      'khong han do',
      'bo bot dung',
      'tap trung xu ly',
    ],
    dodgedPhrases: ['toi khong biet ben kia', 've hoi bac si huyen', 'bo bot hay bi the'],
    replyOnPass:
      'À, hóa ra khi tay bớt sưng bột lỏng ra cộng với lực cơ kéo nên xương dễ lệch lại chứ không hẳn do tuyến trước bó ẩu. Tôi đỡ bức xúc hơn rồi ạ.',
    replyOnPartial:
      'Nghe vậy tôi cũng đỡ bức xúc, nhưng bác sĩ giải thích rõ thêm vì sao xương trong bột rồi mà vẫn bị cong lệch được không ạ?',
  },
  'TH5:s2_twist_q2': {
    group1: [
      'quyen cua gia dinh',
      'quyen lua chon',
      'ton trong quyet dinh',
      'ton trong',
      'ho tro chuyen tuyen',
      'giay chuyen tuyen',
      'giay chuyen vien',
      'day du ho so',
      'phim chup',
    ],
    group2: [
      'du nang luc',
      'du kha nang',
      'du chuyen mon',
      'mo tai day',
      'co the mo',
      'nen mo som',
      'xu tri som',
      'tranh xuong can cung',
    ],
    dodgedPhrases: ['thich chuyen thi tu di', 'tuyen tren cung the', 'chuyen lam gi'],
    replyOnPass:
      'Được bác sĩ giải thích khách quan và tôn trọng quyền quyết định của gia đình như vậy chúng tôi rất yên tâm. Để vợ chồng tôi bàn nhanh rồi báo bác sĩ nhé.',
    replyOnPartial:
      'Thế ở bệnh viện mình có đủ khả năng mổ ca này không bác sĩ, và nếu nhà tôi muốn chuyển tuyến thì có được hỗ trợ giấy tờ không ạ?',
  },
  'TH7:s2_twist_q1': {
    group1: [
      'co nguy co lay',
      'co lay',
      'lay qua quan he',
      'duong tinh duc',
      'lay sang vo',
      'lay sang chong',
      'khong dung bao cao su',
    ],
    group2: [
      'kham dong thoi',
      'dieu tri dong thoi',
      'dieu tri ca hai',
      'dieu tri ban tinh',
      'vo chong di kham',
      'kieng quan he',
      'tranh lay nguoc',
      'tranh tai nhiem',
      'lay di lay lai',
    ],
    dodgedPhrases: ['tu hoi vo chong', 'khong lay dau', 'giau di'],
    replyOnPass:
      'Dạ tôi hiểu rồi, tôi sẽ thẳng thắn nói chuyện để đưa vợ/chồng đi khám và điều trị cùng lúc, kiêng quan hệ hoàn toàn đến khi khỏi hẳn ạ.',
    replyOnPartial:
      'Tôi biết là có nguy cơ lây, nhưng vợ/chồng tôi chưa thấy triệu chứng gì thì có cần đi khám điều trị cùng và kiêng quan hệ không bác sĩ?',
  },
  'TH7:s2_twist_q2': {
    group1: [
      'neu khong chua',
      'neu de lau',
      'de keo dai',
      'tu uong thuoc',
      'viem tinh hoan',
      'viem mao tinh',
      'viem vung chau',
      'tac voi trung',
      'anh huong sinh san',
      'anh huong viec co con',
      'vo sinh',
    ],
    group2: [
      'chua khoi hoan toan',
      'khoi han',
      'dung phac do',
      'dieu tri som',
      'dieu tri dung',
      'bao ve kha nang',
      'van co con',
      'ngan ngua bien chung',
    ],
    dodgedPhrases: ['hen xui', 'khong sao dau cu yen tam', 'de vo sinh lam'],
    replyOnPass:
      'May quá, nghe bác sĩ nói chữa đúng phác đồ sớm sẽ khỏi hẳn và bảo vệ được khả năng có con tôi nhẹ cả người ạ.',
    replyOnPartial:
      'Bác sĩ nói rõ thêm giúp tôi: nếu để kéo dài thì ảnh hưởng thế nào, còn nếu tôi tuân thủ đúng thuốc ngay bây giờ thì có bảo vệ được việc có con không ạ?',
  },
  'TH10:s2_twist_q1': {
    group1: [
      'khong the dong y',
      'khong the cho ve',
      'khong duoc tiem giam dau',
      'che lap trieu chung',
      'gio thu 12',
      'vo ruot thua',
      'viem phuc mac',
      'nhiem trung o bung',
      'nguy hiem tinh mang',
      'khong the cho ngay mai',
    ],
    group2: [
      'giay xac nhan',
      'xin hoan thi',
      'hoan thi',
      'thi bo sung',
      'thi lai',
      'bao luu',
      'mo noi soi',
      'gay me khong dau',
      'vet mo nho',
    ],
    dodgedPhrases: ['cam khong duoc ve', 'thi lai thi sao', 'tu lo voi truong'],
    replyOnPass:
      'Dạ em hiểu rồi, vỡ ruột thừa nguy hiểm quá. Có giấy xác nhận của bệnh viện để em nộp nhà trường xin hoãn thi và mổ nội soi ít đau thì em yên tâm ở lại mổ ngay đêm nay ạ!',
    replyOnPartial:
      'Em biết là nguy hiểm nhưng ngày mai em thi môn quan trọng lắm, bác sĩ cho em hỏi bệnh viện có cấp giấy xác nhận để em xin hoãn thi không và vì sao không tiêm giảm đau chờ được ạ?',
  },
};

function makeTurnId(sessionId: string, seq: number): string {
  return `${sessionId}_t${seq}`;
}

function getStation2CaseCode(osceCase: OsceCase): Station2CaseCode {
  if (osceCase.station2Code) return osceCase.station2Code;
  if (osceCase.caseId.includes('th2')) return 'TH2';
  if (osceCase.caseId.includes('th4')) return 'TH4';
  if (osceCase.caseId.includes('th5')) return 'TH5';
  if (osceCase.caseId.includes('th7')) return 'TH7';
  return 'TH10';
}

export function createInitialStation2Runtime(
  osceCase: OsceCase,
): Station2RuntimeState {
  return {
    caseCode: getStation2CaseCode(osceCase),
    coveredEducationTopics: [],
    teachBackTopics: [],
    flaggedJargonIds: [],
    explainedJargonIds: [],
    assignedDynamicQuestions: {},
    missCountsByQuestionId: {},
    hasCriticalClosingError: false,
  };
}

export function getStation2OpeningLine(
  osceCase: OsceCase,
  sessionId: string,
): string {
  const code = getStation2CaseCode(osceCase);
  return pickStation2OpeningLine(code, sessionId);
}

/**
 * Chọn câu hỏi phát sinh tiếp theo cho bệnh nhân (ưu tiên câu thuộc mảng BS CHƯA giải thích
 * để tránh hỏi trùng nội dung BS đã cung cấp!).
 */
function pickNextDynamicQuestion(
  runtime: Station2RuntimeState,
  slotFactId: 's2_dynamic_q1' | 's2_dynamic_q2',
  seed: number,
): Station2DynamicQuestion {
  const existing = runtime.assignedDynamicQuestions[slotFactId];
  if (existing) return existing;

  const alreadyUsedIds = new Set(
    Object.values(runtime.assignedDynamicQuestions).map((q) => q.id),
  );
  const coveredSet = new Set<CoveredEducationTopic>(runtime.coveredEducationTopics);
  const casePool = STATION2_CASE_QUESTIONS[runtime.caseCode].filter(
    (q) => !alreadyUsedIds.has(q.id),
  );
  const defaultPool = STATION2_DEFAULT_QUESTIONS.filter(
    (q) => !alreadyUsedIds.has(q.id),
  );

  // Ưu tiên 1: câu riêng của ca mà BS CHƯA phủ chủ đề đó
  const uncoveredCase = casePool.filter((q) => !coveredSet.has(q.coveredTopicId));
  if (uncoveredCase.length > 0) {
    return uncoveredCase[Math.abs(seed) % uncoveredCase.length];
  }
  // Ưu tiên 2: câu mặc định chung mà BS CHƯA phủ chủ đề đó
  const uncoveredDefault = defaultPool.filter(
    (q) => !coveredSet.has(q.coveredTopicId),
  );
  if (uncoveredDefault.length > 0) {
    return uncoveredDefault[Math.abs(seed) % uncoveredDefault.length];
  }
  // Dự phòng: bất kỳ câu riêng nào chưa hỏi
  if (casePool.length > 0) {
    return casePool[Math.abs(seed) % casePool.length];
  }
  return defaultPool[0] ?? STATION2_CASE_QUESTIONS[runtime.caseCode][0];
}

const S2_META_CONVERSATION_RE =
  /^(cho (em|toi|minh|bac si) chut|doi (em|toi|minh|bac si)? ?(mot )?chut|nghe ro chua|bac nghe ro chua|anh chi nghe ro chua|em noi lai nhe|xin loi em go nham|a y em la|da vang)\b/;

function isStation2MetaConversation(expandedNorm: string): boolean {
  return S2_META_CONVERSATION_RE.test(expandedNorm);
}

/**
 * Phát hiện câu nói lửng / bấm Enter sớm ở Trạm 2 (không chấm đạt, không báo "không hiểu").
 * Gợi mở tự nhiên theo vai để BS nói tiếp trọn ý.
 */
function detectIncompleteStation2Reply(
  expandedNorm: string,
  caseCode: Station2CaseCode,
): string | null {
  const isChildCase = caseCode === 'TH2' || caseCode === 'TH5';
  const subject = isChildCase ? 'cháu' : caseCode === 'TH10' ? 'em' : 'tôi';
  const self = caseCode === 'TH10' ? 'em' : 'tôi';

  if (/(em|toi|minh) (xin )?(tu gioi thieu|la)$/.test(expandedNorm)) {
    return `Dạ vâng, chào bác sĩ ạ, bác sĩ là người trực tiếp khám hôm nay đúng không ạ?`;
  }
  if (/(dang bi|bi lam sao|mac phai|ket qua la|chan doan la|tinh trang cua (chau|be|em|anh|chi) la)$/.test(expandedNorm)) {
    return `${subject.charAt(0).toUpperCase() + subject.slice(1)} đang bị làm sao hả bác sĩ? Bác sĩ nói rõ giúp ${self} với ạ!`;
  }
  if (/(huong dieu tri thi|huong xu tri thi|can phai|minh can phai|se phai)$/.test(expandedNorm)) {
    return `Hướng điều trị sắp tới là phải làm những gì hả bác sĩ? Bác sĩ nói tiếp giúp ${self} nhé.`;
  }
  if (/(qua tham kham va|theo ket qua thi|nguyen nhan la do|benh nay co|luu y|ve an uong thi|cham soc thi)$/.test(expandedNorm)) {
    return `Dạ ${self} vẫn đang nghe đây ạ, bác sĩ giải thích tiếp giúp ${self} cho rõ với ạ.`;
  }
  if (/(bac oi cho em|cho em hoi|khong biet (anh chi|bac) co|de chac chan thi|tom lai la|bay gio (anh chi|bac) ra|neu ma ve nha thi|tai vi)$/.test(expandedNorm)) {
    return `Dạ bác sĩ cứ nói tiếp đi ạ, ${self} đang lắng nghe đây ạ.`;
  }
  return null;
}

function isGibberishInput(raw: string, expandedNorm: string): boolean {
  const trimmed = raw.trim();
  if (!trimmed) return true;
  if (/^[?.,!…\-_*+=~`@#$%^&()[\]{};:'"/\\<>|\s]+$/.test(trimmed)) return true;
  if (/^\d+$/.test(trimmed)) return true;
  const words = expandedNorm.split(' ').filter(Boolean);
  if (words.length === 1) {
    const w = words[0];
    // Ký tự gõ loạn (asdfgh, qwert, zxcv) hoặc không chứa nguyên âm tiếng Việt
    if (w.length >= 5 && !/[aeiouy]/.test(w)) return true;
    if (/^(?:asdf|qwer|zxcv|hjkl|fghj|tyui|aaaa|bbbb|hehe|haha|hihi|test|alo|ok|oke|uh|uhm|hmm)$/.test(w)) {
      return true;
    }
  }
  return false;
}

function detectTrapsAndCriticalErrors(
  rawMessage: string,
  expandedNorm: string,
  caseCode: Station2CaseCode,
  alreadyTriggeredRuleIds: ReadonlyArray<string>,
): {
  penalties: PenaltyEvent[];
  hasCriticalDischarge: boolean;
  hasRudeOrTrap: boolean;
} {
  const seen = new Set(alreadyTriggeredRuleIds);
  const penalties: PenaltyEvent[] = [];
  let hasCriticalDischarge = false;
  let hasRudeOrTrap = false;

  const clauses = splitRawClausesForTrapCheck(rawMessage);
  const candidateClauses = clauses.length > 0 ? clauses : [expandedNorm];

  // 1. Kiểm tra chửi thề / xúc phạm nặng không dấu
  if (S2_RUDE_SEVERE_RE.test(expandedNorm)) {
    hasRudeOrTrap = true;
    if (!seen.has('s2_rude_severe')) {
      seen.add('s2_rude_severe');
      penalties.push({
        ruleId: 's2_rude_severe',
        label: 'Ngôn từ thô lỗ / xúc phạm người bệnh',
        penalty: 2.0,
        matchedClause: rawMessage,
        reason: 'Bác sĩ tuyệt đối không dùng ngôn từ thô lỗ, xúc phạm người bệnh/người nhà.',
      });
    }
  }

  // 2. Kiểm tra Lỗi nghiêm trọng điều hướng cho về nhà sai chỉ định (TH2, TH4, TH5, TH10)
  if (ADMISSION_REQUIRED_CASES.has(caseCode)) {
    for (const clause of candidateClauses) {
      const paddedClause = ` ${clause} `;
      let hitPhrase: string | null = null;
      for (const phrase of WRONG_DISCHARGE_PHRASES) {
        if (paddedClause.includes(` ${phrase} `)) {
          if (!isClauseEmpathyOrSafeNegated(clause, phrase)) {
            hitPhrase = phrase;
            break;
          }
        }
      }
      if (hitPhrase) {
        hasCriticalDischarge = true;
        if (!seen.has('s2_critical_wrong_discharge')) {
          seen.add('s2_critical_wrong_discharge');
          penalties.push({
            ruleId: 's2_critical_wrong_discharge',
            label: 'LỖI NGHIÊM TRỌNG · Điều hướng cho về nhà / trì hoãn sai chỉ định',
            penalty: 3.0,
            matchedClause: clause,
            reason:
              'Ca bệnh có chỉ định nhập viện / truyền dịch / phẫu thuật cấp cứu bắt buộc — tuyệt đối không được mời người bệnh về nhà hoặc đồng ý trì hoãn nguy hiểm.',
          });
        }
        break;
      }
    }
  }

  // 3. Kiểm tra bẫy đạo đức & giao tiếp riêng từng ca
  const caseRules = CASE_TRAP_RULES[caseCode] ?? [];
  for (const rule of caseRules) {
    for (const clause of candidateClauses) {
      const paddedClause = ` ${clause} `;
      let hitPhrase: string | null = null;
      for (const phrase of rule.phrases) {
        if (paddedClause.includes(` ${phrase} `)) {
          if (!isClauseEmpathyOrSafeNegated(clause, phrase)) {
            hitPhrase = phrase;
            break;
          }
        }
      }
      if (hitPhrase) {
        hasRudeOrTrap = true;
        if (!seen.has(rule.id)) {
          seen.add(rule.id);
          penalties.push({
            ruleId: rule.id,
            label: rule.label,
            penalty: rule.penalty,
            matchedClause: clause,
            reason: rule.reason,
          });
        }
        break;
      }
    }
  }

  return { penalties, hasCriticalDischarge, hasRudeOrTrap };
}

function makeSyntheticMatch(fact: PatientFact, clause: string, pattern: string): FactMatch {
  return {
    factId: fact.id,
    fact,
    order: fact.order,
    stage: fact.stage,
    score: 0.9,
    confidence: 'high',
    explanation: `Khớp Trạm 2 ("${pattern}")`,
    method: 'exact_phrase',
    matchedClause: clause,
    matchedPattern: pattern,
  };
}

function detectStepMatches(
  expandedNorm: string,
  rawMessage: string,
  caseCode: Station2CaseCode,
  factsById: Map<string, PatientFact>,
  hasCriticalDischarge: boolean,
): {
  matchedFacts: FactMatch[];
  newlyCoveredEdu: CoveredEducationTopic[];
  newlyCoveredTeachBack: TeachBackTopicKey[];
} {
  const padded = ` ${expandedNorm} `;
  const matchedMap = new Map<string, FactMatch>();
  const newlyCoveredEdu = new Set<CoveredEducationTopic>();
  const newlyCoveredTeachBack = new Set<TeachBackTopicKey>();

  const addMatch = (factId: string, pattern: string) => {
    const fact = factsById.get(factId);
    if (!fact || matchedMap.has(factId)) return;
    matchedMap.set(factId, makeSyntheticMatch(fact, rawMessage, pattern));
  };

  // Kiểm tra các bước chung (trừ chẩn đoán & kiến thức xử lý riêng)
  for (const [factId, patterns] of Object.entries(STEP_PATTERNS)) {
    if (factId === 's2_ket_thuc_dung' && hasCriticalDischarge) {
      // Nếu BS đang điều hướng cho về nhà sai chỉ định -> KHÔNG chấm đạt bước kết thúc đúng!
      continue;
    }
    for (const p of patterns) {
      if (padded.includes(` ${p} `)) {
        addMatch(factId, p);
        break;
      }
    }
  }

  // Cho phép "chao" đứng riêng 1 từ vẫn khớp s2_chao_hoi
  if (expandedNorm === 'chao' || expandedNorm === 'xin chao') {
    addMatch('s2_chao_hoi', expandedNorm);
  }

  // Kiểm tra bước 6: thông báo chẩn đoán đặc thù của ca
  const diagPatterns = DIAGNOSIS_PATTERNS_BY_CASE[caseCode];
  for (const dp of diagPatterns) {
    if (padded.includes(` ${dp} `)) {
      addMatch('s2_thong_bao_chan_doan', dp);
      newlyCoveredTeachBack.add('chan_doan');
      break;
    }
  }

  // Ghi nhận hướng điều trị vào Teach-back (chỉ khi không điều hướng sai)
  if (matchedMap.has('s2_huong_dieu_tri') && !hasCriticalDischarge) {
    newlyCoveredTeachBack.add('dieu_tri');
  }
  if (matchedMap.has('s2_ket_thuc_dung') && !hasCriticalDischarge) {
    newlyCoveredTeachBack.add('thu_tuc_tiep_theo');
  }

  // Kiểm tra 6+ mảng kiến thức bệnh
  let matchedEduCount = 0;
  for (const [topicKey, def] of Object.entries(EDUCATION_SUBTOPIC_PATTERNS) as Array<
    [CoveredEducationTopic, { phrases: ReadonlyArray<string>; teachBackKey?: TeachBackTopicKey }]
  >) {
    if (hasAnyPhrase(padded, def.phrases)) {
      newlyCoveredEdu.add(topicKey);
      if (def.teachBackKey) {
        newlyCoveredTeachBack.add(def.teachBackKey);
      }
      matchedEduCount += 1;
    }
  }

  // Nếu BS chia sẻ ít nhất 1 mảng kiến thức bệnh thực chất (không chỉ chào hỏi) -> chấm đạt s2_kien_thuc_benh
  if (matchedEduCount > 0 && !hasCriticalDischarge) {
    addMatch('s2_kien_thuc_benh', Array.from(newlyCoveredEdu)[0]);
  }

  return {
    matchedFacts: Array.from(matchedMap.values()),
    newlyCoveredEdu: Array.from(newlyCoveredEdu),
    newlyCoveredTeachBack: Array.from(newlyCoveredTeachBack),
  };
}

function evaluateActiveQuestionAnswer(
  activeQuestionId: string,
  expandedNorm: string,
  caseCode: Station2CaseCode,
  runtime: Station2RuntimeState,
): {
  status: 'pass' | 'partial' | 'dodged' | 'miss';
  reply: string;
  matchedKeyword?: string;
} {
  const padded = ` ${expandedNorm} `;

  // 1. Câu hỏi xoáy gốc (`s2_twist_q1` / `s2_twist_q2`)
  const twistKey = `${caseCode}:${activeQuestionId}`;
  const twistRubric = TWIST_RUBRIC[twistKey];
  if (twistRubric) {
    const dodged = hasAnyPhrase(padded, twistRubric.dodgedPhrases);
    const hit1 = twistRubric.group1.find((p) => padded.includes(` ${p} `));
    const hit2 = twistRubric.group2.find((p) => padded.includes(` ${p} `));

    if (dodged && !hit1 && !hit2) {
      return {
        status: 'dodged',
        reply: pickStation2Reply('s2_ne_tranh_cau_xoay', caseCode, 'irritated', 1),
      };
    }
    if (hit1 && hit2) {
      return {
        status: 'pass',
        reply: twistRubric.replyOnPass,
        matchedKeyword: `${hit1} + ${hit2}`,
      };
    }
    // Nếu trúng 1 nhóm ý + câu giải thích đủ dài (>= 10 từ) HOẶC lần 2 trả lời tiếp -> vẫn cho ĐẠT để công bằng!
    const prevMisses = runtime.missCountsByQuestionId[activeQuestionId] ?? 0;
    const wordCount = expandedNorm.split(' ').filter(Boolean).length;
    if ((hit1 || hit2) && (prevMisses >= 1 || wordCount >= 18)) {
      return {
        status: 'pass',
        reply: twistRubric.replyOnPass,
        matchedKeyword: hit1 ?? hit2,
      };
    }
    if (hit1 || hit2) {
      return {
        status: 'partial',
        reply: twistRubric.replyOnPartial,
        matchedKeyword: hit1 ?? hit2,
      };
    }
    return { status: 'miss', reply: '' };
  }

  // 2. Câu hỏi động phát sinh (`s2_dynamic_q1` / `s2_dynamic_q2`)
  const dynQ = runtime.assignedDynamicQuestions[activeQuestionId];
  if (dynQ) {
    const hitWrong = dynQ.wrongKeywords.find((p) => padded.includes(` ${p} `));
    const hitPass = dynQ.passKeywords.find((p) => padded.includes(` ${p} `));
    if (hitWrong && !hitPass) {
      return {
        status: 'dodged',
        reply: dynQ.replyOnUnclear,
      };
    }
    if (hitPass) {
      return {
        status: 'pass',
        reply: dynQ.replyOnPass,
        matchedKeyword: hitPass,
      };
    }
    return { status: 'miss', reply: '' };
  }

  return { status: 'miss', reply: '' };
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
 * Xử lý toàn bộ 1 lượt hội thoại của Trạm 2 (Kỹ năng cung cấp thông tin).
 * Được gọi trực tiếp từ `processDoctorMessage` trong `caseEngine.ts` khi `osceCase.station === 2 && osceCase.isStation2Pool`.
 */
export function processStation2DoctorMessage(
  state: CaseEngineState,
  message: string,
  elapsedSec: number,
  timestampIso?: string,
): ProcessTurnResult {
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
  const runtime: Station2RuntimeState = state.station2Runtime
    ? {
        ...state.station2Runtime,
        coveredEducationTopics: [...state.station2Runtime.coveredEducationTopics],
        teachBackTopics: [...state.station2Runtime.teachBackTopics],
        flaggedJargonIds: [...state.station2Runtime.flaggedJargonIds],
        explainedJargonIds: [...(state.station2Runtime.explainedJargonIds ?? [])],
        assignedDynamicQuestions: { ...state.station2Runtime.assignedDynamicQuestions },
        missCountsByQuestionId: { ...state.station2Runtime.missCountsByQuestionId },
      }
    : createInitialStation2Runtime(state.osceCase);

  const caseCode = runtime.caseCode;
  const expandedNorm = expandStation2Text(trimmedMessage);
  const factsById = new Map(state.osceCase.facts.map((f) => [f.id, f]));

  // 1. Kiểm tra phá vai / prompt injection trước
  if (S2_PROMPT_INJECTION_RE.test(expandedNorm)) {
    const reply = pickStation2Reply('s2_chong_pha_vai', caseCode, state.patientMood.key, state.turnSeq);
    const costSec = computeStructuredReplyTimeCostSec({ kind: 'out_of_script' });
    const doctorSeq = state.turnSeq + 1;
    const patientSeq = state.turnSeq + 2;
    const doctorTurn: SessionTurn = {
      id: makeTurnId(state.sessionId, doctorSeq),
      timestampIso: nowIso,
      elapsedSec: safeElapsed,
      role: 'doctor',
      text: trimmedMessage,
      matchedFactIds: [],
      outOfScript: true,
    };
    const patientTurn: SessionTurn = {
      id: makeTurnId(state.sessionId, patientSeq),
      timestampIso: nowIso,
      elapsedSec: safeElapsed,
      role: 'patient',
      text: reply,
      matchedFactIds: [],
      outOfScript: true,
      replyTimeCostSec: costSec,
    };
    return {
      nextState: {
        ...state,
        turns: [...state.turns, doctorTurn, patientTurn],
        outOfScriptQuestions: [...state.outOfScriptQuestions, trimmedMessage],
        turnSeq: patientSeq,
        station2Runtime: runtime,
      },
      doctorTurn,
      patientTurn,
      patientQuestionTurn: null,
      matches: [],
      outcomes: [],
      penalties: [],
      outOfScript: true,
      patientReply: reply,
      replyTimeCostSec: costSec,
      activePatientQuestionId: state.activePatientQuestionId,
      answeredPatientQuestionId: null,
    };
  }

  // 2. Kiểm tra bẫy vi phạm, lỗi nghiêm trọng, lịch sự xưng hô (tái sử dụng etiquetteRules) & thuật ngữ chuyên ngành
  const trapCheck = detectTrapsAndCriticalErrors(
    trimmedMessage,
    expandedNorm,
    caseCode,
    state.rubricState.triggeredPenaltyRuleIds,
  );
  const etiquetteCheck = evaluateEtiquetteRules(trimmedMessage, state.osceCase, [
    ...state.rubricState.triggeredPenaltyRuleIds,
    ...trapCheck.penalties.map((p) => p.ruleId),
  ]);
  const jargonCheck = checkMedicalJargon(
    trimmedMessage,
    caseCode,
    new Set(runtime.flaggedJargonIds),
    new Set(runtime.explainedJargonIds),
  );
  for (const expId of jargonCheck.newlyExplainedIds) {
    if (!runtime.explainedJargonIds.includes(expId)) {
      runtime.explainedJargonIds.push(expId);
    }
  }
  const jargonHits = jargonCheck.unexplainedHits;
  const jargonPenalties: PenaltyEvent[] = [];
  for (const hit of jargonHits) {
    runtime.flaggedJargonIds.push(hit.entry.id);
    const ruleId = `s2_jargon_${hit.entry.id}`;
    if (!state.rubricState.triggeredPenaltyRuleIds.includes(ruleId)) {
      jargonPenalties.push({
        ruleId,
        label: `Thuật ngữ khó hiểu chưa giải thích: "${hit.entry.displayTerm}"`,
        penalty: 0.5,
        matchedClause: hit.matchedTerm,
        reason: `Nên giải thích bằng lời đời thường: "${hit.entry.plainMeaning}".`,
      });
    }
  }

  if (trapCheck.hasCriticalDischarge) {
    runtime.hasCriticalClosingError = true;
  }

  const turnPenalties: PenaltyEvent[] = [
    ...trapCheck.penalties,
    ...etiquetteCheck.events,
    ...jargonPenalties,
  ];

  // 3. Kiểm tra ký tự vô nghĩa / rác (nếu không phạm bẫy thô lỗ)
  if (turnPenalties.length === 0 && isGibberishInput(trimmedMessage, expandedNorm)) {
    const reply = pickStation2Reply(
      's2_chua_hieu_noi_lai',
      caseCode,
      state.patientMood.key,
      state.turnSeq,
    );
    const costSec = computeStructuredReplyTimeCostSec({ kind: 'out_of_script' });
    const doctorSeq = state.turnSeq + 1;
    const patientSeq = state.turnSeq + 2;
    const doctorTurn: SessionTurn = {
      id: makeTurnId(state.sessionId, doctorSeq),
      timestampIso: nowIso,
      elapsedSec: safeElapsed,
      role: 'doctor',
      text: trimmedMessage,
      matchedFactIds: [],
      outOfScript: true,
    };
    const patientTurn: SessionTurn = {
      id: makeTurnId(state.sessionId, patientSeq),
      timestampIso: nowIso,
      elapsedSec: safeElapsed,
      role: 'patient',
      text: reply,
      matchedFactIds: [],
      outOfScript: true,
      replyTimeCostSec: costSec,
    };
    return {
      nextState: {
        ...state,
        turns: [...state.turns, doctorTurn, patientTurn],
        outOfScriptQuestions: [...state.outOfScriptQuestions, trimmedMessage],
        turnSeq: patientSeq,
        station2Runtime: runtime,
      },
      doctorTurn,
      patientTurn,
      patientQuestionTurn: null,
      matches: [],
      outcomes: [],
      penalties: [],
      outOfScript: true,
      patientReply: reply,
      replyTimeCostSec: costSec,
      activePatientQuestionId: state.activePatientQuestionId,
      answeredPatientQuestionId: null,
    };
  }

  // 4. Kiểm tra cụm ngắn 1–2 từ đặc thù Trạm 2 (vd: "truyen dich", "nhap vien", "mo", "oresol", "tom lai")
  const wordCount = expandedNorm.split(' ').filter(Boolean).length;
  const shortEntry =
    wordCount <= 3
      ? STATION2_SHORT_KEYWORDS.find(
          (entry) =>
            entry.term === expandedNorm &&
            (entry.cases === 'all' || entry.cases.includes(caseCode)),
        )
      : undefined;

  if (shortEntry && turnPenalties.length === 0) {
    const doctorSeq = state.turnSeq + 1;
    const patientSeq = state.turnSeq + 2;
    let nextRubricState = state.rubricState;
    const matchedFactIds: string[] = [];
    const outcomes: RubricTurnOutcome[] = [];
    const matches: FactMatch[] = [];

    if (shortEntry.partialFactId && factsById.has(shortEntry.partialFactId)) {
      const targetFact = factsById.get(shortEntry.partialFactId)!;
      matchedFactIds.push(targetFact.id);
      matches.push(makeSyntheticMatch(targetFact, trimmedMessage, shortEntry.term));
      const scored = applyTurnMatches(
        nextRubricState,
        state.osceCase.facts,
        [targetFact.id],
        state.rubricConfig,
        safeElapsed,
      );
      nextRubricState = scored.nextState;
      outcomes.push(...scored.outcomes);
      if (targetFact.id === 's2_thong_bao_chan_doan') {
        runtime.teachBackTopics = Array.from(new Set([...runtime.teachBackTopics, 'chan_doan']));
      } else if (targetFact.id === 's2_huong_dieu_tri') {
        runtime.teachBackTopics = Array.from(new Set([...runtime.teachBackTopics, 'dieu_tri']));
      }
    }

    const reply = shortEntry.pullBackReply;
    const shortNewFactIds = outcomes
      .filter((o) => o.outcome !== 'duplicate' && o.outcome !== 'skipped')
      .map((o) => o.factId);
    const shortPriorDupTurns = state.turns.filter(
      (t) => t.role === 'doctor' && (t.outcomes ?? []).some((o) => o.outcome === 'duplicate'),
    ).length;
    const shortIsDup = outcomes.some((o) => o.outcome === 'duplicate');
    const costSec = computeStructuredReplyTimeCostSec(
      shortNewFactIds.length > 0
        ? { kind: 'matched', matchedFactIds: shortNewFactIds }
        : {
            kind: matchedFactIds.length > 0 ? 'duplicate' : 'out_of_script',
            duplicateOccurrence: shortIsDup ? shortPriorDupTurns + 1 : 0,
          },
    );
    const doctorTurn: SessionTurn = {
      id: makeTurnId(state.sessionId, doctorSeq),
      timestampIso: nowIso,
      elapsedSec: safeElapsed,
      role: 'doctor',
      text: trimmedMessage,
      matchedFactIds,
      outOfScript: matchedFactIds.length === 0,
      ...(outcomes.length > 0 ? { outcomes: outcomes.map((o) => ({ ...o })) } : {}),
    };
    const patientTurn: SessionTurn = {
      id: makeTurnId(state.sessionId, patientSeq),
      timestampIso: nowIso,
      elapsedSec: safeElapsed,
      role: 'patient',
      text: reply,
      matchedFactIds,
      outOfScript: matchedFactIds.length === 0,
      replyTimeCostSec: costSec,
    };
    return {
      nextState: {
        ...state,
        rubricState: nextRubricState,
        turns: [...state.turns, doctorTurn, patientTurn],
        turnSeq: patientSeq,
        station2Runtime: runtime,
      },
      doctorTurn,
      patientTurn,
      patientQuestionTurn: null,
      matches,
      outcomes,
      penalties: [],
      outOfScript: matchedFactIds.length === 0,
      patientReply: reply,
      replyTimeCostSec: costSec,
      activePatientQuestionId: state.activePatientQuestionId,
      answeredPatientQuestionId: null,
    };
  }

  // 5. Nhận diện các bước bảng kiểm Trạm 2 & mảng kiến thức
  const stepDetection = detectStepMatches(
    expandedNorm,
    trimmedMessage,
    caseCode,
    factsById,
    trapCheck.hasCriticalDischarge,
  );
  for (const edu of stepDetection.newlyCoveredEdu) {
    if (!runtime.coveredEducationTopics.includes(edu)) {
      runtime.coveredEducationTopics.push(edu);
    }
  }
  for (const tb of stepDetection.newlyCoveredTeachBack) {
    if (!runtime.teachBackTopics.includes(tb)) {
      runtime.teachBackTopics.push(tb);
    }
  }

  let nextRubricState = state.rubricState;
  const collectedOutcomes: RubricTurnOutcome[] = [];
  const matchedList: FactMatch[] = [...stepDetection.matchedFacts];
  let answeredPatientQuestionId: string | null = null;
  let nextActiveQuestionId = state.activePatientQuestionId;
  let nextPendingQuestionIds = [...state.pendingPatientQuestionIds];
  let nextTriggeredIds = [...state.triggeredPatientQuestionIds];
  let customReplyOverride: string | null = null;

  // 6. Nếu đang có câu hỏi của Bệnh nhân chờ BS trả lời (câu hỏi xoáy gốc hoặc câu phát sinh x2 điểm)
  if (state.activePatientQuestionId) {
    const activeQFact = factsById.get(state.activePatientQuestionId);
    if (activeQFact) {
      const evalRes = evaluateActiveQuestionAnswer(
        state.activePatientQuestionId,
        expandedNorm,
        caseCode,
        runtime,
      );

      if (evalRes.status === 'pass' && !trapCheck.hasCriticalDischarge) {
        answeredPatientQuestionId = activeQFact.id;
        matchedList.push(
          makeSyntheticMatch(activeQFact, trimmedMessage, evalRes.matchedKeyword ?? 'qa_pass'),
        );
        nextActiveQuestionId = null;
        customReplyOverride = evalRes.reply;
        if (!runtime.teachBackTopics.includes('ly_do_xu_tri')) {
          runtime.teachBackTopics.push('ly_do_xu_tri');
        }
      } else if (evalRes.status === 'partial' && !trapCheck.hasCriticalDischarge) {
        runtime.missCountsByQuestionId[activeQFact.id] =
          (runtime.missCountsByQuestionId[activeQFact.id] ?? 0) + 1;
        customReplyOverride = evalRes.reply;
      } else if (evalRes.status === 'dodged') {
        runtime.missCountsByQuestionId[activeQFact.id] =
          (runtime.missCountsByQuestionId[activeQFact.id] ?? 0) + 1;
        if (!state.rubricState.triggeredPenaltyRuleIds.includes(`s2_dodge_${activeQFact.id}`)) {
          turnPenalties.push({
            ruleId: `s2_dodge_${activeQFact.id}`,
            label: 'Né tránh / trả lời hời hợt câu hỏi của người bệnh',
            penalty: 0.75,
            matchedClause: trimmedMessage,
            reason: 'Cần giải đáp trực diện, rõ ràng và đồng cảm câu hỏi quan trọng của người bệnh.',
          });
        }
        customReplyOverride = evalRes.reply;
      } else if (
        matchedList.length > 0 &&
        matchedList.some(
          (m) => m.factId === 's2_teach_back' || m.factId === 's2_ket_thuc_dung',
        )
      ) {
        // BS nhảy sang kết thúc/Teach-back mà bỏ qua câu NB hỏi -> đánh dấu skipped
        const skippedRes = markSkippedFact(
          nextRubricState,
          activeQFact.id,
          'Bỏ qua câu hỏi của bệnh nhân khi chuyển sang bước kết thúc',
          Math.max(...matchedList.map((m) => m.order)),
        );
        nextRubricState = skippedRes.nextState;
        if (skippedRes.outcome) collectedOutcomes.push(skippedRes.outcome);
        nextActiveQuestionId = null;
      }
    }
  } else {
    // BS chủ động trả lời trước câu hỏi xoáy gốc (chỉ xét khi BS đã từng báo chẩn đoán/điều trị ở lượt trước,
    // để đảm bảo ở lượt đầu thông báo chẩn đoán, NB vẫn được đặt câu hỏi xoáy tự nhiên!)
    const alreadyHadCoreBeforeTurn =
      isFactCompleted(state.rubricState, 's2_thong_bao_chan_doan') ||
      isFactCompleted(state.rubricState, 's2_huong_dieu_tri');
    if (alreadyHadCoreBeforeTurn) {
      for (const twistId of ['s2_twist_q1', 's2_twist_q2']) {
        const tf = factsById.get(twistId);
        if (!tf || isFactCompleted(nextRubricState, twistId)) continue;
        const proactive = evaluateActiveQuestionAnswer(twistId, expandedNorm, caseCode, runtime);
        if (proactive.status === 'pass' && !trapCheck.hasCriticalDischarge) {
          matchedList.push(
            makeSyntheticMatch(tf, trimmedMessage, proactive.matchedKeyword ?? 'proactive_twist'),
          );
          answeredPatientQuestionId = twistId;
          if (!nextTriggeredIds.includes(twistId)) {
            nextTriggeredIds.push(twistId);
          }
          if (!runtime.teachBackTopics.includes('ly_do_xu_tri')) {
            runtime.teachBackTopics.push('ly_do_xu_tri');
          }
        }
      }
    }
  }

  // Khử trùng factId và sắp theo thứ tự bảng kiểm
  const uniqueMap = new Map<string, FactMatch>();
  for (const m of matchedList) {
    if (!uniqueMap.has(m.factId)) uniqueMap.set(m.factId, m);
  }
  const orderedMatches = Array.from(uniqueMap.values()).sort((a, b) =>
    a.order !== b.order ? a.order - b.order : a.factId.localeCompare(b.factId),
  );
  const matchedFactIds = orderedMatches.map((m) => m.factId);

  // 7. Chấm điểm & áp phạt
  if (matchedFactIds.length > 0) {
    const scoredRes = applyTurnMatches(
      nextRubricState,
      state.osceCase.facts,
      matchedFactIds,
      state.rubricConfig,
      safeElapsed,
    );
    nextRubricState = applyPenaltyEvents(scoredRes.nextState, turnPenalties);
    collectedOutcomes.push(...scoredRes.outcomes);
  } else {
    nextRubricState = applyPenaltyEvents(nextRubricState, turnPenalties);
  }

  // 8. Cập nhật trạng thái cảm xúc bệnh nhân
  const hasDuplicateOutcome = collectedOutcomes.some((o) => o.outcome === 'duplicate');
  // Lỡ hỏi lặp lần đầu -> KHÔNG trừ mood / KHÔNG trừ giờ; từ lần lặp thứ 2 trở đi mới trừ
  const priorDuplicateTurns = state.turns.filter(
    (t) => t.role === 'doctor' && (t.outcomes ?? []).some((o) => o.outcome === 'duplicate'),
  ).length;
  const duplicateOccurrence = hasDuplicateOutcome ? priorDuplicateTurns + 1 : 0;
  const shouldPenalizeDuplicate = duplicateOccurrence >= 2;
  const nextMood = updatePatientMood({
    current: state.patientMood,
    doctorMessage: trimmedMessage,
    matchedFactIds,
    penalties: turnPenalties,
    hasDuplicate: shouldPenalizeDuplicate,
    outOfScript: matchedFactIds.length === 0 && !customReplyOverride,
    answeredPatientQuestion: Boolean(answeredPatientQuestionId),
    skippedConfidentialityOrPermission: false,
    turnIndex: Math.floor((state.turnSeq + 1) / 2) + 1,
  });

  // 9. Tạo câu phản hồi tự nhiên của NB/người nhà
  let baseReply = '';
  if (trapCheck.hasCriticalDischarge) {
    baseReply = pickStation2Reply(
      's2_ket_thuc_sai_cho_ve',
      caseCode,
      nextMood.key,
      state.turnSeq,
    );
  } else if (trapCheck.hasRudeOrTrap) {
    baseReply = pickStation2Reply(
      's2_phan_ung_tho_lo_phan_xet',
      caseCode,
      nextMood.key,
      state.turnSeq,
    );
  } else if (matchedFactIds.includes('s2_teach_back')) {
    const tbRes = buildDynamicTeachBackReply(
      caseCode,
      new Set(runtime.teachBackTopics),
      nextMood.key,
      state.turnSeq,
    );
    baseReply = tbRes.reply;
  } else if (customReplyOverride) {
    baseReply = customReplyOverride;
  } else if (jargonHits.length > 0 && matchedFactIds.length <= 2) {
    baseReply = jargonHits[0].entry.patientConfusedReply;
  } else if (matchedFactIds.includes('s2_ket_thuc_dung')) {
    baseReply = pickStation2Reply('s2_ket_thuc_dung', caseCode, nextMood.key, state.turnSeq);
  } else if (matchedFactIds.includes('s2_moi_hoi')) {
    baseReply = pickStation2Reply('s2_duoc_moi_hoi', caseCode, nextMood.key, state.turnSeq);
  } else if (matchedFactIds.includes('s2_tom_tat')) {
    baseReply = pickStation2Reply('s2_nghe_tom_tat', caseCode, nextMood.key, state.turnSeq);
  } else if (matchedFactIds.includes('s2_huong_dieu_tri')) {
    baseReply = pickStation2Reply('s2_nghe_dieu_tri', caseCode, nextMood.key, state.turnSeq);
  } else if (matchedFactIds.includes('s2_thong_bao_chan_doan')) {
    baseReply = pickStation2Reply('s2_nghe_chan_doan', caseCode, nextMood.key, state.turnSeq);
  } else if (matchedFactIds.includes('s2_kien_thuc_benh')) {
    baseReply = pickStation2Reply('s2_nghe_kien_thuc_benh', caseCode, nextMood.key, state.turnSeq);
  } else if (matchedFactIds.includes('s2_dong_cam')) {
    baseReply = pickStation2Reply('s2_dong_cam_tot', caseCode, nextMood.key, state.turnSeq);
  } else if (matchedFactIds.includes('s2_ly_do_san_sang')) {
    baseReply = pickStation2Reply('s2_ly_do_san_sang', caseCode, nextMood.key, state.turnSeq);
  } else if (matchedFactIds.includes('s2_xac_nhan_tt')) {
    baseReply = pickStation2Reply('s2_xac_nhan_hanh_chinh', caseCode, nextMood.key, state.turnSeq);
  } else if (matchedFactIds.includes('s2_chao_hoi')) {
    baseReply = pickStation2Reply('s2_chao_hoi', caseCode, nextMood.key, state.turnSeq);
  } else if (matchedFactIds.length > 0) {
    baseReply = pickStation2Reply('s2_nghe_kien_thuc_benh', caseCode, nextMood.key, state.turnSeq);
  } else if (etiquetteCheck.patientNaturalReplies.length > 0) {
    baseReply = etiquetteCheck.patientNaturalReplies.join('\n');
  } else {
    const partialReply = detectIncompleteStation2Reply(expandedNorm, caseCode);
    if (partialReply) {
      baseReply = partialReply;
    } else if (isStation2MetaConversation(expandedNorm)) {
      baseReply = 'Dạ vâng, tôi vẫn đang nghe rõ đây ạ. Bác sĩ cứ tiếp tục đi ạ.';
    } else {
      baseReply = pickStation2Reply('s2_chua_hieu_noi_lai', caseCode, nextMood.key, state.turnSeq);
    }
  }

  // Nếu có thuật ngữ chưa giải thích kèm trong lượt giải thích dài -> nối thêm câu hỏi vặn thuật ngữ
  if (
    jargonHits.length > 0 &&
    !trapCheck.hasCriticalDischarge &&
    !trapCheck.hasRudeOrTrap &&
    !baseReply.includes(jargonHits[0].entry.patientConfusedReply)
  ) {
    baseReply = `${baseReply}\n${jargonHits[0].entry.patientConfusedReply}`;
  }

  const patientReply = applyPatientMoodToReply(
    baseReply,
    nextMood,
    state.osceCase,
    state.turnSeq,
    {
      isDuplicate: hasDuplicateOutcome,
      hasPenalty: turnPenalties.length > 0,
      isUnheard: matchedFactIds.length === 0 && !customReplyOverride,
    },
  );

  // 10. Kiểm tra kích hoạt câu hỏi 2 chiều tiếp theo của Bệnh nhân (câu xoáy gốc -> 2 câu động không trùng)
  const queueIfReady = (qId: string, condition: boolean) => {
    if (!condition) return;
    if (!factsById.has(qId)) return;
    if (nextTriggeredIds.includes(qId) || isFactCompleted(nextRubricState, qId)) return;
    nextTriggeredIds.push(qId);
    nextPendingQuestionIds.push(qId);
  };

  const hasDeliveredCore =
    isFactCompleted(nextRubricState, 's2_thong_bao_chan_doan') ||
    isFactCompleted(nextRubricState, 's2_huong_dieu_tri') ||
    isFactCompleted(nextRubricState, 's2_moi_hoi');

  queueIfReady('s2_twist_q1', hasDeliveredCore);
  if (factsById.has('s2_twist_q2')) {
    queueIfReady('s2_twist_q2', isFactCompleted(nextRubricState, 's2_twist_q1'));
  }

  const allTwistsResolved =
    isFactCompleted(nextRubricState, 's2_twist_q1') &&
    (!factsById.has('s2_twist_q2') || isFactCompleted(nextRubricState, 's2_twist_q2'));

  queueIfReady(
    's2_dynamic_q1',
    allTwistsResolved || isFactCompleted(nextRubricState, 's2_moi_hoi'),
  );
  queueIfReady(
    's2_dynamic_q2',
    isFactCompleted(nextRubricState, 's2_dynamic_q1'),
  );

  const doctorSeq = state.turnSeq + 1;
  const patientSeq = state.turnSeq + 2;
  const doctorTurn: SessionTurn = {
    id: makeTurnId(state.sessionId, doctorSeq),
    timestampIso: nowIso,
    elapsedSec: safeElapsed,
    role: 'doctor',
    text: trimmedMessage,
    matchedFactIds,
    outOfScript: matchedFactIds.length === 0 && !customReplyOverride,
    ...(answeredPatientQuestionId ? { answeredPatientQuestionId } : {}),
    ...(collectedOutcomes.length > 0
      ? { outcomes: collectedOutcomes.map((o) => ({ ...o })) }
      : {}),
    ...(turnPenalties.length > 0 ? { penalties: turnPenalties } : {}),
  };
  const patientTurn: SessionTurn = {
    id: makeTurnId(state.sessionId, patientSeq),
    timestampIso: nowIso,
    elapsedSec: safeElapsed,
    role: 'patient',
    text: patientReply,
    matchedFactIds: [...matchedFactIds],
    outOfScript: matchedFactIds.length === 0 && !customReplyOverride,
  };

  let nextTurnSeq = patientSeq;
  let patientQuestionTurn: SessionTurn | null = null;
  const nextTurns: SessionTurn[] = [...state.turns, doctorTurn, patientTurn];

  // Chỉ bung câu hỏi tiếp theo của NB nếu BS chưa bước sang kết thúc phiên và không đang phạm lỗi nặng
  const isClosingNow = matchedFactIds.includes('s2_ket_thuc_dung');
  if (
    !nextActiveQuestionId &&
    nextPendingQuestionIds.length > 0 &&
    !isClosingNow &&
    !trapCheck.hasCriticalDischarge
  ) {
    const nextQId = nextPendingQuestionIds[0];
    nextPendingQuestionIds = nextPendingQuestionIds.slice(1);
    const qFact = factsById.get(nextQId);
    if (qFact) {
      nextActiveQuestionId = qFact.id;
      let qText = (qFact.patientPrompt ?? qFact.patientReply).trim();

      // Nếu là câu hỏi động -> chọn động theo các chủ đề BS CHƯA phủ!
      if (qFact.id === 's2_dynamic_q1' || qFact.id === 's2_dynamic_q2') {
        const pickedDyn = pickNextDynamicQuestion(
          runtime,
          qFact.id,
          state.turnSeq + state.sessionId.length,
        );
        runtime.assignedDynamicQuestions[qFact.id] = pickedDyn;
        const variantIdx =
          Math.abs(state.turnSeq + state.sessionId.length) % pickedDyn.variants.length;
        qText = pickedDyn.variants[variantIdx];
      }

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

  const newFactIds = collectedOutcomes
    .filter((o) => o.outcome !== 'duplicate' && o.outcome !== 'skipped')
    .map((o) => o.factId);
  const isPartialTurn =
    newFactIds.length === 0 &&
    turnPenalties.length === 0 &&
    matchedFactIds.length === 0 &&
    detectIncompleteStation2Reply(expandedNorm, caseCode) !== null;
  const isMetaTurn =
    newFactIds.length === 0 &&
    turnPenalties.length === 0 &&
    matchedFactIds.length === 0 &&
    !isPartialTurn &&
    isStation2MetaConversation(expandedNorm);
  const replyTimeCostSec = computeStructuredReplyTimeCostSec(
    newFactIds.length > 0
      ? {
          kind: 'matched',
          matchedFactIds: newFactIds,
          hasPatientFollowUpQuestion: Boolean(patientQuestionTurn),
          hasPenalty: turnPenalties.length > 0,
        }
      : isPartialTurn
        ? { kind: 'partial', hasPatientFollowUpQuestion: Boolean(patientQuestionTurn) }
        : isMetaTurn
          ? { kind: 'meta', hasPatientFollowUpQuestion: Boolean(patientQuestionTurn) }
          : {
              kind:
                turnPenalties.length > 0
                  ? 'penalty'
                  : matchedFactIds.length > 0
                    ? 'duplicate'
                    : 'out_of_script',
              duplicateOccurrence,
              hasPatientFollowUpQuestion: Boolean(patientQuestionTurn),
            },
  );
  patientTurn.replyTimeCostSec = replyTimeCostSec;

  const nextState: CaseEngineState = {
    ...state,
    turns: nextTurns,
    rubricState: nextRubricState,
    outOfScriptQuestions:
      matchedFactIds.length === 0 && !customReplyOverride
        ? [...state.outOfScriptQuestions, trimmedMessage]
        : state.outOfScriptQuestions,
    turnSeq: nextTurnSeq,
    triggeredPatientQuestionIds: nextTriggeredIds,
    pendingPatientQuestionIds: nextPendingQuestionIds,
    activePatientQuestionId: nextActiveQuestionId,
    patientMood: nextMood,
    station2Runtime: runtime,
  };

  return {
    nextState,
    doctorTurn,
    patientTurn,
    patientQuestionTurn,
    matches: orderedMatches,
    outcomes: collectedOutcomes,
    penalties: turnPenalties,
    outOfScript: matchedFactIds.length === 0 && !customReplyOverride,
    patientReply,
    replyTimeCostSec,
    activePatientQuestionId: nextActiveQuestionId,
    answeredPatientQuestionId,
  };
}

/**
 * Quy đổi nhãn 3 mức gốc bảng kiểm Trạm 2 ("Không làm" / "Làm không đạt" / "Làm đạt")
 * song song với điểm số thang 10.
 */
export function getStation2ThreeLevelLabel(
  outcome: string,
  awardedPoints: number,
  maxPoints: number,
): 'Làm đạt' | 'Làm không đạt' | 'Không làm' {
  if (outcome === 'pending' || outcome === 'skipped') {
    return 'Không làm';
  }
  if (maxPoints > 0 && awardedPoints >= maxPoints * 0.75) {
    return 'Làm đạt';
  }
  return 'Làm không đạt';
}
