import { normalizeAnswer } from './matching';

export type Station2CaseCode = 'TH2' | 'TH4' | 'TH5' | 'TH7' | 'TH10';

export interface MedicalJargonEntry {
  id: string;
  cases: ReadonlyArray<Station2CaseCode>;
  /** Cụm thuật ngữ chuyên ngành (không dấu, chữ thường) */
  terms: ReadonlyArray<string>;
  /** Nhãn hiển thị gọn cho báo cáo sau thi */
  displayTerm: string;
  /** Nghĩa đời thường gợi ý cho phần nhận xét */
  plainMeaning: string;
  /** Từ khóa chứng tỏ BS ĐÃ giải thích kèm trong cùng câu/lượt (nếu có -> KHÔNG phạt) */
  explainedByKeywords: ReadonlyArray<string>;
  /** Câu hỏi vặn lại tự nhiên của NB/người nhà nếu BS nói mà không giải thích */
  patientConfusedReply: string;
}

/**
 * Từ điển thuật ngữ chuyên ngành Trạm 2 (lọc bỏ 'oresol' và chỉ phạt các thuật ngữ
 * y khoa khó hiểu khi BS dùng mà KHÔNG kèm giải thích bằng ngôn ngữ đời thường).
 */
export const STATION2_JARGON_DICTIONARY: ReadonlyArray<MedicalJargonEntry> = [
  // TH2
  {
    id: 'j_02',
    cases: ['TH2'],
    terms: ['roi loan dien giai', 'dien giai'],
    displayTerm: 'rối loạn điện giải',
    plainMeaning: 'mất cân bằng các chất muối khoáng cần thiết trong cơ thể',
    explainedByKeywords: ['muoi khoang', 'chat muoi', 'mat muoi', 'can bang chat', 'nuoc va muoi', 'bu muoi'],
    patientConfusedReply: 'Rối loạn điện giải là bị làm sao hả bác sĩ, nghe lạ quá?',
  },
  {
    id: 'j_03',
    cases: ['TH2'],
    terms: ['soc giam the tich'],
    displayTerm: 'sốc giảm thể tích',
    plainMeaning: 'tụt huyết áp nguy hiểm do mất quá nhiều nước trong máu',
    explainedByKeywords: ['tut huyet ap', 'mau luu thong kem', 'truy mach', 'nguy hiem tinh mang', 'thieu nuoc tram trong', 'tut suc nang'],
    patientConfusedReply: 'Sốc giảm thể tích nghĩa là sao bác sĩ, có nguy hiểm tính mạng không ạ?',
  },
  {
    id: 'j_04',
    cases: ['TH2', 'TH4'],
    terms: ['truyen dich tinh mach', 'duong tinh mach'],
    displayTerm: 'truyền dịch đường tĩnh mạch',
    plainMeaning: 'truyền nước/thuốc trực tiếp vào mạch máu qua kim truyền',
    explainedByKeywords: ['truyen nuoc', 'nuoc bien', 'vao mach mau', 'vao mau', 'kim truyen', 'lay ven', 'truc tiep'],
    patientConfusedReply: 'Truyền đường tĩnh mạch là truyền trực tiếp vào mạch máu đúng không bác sĩ?',
  },
  {
    id: 'j_07',
    cases: ['TH2'],
    terms: ['mat nuoc do c', 'phac do c', 'phac do a', 'phac do b'],
    displayTerm: 'mất nước độ C / phác đồ A-B-C',
    plainMeaning: 'mức độ mất nước nặng nhất, cần cấp cứu truyền dịch ngay',
    explainedByKeywords: ['mat nuoc nang nhat', 'muc do nang', 'can truyen dich ngay', 'nang nhat'],
    patientConfusedReply: 'Phác đồ hay độ C là nặng hay nhẹ hả bác sĩ, tôi không rành mấy mức độ này?',
  },
  {
    id: 'j_05b',
    cases: ['TH2'],
    terms: ['roi loan tri giac'],
    displayTerm: 'rối loạn tri giác',
    plainMeaning: 'bé lờ đờ, ngủ gà, gọi khó tỉnh',
    explainedByKeywords: ['lo do', 'ngu ga', 'goi kho tinh', 'met la', 'li bi'],
    patientConfusedReply: 'Rối loạn tri giác nghĩa là sao hả bác sĩ, có phải bé đang lờ đờ khó tỉnh không ạ?',
  },
  // TH4
  {
    id: 'j_09',
    cases: ['TH4'],
    terms: ['dong dac nhu mo phoi', 'dong dac phoi', 'ton thuong dong dac', 'nhu mo phoi'],
    displayTerm: 'đông đặc nhu mô phổi',
    plainMeaning: 'vùng phổi bị ứ dịch và mủ thay vì chứa không khí như bình thường',
    explainedByKeywords: ['u dich', 'chua mu', 'tu dich', 'khong con khi', 'mo tren phim', 'vung phoi', 'thit phoi'],
    patientConfusedReply: 'Đông đặc nhu mô phổi nghe ghê quá, là phổi tôi bị cứng lại à bác sĩ?',
  },
  {
    id: 'j_10',
    cases: ['TH4'],
    terms: ['khang sinh duong tinh mach', 'khang sinh tinh mach'],
    displayTerm: 'kháng sinh đường tĩnh mạch',
    plainMeaning: 'tiêm hoặc truyền thuốc diệt vi khuẩn trực tiếp vào mạch máu',
    explainedByKeywords: ['tiem thuoc', 'truyen thuoc', 'vao mach mau', 'vao mau', 'truyen khang sinh', 'ngam nhanh'],
    patientConfusedReply: 'Kháng sinh đường tĩnh mạch là phải tiêm truyền vào mạch máu chứ không uống được ạ?',
  },
  {
    id: 'j_11',
    cases: ['TH4'],
    terms: ['suy ho hap'],
    displayTerm: 'suy hô hấp',
    plainMeaning: 'phổi không cung cấp đủ oxy, gây khó thở nặng',
    explainedByKeywords: ['thieu oxy', 'khong tho du', 'kho tho nang', 'kho tho du doi', 'phoi bi ngop', 'ngop tho'],
    patientConfusedReply: 'Suy hô hấp là tôi sắp không thở được nữa hả bác sĩ?',
  },
  {
    id: 'j_12',
    cases: ['TH4', 'TH10'],
    terms: ['nhiem khuan huyet', 'nhiem trung huyet', 'soc nhiem khuan', 'soc nhiem trung'],
    displayTerm: 'nhiễm khuẩn huyết / sốc nhiễm trùng',
    plainMeaning: 'vi khuẩn lan vào máu gây nguy hiểm toàn thân',
    explainedByKeywords: ['vao mau', 'nhiem trung mau', 'lan vao mau', 'lan khap co the', 'tut huyet ap'],
    patientConfusedReply: 'Nhiễm khuẩn huyết là bị làm sao ạ, có phải máu bị nhiễm độc không bác sĩ?',
  },
  {
    id: 'j_14',
    cases: ['TH4'],
    terms: ['tran dich mang phoi'],
    displayTerm: 'tràn dịch màng phổi',
    plainMeaning: 'có nước hoặc dịch tụ quanh phổi',
    explainedByKeywords: ['co nuoc', 'tich nuoc', 'dong nuoc', 'u dich quanh phoi', 'lop mang boc'],
    patientConfusedReply: 'Tràn dịch màng phổi là trong phổi tôi có nước ạ?',
  },
  // TH5
  {
    id: 'j_15',
    cases: ['TH5'],
    terms: ['can lech'],
    displayTerm: 'can lệch',
    plainMeaning: 'xương đã bắt đầu liền lại nhưng bị cong, không thẳng trục',
    explainedByKeywords: ['lien lech', 'lien khong thang', 'lien bi cong', 'xuong bi cong', 'lien o tu the', 'dinh lech', 'khong thang truc', 'tuc la', 'nghia la'],
    patientConfusedReply: 'Can lệch là bị làm sao hả bác sĩ, xương con tôi không liền được à?',
  },
  {
    id: 'j_17',
    cases: ['TH5'],
    terms: ['di lech thu phat', 'di lech'],
    displayTerm: 'di lệch thứ phát',
    plainMeaning: 'hai đầu xương bị trượt/xê dịch ra khỏi vị trí thẳng hàng ban đầu',
    explainedByKeywords: ['xe dich', 'truot khoi', 'lech vi tri', 'khong thang hang', 'lech dan', 'lech lai', 'chong len nhau'],
    patientConfusedReply: 'Di lệch là xương nó chạy đi đâu rồi hả bác sĩ?',
  },
  {
    id: 'j_18',
    cases: ['TH5'],
    terms: ['ket hop xuong'],
    displayTerm: 'kết hợp xương',
    plainMeaning: 'phẫu thuật nắn thẳng và dùng dụng cụ cố định hai đầu xương lại',
    explainedByKeywords: ['nan thang', 'co dinh xuong', 'giu xuong thang', 'nep vit', 'dinh y te', 'co dinh chac'],
    patientConfusedReply: 'Kết hợp xương là bác sĩ làm cách gì với tay cháu ạ?',
  },
  {
    id: 'j_20',
    cases: ['TH5'],
    terms: ['chen ep khoang'],
    displayTerm: 'chèn ép khoang',
    plainMeaning: 'sưng nề quá mức trong cẳng tay làm tắc mạch máu nuôi tay',
    explainedByKeywords: ['chen mach mau', 'tac mau nuoi', 'sung qua cang', 'giam tuoi mau'],
    patientConfusedReply: 'Chèn ép khoang là biến chứng gì nghe lạ quá bác sĩ?',
  },
  {
    id: 'j_21',
    cases: ['TH5'],
    terms: ['dong dinh noi tuy', 'nep vit'],
    displayTerm: 'đóng đinh nội tủy / nẹp vít',
    plainMeaning: 'đặt dụng cụ y tế nhỏ giúp giữ xương thẳng trong lúc liền',
    explainedByKeywords: ['thanh kim loai', 'nep giu xuong', 'co dinh ben trong', 'dung cu y te', 'giu xuong thang'],
    patientConfusedReply: 'Đóng đinh nội tủy hay nẹp vít là phải đặt sắt vào tay cháu ạ?',
  },
  // TH7
  {
    id: 'j_22',
    cases: ['TH7'],
    terms: ['song cau khuan lau', 'neisseria gonorrhoeae'],
    displayTerm: 'song cầu khuẩn lậu',
    plainMeaning: 'loại vi khuẩn gây ra bệnh lậu',
    explainedByKeywords: ['vi khuan gay benh lau', 'con vi khuan', 'vi khuan lau'],
    patientConfusedReply: 'Song cầu khuẩn lậu là tên con vi khuẩn gây bệnh này đúng không bác sĩ?',
  },
  {
    id: 'j_23',
    cases: ['TH7'],
    terms: ['stis', 'std'],
    displayTerm: 'STIs / STD',
    plainMeaning: 'bệnh lây truyền qua đường tình dục',
    explainedByKeywords: ['lay qua quan he', 'duong tinh duc', 'gan gui vo chong'],
    patientConfusedReply: 'STIs là viết tắt của bệnh gì vậy bác sĩ?',
  },
  {
    id: 'j_24',
    cases: ['TH7'],
    terms: ['khang khang sinh'],
    displayTerm: 'kháng kháng sinh',
    plainMeaning: 'vi khuẩn đã nhờn thuốc nên thuốc thông thường không diệt được',
    explainedByKeywords: ['nhon thuoc', 'li thuoc', 'khong con tac dung', 'thuoc thong thuong khong', 'khong diet duoc'],
    patientConfusedReply: 'Kháng kháng sinh nghĩa là giờ không có thuốc nào chữa được nữa ạ?',
  },
  {
    id: 'j_25',
    cases: ['TH7'],
    terms: ['viem vung chau', 'viem mao tinh', 'pid'],
    displayTerm: 'viêm vùng chậu / viêm mào tinh',
    plainMeaning: 'nhiễm trùng lan sâu vào cơ quan sinh sản bên trong',
    explainedByKeywords: ['co quan sinh san', 'duong sinh san', 'nhiem trung lan sau', 'viem ben trong', 'tac voi trung'],
    patientConfusedReply: 'Viêm vùng chậu hay viêm mào tinh là bị ở chỗ nào vậy bác sĩ?',
  },
  {
    id: 'j_26',
    cases: ['TH7'],
    terms: ['vo sinh thu phat'],
    displayTerm: 'vô sinh thứ phát',
    plainMeaning: 'khó có con hoặc ảnh hưởng khả năng sinh sản về sau',
    explainedByKeywords: ['kho co con', 'anh huong sinh san', 'viec co con', 'kha nang co con'],
    patientConfusedReply: 'Vô sinh thứ phát là sao bác sĩ, nghĩa là tôi không có con được nữa à?',
  },
  {
    id: 'j_28',
    cases: ['TH7'],
    terms: ['hieu ung bong ban', 'tai nhiem cheo'],
    displayTerm: 'hiệu ứng bóng bàn / tái nhiễm chéo',
    plainMeaning: 'hai vợ chồng lây đi lây lại bệnh cho nhau nếu chỉ một người chữa',
    explainedByKeywords: ['lay di lay lai', 'lay qua lay lai', 'lay nguoc lai'],
    patientConfusedReply: 'Tái nhiễm chéo hay hiệu ứng bóng bàn là như thế nào vậy bác sĩ?',
  },
  // TH10
  {
    id: 'j_30',
    cases: ['TH10'],
    terms: ['viem phuc mac'],
    displayTerm: 'viêm phúc mạc',
    plainMeaning: 'ruột thừa vỡ làm mủ lan ra khắp ổ bụng gây nhiễm trùng rất nguy hiểm',
    explainedByKeywords: ['nhiem trung o bung', 'nhiem trung khap o bung', 'khap o bung', 'nhiem trung bung', 'mu lan khap bung', 'tran mu', 'mang bung', 'tran ra o bung'],
    patientConfusedReply: 'Viêm phúc mạc là bị làm sao bác sĩ, nghe nguy hiểm quá?',
  },
  {
    id: 'j_31',
    cases: ['TH10'],
    terms: ['ap xe ruot thua'],
    displayTerm: 'áp xe ruột thừa',
    plainMeaning: 'ổ mủ hình thành quanh ruột thừa bị viêm vỡ',
    explainedByKeywords: ['o mu', 'tu mu', 'boc mu'],
    patientConfusedReply: 'Áp xe ruột thừa nghĩa là chỗ đó có mủ rồi ạ?',
  },
  {
    id: 'j_34',
    cases: ['TH10'],
    terms: ['gay me noi khi quan'],
    displayTerm: 'gây mê nội khí quản',
    plainMeaning: 'cho ngủ sâu hoàn toàn và hỗ trợ thở an toàn trong lúc mổ',
    explainedByKeywords: ['ngu sau', 'ngu em', 'khong biet dau', 'ho tro tho'],
    patientConfusedReply: 'Gây mê nội khí quản nghe ghê quá, là đặt ống vào cổ họng em à bác sĩ?',
  },
  {
    id: 'j_35',
    cases: ['TH10'],
    terms: ['dieu tri bao ton'],
    displayTerm: 'điều trị bảo tồn',
    plainMeaning: 'chỉ dùng thuốc mà không phẫu thuật',
    explainedByKeywords: ['chi dung thuoc', 'khong mo', 'khong phau thuat', 'uong thuoc theo doi'],
    patientConfusedReply: 'Điều trị bảo tồn nghĩa là chỉ dùng thuốc không mổ đúng không ạ?',
  },
  {
    id: 'j_36',
    cases: ['TH10'],
    terms: ['ban tac ruot'],
    displayTerm: 'bán tắc ruột',
    plainMeaning: 'ruột bị dính hoặc cản trở đường tiêu hóa sau mổ',
    explainedByKeywords: ['dinh ruot', 'tac duong tieu hoa', 'ruot bi dinh'],
    patientConfusedReply: 'Bán tắc ruột là sao bác sĩ, làm sao để tránh ạ?',
  },
];

