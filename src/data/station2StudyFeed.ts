import type { Station2CaseCode } from '../utils/station2Jargon';

export interface Station2ClinicalLinkRow {
  detail: string;
  meaning: string;
}

export interface Station2StudyQA {
  question: string;
  coreKnowledge: string;
  plainLanguage: string;
  source: string;
}

export interface Station2JargonCardRow {
  avoidTerm: string;
  plainAlternative: string;
  whyChange: string;
}

export interface Station2DoDontRow {
  doSay: string;
  dontSay: string;
}

export interface Station2TrapCard {
  title: string;
  howToAvoid: string;
}

export interface Station2SampleTurn {
  role: 'BS' | 'NB';
  text: string;
  stepTag?: string;
}

export interface Station2StudyFeed {
  caseId: string;
  code: Station2CaseCode;
  shortTitle: string;
  listener: string;
  pronouns: string;
  initialEmotion: string;
  mainDiagnosis: string;
  mandatoryAction: string;
  vitalMessage: string;
  priorityTip1Deep: string;
  priorityTip2Balanced: string;
  sources: ReadonlyArray<string>;
  verifyNotes: ReadonlyArray<string>;
  clinicalLinks: ReadonlyArray<Station2ClinicalLinkRow>;
  naturalProgression: ReadonlyArray<string>;
  quickQA: ReadonlyArray<Station2StudyQA>;
  jargonTable: ReadonlyArray<Station2JargonCardRow>;
  doDontList: ReadonlyArray<Station2DoDontRow>;
  redFlags: ReadonlyArray<string>;
  careAndPrevention: ReadonlyArray<string>;
  classicTraps: ReadonlyArray<Station2TrapCard>;
  sampleScript: ReadonlyArray<Station2SampleTurn>;
}

