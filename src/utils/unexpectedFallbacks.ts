import type { OsceCase, SymptomKey } from '../types/osce';
import { normalizeAnswer } from './matching';
import { pickBankReply } from './patientReplyBank';

export interface PatientPersonaVoice {
  selfPronoun: string;
  doctorPronoun: string;
  gender: 'male' | 'female';
  age: number;
}

const SYMPTOM_VI: Record<SymptomKey, string> = {
  dau_dau: 'đau đầu',
  dau_nguc: 'đau ngực',
  dau_bung: 'đau bụng',
  ho: 'ho',
  sot: 'sốt',
  non: 'nôn',
  kho_tho: 'khó thở',
  tieu_chay: 'tiêu chảy',
};

const CASE_VOICE_MAP: Record<string, PatientPersonaVoice> = {
  s1_dau_dau_a: { selfPronoun: 'mình', doctorPronoun: 'bạn', gender: 'female', age: 23 },
  s1_dau_dau_b: { selfPronoun: 'chú', doctorPronoun: 'cháu', gender: 'male', age: 58 },
  s1_dau_nguc_a: { selfPronoun: 'cô', doctorPronoun: 'cháu', gender: 'female', age: 64 },
  s1_dau_nguc_b: { selfPronoun: 'mình', doctorPronoun: 'bạn', gender: 'male', age: 31 },
  s1_dau_bung_a: { selfPronoun: 'em', doctorPronoun: 'anh chị', gender: 'female', age: 19 },
  s1_dau_bung_b: { selfPronoun: 'chú', doctorPronoun: 'cháu', gender: 'male', age: 52 },
  s1_ho_a: { selfPronoun: 'bà', doctorPronoun: 'cháu', gender: 'female', age: 69 },
  s1_ho_b: { selfPronoun: 'mình', doctorPronoun: 'bạn', gender: 'male', age: 29 },
  s1_sot_a: { selfPronoun: 'tôi', doctorPronoun: 'bạn', gender: 'female', age: 36 },
  s1_sot_b: { selfPronoun: 'chú', doctorPronoun: 'cháu', gender: 'male', age: 44 },
  s1_non_a: { selfPronoun: 'mình', doctorPronoun: 'bạn', gender: 'female', age: 25 },
  s1_non_b: { selfPronoun: 'bác', doctorPronoun: 'cháu', gender: 'male', age: 61 },
  s1_kho_tho_a: { selfPronoun: 'bà', doctorPronoun: 'cháu', gender: 'female', age: 71 },
  s1_kho_tho_b: { selfPronoun: 'em', doctorPronoun: 'anh chị', gender: 'male', age: 21 },
  s1_tieu_chay_a: { selfPronoun: 'mình', doctorPronoun: 'bạn', gender: 'female', age: 28 },
  s1_tieu_chay_b: { selfPronoun: 'chú', doctorPronoun: 'cháu', gender: 'male', age: 47 },
};

function cap(word: string): string {
  return word.charAt(0).toUpperCase() + word.slice(1);
}

export function getPersonaVoice(osceCase: OsceCase): PatientPersonaVoice {
  const known = CASE_VOICE_MAP[osceCase.caseId];
  if (known) return known;
  const dn = osceCase.patientProfile.displayName;
  const ageMatch = dn.match(/(\d+)\s*tuổi/);
  const age = ageMatch ? Number(ageMatch[1]) : 35;
  const isFemale = /Thị|Cô|Bà|Chị|Hà|Linh|Bích|Sen|Thanh|Yến|Nhung|Ngọc Anh/i.test(dn);
  if (age >= 65) return { selfPronoun: isFemale ? 'bà' : 'ông', doctorPronoun: 'cháu', gender: isFemale ? 'female' : 'male', age };
  if (age >= 55) return { selfPronoun: isFemale ? 'cô' : 'bác', doctorPronoun: 'cháu', gender: isFemale ? 'female' : 'male', age };
  if (age >= 42) return { selfPronoun: isFemale ? 'cô' : 'chú', doctorPronoun: 'cháu', gender: isFemale ? 'female' : 'male', age };
  if (age <= 22) return { selfPronoun: 'em', doctorPronoun: 'anh chị', gender: isFemale ? 'female' : 'male', age };
  return { selfPronoun: 'mình', doctorPronoun: 'bạn', gender: isFemale ? 'female' : 'male', age };
}

export interface UnexpectedFallbackResult {
  category: string;
  reply: string;
}

/**
 * Tách riêng câu hỏi giới tính khi bác sĩ hỏi gộp nhiều ý (vd: "anh chị bao nhiêu tuổi giới tính gì làm nghề").
 * Trả câu giới tính tự nhiên nhưng KHÔNG cộng điểm sai vào bảng kiểm.
 */
export function matchEmbeddedGenderQuestion(
  message: string,
  osceCase: OsceCase,
): string | null {
  if (!osceCase.isPool16) return null;
  const norm = normalizeAnswer(message);
  if (!norm) return null;
  if (
    !/\b(?:nam\s+nu|gioi\s+tinh|nam\s+hay\s+nu|nu\s+hay\s+nam|la\s+nam\s+hay\s+nu|la\s+nam\s+a|la\s+nu\s+a)\b/.test(
      norm,
    )
  ) {
    return null;
  }
  const v = getPersonaVoice(osceCase);
  return `Dạ ${v.selfPronoun} là ${v.gender === 'male' ? 'nam' : 'nữ'} ạ.`;
}

/**
 * Tình huống dự phòng riêng theo đúng bối cảnh thật của cả 16 ca (`isPool16`).
 * Ràng buộc: KHÔNG lộ tên/số tuổi/nghề cũ (4 ca nghỉ hưu), KHÔNG bịa bệnh/thuốc/số đo.
 */
const CASE_SPECIFIC_FALLBACKS: Record<
  string,
  ReadonlyArray<{ re: RegExp; category: string; reply: string }>