export interface JargonDetectionHit {
  entry: MedicalJargonEntry;
  matchedTerm: string;
}

export interface JargonCheckResult {
  unexplainedHits: JargonDetectionHit[];
  newlyExplainedIds: string[];
}

/**
 * Phát hiện các thuật ngữ chuyên ngành BS dùng trong tin nhắn MÀ CHƯA có giải thích đời thường đi kèm.
 * - Nếu BS đã giải thích thuật ngữ đó ở lượt trước (`alreadyExplainedIds`) -> KHÔNG bao giờ phạt khi nhắc lại ở phần tóm tắt!
 * - Mỗi thuật ngữ chỉ bị gắn cờ tối đa 1 lần trong cả phiên (`alreadyFlaggedIds`).
 */
export function checkMedicalJargon(
  doctorMessage: string,
  caseCode: Station2CaseCode,
  alreadyFlaggedIds: ReadonlySet<string>,
  alreadyExplainedIds: ReadonlySet<string> = new Set(),
): JargonCheckResult {
  const norm = normalizeAnswer(doctorMessage);
  if (!norm) return { unexplainedHits: [], newlyExplainedIds: [] };
  const padded = ` ${norm} `;
  const unexplainedHits: JargonDetectionHit[] = [];
  const newlyExplainedIds: string[] = [];

  // Dấu hiệu BS đang chủ động giải thích ("tức là", "nghĩa là", "nói dễ hiểu", "nói đơn giản")
  const hasExplicitExplainMarker =
    /\b(?:tuc la|nghia la|noi de hieu|noi don gian|co nghia la|hieu don gian)\b/.test(norm);

  for (const entry of STATION2_JARGON_DICTIONARY) {
    if (!entry.cases.includes(caseCode)) continue;
    if (alreadyExplainedIds.has(entry.id)) continue;

    let matchedTerm: string | null = null;
    for (const term of entry.terms) {
      if (padded.includes(` ${term} `)) {
        matchedTerm = term;
        break;
      }
    }
    if (!matchedTerm) continue;

    const explained = entry.explainedByKeywords.some((kw) =>
      padded.includes(` ${kw} `),
    );
    const wordCount = norm.split(' ').filter(Boolean).length;
    if (explained || (hasExplicitExplainMarker && wordCount >= 14)) {
      newlyExplainedIds.push(entry.id);
      continue;
    }

    if (!alreadyFlaggedIds.has(entry.id)) {
      unexplainedHits.push({ entry, matchedTerm });
    }
  }

  return { unexplainedHits, newlyExplainedIds };
}

export function detectUnexplainedJargon(
  doctorMessage: string,
  caseCode: Station2CaseCode,
  alreadyFlaggedIds: ReadonlySet<string>,
  alreadyExplainedIds: ReadonlySet<string> = new Set(),
): JargonDetectionHit[] {
  return checkMedicalJargon(
    doctorMessage,
    caseCode,
    alreadyFlaggedIds,
    alreadyExplainedIds,
  ).unexplainedHits;
}