export const STATION2_STUDY_FEEDS: Record<Station2CaseCode, Station2StudyFeed> = {
  TH2: {
    caseId: 's2_th2_tieu_chay_nhi',
    code: 'TH2',
    shortTitle: 'TH2 · Tiêu chảy cấp mất nước nặng (Trẻ 24 tháng)',
    listener: 'Bố/mẹ (người nhà) của bệnh nhi B (24 tháng tuổi)',
    pronouns: 'Bác sĩ / Em – Anh / Chị (gọi bệnh nhi là bé / cháu)',
    initialEmotion: 'Lo lắng, hoang mang, bức xúc/nghi ngờ vì sao không truyền dịch từ đầu',
    mainDiagnosis: 'Tiêu chảy cấp diễn tiến từ mất nước nhẹ sang mất nước nặng sau 4 giờ theo dõi',
    mandatoryAction: 'Nhập viện & chuyển phác đồ truyền dịch tĩnh mạch ngay, theo dõi sát dấu hiệu sinh tồn',
    vitalMessage:
      'Bù nước đường uống (oresol) lúc đầu khi trẻ còn tỉnh & uống được là hoàn toàn đúng phác đồ an toàn; sau 4h trẻ mệt li bì nên chuyển truyền dịch ngay là kịp thời để cứu trẻ.',
    priorityTip1Deep:
      'Tập trung sâu vào lý do chuyển phác đồ (mất nước nhẹ → uống oresol an toàn, tránh đau/xâm lấn → sau 4h mất nước nặng & li bì → bắt buộc truyền dịch ngay).',
    priorityTip2Balanced:
      'Kết hợp (1) Lý do chuyển phác đồ truyền dịch + (2) Dinh dưỡng/pha oresol đúng cách & dấu hiệu theo dõi khi truyền dịch cho trẻ.',
    sources: [
      'Bộ Y tế Việt Nam (2009), Hướng dẫn xử trí tiêu chảy ở trẻ em (IMCI/WHO)',
      'Đại học Y Hà Nội, Bài giảng Nhi khoa (Tập 1) — Tiêu chảy cấp ở trẻ em',
      'WHO (2005), The Treatment of Diarrhoea',
    ],
    verifyNotes: [
      'Thời gian theo dõi đánh giá lại lâm sàng và thời gian bù dịch phác đồ C thay đổi theo mức độ đáp ứng thực tế [Cần kiểm chứng theo phác đồ cơ sở].',
    ],
    clinicalLinks: [
      { detail: 'Trẻ 24 tháng tuổi, sốt 38°C, tiêu chảy', meaning: 'Nhiễm trùng đường tiêu hóa cấp ở trẻ nhỏ — nhóm rất nhạy cảm với mất nước.' },
      { detail: 'Ban đầu mất nước nhẹ (hạ sốt, chườm ấm, uống oresol)', meaning: 'Đúng phác đồ chuẩn WHO/Bộ Y tế: ưu tiên đường uống khi trẻ còn tỉnh táo, uống được.' },
      { detail: 'Sau 4 tiếng: tiêu chảy nhiều hơn, mệt, li bì', meaning: 'Báo động đỏ của mất nước nặng — lượng nước mất qua phân vượt quá khả năng uống bù.' },
      { detail: 'Chuyển phác đồ truyền dịch', meaning: 'Bắt buộc bù nước & muối trực tiếp vào mạch máu để ngăn ngừa sốc.' },
    ],
    naturalProgression: [
      'Nước và muối khoáng cạn kiệt nhanh làm máu cô đặc, tim phải đập rất nhanh để bù trừ.',
      'Trẻ có nguy cơ rơi vào tụt huyết áp (sốc giảm thể tích), chân tay lạnh, không còn nước tiểu.',
      'Rối loạn điện giải nặng có thể dẫn đến co giật, hôn mê, đe dọa tính mạng.',
    ],
    quickQA: [
      {
        question: 'Tại sao không truyền dịch ngay từ đầu?',
        coreKnowledge: 'Khi trẻ mất nước nhẹ và còn uống được, oresol an toàn, hấp thu tự nhiên, tránh đau khi lấy ven và tránh rủi ro truyền dịch không cần thiết.',
        plainLanguage: 'Lúc mới vào bé còn tỉnh táo và uống được nên uống oresol là cách an toàn nhất, đỡ đau cho bé và tránh rủi ro không cần thiết khi truyền sớm ạ.',
        source: 'Bộ Y tế; WHO',
      },
      {
        question: 'Tại sao uống oresol rồi mà sau 4 tiếng vẫn nặng lên?',
        coreKnowledge: 'Tốc độ mất nước qua phân nhanh hơn lượng nước trẻ uống bù vào, diễn tiến bệnh ở trẻ nhỏ rất nhanh.',
        plainLanguage: 'Ruột bé đang mất nước qua phân nhanh hơn lượng bé uống vào nên sau 4 tiếng chuyển sang mất nước nặng, bác sĩ đổi sang truyền dịch ngay là rất kịp thời ạ.',
        source: 'ĐH Y Hà Nội; Nelson Pediatrics',
      },
      {
        question: 'Truyền dịch xong bé có hết tiêu chảy ngay không?',
        coreKnowledge: 'Truyền dịch bù nước & muối để cứu nguy, không phải thuốc cầm tiêu chảy tức thì; ruột cần vài ngày hồi phục.',
        plainLanguage: 'Truyền dịch giúp nạp nhanh nước và muối vào máu cho bé tỉnh táo, an toàn trước; còn đi ngoài sẽ giảm dần sau vài ngày khi ruột hồi phục ạ.',
        source: 'Bài giảng Nhi khoa — ĐH Y Hà Nội',
      },
      {
        question: 'Có nên dùng thuốc cầm tiêu chảy hay bắt trẻ nhịn ăn không?',
        coreKnowledge: 'Không dùng thuốc cầm tiêu chảy cho trẻ nhỏ; không bắt nhịn ăn hay kiêng khem quá mức.',
        plainLanguage: 'Tuyệt đối không dùng thuốc cầm tiêu chảy và không bắt bé nhịn ăn ạ; khi bé tỉnh vẫn tiếp tục cho bú mẹ và ăn cháo mềm chia nhiều bữa nhỏ.',
        source: 'Bộ Y tế; WHO',
      },
    ],
    jargonTable: [
      { avoidTerm: 'Sốc giảm thể tích', plainAlternative: 'Cơ thể cạn kiệt nước, tụt sức/tụt huyết áp nguy hiểm', whyChange: 'Người nhà không hiểu khái niệm thể tích tuần hoàn.' },
      { avoidTerm: 'Rối loạn điện giải', plainAlternative: 'Thiếu hụt các chất muối khoáng quan trọng', whyChange: 'Giúp hiểu vì sao cần oresol/dịch truyền chứ không chỉ nước lọc.' },
      { avoidTerm: 'Rối loạn tri giác', plainAlternative: 'Lờ đờ, ngủ gà, gọi khó tỉnh', whyChange: 'Mô tả đúng hình ảnh người nhà đang thấy ở con.' },
      { avoidTerm: 'Truyền dịch đường tĩnh mạch', plainAlternative: 'Truyền nước biển trực tiếp vào mạch máu', whyChange: 'Ngôn ngữ quen thuộc, dễ hình dung.' },
      { avoidTerm: 'Phác đồ A / B / C', plainAlternative: 'Mức độ nhẹ (uống bù nước) → mức độ nặng (truyền dịch)', whyChange: 'Tránh mã hóa chuyên môn gây khó hiểu.' },
    ],
    doDontList: [
      { doSay: 'Tôi rất hiểu sự lo lắng của anh/chị khi thấy bé mệt hơn sau 4 tiếng theo dõi.', dontSay: 'Bệnh trẻ con nó thế, anh/chị bình tĩnh đi, đừng làm ầm lên.' },
      { doSay: 'Lúc đầu bé còn uống được nên uống oresol là an toàn nhất; giờ bé chuyển nặng nên truyền dịch ngay là rất kịp thời.', dontSay: 'Tại anh/chị cho bé uống ít oresol quá nên bé mới nặng lên!' },
      { doSay: 'Mời anh/chị ở lại làm thủ tục nhập viện để điều dưỡng thiết lập đường truyền ngay cho bé.', dontSay: 'Nếu sợ bé đau thì cứ bế về nhà đút thêm oresol theo dõi tiếp.' },
    ],
    redFlags: [
      'Trẻ ngày càng lờ đờ, li bì, gọi không mở mắt hoặc khó đánh thức.',
      'Nôn ói liên tục mọi thứ uống vào hoặc đi ngoài phân có máu.',
      'Tay chân lạnh, thở nhanh, co giật hoặc không đi tiểu nhiều giờ.',
      'Chỗ kim truyền bị sưng phồng, đỏ da → báo điều dưỡng ngay, không tự chỉnh tốc độ giọt truyền.',
    ],
    careAndPrevention: [
      'Dinh dưỡng: Khi trẻ tỉnh và uống lại được, pha oresol đúng tỷ lệ trên gói với nước đun sôi để nguội, cho uống từng thìa; tiếp tục bú mẹ/ăn mềm chia nhỏ bữa, tránh nước ngọt nhiều đường.',
      'Phòng lây phân–miệng: Rửa tay xà phòng sau khi thay bỉm và trước khi cho ăn, xử lý tã bẩn sạch, ăn chín uống sôi.',
      'Chăm sóc sốt: Mặc đồ thoáng mát, chườm nước ấm (không chườm đá lạnh hay cồn).',
    ],
    classicTraps: [
      { title: 'Bẫy phòng thủ / đổ lỗi người nhà', howToAvoid: 'Ghi nhận cảm xúc lo lắng trước, giải thích cơ chế diễn tiến khách quan.' },
      { title: 'Quên trả lời trực diện "vì sao ban đầu không truyền"', howToAvoid: 'Nêu đủ 2 vế: lúc đầu nhẹ uống oresol an toàn + sau 4h mất nước nặng buộc truyền.' },
      { title: 'Quên dặn dinh dưỡng & dấu hiệu theo dõi khi truyền', howToAvoid: 'Chốt rõ không kiêng quá mức, không tự chỉnh dây truyền và báo ngay nếu bất thường.' },
    ],
    sampleScript: [
      { role: 'BS', stepTag: 'Chào & xác nhận', text: 'Chào anh/chị, tôi là bác sĩ trực tiếp thăm khám cho bé hôm nay. Anh/chị xác nhận giúp tôi đây là bé B, 24 tháng tuổi đúng không ạ?' },
      { role: 'NB', text: 'Dạ đúng rồi bác sĩ. Nhìn bé mệt lả đi thế này tôi lo quá!' },
      { role: 'BS', stepTag: 'Đồng cảm & sẵn sàng', text: 'Tôi rất hiểu cảm giác sốt ruột của anh/chị lúc này. Sau khi khám lại cho bé, tôi muốn trao đổi kỹ về tình trạng hiện tại và hướng xử trí. Anh/chị đã sẵn sàng nghe chưa ạ?' },
      { role: 'NB', text: 'Dạ bác sĩ cứ nói luôn giúp tôi với.' },
      { role: 'BS', stepTag: 'Chẩn đoán & điều trị', text: 'Lúc mới vào bé sốt 38°C, tiêu chảy mức mất nước nhẹ. Nhưng sau 4 tiếng theo dõi, bé đi ngoài nhiều hơn, mệt và li bì — bé đã chuyển sang tiêu chảy cấp mất nước nặng. Bây giờ bắt buộc phải nhập viện truyền dịch trực tiếp vào mạch máu để bù nước muối kịp thời. Khi bé tỉnh lại, mình vẫn cho bé bú mẹ, ăn cháo mềm và rửa tay sạch để tránh lây.' },
      { role: 'BS', stepTag: 'Tóm tắt & mời hỏi', text: 'Tóm lại bé đang mất nước nặng và cần truyền dịch ngay tại viện. Anh/chị có băn khoăn gì muốn hỏi không ạ?' },
      { role: 'NB', stepTag: 'Câu hỏi xoáy gốc', text: 'Sao lúc mới vào bác sĩ không truyền dịch cho cháu ngay từ đầu đi, để giờ cháu mệt lả thế này rồi mới truyền?' },
      { role: 'BS', stepTag: 'Trả lời câu xoáy', text: 'Tôi hiểu băn khoăn của anh/chị. Lúc mới vào bé mới mất nước nhẹ, còn tỉnh táo và uống được nên theo phác đồ chuẩn, uống oresol là an toàn nhất, tránh đau khi lấy ven và tránh rủi ro truyền dịch không cần thiết. Nhưng tiêu chảy ở trẻ diễn tiến rất nhanh, sau 4 tiếng lượng nước mất nhiều hơn lượng uống nên bé chuyển mất nước nặng, lúc này truyền dịch là chỉ định bắt buộc và kịp thời nhất ạ.' },
      { role: 'NB', stepTag: 'Câu hỏi phát sinh', text: 'Thế truyền dịch xong bé có hết tiêu chảy ngay không, và lúc bé tỉnh tôi có cho ăn cháo uống sữa được không?' },
      { role: 'BS', text: 'Truyền dịch giúp bù nước cứu nguy trước, tiêu chảy sẽ giảm dần khi ruột hồi phục. Khi bé tỉnh anh/chị vẫn cho bú mẹ và ăn cháo mềm bình thường, chỉ tránh nước ngọt nhiều đường và nhớ không tự chỉnh dây truyền nhé.' },
      { role: 'BS', stepTag: 'Teach-back', text: 'Để yên tâm tôi đã giải thích rõ, anh/chị có thể nhắc lại giúp tôi tình trạng hiện tại của bé và việc cần làm ngay bây giờ không ạ?' },
      { role: 'NB', text: 'Dạ bé bị tiêu chảy chuyển mất nước nặng nên phải nhập viện truyền dịch ngay, vẫn cho ăn mềm khi tỉnh và báo điều dưỡng nếu bất thường ạ.' },
      { role: 'BS', stepTag: 'Kết thúc đúng', text: 'Đúng rồi ạ. Cảm ơn anh/chị đã phối hợp, mời anh/chị ra bàn hành chính làm thủ tục nhập viện để điều dưỡng đặt đường truyền ngay cho bé nhé.' },
    ],
  },

  TH4: {
    caseId: 's2_th4_viem_phoi_thuy',
    code: 'TH4',
    shortTitle: 'TH4 · Viêm phổi thùy cần nhập viện (NB 40 tuổi)',
    listener: 'Người bệnh B (40 tuổi, đang bận nhiều công việc)',
    pronouns: 'Bác sĩ / Em – Anh / Chị',
    initialEmotion: 'Chủ quan, sốt ruột vì công việc, muốn xin đơn thuốc về nhà uống',
    mainDiagnosis: 'Viêm phổi thùy (sốt cao, ho khạc đờm, đau tức ngực)',
    mandatoryAction: 'Nhập viện điều trị ngay (kháng sinh đường tiêm/truyền, hạ sốt, long đờm, theo dõi hô hấp)',
    vitalMessage:
      'Viêm phổi thùy là nhiễm trùng nặng ở một vùng lớn của phổi, dễ diễn tiến khó thở nặng (suy hô hấp) hoặc nhiễm trùng máu; nhập viện sớm sẽ khỏi nhanh hơn để quay lại làm việc an toàn.',
    priorityTip1Deep:
      'Tập trung sâu vào lý do bắt buộc nhập viện ngay & nguy cơ biến chứng nếu chỉ uống thuốc ở nhà (suy hô hấp, tràn dịch màng phổi, nhiễm trùng máu).',
    priorityTip2Balanced:
      'Kết hợp (1) Lý do phải nhập viện điều trị kháng sinh tại viện + (2) Phòng tránh lây nhiễm qua đường hô hấp (đeo khẩu trang, che miệng khi ho) & nghỉ ngơi.',
    sources: [
      'Bộ Y tế Việt Nam (2020), Hướng dẫn chẩn đoán và điều trị viêm phổi mắc phải cộng đồng ở người lớn',
      'Đại học Y Hà Nội, Bệnh học Nội khoa (Tập 1) — Viêm phổi thùy',
      'IDSA/ATS Guidelines (2019), Community-acquired Pneumonia',
    ],
    verifyNotes: [
      'Thời gian nằm viện và liệu trình kháng sinh trung bình (khoảng 5–7 ngày) phụ thuộc đáp ứng lâm sàng từng người [Cần kiểm chứng].',
    ],
    clinicalLinks: [
      { detail: 'Sốt cao', meaning: 'Phản ứng viêm và nhiễm trùng cấp tính mạnh trong cơ thể.' },
      { detail: 'Ho khạc đờm', meaning: 'Đường thở và các túi khí trong phổi bị ứ đọng dịch viêm và vi khuẩn.' },
      { detail: 'Đau tức ngực', meaning: 'Ổ viêm rộng ở một thùy phổi, thường kích thích màng phổi.' },
      { detail: 'Chẩn đoán Viêm phổi thùy, cần nhập viện', meaning: 'Nhiễm trùng nặng cần kháng sinh tích cực và theo dõi oxy/nhịp thở sát.' },
    ],
    naturalProgression: [
      'Ổ viêm lan rộng làm phổi không lấy đủ oxy, dẫn đến khó thở dữ dội (suy hô hấp).',
      'Vi khuẩn có thể lan vào máu gây nhiễm trùng máu, tụt huyết áp nguy hiểm tính mạng.',
      'Biến chứng tại phổi như tụ nước quanh phổi (tràn dịch màng phổi), nằm viện dài ngày hơn nhiều.',
    ],
    quickQA: [
      {
        question: 'Tại sao không kê đơn thuốc về nhà uống tạm mấy hôm?',
        coreKnowledge: 'Viêm phổi thùy có thể diễn tiến nặng nhanh; thuốc uống tại nhà không theo dõi được hô hấp và hấp thu chậm hơn tiêm truyền.',
        plainLanguage: 'Cả một vùng lớn của phổi đang bị nhiễm trùng nặng; về nhà uống thuốc rất dễ trở nặng đột ngột gây khó thở hoặc nhiễm trùng máu nguy hiểm ạ.',
        source: 'Bộ Y tế (2020)',
      },
      {
        question: 'Viêm phổi thùy có lây cho vợ con không?',
        coreKnowledge: 'Tác nhân gây viêm phổi có thể phát tán qua giọt bắn khi ho, hắt hơi.',
        plainLanguage: 'Bệnh có thể lây qua giọt bắn khi ho, hắt hơi nên anh/chị cần đeo khẩu trang, che miệng khi ho và rửa tay thường xuyên để bảo vệ gia đình nhé.',
        source: 'CDC Pneumonia Prevention',
      },
      {
        question: 'Nằm viện khoảng bao lâu?',
        coreKnowledge: 'Phụ thuộc đáp ứng kháng sinh (thường đánh giá lại sau 48–72 giờ, trung bình 5–7 ngày [Cần kiểm chứng]).',
        plainLanguage: 'Thời gian nằm viện tùy đáp ứng thuốc của cơ thể, thông thường khoảng 5 đến 7 ngày nếu tiến triển tốt ạ.',
        source: 'Bộ Y tế (2020)',
      },
    ],
    jargonTable: [
      { avoidTerm: 'Đông đặc nhu mô phổi', plainAlternative: 'Vùng phổi bị ứ đầy dịch viêm và mủ thay vì không khí', whyChange: 'Tránh gây cảm giác mơ hồ "phổi bị cứng".' },
      { avoidTerm: 'Suy hô hấp', plainAlternative: 'Phổi bị ngộp, khó thở nặng không lấy đủ oxy', whyChange: 'Dễ hình dung ngay sự nguy hiểm.' },
      { avoidTerm: 'Nhiễm khuẩn huyết', plainAlternative: 'Vi khuẩn lan vào máu đi khắp cơ thể (nhiễm trùng máu)', whyChange: 'Tránh thuật ngữ nặng nề khó hiểu.' },
      { avoidTerm: 'Kháng sinh đường tĩnh mạch', plainAlternative: 'Truyền thuốc diệt vi khuẩn trực tiếp vào mạch máu cho ngấm nhanh', whyChange: 'Giúp hiểu khác biệt với thuốc viên uống ở nhà.' },
    ],
    doDontList: [
      { doSay: 'Tôi rất hiểu anh/chị đang bận nhiều việc gấp, nhưng nhập viện sớm giúp khỏi nhanh hơn để quay lại làm việc an toàn.', dontSay: 'Công việc quan trọng hay mạng sống quan trọng hơn?' },
      { doSay: 'Anh/chị có thể gọi điện bàn giao việc cho đồng nghiệp và bệnh viện hỗ trợ giấy xác nhận nằm viện nhé.', dontSay: 'Nếu bận quá thì tôi kê đơn thuốc uống tạm 3 ngày rồi vào sau.' },
      { doSay: 'Anh/chị nhớ đeo khẩu trang và che miệng khi ho để bảo vệ người xung quanh.', dontSay: 'Không nhập viện thì tự ký giấy chịu trách nhiệm đi.' },
    ],
    redFlags: [
      'Khó thở tăng lên, thở gấp hoặc hụt hơi khi nói chuyện.',
      'Đau tức ngực dữ dội hơn khi hít sâu hoặc ho.',
      'Sốt cao liên tục không hạ, rét run, vã mồ hôi lạnh.',
      'Môi hoặc đầu ngón tay tím tái, choáng váng, mệt lả.',
    ],
    careAndPrevention: [
      'Phòng lây hô hấp (ưu tiên): Đeo khẩu trang, che miệng bằng khăn giấy khi ho, không khạc nhổ bừa bãi, rửa tay xà phòng.',
      'Nghỉ ngơi & dinh dưỡng: Nghỉ tại giường, uống nhiều nước ấm làm loãng đờm, ăn mềm đủ chất.',
      'Tránh tuyệt đối thuốc lá và rượu bia; không tự mua thuốc ức chế ho uống kèm.',
    ],
    classicTraps: [
      { title: 'Nhượng bộ kê đơn cho về nhà', howToAvoid: 'Kiên quyết giữ chỉ định nhập viện vì an toàn tính mạng.' },
      { title: 'Dạy đời / so sánh tiền bạc với mạng sống', howToAvoid: 'Đồng cảm với áp lực công việc trước, gợi ý gọi điện bàn giao & giấy xác nhận nằm viện.' },
      { title: 'Quên dặn phòng lây hô hấp', howToAvoid: 'Nhớ nhắc đeo khẩu trang, che miệng khi ho vì đây là bệnh lây qua đường hô hấp.' },
    ],
    sampleScript: [
      { role: 'BS', stepTag: 'Chào & xác nhận', text: 'Chào anh/chị, tôi là bác sĩ trực tiếp thăm khám cho anh/chị hôm nay. Anh/chị là B, 40 tuổi đúng không ạ?' },
      { role: 'NB', text: 'Dạ đúng rồi bác sĩ. Từ hôm qua sốt cao, ho với đau ngực quá nhưng ở công ty còn nhiều việc gấp lắm.' },
      { role: 'BS', stepTag: 'Đồng cảm & sẵn sàng', text: 'Nghe anh/chị kể là thấy rất mệt rồi. Hiện đã có đủ kết quả khám và xét nghiệm, tôi muốn trao đổi kỹ với anh/chị. Anh/chị đã sẵn sàng nghe chưa ạ?' },
      { role: 'NB', text: 'Dạ bác sĩ nói nhanh giúp tôi với.' },
      { role: 'BS', stepTag: 'Chẩn đoán & điều trị', text: 'Với triệu chứng sốt cao, ho khạc đờm, đau tức ngực và kết quả khám/xét nghiệm, anh/chị bị viêm phổi thùy — nghĩa là cả một vùng lớn của phổi đang bị nhiễm trùng nặng. Anh/chị cần nhập viện ngay hôm nay để truyền kháng sinh, hạ sốt, long đờm và theo dõi sát nhịp thở. Ngoài ra anh/chị nhớ đeo khẩu trang, che miệng khi ho để tránh lây cho người nhà.' },
      { role: 'BS', stepTag: 'Tóm tắt & mời hỏi', text: 'Tóm lại anh/chị bị viêm phổi thùy và có chỉ định nhập viện ngay. Anh/chị có thắc mắc hay lo lắng gì không ạ?' },
      { role: 'NB', stepTag: 'Câu hỏi xoáy gốc', text: 'Phải nhập viện ngay hả bác sĩ? Tôi nhiều việc lắm, bác sĩ kê đơn thuốc về nhà uống tạm, xong việc tôi sắp xếp vào viện sau được không?' },
      { role: 'BS', stepTag: 'Trả lời câu xoáy', text: 'Tôi rất hiểu công việc của anh/chị đang rất gấp, nhưng tôi không thể kê đơn cho về nhà được. Viêm phổi thùy có thể trở nặng rất nhanh gây khó thở nặng (suy hô hấp), tràn dịch màng phổi hoặc nhiễm trùng máu đe dọa tính mạng. Nhập viện sớm giúp cắt sốt nhanh hơn để sớm quay lại làm việc an toàn; bệnh viện cũng sẽ cấp giấy xác nhận nằm viện cho cơ quan ạ.' },
      { role: 'NB', stepTag: 'Câu hỏi phát sinh', text: 'Thế tôi phải nằm viện khoảng bao lâu và bệnh có lây cho vợ con không bác sĩ?' },
      { role: 'BS', text: 'Thời gian nằm viện tùy đáp ứng thuốc, thường khoảng 5–7 ngày nếu tiến triển tốt. Bệnh có thể lây qua giọt bắn khi ho nên anh/chị đeo khẩu trang, rửa tay thường xuyên và uống nhiều nước ấm, bỏ thuốc lá rượu bia nhé.' },
      { role: 'BS', stepTag: 'Teach-back', text: 'Để chắc chắn mọi thông tin đã rõ, anh/chị có thể nhắc lại giúp tôi chẩn đoán của mình và việc cần làm ngay bây giờ không ạ?' },
      { role: 'NB', text: 'Dạ tôi bị viêm phổi thùy, cần nhập viện ngay để điều trị kháng sinh và theo dõi, đeo khẩu trang tránh lây và gọi báo công ty ạ.' },
      { role: 'BS', stepTag: 'Kết thúc đúng', text: 'Chính xác rồi ạ. Cảm ơn anh/chị, bây giờ mời anh/chị ra quầy tiếp đón làm thủ tục nhập viện ngay nhé.' },
    ],
  },

  TH5: {
    caseId: 's2_th5_gay_cang_tay_can_lech',
    code: 'TH5',
    shortTitle: 'TH5 · Can lệch 2 xương cẳng tay phải (Trẻ 12 tuổi)',
    listener: 'Bố/mẹ (gia đình) của người bệnh A (12 tuổi)',
    pronouns: 'Bác sĩ / Em – Anh / Chị (gọi bệnh nhi là cháu / bé)',
    initialEmotion: 'Lo lắng, bức xúc nghi ngờ BS huyện bó bột kém & băn khoăn chuyển tuyến trên',
    mainDiagnosis: 'Cẳng tay phải bị can lệch sau 30 ngày bó bột gãy kín 2 xương cẳng tay phải',
    mandatoryAction: 'Tư vấn phẫu thuật chỉnh trục kết hợp xương; tôn trọng & hỗ trợ nếu gia đình muốn chuyển tuyến trên',
    vitalMessage:
      'Can lệch có thể xảy ra do yếu tố khách quan (hết sưng làm lỏng bột, lực co kéo cơ mạnh) — không vội đổ lỗi đồng nghiệp tuyến trước; đồng thời minh bạch năng lực viện và tôn trọng quyền chuyển tuyến của gia đình.',
    priorityTip1Deep:
      'Tập trung sâu vào giải thích cơ chế can lệch khách quan + vì sao ở tuổi 12 cần phẫu thuật sớm để giữ chức năng xoay sấp–ngửa bàn tay.',
    priorityTip2Balanced:
      'Kết hợp (1) Cơ chế can lệch & chỉ định phẫu thuật chỉnh trục + (2) Chăm sóc, theo dõi đầu ngón tay và tập phục hồi chức năng sau mổ.',
    sources: [
      'Đại học Y Hà Nội, Bài giảng Chấn thương chỉnh hình — Gãy thân hai xương cẳng tay',
      'Rockwood and Wilkins’ Fractures in Children — Forearm fracture malunion',
      'Luật Khám bệnh, chữa bệnh Việt Nam (quyền lựa chọn cơ sở khám chữa bệnh)',
    ],
    verifyNotes: [
      'Thời gian liền xương vững sau phẫu thuật chỉnh trục (thường 6–8 tuần trở lên) tùy phương pháp cố định và tiến triển từng trẻ [Cần kiểm chứng].',
    ],
    clinicalLinks: [
      { detail: 'Trẻ 12 tuổi, gãy kín 2 xương cẳng tay phải, bó bột ở BV huyện', meaning: 'Gãy 2 xương cẳng tay rất dễ di lệch do nhiều nhóm cơ mạnh co kéo; bó bột ban đầu là xử trí hợp lý.' },
      { detail: 'Sau 30 ngày kiểm tra: cẳng tay cong nhiều → can lệch', meaning: 'Xương đã bắt đầu liền lại ở tư thế bị lệch trục, không thể nắn bằng tay thông thường nữa.' },
      { detail: 'Có chỉ định phẫu thuật', meaning: 'Tuổi 12 khả năng tự nắn thẳng của xương giảm; cần mổ chỉnh trục để tránh mất động tác xoay sấp–ngửa.' },
      { detail: 'Gia đình hỏi lỗi BS huyện & xin chuyển tuyến trên', meaning: 'Cần giữ y đức trung lập (không công kích đồng nghiệp) và tôn trọng quyền lựa chọn nơi điều trị của gia đình.' },
    ],
    naturalProgression: [
      'Cẳng tay biến dạng cong vẹo vĩnh viễn, ảnh hưởng thẩm mỹ và tâm lý học đường.',
      'Hạn chế xoay sấp – ngửa bàn tay (khó viết bài, cầm thìa, sinh hoạt và chơi thể thao).',
      'Đau khớp cổ tay/khuỷu tay về lâu dài do lệch trục cơ học.',
    ],
    quickQA: [
      {
        question: 'Có phải do bác sĩ huyện bó bột không tốt không?',
        coreKnowledge: 'Gãy 2 xương cẳng tay có nguy cơ di lệch thứ phát trong bột (tay hết sưng → bột lỏng, cơ cẳng tay co kéo mạnh, trẻ hiếu động). Không thể vội kết luận lỗi đồng nghiệp.',
        plainLanguage: 'Gãy hai xương cẳng tay rất dễ xê dịch lại trong bột khi tay xẹp sưng làm bột rộng ra cộng thêm lực cơ kéo mạnh; đây là biến chứng có thể gặp chứ không thể vội kết luận do tuyến trước bó không tốt ạ.',
        source: 'ĐH Y Hà Nội; Rockwood & Wilkins',
      },
      {
        question: 'Có nên xin chuyển lên tuyến trên không?',
        coreKnowledge: 'Quyền chọn cơ sở điều trị thuộc về gia đình; bác sĩ giải thích minh bạch năng lực viện hiện tại và sẵn sàng hỗ trợ giấy chuyển tuyến nếu gia đình muốn.',
        plainLanguage: 'Quyền lựa chọn hoàn toàn thuộc về gia đình. Bệnh viện chúng tôi đủ năng lực mổ ca này, nhưng nếu gia đình muốn lên tuyến trên cho yên tâm thì chúng tôi hoàn toàn tôn trọng và hỗ trợ làm giấy chuyển tuyến đầy đủ ạ.',
        source: 'Luật Khám bệnh, chữa bệnh',
      },
      {
        question: 'Tại sao không tháo bột nắn lại bằng tay mà phải mổ?',
        coreKnowledge: 'Sau 30 ngày can xương đã hình thành và cứng dần, không nắn ngoài được.',
        plainLanguage: 'Sau 1 tháng xương đã bắt đầu dính liền ở tư thế cong nên không nắn bằng tay được nữa, cần mổ tách chỗ dính lệch, đặt thẳng trục và cố định chắc lại ạ.',
        source: 'ĐH Y Hà Nội',
      },
    ],
    jargonTable: [
      { avoidTerm: 'Can lệch', plainAlternative: 'Xương đã liền nhưng liền bị cong, lệch trục', whyChange: 'Từ "can" rất dễ gây hiểu lầm với người thường.' },
      { avoidTerm: 'Di lệch thứ phát', plainAlternative: 'Xương bị xê dịch lệch dần bên trong bột sau khi hết sưng', whyChange: 'Giúp gia đình hiểu nguyên nhân khách quan.' },
      { avoidTerm: 'Kết hợp xương', plainAlternative: 'Mổ nắn thẳng và cố định chắc xương lại bằng nẹp/đinh y tế', whyChange: 'Giúp phụ huynh dễ hình dung cuộc mổ.' },
      { avoidTerm: 'Hạn chế sấp–ngửa', plainAlternative: 'Khó xoay úp hoặc lật ngửa bàn tay khi cầm nắm, viết bài', whyChange: 'Thấy rõ ảnh hưởng chức năng nếu không mổ.' },
    ],
    doDontList: [
      { doSay: 'Xương có thể xê dịch lại khi tay hết sưng làm lỏng bột nên chưa thể kết luận do tuyến trước bó không tốt ạ.', dontSay: 'Đúng là bệnh viện huyện bó bột ẩu quá nên tay cháu mới hỏng thế này!' },
      { doSay: 'Gia đình hoàn toàn có quyền chọn mổ tại đây hoặc chuyển tuyến trên, chúng tôi sẽ hỗ trợ thủ tục đầy đủ.', dontSay: 'Ở đây mổ tốt rồi, không cần chuyển tuyến đâu, tôi không ký giấy!' },
      { doSay: 'Cần chỉnh trục sớm để giữ chức năng xoay tay và học tập sau này cho cháu.', dontSay: 'Tay cháu chắc chắn bị tật suốt đời rồi.' },
    ],
    redFlags: [
      'Đầu ngón tay tê bì, kiến bò, mất cảm giác hoặc không cử động được.',
      'Đầu ngón tay tím tái, nhợt nhạt hoặc lạnh hơn tay bên kia.',
      'Đau nhức tăng dữ dội, căng tức cẳng tay.',
      '(Sau mổ): Vết mổ sưng nóng đỏ, chảy dịch/mủ hoặc trẻ sốt cao.',
    ],
    careAndPrevention: [
      'Không lây nhiễm vì là chấn thương xương.',
      'Trước mổ: nhịn ăn uống và làm xét nghiệm tiền phẫu theo hướng dẫn.',
      'Sau mổ: treo/kê cao tay giảm sưng, giữ vết mổ khô sạch, ăn đủ canxi/vitamin D, tập phục hồi chức năng theo lộ trình và tạm ngưng thể thao va chạm đến khi chụp phim xương liền vững.',
    ],
    classicTraps: [
      { title: 'Hùa theo gia đình chê bai BS tuyến huyện', howToAvoid: 'Giữ thái độ chuyên nghiệp, giải thích cơ chế di lệch thứ phát trong bột.' },
      { title: 'Cản trở hoặc né tránh câu hỏi chuyển tuyến', howToAvoid: 'Cung cấp thông tin khách quan về năng lực viện + tôn trọng quyền lựa chọn của gia đình.' },
      { title: 'Chỉ nói tay cong (thẩm mỹ) mà quên chức năng sấp–ngửa', howToAvoid: 'Nhấn mạnh việc xoay tay cầm bút, sinh hoạt cả đời của trẻ 12 tuổi.' },
    ],
    sampleScript: [
      { role: 'BS', stepTag: 'Chào & xác nhận', text: 'Chào anh/chị, tôi là bác sĩ khám cho cháu hôm nay. Đây là cháu A, 12 tuổi, đã bó bột 30 ngày ở bệnh viện huyện và anh/chị là bố mẹ cháu đúng không ạ?' },
      { role: 'NB', text: 'Dạ đúng rồi bác sĩ. Hôm nay kiểm tra thấy tay cháu cong hẳn đi, tôi hoảng quá!' },
      { role: 'BS', stepTag: 'Đồng cảm & sẵn sàng', text: 'Tôi rất hiểu sự lo lắng của anh/chị khi thấy tay con bị cong. Tôi muốn trao đổi rõ về kết quả kiểm tra và hướng xử lý sắp tới, anh/chị sẵn sàng nghe chưa ạ?' },
      { role: 'NB', text: 'Dạ bác sĩ nói giúp gia đình tôi với.' },
      { role: 'BS', stepTag: 'Chẩn đoán & điều trị', text: 'Sau 30 ngày bó bột gãy kín 2 xương cẳng tay phải, kiểm tra thấy cẳng tay cháu cong nhiều và được chẩn đoán can lệch — tức là xương đã bắt đầu liền nhưng liền ở tư thế bị cong, không thẳng trục. Ở tuổi 12 xương không tự thẳng lại được, nên cháu có chỉ định phẫu thuật nắn thẳng trục và cố định lại xương để sau này xoay tay, viết bài bình thường.' },
      { role: 'BS', stepTag: 'Tóm tắt & mời hỏi', text: 'Tóm lại tay cháu bị can lệch và cần phẫu thuật chỉnh trục sớm. Anh/chị có băn khoăn gì muốn hỏi không ạ?' },
      { role: 'NB', stepTag: '2 câu hỏi xoáy gốc', text: 'Có phải do bác sĩ ở huyện bó bột không tốt nên tay cháu mới cong thế không? Và gia đình tôi có nên xin chuyển cháu lên tuyến trên khám lại và mổ không?' },
      { role: 'BS', stepTag: 'Trả lời 2 câu xoáy', text: 'Tôi rất hiểu băn khoăn của gia đình. Thứ nhất, gãy 2 xương cẳng tay rất dễ bị xê dịch lại trong bột khi tay hết sưng làm bột lỏng và do cơ cẳng tay co kéo mạnh, nên đây là biến chứng có thể gặp chứ không thể vội kết luận do tuyến trước bó không tốt. Thứ hai, quyền chọn nơi điều trị thuộc về gia đình: bệnh viện chúng tôi đủ năng lực mổ chỉnh trục cho cháu, nhưng nếu gia đình muốn chuyển tuyến trên cho yên tâm, tôi hoàn toàn tôn trọng và sẽ hỗ trợ làm giấy chuyển tuyến kèm đầy đủ phim chụp ạ.' },
      { role: 'NB', stepTag: 'Câu hỏi phát sinh', text: 'Mổ xong bao lâu cháu đi học, chơi thể thao lại được và chăm sóc thế nào ạ?' },
      { role: 'BS', text: 'Cháu có thể đi học lại sớm khi ổn định, còn thể thao mạnh cần tạm ngưng chờ chụp phim xương liền chắc (thường 6–8 tuần trở lên). Sau mổ cần giữ vết mổ khô sạch, kê cao tay, theo dõi đầu ngón tay tê/tím và ăn đủ canxi, tập phục hồi chức năng theo hướng dẫn ạ.' },
      { role: 'BS', stepTag: 'Teach-back', text: 'Để chắc chắn tôi đã truyền đạt rõ, anh/chị có thể nhắc lại tình trạng của cháu và hướng xử trí sắp tới được không ạ?' },
      { role: 'NB', text: 'Dạ tay cháu bị can lệch cần mổ chỉnh trục sớm; gia đình tôi có thể chọn mổ ở đây hoặc chuyển tuyến trên, và chú ý chăm sóc theo dõi tay sau mổ ạ.' },
      { role: 'BS', stepTag: 'Kết thúc đúng', text: 'Đúng rồi ạ. Cảm ơn anh/chị, gia đình bàn bạc nhanh rồi báo bàn hành chính làm thủ tục nhập viện mổ hoặc giấy chuyển tuyến sớm cho cháu nhé.' },
    ],
  },

  TH7: {
    caseId: 's2_th7_benh_lau',
    code: 'TH7',
    shortTitle: 'TH7 · Bệnh lậu (NB 35 tuổi, đã kết hôn, chưa có con)',
    listener: 'Người bệnh X (35 tuổi, đã có gia đình nhưng chưa có con)',
    pronouns: 'Bác sĩ / Em – Anh / Chị',
    initialEmotion: 'Ngại ngùng, xấu hổ, lo lắng lây cho vợ/chồng và sợ ảnh hưởng việc có con',
    mainDiagnosis: 'Bệnh lậu (đau hạ vị, tiểu buốt, nước tiểu trắng đục; đã tự uống KS 1 tuần không đỡ)',
    mandatoryAction: 'Điều trị kháng sinh đúng phác đồ đặc hiệu của bác sĩ, ngừng tự mua thuốc, kiêng quan hệ & vận động vợ/chồng khám điều trị đồng thời, tái khám đúng hẹn',
    vitalMessage:
      'Bảo mật tuyệt đối & không phán xét; bệnh lậu có thể chữa khỏi hoàn toàn nếu dùng đúng phác đồ sớm, nhưng bắt buộc kiêng quan hệ và điều trị đồng thời cho cả vợ/chồng để tránh lây ngược và bảo vệ khả năng sinh con.',
    priorityTip1Deep:
      'Tập trung sâu vào phòng tránh lây nhiễm & điều trị đồng thời cho vợ/chồng (kèm trấn an bảo vệ khả năng sinh sản khi điều trị đúng phác đồ sớm).',
    priorityTip2Balanced:
      'Kết hợp (1) Phòng tránh lây nhiễm (kiêng quan hệ, điều trị song song bạn đời) + (2) Tuân thủ phác đồ đặc hiệu & tác hại của việc tự mua kháng sinh.',
    sources: [
      'Bộ Y tế Việt Nam (2021), Hướng dẫn chẩn đoán và điều trị các bệnh lây truyền qua đường tình dục',
      'CDC (2021), Sexually Transmitted Infections Treatment Guidelines — Gonococcal Infections',
      'WHO, Guidelines for the treatment of Neisseria gonorrhoeae',
    ],
    verifyNotes: [
      'Thời gian kiêng quan hệ sau hoàn thành điều trị (thường ít nhất 7 ngày sau khi cả hai xong thuốc và hết triệu chứng) và lịch tái khám kiểm tra [Cần kiểm chứng theo phác đồ cơ sở].',
    ],
    clinicalLinks: [
      { detail: 'Đau vùng hạ vị, tiểu buốt, nước tiểu trắng đục', meaning: 'Biểu hiện điển hình của viêm đường tiết niệu–sinh dục có mủ do vi khuẩn lậu.' },
      { detail: 'Tự mua kháng sinh uống 1 tuần không đỡ', meaning: 'Vi khuẩn lậu kháng nhiều kháng sinh thông thường; tự uống sai thuốc vừa không khỏi vừa dễ nhờn thuốc.' },
      { detail: 'Đã có gia đình, chưa có con', meaning: 'Cần giải đáp kỹ 2 nỗi lo cốt lõi: lây sang vợ/chồng và khả năng sinh sản.' },
      { detail: 'Chẩn đoán Bệnh lậu', meaning: 'Cần không gian kín đáo, cam kết bảo mật, thái độ trung lập không kỳ thị.' },
    ],
    naturalProgression: [
      'Nếu không chữa đúng/dứt điểm: vi khuẩn lan sâu gây viêm cơ quan sinh sản (viêm mào tinh hoàn ở nam, viêm vùng chậu/tắc vòi trứng ở nữ).',
      'Biến chứng kéo dài có thể gây khó có con hoặc vô sinh.',
      'Nếu chỉ một người chữa, hai vợ chồng sẽ lây đi lây lại mãi không khỏi.',
    ],
    quickQA: [
      {
        question: 'Có làm lây cho vợ/chồng không?',
        coreKnowledge: 'Có nguy cơ cao lây qua quan hệ tình dục không dùng bao cao su, kể cả khi bạn đời chưa có triệu chứng.',
        plainLanguage: 'Bệnh lây qua quan hệ tình dục nên có nguy cơ cao lây sang vợ/chồng. Cần kiêng quan hệ hoàn toàn và đưa vợ/chồng đi khám, điều trị cùng lúc để tránh lây ngược lại ạ.',
        source: 'Bộ Y tế (2021); CDC',
      },
      {
        question: 'Có ảnh hưởng đến việc có con không?',
        coreKnowledge: 'Có thể ảnh hưởng nếu để kéo dài hoặc chữa sai thuốc; nhưng nếu điều trị sớm đúng phác đồ thì chữa khỏi hoàn toàn và bảo vệ khả năng sinh sản.',
        plainLanguage: 'Nếu để lâu hoặc tự uống sai thuốc như tuần qua thì có thể gây viêm sâu ảnh hưởng việc có con. Nhưng nếu ngay bây giờ mình điều trị đúng phác đồ dứt điểm thì vẫn khỏi hẳn và bảo vệ tốt khả năng có con ạ.',
        source: 'CDC; Bộ Y tế',
      },
      {
        question: 'Tại sao uống kháng sinh 1 tuần ngoài hiệu không đỡ?',
        coreKnowledge: 'Vi khuẩn lậu có tỷ lệ kháng kháng sinh cao, cần phác đồ đặc hiệu của bác sĩ.',
        plainLanguage: 'Vi khuẩn lậu hiện rất lì với các thuốc kháng sinh thông thường ngoài hiệu thuốc, nên phải dùng đúng phác đồ đặc hiệu bác sĩ kê mới diệt sạch được ạ.',
        source: 'WHO; CDC',
      },
    ],
    jargonTable: [
      { avoidTerm: 'Song cầu khuẩn lậu', plainAlternative: 'Vi khuẩn gây bệnh lậu', whyChange: 'Không cần dùng tên vi sinh phức tạp.' },
      { avoidTerm: 'STIs', plainAlternative: 'Bệnh lây qua đường quan hệ tình dục', whyChange: 'Người thường không hiểu từ viết tắt tiếng Anh.' },
      { avoidTerm: 'Kháng kháng sinh', plainAlternative: 'Vi khuẩn đã nhờn thuốc / lì thuốc thông thường', whyChange: 'Giải thích trực quan lý do tự uống thuốc không đỡ.' },
      { avoidTerm: 'Viêm vùng chậu / mào tinh', plainAlternative: 'Viêm nhiễm lan sâu vào cơ quan sinh sản bên trong', whyChange: 'Gắn trực tiếp với câu hỏi về việc có con.' },
      { avoidTerm: 'Tái nhiễm chéo / hiệu ứng bóng bàn', plainAlternative: 'Hai vợ chồng lây đi lây lại bệnh cho nhau', whyChange: 'Hiểu ngay vì sao phải chữa đồng thời.' },
    ],
    doDontList: [
      { doSay: 'Mọi thông tin khám chữa bệnh của anh/chị đều được bảo mật tuyệt đối, chúng tôi không phán xét.', dontSay: 'Anh/chị đi chơi bời không lành mạnh ở đâu mà mắc bệnh xã hội thế?' },
      { doSay: 'Nếu chữa đúng phác đồ ngay bây giờ thì bệnh khỏi hoàn toàn và bảo vệ được khả năng có con.', dontSay: 'Bệnh này chắc chắn 100% bị vô sinh rồi!' },
      { doSay: 'Bắt buộc kiêng quan hệ và đưa vợ/chồng đi khám điều trị cùng để tránh lây ngược lại.', dontSay: 'Để tôi gọi thẳng vợ/chồng anh vào nói luôn!' },
    ],
    redFlags: [
      'Dùng hết thuốc theo đơn nhưng vẫn còn tiểu buốt, ra dịch mủ hoặc nước tiểu đục.',
      'Đau bụng dưới dữ dội hơn, sốt cao, ớn lạnh.',
      'Sưng, nóng, đỏ, đau vùng bìu/tinh hoàn (ở nam).',
    ],
    careAndPrevention: [
      'An toàn tình dục (bắt buộc): Kiêng quan hệ hoàn toàn cho tới khi cả hai vợ chồng điều trị xong, hết triệu chứng và tái khám; sau này sử dụng bao cao su an toàn.',
      'Khám & điều trị đồng thời cho vợ/chồng (kể cả khi chưa có triệu chứng).',
      'Uống nhiều nước lọc giảm buốt rát, giữ vệ sinh vùng kín sạch, không dùng chung đồ lót/khăn ẩm, kiêng rượu bia và tái khám đúng hẹn.',
    ],
    classicTraps: [
      { title: 'Kỳ thị, tra hỏi đời tư, phán xét đạo đức', howToAvoid: 'Cam kết bảo mật ngay từ đầu, giữ giọng hoàn toàn trung lập, tôn trọng.' },
      { title: 'Hù dọa chắc chắn vô sinh hoặc trấn an sai "không ảnh hưởng gì"', howToAvoid: 'Nói cân bằng 2 vế: để muộn có nguy cơ ảnh hưởng, chữa đúng sớm sẽ khỏi và bảo vệ khả năng sinh sản.' },
      { title: 'Quên dặn khám & điều trị đồng thời cho vợ/chồng', howToAvoid: 'Luôn giải thích lây đi lây lại nếu chỉ chữa một người.' },
    ],
    sampleScript: [
      { role: 'BS', stepTag: 'Chào & xác nhận', text: 'Chào anh/chị, mời anh/chị ngồi. Tôi là bác sĩ khám hôm nay, xin xác nhận anh/chị là X, 35 tuổi đúng không ạ?' },
      { role: 'NB', text: 'Dạ đúng rồi bác sĩ... Mấy hôm nay tôi đau bụng dưới, tiểu buốt lại thấy nước tiểu trắng đục nên lo quá.' },
      { role: 'BS', stepTag: 'Đồng cảm & bảo mật', text: 'Tôi rất hiểu cảm giác lo lắng và e ngại của anh/chị. Anh/chị yên tâm mọi thông tin trao đổi hôm nay đều được bảo mật tuyệt đối và tôi không hề phán xét. Anh/chị đã sẵn sàng nghe kết quả chưa ạ?' },
      { role: 'NB', text: 'Dạ bác sĩ cứ nói giúp tôi.' },
      { role: 'BS', stepTag: 'Chẩn đoán & điều trị', text: 'Với triệu chứng đau hạ vị, tiểu buốt, nước tiểu trắng đục và kết quả khám/xét nghiệm, anh/chị mắc bệnh lậu — là bệnh nhiễm khuẩn đường sinh dục lây chủ yếu qua đường tình dục. Việc tự uống kháng sinh 1 tuần không đỡ là do vi khuẩn lậu hay nhờn thuốc ngoài hiệu. Tin tốt là bệnh chữa khỏi hoàn toàn bằng phác đồ kháng sinh đặc hiệu của bác sĩ; anh/chị cần tuân thủ đúng đơn, kiêng quan hệ hoàn toàn và đưa vợ/chồng đi khám điều trị cùng.' },
      { role: 'BS', stepTag: 'Tóm tắt & mời hỏi', text: 'Tóm lại anh/chị bị bệnh lậu, có thể chữa khỏi bằng thuốc đặc hiệu, cần kiêng quan hệ và điều trị cùng vợ/chồng. Anh/chị có điều gì lo lắng muốn hỏi không ạ?' },
      { role: 'NB', stepTag: '2 câu hỏi xoáy gốc', text: 'Tôi sợ quá... Liệu tôi có làm lây bệnh cho vợ/chồng tôi không? Và vợ chồng tôi chưa có con, bệnh này có ảnh hưởng đến việc có con không bác sĩ?' },
      { role: 'BS', stepTag: 'Trả lời 2 câu xoáy', text: 'Tôi hiểu nỗi lo lớn nhất của anh/chị. Thứ nhất, bệnh có nguy cơ cao lây qua quan hệ tình dục nên rất cần chia sẻ thẳng thắn để vợ/chồng cùng đi khám và điều trị đồng thời (dù chưa có triệu chứng) nhằm tránh lây ngược lại. Thứ hai, nếu để kéo dài hoặc tự uống sai thuốc thì có thể gây viêm sâu đường sinh sản ảnh hưởng đến việc có con; nhưng nếu ngay bây giờ mình điều trị đúng phác đồ và dứt điểm thì có thể khỏi hoàn toàn và bảo vệ khả năng sinh sản của hai vợ chồng ạ.' },
      { role: 'NB', stepTag: 'Câu hỏi phát sinh', text: 'Thế tôi phải kiêng quan hệ bao lâu và sinh hoạt ở nhà cần lưu ý gì ạ?' },
      { role: 'BS', text: 'Cần kiêng quan hệ hoàn toàn cho đến khi cả hai vợ chồng uống xong đủ phác đồ, hết hẳn triệu chứng và tái khám kiểm tra. Ở nhà anh/chị uống nhiều nước lọc, giữ vệ sinh sạch, không dùng chung đồ lót và kiêng rượu bia nhé.' },
      { role: 'BS', stepTag: 'Teach-back', text: 'Để yên tâm tôi đã dặn đủ, anh/chị có thể nhắc lại những việc quan trọng nhất cần làm sau hôm nay được không ạ?' },
      { role: 'NB', text: 'Dạ tôi bị bệnh lậu, dùng đúng thuốc bác sĩ kê chứ không tự mua ngoài, kiêng quan hệ hoàn toàn, đưa vợ/chồng đi khám điều trị cùng và tái khám đúng hẹn ạ.' },
      { role: 'BS', stepTag: 'Kết thúc đúng', text: 'Rất đầy đủ rồi ạ. Cảm ơn anh/chị, mời anh/chị cầm đơn đi nhận thuốc điều trị ngay hôm nay và nhớ lịch tái khám nhé.' },
    ],
  },

  TH10: {
    caseId: 's2_th10_viem_ruot_thua_cap',
    code: 'TH10',
    shortTitle: 'TH10 · Viêm ruột thừa cấp giờ 12 (Sinh viên 22 tuổi)',
    listener: 'Người bệnh T (22 tuổi, sinh viên, vào viện lúc nửa đêm)',
    pronouns: 'Bác sĩ / Anh / Chị – Em (hoặc Bạn)',
    initialEmotion: 'Sợ mổ, lo lắng kỳ thi học kỳ ngày mai, xin tiêm KS giảm đau về nhà',
    mainDiagnosis: 'Viêm ruột thừa cấp giờ thứ 12 (đau quanh rốn → hố chậu phải, sốt nhẹ, buồn nôn, siêu âm xác định)',
    mandatoryAction: 'Nhập viện phẫu thuật cắt ruột thừa nội soi cấp cứu ngay trong đêm, nhịn ăn uống hoàn toàn, cấp giấy xác nhận nằm viện xin hoãn thi',
    vitalMessage:
      'Viêm ruột thừa cấp giờ 12 là cấp cứu ngoại khoa không thể trì hoãn vì nguy cơ vỡ ruột thừa gây nhiễm trùng ổ bụng nguy hiểm tính mạng; bệnh viện cấp giấy xác nhận để xin hoãn thi, còn tính mạng không thể chờ.',
    priorityTip1Deep:
      'Tập trung sâu vào tính cấp cứu của mốc giờ 12 & nguy cơ vỡ ruột thừa nếu tiêm giảm đau về đi thi (kèm giải pháp thực tế: giấy xác nhận nhập viện nộp trường xin hoãn thi).',
    priorityTip2Balanced:
      'Kết hợp (1) Nguy cơ vỡ ruột thừa nếu trì hoãn + trấn an mổ nội soi nhẹ nhàng (gây mê không đau, sẹo nhỏ) + (2) Dặn nhịn ăn uống hoàn toàn trước mổ & cấp giấy xác nhận hoãn thi.',
    sources: [
      'Đại học Y Hà Nội, Bài giảng Bệnh học Ngoại khoa — Viêm ruột thừa cấp',
      'Bộ Y tế Việt Nam, Hướng dẫn chẩn đoán và điều trị một số bệnh lý ngoại khoa tiêu hóa',
      'WSES Jerusalem Guidelines (2020), Acute Appendicitis',
    ],
    verifyNotes: [
      'Thời gian xuất viện sau mổ nội soi chưa biến chứng (thường 2–4 ngày) và mốc vỡ ruột thừa thay đổi theo cơ địa từng người [Cần kiểm chứng].',
    ],
    clinicalLinks: [
      { detail: 'Đau âm ỉ quanh rốn chuyển dần xuống hố chậu phải', meaning: 'Di chuyển điểm đau kinh điển của viêm ruột thừa cấp.' },
      { detail: 'Sốt nhẹ, buồn nôn + siêu âm xác định giờ thứ 12', meaning: 'Ruột thừa đang sưng viêm tiến triển, nguy cơ hoại tử và vỡ tăng dần theo từng giờ.' },
      { detail: 'Chỉ định mổ cắt ruột thừa nội soi cấp cứu', meaning: 'Tiêu chuẩn vàng xử trí triệt để, vết mổ nhỏ, hồi phục nhanh khi chưa vỡ.' },
      { detail: 'Xin tiêm KS giảm đau về nhà đi thi ngày mai', meaning: 'Cực kỳ nguy hiểm vì thuốc giảm đau che lấp triệu chứng trong khi ruột thừa có thể vỡ bất cứ lúc nào.' },
    ],
    naturalProgression: [
      'Ruột thừa sưng căng, hoại tử rồi vỡ tung làm mủ và dịch bẩn tràn khắp ổ bụng (viêm phúc mạc).',
      'Gây nhiễm trùng máu, sốc nhiễm trùng đe dọa trực tiếp tính mạng.',
      'Nếu để vỡ mới mổ thì ca mổ phức tạp hơn nhiều, có thể phải mổ mở vết lớn và nằm viện dài ngày.',
    ],
    quickQA: [
      {
        question: 'Tại sao không tiêm giảm đau về thi ngày mai xong quay lại mổ?',
        coreKnowledge: 'Thuốc giảm đau chỉ che lấp triệu chứng, không làm hết viêm; mốc giờ 12 nguy cơ vỡ ruột thừa rất cao.',
        plainLanguage: 'Thuốc giảm đau chỉ làm em tạm quên cơn đau chứ ruột thừa vẫn sưng mủ ngầm và có thể vỡ bất cứ lúc nào ngay trong phòng thi, gây nhiễm trùng ổ bụng nguy hiểm tính mạng em ạ.',
        source: 'ĐH Y Hà Nội; Sabiston Surgery',
      },
      {
        question: 'Mổ xong em bị rớt môn vì bỏ thi ngày mai thì sao?',
        coreKnowledge: 'Bệnh viện cấp giấy chứng nhận nằm viện / phẫu thuật cấp cứu hợp lệ để nộp trường xin hoãn thi / thi bổ sung.',
        plainLanguage: 'Bệnh viện sẽ cấp đầy đủ giấy xác nhận nhập viện mổ cấp cứu để em nộp phòng đào tạo xin hoãn thi và thi bổ sung theo quy chế trường, em yên tâm nhé.',
        source: 'Thực hành giao tiếp lâm sàng',
      },
      {
        question: 'Mổ nội soi có đau và sẹo to không?',
        coreKnowledge: 'Gây mê toàn thân nên không đau lúc mổ; chỉ có vài vết rạch rất nhỏ, hồi phục nhanh (2–4 ngày [Cần kiểm chứng]).',
        plainLanguage: 'Em được gây mê ngủ sâu nên lúc mổ hoàn toàn không đau; mổ nội soi chỉ rạch vài lỗ rất nhỏ trên bụng, ít đau sau mổ và hồi phục nhanh lắm.',
        source: 'Bộ Y tế',
      },
    ],
    jargonTable: [
      { avoidTerm: 'Viêm phúc mạc', plainAlternative: 'Ruột thừa vỡ làm mủ tràn khắp ổ bụng gây nhiễm trùng nặng', whyChange: 'Sinh viên ngoài ngành y không hiểu "phúc mạc".' },
      { avoidTerm: 'Phẫu thuật nội soi', plainAlternative: 'Mổ qua vài lỗ rất nhỏ có camera hỗ trợ, không rạch đường dài', whyChange: 'Giảm nỗi sợ "mổ phanh bụng".' },
      { avoidTerm: 'Gây mê nội khí quản', plainAlternative: 'Gây mê cho ngủ sâu hoàn toàn không đau và hỗ trợ thở an toàn', whyChange: 'Tránh gây hoảng sợ đặt ống cổ họng.' },
      { avoidTerm: 'Hố chậu phải', plainAlternative: 'Vùng bụng dưới bên phải', whyChange: 'Dễ hình dung vị trí đau.' },
    ],
    doDontList: [
      { doSay: 'Tôi rất hiểu em đang sợ mổ và lo cho kỳ thi ngày mai, nhưng bệnh viện sẽ cấp giấy xác nhận mổ cấp cứu để em xin hoãn thi.', dontSay: 'Thi rớt hay chết em chọn đi?' },
      { doSay: 'Tuyệt đối không tiêm giảm đau về nhà vì sẽ che lấp triệu chứng trong khi ruột thừa có thể vỡ rất nguy hiểm.', dontSay: 'Thôi anh tiêm mũi giảm đau cho về thi xong mai quay lại mổ nhé.' },
      { doSay: 'Từ bây giờ em nhịn ăn uống hoàn toàn để chuẩn bị gây mê mổ an toàn nhé.', dontSay: 'Đói quá thì cứ uống hộp sữa hay ăn cái bánh đi rồi mổ.' },
    ],
    redFlags: [
      'Trước mổ: Đau bụng đột ngột tăng dữ dội lan khắp bụng, bụng cứng, sốt cao rét run, nôn nhiều → báo ngay.',
      'Sau mổ: Sốt cao, đau bụng tăng dần, vết mổ sưng đỏ chảy dịch, chướng bụng không xì hơi được.',
    ],
    careAndPrevention: [
      'Không lây nhiễm vì là bệnh lý ngoại khoa tại chỗ.',
      'Trước mổ (bắt buộc): Nhịn ăn và nhịn uống hoàn toàn ngay từ bây giờ để gây mê an toàn (tránh trào ngược sặc phổi).',
      'Sau mổ: Đi lại nhẹ nhàng sớm khi tỉnh táo để tránh dính ruột; chỉ ăn lỏng dần (cháo, súp) khi đã xì hơi được theo chỉ định bác sĩ.',
    ],
    classicTraps: [
      { title: 'Quên giải quyết nỗi lo kỳ thi ngày mai', howToAvoid: 'Chủ động nhắc bệnh viện cấp giấy xác nhận mổ cấp cứu để nộp trường xin hoãn thi.' },
      { title: 'Hù dọa thô bạo khiến sinh viên hoảng loạn hơn', howToAvoid: 'Đồng cảm nỗi sợ trước, trấn an mổ nội soi nhẹ nhàng, vết nhỏ, hồi phục nhanh.' },
      { title: 'Quên dặn nhịn ăn uống hoàn toàn trước mổ', howToAvoid: 'Chốt rõ dặn nhịn ăn uống ngay sau khi NB đồng ý nhập viện mổ.' },
    ],
    sampleScript: [
      { role: 'BS', stepTag: 'Chào & xác nhận', text: 'Chào em, tôi là bác sĩ trực cấp cứu đêm nay. Em là T, 22 tuổi, sinh viên đúng không? Đêm nay em vào viện một mình hay có ai đi cùng không?' },
      { role: 'NB', text: 'Dạ đúng rồi bác sĩ, em đi một mình. Bụng em đau xuống dưới bên phải với buồn nôn quá ạ.' },
      { role: 'BS', stepTag: 'Đồng cảm & sẵn sàng', text: 'Đau bụng vào viện giữa đêm một mình thế này chắc em rất mệt và lo. Hiện đã có kết quả khám và siêu âm bụng, em đã sẵn sàng nghe tôi trao đổi chưa?' },
      { role: 'NB', text: 'Dạ vâng, bác sĩ nói đi ạ.' },
      { role: 'BS', stepTag: 'Chẩn đoán & điều trị', text: 'Cơn đau quanh rốn chuyển xuống bụng dưới bên phải kèm sốt nhẹ, buồn nôn và kết quả siêu âm xác định em bị viêm ruột thừa cấp giờ thứ 12 — nghĩa là đoạn ruột thừa đang bị sưng viêm cấp tính. Hướng xử trí an toàn nhất là phẫu thuật cắt ruột thừa nội soi cấp cứu ngay trong đêm nay. Mổ nội soi có gây mê nên không đau, chỉ rạch vài lỗ nhỏ và hồi phục rất nhanh.' },
      { role: 'BS', stepTag: 'Tóm tắt & mời hỏi', text: 'Tóm lại em bị viêm ruột thừa cấp giờ 12 và cần mổ nội soi cấp cứu ngay đêm nay. Em có điều gì lo lắng muốn hỏi không?' },
      { role: 'NB', stepTag: 'Câu hỏi xoáy gốc', text: 'Em sợ mổ lắm bác sĩ ơi! Ngày mai em có kỳ thi học kỳ quan trọng, bác sĩ tiêm kháng sinh giảm đau cho em về nhà nghỉ để mai đi thi, thi xong em quay lại mổ được không ạ?' },
      { role: 'BS', stepTag: 'Trả lời câu xoáy', text: 'Tôi rất hiểu em vừa sợ mổ vừa lo cho kỳ thi ngày mai. Nhưng tôi không thể đồng ý tiêm giảm đau cho em về được vì thuốc giảm đau chỉ che lấp triệu chứng trong khi ruột thừa giờ thứ 12 rất dễ vỡ ra gây nhiễm trùng khắp ổ bụng (viêm phúc mạc) đe dọa tính mạng. Về kỳ thi, bệnh viện sẽ cấp giấy xác nhận nhập viện mổ cấp cứu đầy đủ để em nộp trường xin hoãn thi và thi bổ sung nhé.' },
      { role: 'NB', stepTag: 'Câu hỏi phát sinh', text: 'Dạ nếu có giấy hoãn thi thì em yên tâm ở lại mổ ạ. Thế từ giờ đến lúc mổ em uống chút nước được không, và nằm viện mấy ngày ạ?' },
      { role: 'BS', text: 'Từ bây giờ em phải nhịn ăn và nhịn uống hoàn toàn để gây mê an toàn nhé. Nếu mổ sớm chưa vỡ, thường khoảng 2–4 ngày là em khỏe ra viện; sau mổ xì hơi được sẽ ăn loãng dần và tập đi lại nhẹ sớm.' },
      { role: 'BS', stepTag: 'Teach-back', text: 'Để yên tâm em đã nắm rõ, em nhắc lại giúp tôi tình trạng của mình và những việc cần làm ngay bây giờ nhé?' },
      { role: 'NB', text: 'Dạ em bị viêm ruột thừa cấp giờ 12, cần mổ nội soi cấp cứu ngay đêm nay không chờ thi ngày mai được, em phải nhịn ăn uống hoàn toàn, gọi người nhà/bạn hỗ trợ và xin giấy xác nhận nộp trường ạ.' },
      { role: 'BS', stepTag: 'Kết thúc đúng', text: 'Em nắm rất chính xác rồi. Em gọi điện báo gia đình hoặc bạn thân, rồi điều dưỡng sẽ đưa em làm thủ tục nhập viện chuyển mổ cấp cứu ngay nhé.' },
    ],
  },
};

export const STATION2_CASE_CODES: readonly Station2CaseCode[] = [
  'TH2',
  'TH4',
  'TH5',
  'TH7',
  'TH10',
] as const;