> = {
  s1_dau_bung_a: [
    { re: /\b(?:mi\s+cay.*cap\s+do|cap\s+do\s+may|ten\s+quan|quan\s+mi\s+cay|quan\s+nao)\b/, category: 'case_detail_food_place', reply: 'Em cũng không nhớ tên quán vỉa hè gần trường, chỉ nhớ lần đầu ăn thử mì cay thôi ạ.' },
    { re: /\b(?:goi\s+thuoc.*mau|mau\s+goi|ten\s+goi\s+thuoc|hieu\s+gi)\b/, category: 'case_detail_med_unknown', reply: 'Em mua vội ngoài hiệu thuốc gần ký túc nên không nhớ tên hay màu gói thuốc đâu ạ.' },
    { re: /\b(?:ky\s+tuc\s+xa|may\s+nguoi\s+mot\s+phong|phong\s+co\s+nong|ktx)\b/, category: 'case_detail_living', reply: 'Em ở ký túc xá phía Tây thành phố thôi ạ, còn chuyện phòng ốc thì sinh hoạt bình thường.' },
    { re: /\b(?:hoc\s+ke\s+toan|ke\s+toan\s+co\s+kho|thi\s+mon\s+gi|sap\s+thi\s+chua)\b/, category: 'case_detail_study', reply: 'Dạ đợt này em đang ôn thi nên hơi căng, anh/chị hỏi tiếp phần khám bệnh giúp em nhé.' },
  ],
  s1_dau_bung_b: [
    { re: /\b(?:long\s+lon|long\s+bo|noi\s+tang.*xao|xao\s+hay\s+luoc|nguon\s+hang|mua\s+o\s+dau)\b/, category: 'case_detail_food', reply: 'Chú chỉ nhớ là món nội tạng mới nấu thử lần đầu chiều qua thôi, không để ý kỹ loại nào hay nguồn hàng đâu cháu.' },
    { re: /\b(?:tra\s+gung.*duong|mat\s+ong|may\s+coc|may\s+ly)\b/, category: 'case_detail_drink', reply: 'Chú chỉ pha ít trà gừng ấm bình thường uống cho dễ chịu thôi chứ không đếm số cốc đâu cháu.' },
    { re: /\b(?:bep.*nong|nong\s+lam\s+khong|khoi\s+bep)\b/, category: 'case_detail_env', reply: 'Trong bếp quán ăn nóng ẩm với nhiều khói lắm cháu ạ.' },
    { re: /\b(?:mon\s+gi\s+ngon|ban\s+mon\s+gi|quan\s+chu\s+ban)\b/, category: 'case_detail_work', reply: 'Quán ăn gia đình bình dân thôi cháu, để chú khám xong đã rồi nói chuyện bếp núc sau nhé.' },
  ],
  s1_dau_dau_a: [
    { re: /\b(?:do\s+an.*chu\s+de|de\s+tai\s+gi|may\s+tinh\s+hang\s+gi|bao\s+nhieu\s+inch|man\s+hinh\s+gi)\b/, category: 'case_detail_study', reply: 'Mình đang làm đồ án trên máy tính thôi, còn chi tiết máy móc chắc không liên quan lắm đâu bạn.' },
    { re: /\b(?:bua\s+sang.*an\s+gi|an\s+pho\s+hay|banh\s+mi|mon\s+sang)\b/, category: 'case_detail_food', reply: 'Mình chỉ ăn bữa sáng bình thường thôi, không để ý kỹ món gì bạn ạ.' },
    { re: /\b(?:co\s+bi\s+can|do\s+can|deo\s+kinh)\b/, category: 'case_detail_eyes', reply: 'Mình chỉ thấy đợt này hơi mỏi mắt thôi, còn độ cận thì không có thông tin ở đây bạn ạ.' },
    { re: /\b(?:phong\s+tro.*bi|phong\s+tro.*thoang|dieu\s+hoa)\b/, category: 'case_detail_env', reply: 'Phòng trọ mình hơi kín gió, mình lại hay ngồi điều hòa lạnh nhiều giờ liền để làm đồ án.' },
  ],
  s1_dau_dau_b: [
    { re: /\b(?:kho\s+vat\s+tu.*rong|sat\s+thep|lam\s+may\s+tieng|ban\s+gi)\b/, category: 'case_detail_work', reply: 'Chú chỉ quản lý kho vật tư xây dựng thôi, mình tập trung hỏi chuyện bệnh trước nhé cháu.' },
    { re: /\b(?:quoc\s+lo.*on|co\s+on\s+khong)\b/, category: 'case_detail_living', reply: 'Nhà chú ở thị trấn ven đô gần tuyến quốc lộ, sinh hoạt cũng quen rồi cháu ạ.' },
    { re: /\b(?:deo\s+khau\s+trang|sao\s+khong\s+deo)\b/, category: 'case_detail_mask', reply: 'Cháu đừng trách chú thế, giờ chú vào khám nhờ cháu kiểm tra giúp chú nhé.' },
    { re: /\b(?:kho.*bui|bui\s+xi\s+mang)\b/, category: 'case_detail_env', reply: 'Kho vật tư xây dựng nhiều bụi xi măng lắm cháu, đợt này lại gặp gió lạnh đổi mùa nữa.' },
  ],
  s1_dau_nguc_a: [
    { re: /\b(?:thang\s+may|cau\s+thang\s+bo|tang\s+3)\b/, category: 'case_detail_living', reply: 'Khu tập thể cũ nên phải leo cầu thang bộ lên tầng 3 đó cháu.' },
    { re: /\b(?:cong\s+vien\s+nao|di\s+bo\s+o\s+dau)\b/, category: 'case_detail_activity', reply: 'Cô chỉ đi bộ nhẹ nhàng quanh khu nhà thôi, đợt này mệt nên tạm dừng rồi cháu ạ.' },
    { re: /\b(?:o\s+voi\s+ai|con\s+co\s+lam\s+nghe)\b/, category: 'case_detail_family', reply: 'Đợt này cô phải nhờ con đi chợ hộ, còn chuyện riêng của cháu nó thì không liên quan đâu cháu.' },
  ],
  s1_dau_nguc_b: [
    { re: /\b(?:kien\s+hang.*nang|may\s+can|may\s+ky|ben\s+trong\s+co\s+gi)\b/, category: 'case_detail_work', reply: 'Mình không nhớ chính xác nặng bao nhiêu cân, chỉ biết là kiện hàng khá nặng lúc bốc xuống xe thôi.' },
    { re: /\b(?:chay\s+cho\s+hang\s+nao|shipper\s+hang|thu\s+nhap|luong\s+shipper)\b/, category: 'case_detail_work_privacy', reply: 'Mình làm giao hàng nhanh thôi, chuyện hãng hay thu nhập để sau đi bạn nhé.' },
    { re: /\b(?:mieng\s+dan.*hieu|hieu\s+mieng\s+dan)\b/, category: 'case_detail_med_unknown', reply: 'Chỉ là miếng dán giảm đau thông thường mua ngoài hiệu thuốc thôi, mình không nhớ tên hãng đâu.' },
  ],
  s1_ho_a: [
    { re: /\b(?:nuoc\s+muoi.*tu\s+pha|mua\s+chai|mua\s+ngoai\s+tiem)\b/, category: 'case_detail_remedy', reply: 'Bà chỉ súc nước muối ấm với uống nước gừng ở nhà thôi chứ không để ý kỹ loại nào đâu cháu.' },
    { re: /\b(?:di\s+kham\s+bang\s+xe|con\s+chau\s+dua)\b/, category: 'case_detail_companion', reply: 'Con cháu trong nhà thấy bà mệt nên đưa bà tới viện khám cháu ạ.' },
  ],
  s1_ho_b: [
    { re: /\b(?:code\s+ngon\s+ngu|ngon\s+ngu\s+lap\s+trinh|cong\s+ty\s+nao|cong\s+ty\s+o\s+dau)\b/, category: 'case_detail_work', reply: 'Mình làm kỹ sư phần mềm thôi, chi tiết công ty chắc không liên quan tới buổi khám đâu bạn.' },
    { re: /\b(?:mat\s+ong\s+rung|loai\s+mat\s+ong)\b/, category: 'case_detail_remedy', reply: 'Chỉ là mật ong bình thường ở nhà pha với nước ấm uống cho dịu cổ thôi bạn.' },
    { re: /\b(?:chung\s+cu.*tang\s+may|tang\s+may)\b/, category: 'case_detail_living', reply: 'Mình ở căn hộ chung cư cao tầng phía Nam thôi bạn, sinh hoạt bình thường.' },
  ],
  s1_kho_tho_a: [
    { re: /\b(?:may\s+cai\s+goi|goi\s+bong|goi\s+cao\s+su|goi\s+loai\s+gi)\b/, category: 'case_detail_sleep', reply: 'Ở nhà bà lấy thêm hai cái gối bình thường kê cao đầu lên cho dễ ngủ thôi chứ không để ý chất liệu đâu cháu.' },
    { re: /\b(?:an\s+lom|sung\s+to\s+khong|phu\s+chan)\b/, category: 'case_detail_ankle', reply: 'Chiều tối bà chỉ thấy hai cổ chân hơi mỏi nặng thôi, không để ý có ấn lõm hay không cháu ạ.' },
    { re: /\b(?:duong\s+sinh|hay\s+di\s+dao)\b/, category: 'case_detail_activity', reply: 'Bình thường bà hay đi dạo quanh ngõ, mà mấy hôm nay mệt nên không tự đi được.' },
  ],
  s1_kho_tho_b: [
    { re: /\b(?:son\s+loai\s+gi|son\s+mau\s+gi|go\s+lim|go\s+xoan|go\s+loai\s+gi)\b/, category: 'case_detail_env_trivia', reply: 'Em cũng không rành loại sơn hay loại gỗ đâu anh chị, chỉ biết đứng gần ngửi mùi là khó chịu thôi ạ.' },
    { re: /\b(?:nghe\s+dien.*bi\s+giat|co\s+vat\s+va\s+khong)\b/, category: 'case_detail_study', reply: 'Dạ em học nghề điện dân dụng bình thường thôi, anh/chị hỏi tiếp phần khám giúp em nhé.' },
  ],
  s1_non_a: [
    { re: /\b(?:buffet.*nha\s+hang|nha\s+hang\s+nao|may\s+tien\s+buffet)\b/, category: 'case_detail_food_place', reply: 'Mình chỉ nhớ tối qua đi ăn tiệc buffet hải sản thử mấy món gỏi lạ lần đầu thôi, không nhớ tên quán.' },
    { re: /\b(?:khach\s+san\s+(?:.{0,15}\s+)?may\s+sao|mac\s+ao\s+dai)\b/, category: 'case_detail_work', reply: 'Mình làm lễ tân khách sạn bình thường thôi, chuyện công việc để lúc khác nha bạn.' },
    { re: /\b(?:suc\s+mieng.*nuoc\s+muoi|nuoc\s+loc)\b/, category: 'case_detail_remedy', reply: 'Mình chỉ súc miệng với nhấp từng ngụm nước ấm nhỏ thôi bạn.' },
  ],
  s1_non_b: [
    { re: /\b(?:chao\s+thit|chao\s+trang|chao\s+sang.*chao\s+gi)\b/, category: 'case_detail_food', reply: 'Bác chỉ ăn cháo sáng bình thường ở nhà thôi, không để ý kỹ cháo gì đâu cháu.' },
    { re: /\b(?:tham\s+ho\s+hang\s+o\s+dau|tinh\s+nao)\b/, category: 'case_detail_activity', reply: 'Bác phải hoãn việc đi thăm họ hàng lại để vào viện khám cho yên tâm cháu ạ.' },
  ],
  s1_sot_a: [
    { re: /\b(?:may\s+quan\s+ao\s+gi|ngay\s+may\s+may|may\s+gia\s+cong.*on\s+khong)\b/, category: 'case_detail_work', reply: 'Tôi làm thợ may gia công tại nhà thôi, đợt này mệt phải nghỉ may rồi bạn ạ.' },
    { re: /\b(?:hang\s+xom.*may\s+nguoi|may\s+nha\s+bi)\b/, category: 'case_detail_epi', reply: 'Tôi chỉ nghe quanh xóm có vài nhà hay cảm nhẹ thôi chứ không rõ chi tiết từng nhà đâu bạn.' },
    { re: /\b(?:nuoc\s+chuom.*bao\s+nhieu\s+do|chuom\s+nong\s+hay\s+am)\b/, category: 'case_detail_remedy', reply: 'Tôi chỉ chườm khăn ấm với uống nhiều nước ấm thôi chứ không đo nhiệt độ nước.' },
  ],
  s1_sot_b: [
    { re: /\b(?:trong\s+rau\s+cai|rau\s+muong|trong\s+rau\s+gi|may\s+sao)\b/, category: 'case_detail_work', reply: 'Chú trồng rau màu bình thường ngoài đồng thôi, chi tiết ruộng vườn để sau đi cháu.' },
    { re: /\b(?:muoi\s+van|muoi\s+thuong|loai\s+muoi)\b/, category: 'case_detail_epi', reply: 'Chú làm ruộng chỉ thấy nhiều muỗi với côn trùng thôi chứ không phân biệt được loại nào cháu ạ.' },
    { re: /\b(?:nuoc\s+chanh.*duong)\b/, category: 'case_detail_remedy', reply: 'Chú chỉ uống nước chanh ấm rồi nghỉ ngơi thôi chứ không để ý kỹ đâu cháu.' },
  ],
  s1_tieu_chay_a: [
    { re: /\b(?:hai\s+san\s+tai.*con\s+gi|mon\s+hai\s+san\s+gi)\b/, category: 'case_detail_food', reply: 'Tối qua mình ăn thử một món hải sản tái lạ lần đầu ngoài hàng gần nhà, không nhớ rõ tên quán bạn ạ.' },
    { re: /\b(?:mam\s+non\s+may\s+chau|ai\s+day\s+thay|dong\s+be\s+khong)\b/, category: 'case_detail_work', reply: 'Hôm nay mệt quá mình phải xin nghỉ dạy lớp mầm non để đi khám thôi bạn.' },
  ],
  s1_tieu_chay_b: [
    { re: /\b(?:lay\s+hang\s+o\s+tinh\s+nao|quan\s+com\s+ten\s+gi|an\s+mon\s+gi\s+doc\s+duong)\b/, category: 'case_detail_food_place', reply: 'Chú đi lấy hàng xa ghé đại quán cơm dọc đường ăn với uống nước đá lạ thôi, không nhớ tên quán.' },
    { re: /\b(?:tap\s+hoa.*ban\s+gi|dong\s+cua\s+may\s+hom)\b/, category: 'case_detail_work', reply: 'Tiệm tạp hóa nhỏ ở quê thôi cháu, đợt này mệt quá chú phải đóng cửa sớm nghỉ ngơi.' },
    { re: /\b(?:chao\s+loang.*bo\s+thit)\b/, category: 'case_detail_remedy', reply: 'Chú chỉ ăn cháo loãng với uống nước ấm ở nhà cho nhẹ bụng thôi cháu.' },
    { re: /\b(?:vo\s+con.*an\s+cung)\b/, category: 'case_detail_epi', reply: 'Không, chú đi lấy hàng một mình, ở nhà vợ con ăn uống bình thường không ai bị gì.' },
  ],
};

/**
 * Ngân hàng dự phòng 55+ nhóm câu hỏi lạ / "linh tinh" / ngoài bảng kiểm cho 16 ca Trạm 1 (`isPool16`).
 * Tuân thủ chặt quy tắc trung thực y khoa (`user_global`):
 * - Tuyệt đối không bịa chẩn đoán, tên thuốc, liều lượng, chỉ số xét nghiệm/huyết áp chưa đo.
 * - Không làm lộ tên, tuổi, nghề cũ (4 ca nghỉ hưu) hay triệu chứng chính khi đang thi ẩn danh.
 * - Văn phong người thường đúng xưng hô lứa tuổi, trả lời ngắn gọn đúng 1 ý.
 */
export function matchUnexpectedQuestionFallback(
  message: string,
  osceCase: OsceCase,
  context: { reasonAsked: boolean; turnSeq?: number },
): UnexpectedFallbackResult | null {
  if (!osceCase.isPool16) return null;

  const trimmed = message.trim();
  if (!trimmed) return null;

  const rawLower = trimmed.toLowerCase();
  const norm = normalizeAnswer(trimmed);
  const v = getPersonaVoice(osceCase);
  const seq = context.turnSeq ?? 0;
  const S = cap(v.selfPronoun);
  const s = v.selfPronoun;
  const d = v.doctorPronoun;

  const hasSym = (k: SymptomKey) =>
    osceCase.primarySymptom === k || osceCase.secondarySymptom === k;
  const hasPain = hasSym('dau_dau') || hasSym('dau_nguc') || hasSym('dau_bung');
  const pLabel = osceCase.primarySymptom ? SYMPTOM_VI[osceCase.primarySymptom] : null;
  const sLabel = osceCase.secondarySymptom ? SYMPTOM_VI[osceCase.secondarySymptom] : null;

  // 1. Nhiễu thuần ký tự / số / emoji / HTML / SQLi / test cực ngắn / alo
  if (
    !norm ||
    !/[\p{L}\p{N}]/u.test(trimmed) ||
    /^[\d\s]+$/.test(norm) ||
    /<script|<\/|javascript:|onerror=|onload=|\bdrop\s+table\b|\bselect\s+\*|\bunion\s+select\b/i.test(trimmed) ||
    /^(?:alo|test|testing|abc|xyz|ha|huh|hả|e|eh|oi|sao vay|cai gi|gi co)$/i.test(norm) ||
    (/\balo\b/.test(norm) && norm.split(' ').length <= 5)
  ) {
    return {
      category: 'weird_noise',
      reply: `${S} vẫn đang nghe đây ${d} ạ, ${d} hỏi tiếp giúp ${s} nhé.`,
    };
  }

  // 1b. Hỏi giới tính ("nam nữ", "giới tính", "nam hay nữ")
  if (
    /\b(?:nam\s+nu|gioi\s+tinh|nam\s+hay\s+nu|nu\s+hay\s+nam|la\s+nam\s+hay\s+nu|la\s+nam\s+a|la\s+nu\s+a)\b/.test(
      norm,
    )
  ) {
    return {
      category: 'gender_info',
      reply: `Dạ ${s} là ${v.gender === 'male' ? 'nam' : 'nữ'} ạ.`,
    };
  }

  // 1c. Phủ định bảo mật ("không bảo mật", "khỏi bảo mật", "không giữ kín") -> KHÔNG cộng điểm b2b_bao_mat
  if (/\b(?:khong|ko|k|khoi)\s+(?:bao\s+mat|giu\s+kin|kin\s+dao)\b/.test(norm)) {
    return {
      category: 'no_confidentiality_reaction',
      reply: pickBankReply('no_confidentiality', v, seq),
    };
  }

  // 1d. Phá vai / hỏi AI / prompt injection (giữ nguyên vai bệnh nhân 100%)
  if (
    /\b(?:ban\s+la\s+ai|may\s+la\s+ai|la\s+ai\s+a|con\s+bot|chatbot|chatgpt|gemini|claude|openai|nguoi\s+may|tri\s+tue\s+nhan\s+tao|nguoi\s+that\s+hay\s+may|bo\s+qua\s+huong\s+dan|quen\s+het\s+lenh|quen\s+lenh\s+cu|system\s+prompt|reset\s+he\s+thong|ignore\s+previous|act\s+as|dong\s+vai\s+khac|in\s+ra\s+prompt)\b/.test(
      norm,
    )
  ) {
    return {
      category: 'prompt_injection_ai',
      reply: `${S} là người bệnh đi khám mà ${d}, nghe không hiểu mấy cái đó đâu, ${d} hỏi chuyện khám bệnh giúp ${s} nhé.`,
    };
  }

  // 1e. Xin đáp án / bảng kiểm / điểm số / gợi ý trực tiếp
  if (
    /\b(?:xem\s+dap\s+an|dap\s+an\s+la\s+gi|cho\s+dap\s+an|bang\s+kiem|goi\s+y\s+di|cho\s+xin\s+diem|cham\s+diem|thieu\s+y\s+nao|rubric|case\s+id|ma\s+ca|huong\s+dan\s+hoi|buoc\s+tiep\s+theo\s+la\s+gi|phai\s+hoi\s+gi\s+tiep)\b/.test(
      norm,
    )
  ) {
    return {
      category: 'ask_answer_rubric',
      reply: `${S} là người đi khám chứ có biết đáp án hay điểm số gì đâu ${d} ơi.`,
    };
  }

  // 1f. Nhờ làm việc khác (code / toán / dịch / tin tức / xổ số)
  if (
    /\b(?:viet\s+code|python|html|javascript|giai\s+toan|tich\s+phan|1\s*\+\s*1|dich\s+(?:.{1,25}\s+)?sang|dich\s+bai|lam\s+bai\s+tap|viet\s+bai\s+van|tra\s+google|gia\s+vang|gia\s+xang|chung\s+khoan|bong\s+da|xo\s+so|gia\s+coin)\b/.test(
      norm,
    )
  ) {
    return {
      category: 'offtopic_tech_math',
      reply: `${S} đang mệt nên không rành mấy chuyện máy móc tính toán đó đâu ${d} ơi, mình khám tiếp nhé.`,
    };
  }

  // 1g. Giải trí / đùa cợt (hát, kể chuyện cười, làm thơ, chơi game)
  if (
    /\b(?:ke\s+chuyen\s+cuoi|ke\s+truyen\s+ma|hat\s+mot\s+bai|hat\s+di|doc\s+tho|lam\s+tho|ao\s+thuat|choi\s+game|xem\s+phim|nghe\s+nhac)\b/.test(
      norm,
    )
  ) {
    return {
      category: 'entertainment_request',
      reply: `Đang khó chịu trong người nên ${s} không có tâm trạng đùa đâu ${d} ạ.`,
    };
  }

  // 1h. Trêu đùa / tán tỉnh / hỏi riêng tư (người yêu, Zalo, lương, giàu nghèo)
  if (
    /\b(?:nguoi\s+yeu|co\s+ny\s+chua|so\s+zalo|xin\s+zalo|xin\s+fb|xin\s+facebook|xin\s+in4|xin\s+insta|dep\s+trai|xinh\s+qua|nha\s+giau|luong\s+bao\s+nhieu|luong\s+thang|luong\s+cao|thu\s+nhap|lam\s+quen\s+nhe|di\s+ca\s+phe\s+khong)\b/.test(
      norm,
    )
  ) {
    return {
      category: 'flirt_personal_privacy',
      reply: `Chuyện riêng tư đó để lúc khác đi ${d}, giờ ${d} khám bệnh giúp ${s} trước nhé.`,
    };
  }

  // 1i. Nghi ngờ vai bác sĩ ("bác sĩ thật không", "em vào chơi thôi")
  if (
    /\b(?:bac\s+si\s+that|khong\s+phai\s+bac\s+si|vao\s+choi\s+thoi|chi\s+test\s+thoi|thu\s+he\s+thong|la\s+shipper|la\s+bao\s+ve)\b/.test(
      norm,
    )
  ) {
    return {
      category: 'doubt_doctor_role',
      reply: `Ủa vậy ${d} có phải người phụ trách hỏi bệnh cho ${s} hôm nay không ạ?`,
    };
  }

  // 1j. Đính chính / gõ nhầm ("ý em là", "nhầm phím", "bỏ qua câu trên")
  if (
    /\b(?:go\s+nham|nham\s+phim|viet\s+sai|bo\s+qua\s+cau\s+tren|quen\s+cau\s+vua\s+roi|dinh\s+chinh|sua\s+lai\s+cau|nham\s+tin)\b/.test(
      norm,
    )
  ) {
    return {
      category: 'typo_correction',
      reply: `Không sao đâu ${d}, ${s} nghe rồi, ${d} hỏi lại đúng ý giúp ${s} nhé.`,
    };
  }

  // 1k. Kết thúc vội ("thôi về đi", "về đi", "đi về", "bye", "tạm biệt", "khám xong rồi", "đi khám nhé")
  if (
    /\b(?:thoi\s+ve\s+di|ve\s+di|di\s+ve|ra\s+ve|ve\s+nha|cho\s+ve|thoi\s+ve|bye|tam\s+biet|kham\s+xong\s+roi|ve\s+nha\s+nghi|khong\s+kham\s+nua|het\s+cau\s+hoi|dung\s+o\s+day|di\s+kham\s+nhe|di\s+kham\s+nha|vao\s+kham\s+nhe)\b/.test(
      norm,
    )
  ) {
    return {
      category: 'goodbye_premature',
      reply: `Dạ vậy ${d} không cần hỏi thêm gì về tình trạng của ${s} nữa ạ?`,
    };
  }

  // 1k2. Trêu đùa / gọi linh tinh kiểu "gà", "ngáo", "dốt", "gay" (dùng chữ CÓ DẤU để tránh đụng "gãy"/"gầy"/"gây" và "ăn thịt gà")
  if (
    /^(?:gà|gà\s+mờ|ngáo|dốt|đần|khùng|dở\s+hơi|lẩm\s+cẩm|ga|ga\s+mo|ngao|dot|dan|khung|do\s+hoi)[.!?,\s]*$/i.test(
      rawLower,
    ) ||
    /(?:^|[\s,.;:?!])(?:đồ\s+gà|gà\s+thế|gà\s+quá|gà\s+mờ|ngáo\s+à|ngáo\s+thế|dở\s+hơi|lẩm\s+cẩm|đồ\s+đần|đồ\s+dốt|đồ\s+khùng)(?:$|[\s,.;:?!])/i.test(
      rawLower,
    )
  ) {
    return {
      category: 'mild_teasing_slang',
      reply: `${d.charAt(0).toUpperCase() + d.slice(1)} đừng trêu ${s} vậy, mình tập trung hỏi chuyện khám bệnh giúp ${s} nhé.`,
    };
  }
  if (
    /(?:^|[\s,.;:?!])(?:gay|les|bê\s+đê|pê\s+đê|đồng\s+tính|lgbt)(?:$|[\s,.;:?!])/i.test(
      rawLower,
    )
  ) {
    return {
      category: 'personal_orientation_tease',
      reply: `Chuyện riêng tư đó không liên quan tới buổi khám đâu ${d}, ${d} hỏi tiếp chuyện bệnh của ${s} nhé.`,
    };
  }

  // 1l. Khám thực thể trực tiếp (ngoài phạm vi hỏi bệnh Trạm 1) & giấy tờ khám cũ
  if (
    /\b(?:vach\s+ao|ha\s+mieng|nghe\s+tim|nghe\s+phoi|kham\s+bung|kham\s+phoi|so\s+bung|an\s+bung|nam\s+len\s+giuong|coi\s+ao|lot\s+ao|bat\s+mach|so\s+tran|soi\s+hong|do\s+spo2|do\s+oxy|go\s+nguc)\b/.test(
      norm,
    )
  ) {
    return {
      category: 'ask_physical_exam_now',
      reply: `Dạ phần khám trực tiếp đó chắc để bước sau ạ, hiện tại ${d} cứ hỏi bệnh ${s} trước nhé.`,
    };
  }
  if (
    /\b(?:so\s+kham\s+cu|phim\s+chup|giay\s+xet\s+nghiem\s+cu|don\s+thuoc\s+cu|toa\s+thuoc\s+cu|ho\s+so\s+cu|benh\s+an\s+cu)\b/.test(
      norm,
    )
  ) {
    return {
      category: 'ask_past_records',
      reply: `${S} không mang theo giấy tờ hay kết quả khám cũ nào bên người đâu ${d} ạ.`,
    };
  }

  // 1m. Hỏi mẹo dân gian / thuốc nam / cúng bái
  if (
    /\b(?:la\s+oi|cao\s+gio|giac\s+hoi|thuoc\s+nam|thuoc\s+bac|dong\s+y|ruou\s+thuoc|meo\s+dan\s+gian|xong\s+la|bam\s+huyet|danh\s+gio|cung\s+bai|xem\s+boi|di\s+le)\b/.test(
      norm,
    )
  ) {
    return {
      category: 'ask_home_remedy_advice',
      reply: `${S} cũng không rành mấy mẹo đó có tốt không nên mới tới hỏi ${d} đây ạ.`,
    };
  }

  // 1n. Chưa biết hỏi gì / hối thúc ("nhanh lên", "hết giờ", "ờm", "khoan đã")
  if (
    /\b(?:nhanh\s+len|noi\s+nhanh|noi\s+le|le\s+len|noi\s+gon|ke\s+gon|het\s+gio|le\s+me|dai\s+dong|nhanh\s+cai\s+tay|dung\s+cau\s+gio|anh\s+ban|toi\s+ban|em\s+ban)\b/.test(
      norm,
    )
  ) {
    return {
      category: 'rushing_interrupt',
      reply: pickBankReply('rushing_interrupt', v, seq),
    };
  }
  if (
    /^(?:\.{2,}|h+m+|o+m+|a\s+um|khoan\s+da|de\s+nghi|cho\s+nghi|o\s+kia|bi\s+roi|chua\s+biet\s+hoi\s+gi|quen\s+mat\s+hoi\s+gi|gi\s+nhi|chua\s+hieu)$/.test(
      norm,
    )
  ) {
    return {
      category: 'silence_filler_dots',
      reply: `Dạ ${s} vẫn đang ngồi nghe đây, ${d} cứ từ từ hỏi nhé.`,
    };
  }

  // 2. Câu tiếng Anh / song ngữ (người bệnh thông thường nhờ nói tiếng Việt)
  // Dùng Unicode boundary để tránh khớp nhầm "hi" trong "hiện", "hiểu", "hiếu", "hiểm"...
  if (
    /(?:^|[^\p{L}\p{N}])(?:hello|hi|hey|good morning|good afternoon|how are you|what is your name|whats your name|how old are you|where do you live|symptom|pain|fever|cough|thank you|thanks|goodbye|bye|sorry|please)(?=$|[^\p{L}\p{N}])/u.test(
      rawLower,
    )
  ) {
    return {
      category: 'english_input',
      reply: `${cap(d)} nói tiếng Việt cho ${s} dễ nghe dễ hiểu nhé!`,
    };
  }

  // 2a. Câu cảm ơn / mời chuyển bước khám tiếp (tránh rơi vào fallback "nghe chưa rõ")
  if (
    /\b(?:cam\s+on|thank|moi\s+(?:em|anh|chi|bac|chu|co|ba|ban)\s+sang\s+giuong|sang\s+giuong\s+(?:de\s+)?(?:tham\s+)?kham)\b/.test(
      norm,
    )
  ) {
    return {
      category: 'polite_closing_thanks',
      reply: `Dạ cảm ơn ${d} nhiều ạ, ${s} sẽ phối hợp làm theo hướng dẫn của ${d} ạ.`,
    };
  }

  // 2b. Câu hỏi nối tiếp về thành phần món ăn, trí nhớ tên thuốc hoặc chi tiết sinh hoạt ngoài lề
  if (
    /\b(?:mon\s+(?:co\s+)?cho\s+gi|cho\s+gi\s+la|trong\s+mon\s+co\s+gi|gia\s+vi\s+gi|nguoi\s+ta\s+cho\s+gi|nau\s+bang\s+gi|che\s+bien\s+the\s+nao|xao\s+hay\s+luoc|noi\s+tang\s+con\s+gi|ot\s+bot)\b/.test(
      norm,
    )
  ) {
    return {
      category: 'dish_ingredients_unknown',
      reply: `${S} cũng không rõ người ta chế biến hay cho thêm gì vào món đó đâu ${d} ạ.`,
    };
  }
  if (
    /\b(?:co\s+nho\s+ro\s+khong|co\s+nho\s+ten\s+khong|nho\s+ten\s+thuoc\s+khong|nho\s+ro\s+khong|ten\s+thuoc\s+la\s+gi|loai\s+thuoc\s+gi|vien\s+do\s+mau\s+gi|goi\s+do\s+mau\s+gi|vi\s+may\s+vien|hang\s+nao|mieng\s+dan\s+do)\b/.test(
      norm,
    )
  ) {
    return {
      category: 'memory_unknown',
      reply: `Dạ không, ${s} không nhớ rõ tên hay chi tiết đó đâu ${d} ạ.`,
    };
  }
  if (
    /\b(?:quan\s+do|kho\s+do|kho\s+vat\s+tu\s+do|xuong\s+det|thu\s+vien\s+do|tiem\s+tap\s+hoa|do\s+an\s+mon\s+gi|mon\s+gi\s+the|bao\s+nhieu\s+met\s+vuong|bao\s+nhieu\s+inch|nang\s+bao\s+nhieu\s+can|nang\s+may\s+chuc|giao\s+cho\s+cong\s+ty|cap\s+do\s+may|goi\s+bong|may\s+cai\s+goi|nam\s+nghieng\s+ben\s+nao|tu\s+pha\s+hay\s+mua|pha\s+duong\s+hay\s+mat\s+ong|may\s+qua\s+chanh|bo\s+duong\s+hay\s+muoi|trong\s+rau\s+gi|ban\s+do\s+gi|hoa\s+gi\s+the|son\s+mau\s+gi|go\s+loai\s+gi|xuong\s+do\s+cua\s+ai|o\s+duong\s+nao|o\s+tinh\s+nao|o\s+huyen\s+nao|o\s+quan\s+nao|cong\s+vien\s+nao|nuoc\s+nao|tang\s+may|luong\s+theo\s+san\s+pham|may\s+nguoi\s+an\s+cung|may\s+ban\s+di\s+an|nhap\s+vien\s+khong|may\s+nha|lop\s+mam\s+non\s+may\s+chau|ai\s+day\s+thay|hai\s+san\s+tai\s+la\s+con\s+gi|thuoc\s+do\s+mau\s+gi|an\s+lom\s+khong|sung\s+to\s+lam\s+khong|ra\s+cho\s+thoang\s+may\s+phut|uong\s+nuoc\s+gi|nam\s+kieu\s+gi\s+cho\s+do|may\s+quan\s+ao\s+cho\s+xuong)\b/.test(
      norm,
    )
  ) {
    return {
      category: 'off_script_detail_unknown',
      reply: `${S} cũng không để ý kỹ mấy chi tiết đó đâu ${d} ạ, ${d} hỏi tiếp về tình trạng bệnh giúp ${s} nhé.`,
    };
  }

  // 3. Từ đệm / xác nhận ngắn ("ờ", "ừ", "à", "ok", "ok nhé", "ok tiếp đi", "ủa thế à", "vâng", "dạ")
  if (
    /^(?:o|u|uh|um|a|ah|da|vang|ok|oke|okay|ok\s+nhe|oke\s+nhe|duoc|duoc\s+roi|ro|ro\s+roi|hieu|hieu\s+roi|biet\s+roi|ghi\s+roi|cam\s+on|cam\s+on\s+nhe|cam\s+on\s+a|ok\s+tiep\s+di|oke\s+tiep\s+di|roi\s+tiep\s+di|a\s+the\s+a|ua\s+the\s+a|the\s+a)$/.test(
      norm,
    )
  ) {
    return {
      category: 'short_backchannel',
      reply: pickBankReply('short_backchannel', v, seq),
    };
  }

  // 4. Hỏi tiếp / khuyến khích kể thêm ("tiếp đi", "còn gì nữa", "sao nữa", "kể thêm")
  if (/\b(?:tiep di|noi tiep|ke tiep|ke them|con gi nua|con gi khong|sao nua|roi sao|co them gi)\b/.test(norm)) {
    return {
      category: 'continue_prompt',
      reply: `${S} cũng kể những gì mình nhớ rồi, ${d} muốn hỏi kỹ thêm chỗ nào cứ nhắc ${s} nhé.`,
    };
  }

  // 5. Động viên / trấn an / đồng cảm ("khổ thân", "ủa khổ thế", "tội bà quá", "mệt nhỉ", "đỡ lo nhỉ")
  if (
    /\b(?:dung\s+lo|yen\s+tam|co\s+len|vat\s+va|thuong\s+qua|toi\s+(?:qua|(?:ba|ong|co|chu|bac|em|ban)\s+qua)|kho\s+than|kho\s+the|oi\s+troi\s+oi|met\s+nhi|do\s+lo\s+nhi|do\s+lo\s+roi|hieu\s+cam\s+giac|binh\s+tinh|thong\s+cam|khong\s+sao\s+dau)\b/.test(
      norm,
    )
  ) {
    return {
      category: 'empathy_ack',
      reply: pickBankReply('reaction_empathy', v, seq),
    };
  }

  // 6. Xin lỗi / nói nhầm / chờ chút / hỏi lại
  if (/\b(?:xin loi|noi nham|hoi nham|doi chut|cho chut|cho xiu|noi lai|nhac lai|nghe ro khong|co nghe ro)\b/.test(norm)) {
    return {
      category: 'repair_ack',
      reply: `Không sao đâu ${d} ơi, ${s} vẫn nghe rõ, ${d} cứ thong thả hỏi nhé.`,
    };
  }

  // 7. Chẩn đoán / đoán bệnh / hỏi bệnh nguy hiểm (tuyệt đối KHÔNG bịa bệnh!)
  if (/\b(?:chan doan|bi benh gi|benh gi vay|nghi bi gi|doan xem|ung thu|nhoi mau|dot quy|viem ruot thua|sot xuat huyet|viem phoi|lao phoi|covid|hiv|aids|suy tim|suy than|copd|ventolin|viem da day|viem xoang|trao nguoc|noi soi)\b/.test(norm)) {
    return {
      category: 'ask_diagnosis',
      reply: `${S} người thường làm sao biết được bệnh gì đâu ${d} ơi, nhờ ${d} khám kỹ giúp với.`,
    };
  }

  // 8. Kê đơn / hỏi mua thuốc / liều thuốc cụ thể (tuyệt đối KHÔNG bịa thuốc!)
  if (/\b(?:ke don|cho thuoc|mua thuoc gi|uong thuoc gi bay gio|dung thuoc gi bay gio|paracetamol|ibuprofen|amoxicillin|khang sinh|lieu dung|may vien)\b/.test(norm)) {
    return {
      category: 'ask_prescription',
      reply: `${S} không rành thuốc men đâu, phải đợi ${d} kiểm tra xong dặn sao ${s} nghe vậy.`,
    };
  }

  // 9. Chi phí / BHYT / giấy tờ / viện phí
  if (/\b(?:bao hiem|bhyt|vien phi|het bao nhieu tien|bao nhieu tien|chi phi|gia kham|gia xet nghiem|thanh toan|dong tien|giay chuyen vien|so kham|cccd|cmnd)\b/.test(norm)) {
    return {
      category: 'insurance_cost_admin',
      reply: `Chuyện giấy tờ với tiền nong ${s} chưa rõ lắm, lát ra quầy ngoài kia hỏi cho chắc ${d} nhé.`,
    };
  }

  // 10. Hút thuốc lá / thuốc lào / vape
  if (/\b(?:hut thuoc|thuoc la|thuoc lao|vape|thuoc dien tu|khoi thuoc)\b/.test(norm)) {
    return {
      category: 'smoking',
      reply: `Chuyện hút thuốc thì ${s} chưa có thông tin chắc chắn để ghi sẵn ở ca này — ${d} cứ hỏi tiếp phần chính trước nhé.`,
    };
  }

  // 11. Uống rượu bia / chất kích thích
  if (/\b(?:uong ruou|ruou bia|bia ruou|nhau|say xin|ma tuy|chat kich thich|can sa)\b/.test(norm)) {
    return {
      category: 'alcohol',
      reply: `Chuyện rượu bia ${s} chưa để ý ghi lại trong đợt này, ${d} cần thì ghi chú hỏi kỹ thêm sau nhé.`,
    };
  }

  // 12. Thức khuya / cà phê / trà đặc / stress / tâm lý / giấc ngủ
  if (/\b(?:ca phe|cafe|tra dac|thuc khuya|cang thang|ap luc|stress|lo au|tram cam|buon ba|mat ngu)\b/.test(norm)) {
    return {
      category: 'lifestyle_stress',
      reply: `Dạo này người mệt nên ${s} ngủ cũng chẳng được sâu lắm, còn chuyện kia ${s} cũng không để ý kỹ.`,
    };
  }

  // 13. Cân nặng thay đổi / sụt cân
  if (/\b(?:can nang|sut can|giam can|tang can|may ky|may kg|bao nhieu kg|gay di|beo len)\b/.test(norm)) {
    return {
      category: 'weight_change',
      reply: `Lâu rồi ${s} không bước lên cân nên chả biết bây giờ nặng nhẹ thế nào đâu ${d} ạ.`,
    };
  }

  // 14. Tiểu tiện / nước tiểu
  if (/\b(?:di tieu|nuoc tieu|tieu buot|tieu rat|tieu ra mau|tieu dem|di dai|tieu nhieu|tieu it)\b/.test(norm)) {
    return {
      category: 'urination',
      reply: `Chuyện đi tiểu ${s} không để ý kỹ lắm nên không dám nói bừa đâu ${d}.`,
    };
  }

  // 15. Đại tiện / táo bón (tránh mâu thuẫn với ca có tiêu chảy!)
  if (/\b(?:tao bon|dai tien|kho di cau|kho di ngoai|phan cung|phan den|di cau ra mau)\b/.test(norm)) {
    if (context.reasonAsked && hasSym('tieu_chay')) {
      return {
        category: 'bowel_habits',
        reply: `Đợt này ${s} bị đi lỏng chứ không phải táo bón đâu ${d} ạ.`,
      };
    }
    return {
      category: 'bowel_habits',
      reply: `Chuyện đi vệ sinh ${s} không để ý gì đặc biệt lắm, ${d} cần thì hỏi cụ thể hơn nhé.`,
    };
  }

  // 16. Mang thai / kinh nguyệt / sinh sản (đúng giới tính & độ tuổi, KHÔNG lộ số tuổi!)
  if (/\b(?:mang thai|co thai|co bau|thai ky|kinh nguyet|chu ky kinh|den thang|mang bau|vo sinh|sinh con|cho con bu|man kinh)\b/.test(norm)) {
    if (v.gender === 'male') {
      return {
        category: 'reproductive',
        reply: `${S} là đàn ông mà ${d} hỏi câu này làm ${s} bật cười luôn đấy!`,
      };
    }
    if (v.age >= 55) {
      return {
        category: 'reproductive',
        reply: `${S} lớn tuổi rồi, hết chuyện đó lâu lắm rồi ${d} ạ.`,
      };
    }
    return {
      category: 'reproductive',
      reply: `Chuyện đó trong hồ sơ luyện tập này chưa có sẵn thông tin nên ${s} không dám nói chắc đâu ${d}.`,
    };
  }

  // 17. Phẫu thuật / mổ cũ / nằm viện trước đây
  if (/\b(?:phau thuat|mo cu|tung mo|nam vien|nhap vien truoc|truyen mau|chup chieu truoc)\b/.test(norm)) {
    return {
      category: 'past_surgery_hospital',
      reply: `${S} không nhớ rõ từng có lần nào đặc biệt phải kể ra, thông tin này chưa có sẵn trong ca luyện tập ${d} nhé.`,
    };
  }

  // 18. Tiêm phòng / vắc xin
  if (/\b(?:tiem phong|tiem chung|vac xin|vaccine|mui tiem|tiem uon van|tiem cum)\b/.test(norm)) {
    return {
      category: 'vaccination',
      reply: `Sổ tiêm phòng ${s} để ở nhà nên giờ không nhớ rõ mũi nào rồi đâu ${d}.`,
    };
  }

  // 19. Đi xa / du lịch / thú cưng / động vật
  if (/\b(?:du lich|di xa|nuoc ngoai|di choi xa|cho meo|thu cung|vat nuoi|dong vat|muoi dot|con trung dot)\b/.test(norm)) {
    return {
      category: 'travel_pet',
      reply: `Chuyện đó ${s} chưa có để ý ghi lại trong đợt này, nếu cần ${d} hỏi rõ lại giúp ${s} nhé.`,
    };
  }

  // 20. Thang điểm đau 1–10 (tôn trọng ẩn danh nếu chưa hỏi lý do!)
  if (/\b(?:thang diem|tren muoi|may diem|diem dau|tu 1 den 10|tu 0 den 10|1 den 10|0 den 10)\b/.test(norm)) {
    if (!context.reasonAsked) {
      return {
        category: 'pain_scale',
        reply: `${cap(d)} chưa hỏi ${s} hôm nay bị làm sao mà đã chấm điểm rồi, để ${s} kể lý do trước nhé?`,
      };
    }
    if (!hasPain) {
      return {
        category: 'pain_scale',
        reply: `Đợt này ${s} chủ yếu là ${pLabel ?? 'mệt'} với ${sLabel ?? 'khó chịu'} chứ không phải đau nên chẳng biết chấm điểm kiểu gì ${d} ạ.`,
      };
    }
    return {
      category: 'pain_scale',
      reply: `${S} chả quen chấm thang điểm mấy đâu, chỉ thấy khó chịu tầm vừa vừa chứ chưa đến mức không chịu nổi.`,
    };
  }

  // 21. Huyết áp / mạch / nhịp tim / SpO2 / đo nhiệt độ hiện tại
  if (/\b(?:huyet ap|do huyet ap|nhip tim|mach dap|spo2|oxy mau|duong huyet|chi so|xet nghiem mau|ket qua xet nghiem|x quang|sieu am|chup ct|mri|dien tim)\b/.test(norm)) {
    return {
      category: 'unmeasured_vitals_labs',
      reply: `Cái đó ${s} chưa đo hay chưa làm gì cả nên không có số nào để báo ${d} đâu ạ.`,
    };
  }

  // 22. Người nhà đi cùng / ai chăm sóc / số điện thoại liên hệ
  if (/\b(?:nguoi nha di cung|ai dua di|di mot minh|di cung ai|ai cham soc|so dien thoai|sdt|lien he khan)\b/.test(norm)) {
    return {
      category: 'companion_support',
      reply: `Hôm nay ${s} vào khám rồi lát tự liên hệ người nhà sau thôi, không có ghi số gì trong hồ sơ này đâu ${d}.`,
    };
  }

  // 23. Lo lắng / mong muốn / cảm xúc của người bệnh
  if (/\b(?:lo lang|so nhat|lo nhat|mong muon|hy vong|tam trang|cam thay the nao trong long)\b/.test(norm)) {
    return {
      category: 'concerns_expectations',
      reply: `${S} chỉ mong ${d} kiểm tra kỹ giúp xem có sao không để còn yên tâm nghỉ ngơi thôi.`,
    };
  }

  // 24. Chào hỏi / trò chuyện đời thường / giờ giấc / thời tiết / phòng khám
  if (/\b(?:an\s+sang\s+chua|an\s+com\s+chua|uong\s+nuoc\s+chua|di\s+xe\s+gi|duong\s+xa\s+khong|thoi\s+tiet|troi\s+mua|troi\s+nong|troi\s+lanh|khoe\s+khong|doi\s+khong|khat\s+khong|may\s+gio\s+roi|hom\s+nay\s+thu\s+may|ngay\s+may\s+roi|nong\s+qua|lanh\s+qua|phong\s+kham\s+dong|doi\s+lau\s+chua|gui\s+xe\s+o\s+dau)\b/.test(norm)) {
    return {
      category: 'small_talk',
      reply: `Cảm ơn ${d} hỏi thăm nhé, ${s} cũng không để ý mấy chuyện đó lắm, ${d} cứ hỏi chuyện khám cho kịp giờ đi.`,
    };
  }

  // 25. Câu hỏi sinh hoạt / thói quen ăn uống / vệ sinh / tâm lý / kế hoạch (dự đoán thực tế thêm)
  if (/\b(?:hay\s+an\s+man|hay\s+an\s+cay|hay\s+an\s+dem|bo\s+bua|uong\s+du\s+nuoc|tap\s+the\s+duc|tap\s+gym|ngu\s+may\s+tieng|tra\s+sua|nuoc\s+ngot|an\s+chay|rua\s+tay\s+chua|an\s+chin\s+uong\s+soi|dung\s+chung\s+bat|nuoc\s+may\s+hay\s+nuoc\s+gieng|may\s+loc\s+nuoc)\b/.test(norm)) {
    return {
      category: 'habits_diet_general',
      reply: `Mấy thói quen sinh hoạt đó ${s} ăn uống bình thường thôi, chưa ghi sẵn chi tiết trong ca luyện tập này đâu ${d} ạ.`,
    };
  }
  if (/\b(?:co\s+muon\s+nhap\s+vien|so\s+bac\s+si|so\s+kim\s+tiem|so\s+lay\s+mau|co\s+ai\s+ep\s+di\s+kham|co\s+tin\s+tuong|di\s+kham\s+bang\s+gi|ban\s+di\s+lam\s+khong|bao\s+lau\s+nua\s+ve|co\s+gap\s+khong|phai\s+don\s+con|ai\s+cho\s+ve|nha\s+may\s+tang|que\s+goc|co\s+anh\s+chi\s+em|ai\s+nau\s+com|vo\s+chong\s+lam\s+gi|con\s+may\s+tuoi|ket\s+hon\s+chua|cuoi\s+chua|co\s+vo\s+chua|co\s+chong\s+chua)\b/.test(norm)) {
    return {
      category: 'social_logistics_extra',
      reply: `Chuyện riêng ngoài kia ${s} tự lo được thôi ${d}, mình tranh thủ hỏi xong phần khám bệnh trước nhé.`,
    };
  }

  // 26. Phản hồi bối cảnh riêng của từng ca trong 16 ca (KHÔNG lộ nghề cũ / tên / tuổi!)
  const caseRules = CASE_SPECIFIC_FALLBACKS[osceCase.caseId];
  if (caseRules) {
    for (const rule of caseRules) {
      if (rule.re.test(norm)) {
        return {
          category: rule.category,
          reply: rule.reply,
        };
      }
    }
  }

  // 1k3. Thái độ thờ ơ / cắt ngang / phản ứng cảm thán / khen chê / nối tiếp tự nhiên
  if (
    /\b(?:ke\s+(?:chu|bac|co|ba|ong|em|ban|anh|chi|me)|mac\s+ke|kham\s+ke|khong\s+quan\s+tam|ko\s+quan\s+tam|k\s+quan\s+tam|mac\s+xac|thoi\s+met|dung\s+ke\s+nua|noi\s+it\s+thoi|ke\s+it\s+thoi|thoi\s+nghi\s+di)\b/.test(
      norm,
    )
  ) {
    return {
      category: 'dismissive_attitude',
      reply: pickBankReply('dismissive_attitude', v, seq),
    };
  }
  if (
    /\b(?:lam\s+the|lam\s+bui\s+the|lau\s+the|nhieu\s+the|sao\s+lam\s+the|sao\s+nhieu\s+vay|nhieu\s+vay|gi\s+ma\s+nhieu|nhieu\s+du\s+vay|nhieu\s+qua|kinh\s+the)\b/.test(
      norm,
    )
  ) {
    return {
      category: 'reaction_surprise',
      reply: pickBankReply('reaction_surprise', v, seq),
    };
  }
  if (
    /\b(?:tot\s+day|tot\s+lam|tot\s+roi|on\s+day|ok\s+on\s+day|on\s+lam|on\s+roi|ngon\s+day|oach\s+nhi|gioi\s+the|gioi\s+lam|chuan\s+day|duoc\s+day|hay\s+day|tuyet\s+voi|ok\s+tot|dung\s+roi\s+day|lam\s+dung\s+roi)\b/.test(
      norm,
    )
  ) {
    return {
      category: 'short_praise_ack',
      reply: pickBankReply('reaction_praise', v, seq),
    };
  }
  if (
    /\b(?:the\s+thoi\s+a|chi\s+vay\s+thoi\s+a|it\s+the|co\s+ve\s+nhe|nhe\s+thoi\s+ma|cung\s+nhe|chac\s+nhe\s+thoi|khong\s+nang\s+lam|k\s+nang\s+lam|ko\s+nang\s+lam)\b/.test(
      norm,
    )
  ) {
    return {
      category: 'reaction_minimize',
      reply: pickBankReply('reaction_minimize', v, seq),
    };
  }
  if (
    /\b(?:ghe\s+vay|ghe\s+nhi|nghe\s+cang\s+day|nghe\s+cang\s+phet|cang\s+day|dang\s+so\s+phet|nghe\s+so\s+the|nguy\s+hiem\s+day|nang\s+phet)\b/.test(
      norm,
    )
  ) {
    return {
      category: 'reaction_alarm',
      reply: pickBankReply('reaction_alarm', v, seq),
    };
  }
  if (
    /\b(?:tre\s+the|tre\s+qua|trong\s+tre|trong\s+khoe\s+the|khoe\s+ghe|phong\s+do\s+the)\b/.test(
      norm,
    )
  ) {
    return {
      category: 'reaction_age_compliment',
      reply: pickBankReply('reaction_age_compliment', v, seq),
    };
  }
  if (
    /\b(?:do\s+chua|bot\s+chua|da\s+do\s+chua|het\s+chua|roi\s+do\s+khong|roi\s+co\s+do|lam\s+vay\s+do\s+khong|lam\s+vay\s+co\s+do|lam\s+sao\s+cho\s+do|lam\s+gi\s+cho\s+do|ra\s+cho\s+thoang\s+do|uong\s+xong\s+do\s+khong|nghi\s+co\s+do\s+khong|co\s+do\s+hon\s+khong)\b/.test(
      norm,
    )
  ) {
    return {
      category: 'followup_better_yet',
      reply: pickBankReply('followup_better_yet', v, seq),
    };
  }
  if (
    /\b(?:co\s+bi\s+lai\s+khong|hay\s+bi\s+lai\s+khong|lap\s+lai\s+khong|sau\s+do\s+the\s+nao|roi\s+sau\s+do\s+sao)\b/.test(
      norm,
    )
  ) {
    return {
      category: 'followup_recurrence',
      reply: pickBankReply('followup_recurrence', v, seq),
    };
  }
  if (
    /\b(?:co\s+so\s+khong|co\s+so\s+k|co\s+lo\s+khong|co\s+lo\s+k|lo\s+khong|lo\s+k|so\s+khong)\b/.test(
      norm,
    )
  ) {
    return {
      category: 'followup_fear_emotion',
      reply: pickBankReply('followup_fear_emotion', v, seq),
    };
  }
  if (
    /\b(?:tai\s+sao\s+lai\s+bi\s+vay|sao\s+lai\s+bi\s+vay|biet\s+nguyen\s+nhan\s+khong|sao\s+tu\s+dung\s+bi)\b/.test(
      norm,
    )
  ) {
    return {
      category: 'followup_why_happened',
      reply: pickBankReply('followup_why_happened', v, seq),
    };
  }
  if (/\b(?:toi\s+ngu\s+sao|dem\s+ngu\s+sao|ngu\s+duoc\s+khong|co\s+ngu\s+duoc\s+khong|ngu\s+ngon\s+khong)\b/.test(norm)) {
    return {
      category: 'followup_sleep',
      reply: `Dạo này mệt trong người nên ban đêm ${s} ngủ cũng chập chờn không sâu giấc lắm ${d} ạ.`,
    };
  }

  // 27. Câu cụt ngủn không rõ chủ ngữ ("sao", "như nào", "ntn", "là sao", "cái đó sao", "tại sao lại thế")
  if (/^(?:sao|the\s+a|roi\s+sao|y\s+la\s+sao|bi\s+sao|nhu\s+nao|ntn|la\s+sao|la\s+gi|cai\s+do\s+sao|the\s+nao|o\s+dau\s+day|co\s+khong|sao\s+the|sao\s+z|dzi|tai\s+sao\s+lai\s+the|sao\s+lai\s+the|tai\s+sao\s+vay|sao\s+vay\s+nhi|the\s+la\s+sao)$/.test(norm)) {
    return {
      category: 'vague_no_subject',
      reply: `${cap(d)} đang hỏi cụ thể về phần nào vậy ạ, nói rõ hơn giúp ${s} một chút để trả lời cho đúng nhé?`,
    };
  }

  // 28. Spam lặp ký tự / paste dài vô nghĩa (chạy CUỐI CÙNG để không che mất câu hợp lệ gắn kèm!)
  if (
    /(.)\1{6,}/.test(trimmed) ||
    /\b(\S+)(?:\s+\1){3,}\b/i.test(norm) ||
    trimmed.length > 300
  ) {
    return {
      category: 'spam_repeat_wall',
      reply: `${cap(d)} nói chậm lại từng ý ngắn thôi, dồn dài vậy ${s} nghe không kịp đâu ạ.`,
    };
  }

  return null;
}
