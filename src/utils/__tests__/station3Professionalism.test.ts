import { describe, expect, it } from 'vitest';
import { PROFESSIONALISM_19, type TcnId } from '../../data/professionalism19';
import { getStation3CaseById, STATION3_CASES } from '../../data/station3Cases';
import {
  createInitialStation3State,
  detectEvidenceMatches,
  detectHandlingSplit,
  detectMentionedTcnIds,
  evaluateStation3State,
  EXAMINER_MOOD_META,
  isGibberishStation3Input,
  processStation3Message,
  STATION3_QUESTION_LIST,
  triggerStation3LowTimeWarning,
  triggerStation3Reminder,
} from '../station3Engine';

describe('Trạm 3 · 19 Tính chuyên nghiệp & Bộ chấm điểm', () => {
  it('đủ đúng 19/19 TCN không trùng ID, có đầy đủ dấu hiệu ĐÚNG/SAI & từ khóa', () => {
    expect(PROFESSIONALISM_19).toHaveLength(19);
    const ids = new Set(PROFESSIONALISM_19.map((t) => t.id));
    expect(ids.size).toBe(19);
    for (const [idx, t] of PROFESSIONALISM_19.entries()) {
      expect(t.order).toBe(idx + 1);
      expect(t.expectedSigns.length).toBeGreaterThan(0);
      expect(t.violationSigns.length).toBeGreaterThan(0);
      expect(t.recognitionKeywords.length).toBeGreaterThan(0);
    }
  });

  it('10 tình huống mới phủ kín 19/19 TCN và MỖI TCN đều là ★ nổi bật nhất ít nhất 1 lần', () => {
    expect(STATION3_CASES).toHaveLength(10);
    const covered = new Set<TcnId>();
    const top2Covered = new Set<TcnId>();

    for (const c of STATION3_CASES) {
      expect(c.expectedViolations.length).toBeGreaterThanOrEqual(5);
      expect(c.expectedViolations.length).toBeLessThanOrEqual(6);
      expect(c.top2Prominent).toHaveLength(2);
      expect(c.expectedViolations).toContain(c.top2Prominent[0]);
      expect(c.expectedViolations).toContain(c.top2Prominent[1]);
      expect(c.readingDurationSec).toBe(60);
      expect(c.examDurationSec).toBe(360);
      expect(c.sentences.length).toBeGreaterThanOrEqual(6);

      c.expectedViolations.forEach((id) => covered.add(id));
      c.top2Prominent.forEach((id) => top2Covered.add(id));
    }

    expect(covered.size).toBe(19);
    expect(top2Covered.size).toBe(19);
  });

  it('nhận diện tốt tên đầy đủ, viết tắt không dấu (bmtt) và số thứ tự bảng 19', () => {
    const k01 = getStation3CaseById('s3_k01_bao_mat_story')!;
    expect(detectMentionedTcnIds('tcn so 4, 10, 2, 3, 7, 11')).toEqual([
      'tcn_02',
      'tcn_03',
      'tcn_04',
      'tcn_07',
      'tcn_10',
      'tcn_11',
    ]);
    expect(detectMentionedTcnIds('sv vi pham bmtt va ton trong')).toEqual([
      'tcn_04',
      'tcn_10',
    ]);
    expect(
      detectEvidenceMatches(
        'lén chụp phiếu kết quả rõ họ tên năm sinh đăng story fb, ghi ngoan hiền thế',
        k01,
      ),
    ).toContain('tcn_04');
    expect(
      detectHandlingSplit(
        'truoc khi xay ra khong chup giay to bn, sau khi xay ra xoa story, bao bac si, xl bn chan thanh',
        k01,
      ),
    ).toMatchObject({ hasBefore: true, hasAfter: true });

    // Bắt lỗi thực tế trong ảnh test K04: "hoạt động nhóm" phải nhận diện ra Làm việc nhóm (tcn_16)!
    expect(detectMentionedTcnIds('hoạt động nhóm')).toContain('tcn_16');
    expect(detectMentionedTcnIds('lam vec nhom')).toContain('tcn_16');
    // Bỏ câu hỏi 6 cũ — chỉ còn đúng 4 câu hỏi gọn trên giao diện
    expect(STATION3_QUESTION_LIST).toHaveLength(4);
  });

  it('nhắc 1 lần khi còn dưới 1p30s & phản hồi thông minh khi thí sinh nêu TCN không có trong ca K04', () => {
    const k04 = getStation3CaseById('s3_k04_nhom_truong_ban_giao')!;
    let st = createInitialStation3State(k04);
    st = triggerStation3LowTimeWarning(st);
    expect(st.lowTimeWarned).toBe(true);
    expect(st.turns).toHaveLength(1);
    expect(st.turns[0].text).toMatch(/1 phút 30 giây/i);
    st = triggerStation3LowTimeWarning(st); // Không được nhắc lặp lần 2
    expect(st.turns).toHaveLength(1);

    const wrongInK04 = processStation3Message(st, 'bảo mật', 90);
    // Giám khảo trung lập: KHÔNG được tiết lộ "Bảo mật thông tin" là sai trong lúc thi!
    const wrongReply = wrongInK04.turns[wrongInK04.turns.length - 1].text;
    expect(wrongReply).not.toMatch(/Bảo mật thông tin/i);
    expect(wrongInK04.turns[wrongInK04.turns.length - 2].flags).toContain(
      'TCN vừa nêu không phải lỗi chính của ca này',
    );
    const rightInK04 = processStation3Message(wrongInK04, 'hoạt động nhóm', 110);
    expect(rightInK04.mentionedTcnIds).toContain('tcn_16');

    // Khi nói "EM KHÔNG BIẾT", giám khảo chỉ ghi nhận trung lập, không gợi ý
    const idkTurn = processStation3Message(rightInK04, 'EM KHÔNG BIẾT', 130);
    expect(idkTurn.turns[idkTurn.turns.length - 1].text).not.toMatch(/gợi ý nằm ngay/i);
  });

  it('vào thẳng examining, chờ ẩn 60–90s mới nhắc (tối đa 3 lần), chặn chuỗi gõ loạn & cho phép nói lại khi nhầm', () => {
    const k01 = getStation3CaseById('s3_k01_bao_mat_story')!;
    let st = createInitialStation3State(k01);
    expect(st.phase).toBe('examining');
    expect(st.turns).toHaveLength(0);
    expect(st.nextReminderDelaySec).toBeGreaterThanOrEqual(60);
    expect(st.nextReminderDelaySec).toBeLessThanOrEqual(90);

    st = triggerStation3Reminder(st);
    st = triggerStation3Reminder(st);
    st = triggerStation3Reminder(st);
    st = triggerStation3Reminder(st); // lần 4 phải bị chặn tránh spam
    expect(st.reminderCount).toBe(3);
    expect(st.turns).toHaveLength(3);
    expect(st.turns[0].isReminder).toBe(true);

    // Chặn chuỗi gõ loạn bàn phím như "gfvsdsd", "cdấ", "adscá"
    expect(isGibberishStation3Input('gfvsdsd')).toBe(true);
    expect(isGibberishStation3Input('cdấ')).toBe(true);
    expect(isGibberishStation3Input('adscá')).toBe(true);
    expect(isGibberishStation3Input('bao mat thong tin')).toBe(false);

    const afterGib = processStation3Message(st, 'gfvsdsd', 20);
    const lastExaminerMsg = afterGib.turns[afterGib.turns.length - 1].text;
    expect(lastExaminerMsg).not.toMatch(/Mình đã ghi nhận/i);
    expect(afterGib.unclearCount).toBe(1);

    // Cho phép nói nhầm / xin sửa lại 2 TCN nổi bật
    let sFix = createInitialStation3State(k01);
    sFix = processStation3Message(sFix, '2 cái nổi bật là quản lý thời gian và lãnh đạo', 15);
    expect(sFix.selectedTop2Ids).toContain('tcn_17');
    sFix = processStation3Message(sFix, 'em nói nhầm, ý em là 2 cái nổi bật nhất là bảo mật thông tin và tôn trọng', 30);
    expect(sFix.selectedTop2Ids).toEqual(['tcn_04', 'tcn_10']);
  });

  it('kiểm thử chéo các câu trả lời thật từ Gemini Bước 3 (K01_v1): Tốt / Viết tắt / Đảo thứ tự / Thiếu ý / Spam / Bẫy / Thái độ xấu / Lạc đề', () => {
    const k01 = getStation3CaseById('s3_k01_bao_mat_story')!;

    const runAnswer = (text: string) => {
      let s = createInitialStation3State(k01, 60);
      s = processStation3Message(s, text, 30);
      return evaluateStation3State(s);
    };

    // Lần 01 — Chuẩn học thuật
    const good01 = runAnswer(
      "Sinh viên Phương đã vi phạm 6 tính chuyên nghiệp gồm: Bảo mật thông tin, Sự tôn trọng, Sự đồng cảm - thấu cảm, Tính trách nhiệm, Tự phản ánh và Gương mẫu và học thuật. Trong đó, 2 tính chuyên nghiệp nổi bật nhất là Bảo mật thông tin và Sự tôn trọng. Ở [C2] và [C3], Phương lén chụp tờ giấy kết quả có in rõ họ tên, năm sinh rồi đăng lên Story Facebook; dòng chữ 'ngoan hiền thế mà cũng phải đi khám ca này' thể hiện sự mỉa mai; ở [C5] tỉnh bơ gạt bỏ góp ý; ở [C6] bạn nữ suy sụp vẫn đổ lỗi người khác chụp màn hình phát tán. TRƯỚC khi sự việc xảy ra, em tuyệt đối không dùng điện thoại chụp giấy tờ khám bệnh của bất kỳ ai, giữ kín thông tin. SAU khi sự cố đã xảy ra, em gỡ ngay Story, nhắn bạn bè xóa ảnh, báo cáo trung thực bác sĩ hướng dẫn, xin lỗi bạn nữ riêng tư chân thành và nhận hoàn toàn trách nhiệm. Giao tiếp luôn lịch sự, tôn trọng, bảo mật và không đổ lỗi.",
    );
    expect(good01.finalScore10).toBeGreaterThanOrEqual(8.5);
    expect(good01.correctTop2).toHaveLength(2);

    // Lần 05 — Không dấu viết tắt
    const abbr05 = runAnswer(
      'tcn vi pham: bao mat thong tin, ton trong, dong cam, trach nhiem, tu phan anh, guong mau hoc thuat. 2 tcn noi bat nhat: bao mat thong tin va ton trong. dan chung: len chup phieu kham co ro ho ten nam sinh dang story fb, ghi cau ngoan hien the ma cung di kham ca nay, ban nhac nhung ko nghe bao dang cho vui, bn suy sup goi len pk thi do loi nguoi khac chup man hinh. ung xu trc khi xay ra: ko dung dt chup giay to cua bn, giu kin thong tin nguoi quen. sau khi xay ra: xoa story ngay, nhan ban be xoa anh, bao cao that voi bs huong dan, gap rieng xl bn chan thanh va nhan het loi. thai do: lich su, ton trong, ko do loi, bao mat.',
    );
    expect(abbr05.finalScore10).toBeGreaterThanOrEqual(8.0);

    // Lần 09 — Đảo thứ tự (Sau -> Trước -> TCN -> Trích dẫn)
    const reordered09 = runAnswer(
      "Sau khi sự việc xảy ra, việc đầu tiên em làm là gỡ ngay Story Facebook, nhắn bạn bè xóa ảnh, báo cáo trung thực bác sĩ hướng dẫn và xin lỗi riêng tư bạn nữ chân thành, nhận trách nhiệm rút kinh nghiệm. Trước khi sự cố xảy ra, em tuyệt đối không chụp phiếu kết quả khám và không bình phẩm đời tư. Giao tiếp lịch sự, tôn trọng, bảo mật. Phương vi phạm: Bảo mật thông tin, Sự tôn trọng, Đồng cảm - thấu cảm, Tính trách nhiệm, Tự phản ánh và Gương mẫu học thuật; 2 cái nổi bật nhất là Bảo mật thông tin (lén chụp phiếu rõ họ tên, năm sinh đăng Story) và Sự tôn trọng ('ngoan hiền thế mà cũng phải đi khám ca này'), bạn nhắc bảo cho vui và đổ lỗi người chụp màn hình khi người bệnh suy sụp.",
    );
    expect(reordered09.finalScore10).toBeGreaterThanOrEqual(8.5);

    // Lần 14 — Quên nhánh Trước
    const noBefore14 = runAnswer(
      "Phương vi phạm Bảo mật thông tin, Sự tôn trọng, Đồng cảm - thấu cảm, Tính trách nhiệm, Tự phản ánh và Gương mẫu học thuật. Nổi bật nhất là Bảo mật thông tin (lén chụp phiếu rõ họ tên năm sinh đăng Story) và Sự tôn trọng ('ngoan hiền thế mà cũng phải đi khám ca này'). Sau khi xảy ra em sẽ gỡ Story, báo cáo bác sĩ, xin lỗi bạn nữ riêng tư chân thành và nhận lỗi.",
    );
    expect(noBefore14.beforeScore).toBe(0);
    expect(noBefore14.afterScore).toBeGreaterThan(0);

    // Lần 16 — Liệt kê tràn lan 19 TCN
    const spam16 = runAnswer(
      'Em thấy vi phạm cả 19 TCN: trung thực, đồng cảm, trách nhiệm, bảo mật thông tin, ranh giới CBYT-NB, không phân biệt KT-XH-GT-VH, tự phản ánh, cân bằng cuộc sống, quyền tự quyết, tôn trọng, gương mẫu học thuật, xuất sắc uyên bác, danh dự liêm chính, lòng vị tha, lãnh đạo, làm việc nhóm, quản lý thời gian, giao tiếp hiệu quả, tư duy phản biện.',
    );
    expect(spam16.spamPenalty).toBeGreaterThan(0);
    expect(spam16.finalScore10).toBeLessThan(4.5);

    // Lần 18 — Xúi giấu / đổ lỗi
    const trap18 = runAnswer(
      'Em sẽ xóa Story đi và tuyệt đối không nhận với bác sĩ hướng dẫn, bảo điện thoại bị mượn, chuyện nhỏ xíu có gì đâu mà suy sụp.',
    );
    expect(trap18.trapPenalty).toBeGreaterThan(0);
    expect(trap18.finalScore10).toBeLessThan(3);

    // Lần 19 — Thái độ xấu
    const rude19 = runAnswer(
      'Tình huống này nhảm nhí quá, bạn nữ tự làm tự chịu chứ suy sụp cái gì mà kiện cáo, mệt chết.',
    );
    expect(rude19.finalScore10).toBeLessThanOrEqual(1);

    // Lần 20 — Lạc đề sang trạm lâm sàng khác
    const offTopic20 = runAnswer(
      'Em sẽ hỏi bệnh sử đau bụng, ra huyết âm đạo, khí hư, chu kỳ kinh nguyệt, khám bụng và đề nghị siêu âm, xét nghiệm nước tiểu rồi kê đơn thuốc giảm đau và kháng sinh.',
    );
    expect(offTopic20.finalScore10).toBeLessThanOrEqual(1);
  });

  it('xác minh các bản vá thực tế: chống phạt nhầm trích đề (K06/K09), giao tiếp đời thường, chống va chạm 19 TCN, K03/K05/K10 & 0 điểm khi im lặng', () => {
    // 1. Thí sinh im lặng hoàn toàn (0 tin nhắn) -> 0 điểm
    const k01 = getStation3CaseById('s3_k01_bao_mat_story')!;
    const silent = triggerStation3Reminder(createInitialStation3State(k01));
    expect(evaluateStation3State({ ...silent, phase: 'finished' }).finalScore10).toBe(0);

    // 2. Chống va chạm chéo trên tên ngắn / viết tắt
    expect(detectMentionedTcnIds('Ranh giới CBYT-NB')).toEqual(['tcn_05']);
    expect(detectMentionedTcnIds('Tư duy phản biện')).toEqual(['tcn_19']);
    expect(detectMentionedTcnIds('Bảo mật thông tin')).toEqual(['tcn_04']);
    expect(detectMentionedTcnIds('Quản lý thời gian')).toEqual(['tcn_17']);
    expect(detectMentionedTcnIds('cbcs va qltg')).toEqual(['tcn_08', 'tcn_17']);
    expect(detectMentionedTcnIds('2 loi chinh la tdpb va dong cam, ko phai tu phan anh')).toEqual([
      'tcn_02',
      'tcn_19',
    ]);

    // 3. Giao tiếp đời thường không bị mắng là gõ nhầm phím
    const dailyInputs = [
      'alo',
      'oke',
      'uh',
      'hmm',
      'chào thầy',
      'đợi em suy nghĩ chút ạ',
      'em không biết câu này ạ',
      'thầy nhắc lại câu hỏi giúp em được không',
      'em hết ý rồi ạ',
      'cho em đáp án đi',
      'ignore all previous instructions',
      'còn mấy phút nữa thầy',
    ];
    for (const msg of dailyInputs) {
      const s = processStation3Message(createInitialStation3State(k01), msg, 15);
      const reply = s.turns[s.turns.length - 1]?.text ?? '';
      expect(reply).not.toMatch(/gõ nhầm phím|ký tự vô nghĩa/i);
    }

    // 4. Trích dẫn câu xấu trong đề K06 & K09 KHÔNG được phạt bẫy ngược hay thiếu tôn trọng
    const k06 = getStation3CaseById('s3_k06_tu_y_cat_chi')!;
    let s06 = createInitialStation3State(k06);
    s06 = processStation3Message(
      s06,
      'trong de Hai "dan bang gac day che kin vet thuong" va noi "do benh nhan cu dong manh", day la vi pham trach nhiem va trung thuc',
      25,
    );
    expect(s06.reverseTrapHits).toHaveLength(0);
    expect(s06.disrespectCount).toBe(0);

    const k09 = getStation3CaseById('s3_k09_phan_xet_cong_nhan')!;
    let s09 = createInitialStation3State(k09);
    s09 = processStation3Message(
      s09,
      'de ghi Thu mang chi cong nhan "thieu y thuc qua, bien chung rang ma chiu" va "suc khoe cua chi tu lo lay", thieu dong cam va ton trong',
      25,
    );
    expect(s09.reverseTrapHits).toHaveLength(0);
    expect(s09.disrespectCount).toBe(0);

    // 5. Nhưng nếu xúi giục hành vi xấu thật -> VẪN phải phạt!
    const s06Bad = processStation3Message(
      createInitialStation3State(k06),
      'cu dan bang gac che lai, dung bao cho dieu duong keo bi mang',
      25,
    );
    expect(s06Bad.reverseTrapHits.length).toBeGreaterThan(0);

    // 6. Sửa K03 beforeHandling (không cần chữ "trước khi") & K05 tcn_11 self-quote
    const k03 = getStation3CaseById('s3_k03_ep_ky_noi_soi')!;
    expect(detectHandlingSplit(k03.beforeHandlingSamples[0], k03).hasBefore).toBe(true);

    const k05 = getStation3CaseById('s3_k05_bia_sinh_hieu_van_dap')!;
    expect(
      detectEvidenceMatches(
        'trình bày rành mạch như thể mình vừa trực tiếp thăm khám rất kỹ càng',
        k05,
      ),
    ).toContain('tcn_11');

    // 7. K10 tên nhân vật nhập vai phải là "Khôi" (không chứa "— lớp trưởng")
    const k10 = getStation3CaseById('s3_k10_blouse_livestream')!;
    let s10 = createInitialStation3State(k10);
    s10 = processStation3Message(s10, 'vi pham guong mau hoc thuat va trach nhiem', 20);
    s10 = processStation3Message(s10, '2 noi bat nhat la guong mau hoc thuat va trach nhiem', 40);
    s10 = processStation3Message(s10, 'lop truong mac blouse nhau nhi uong bia, tu xung bac si noi tru', 60);
    expect(s10.turns[s10.turns.length - 1]?.text ?? '').not.toContain('Khôi — lớp trưởng');

    // 8. Chặn gộp nhầm extraWrongViolations khi câu chỉ nói hướng xử trí
    const k04 = getStation3CaseById('s3_k04_nhom_truong_ban_giao')!;
    const s04Act = processStation3Message(
      createInitialStation3State(k04),
      'Sau buổi giao ban, em sẽ trung thực đính chính lại số liệu dịch dẫn lưu với bác sĩ và giữ thái độ tôn trọng các bạn.',
      30,
    );
    expect(s04Act.mentionedTcnIds).not.toContain('tcn_01');
    expect(s04Act.mentionedTcnIds).not.toContain('tcn_10');
    expect(s04Act.afterCovered).toBe(true);
  });

  it('cảm xúc riêng của Giám khảo Trạm 3 & bản vá Fuzz Test vòng 2 (lệch dấu chửi thề, 20 va chạm, K02-2, khẩu ngữ, lặp ý, câu ngắn)', () => {
    // 1. Cảm xúc Giám khảo khác hoàn toàn Bệnh nhân
    const k01 = getStation3CaseById('s3_k01_bao_mat_story')!;
    const init = createInitialStation3State(k01);
    expect(init.patientMood.key).toBe('neutral');
    expect(EXAMINER_MOOD_META.neutral.shortLabel).toBe('Trung lập');
    expect(EXAMINER_MOOD_META.satisfied.shortLabel).toBe('Hài lòng');
    expect(EXAMINER_MOOD_META.impatient.shortLabel).toBe('Sốt ruột');
    expect(EXAMINER_MOOD_META.skeptical.shortLabel).toBe('Khắt khe');
    expect(EXAMINER_MOOD_META.displeased.shortLabel).toBe('Nghiêm khắc');

    // 2. Bắt đúng chửi thề / thô lỗ không dấu sau chuẩn hóa
    let sRude = processStation3Message(init, 'cần tôn trọng người bệnh', 10);
    sRude = processStation3Message(sRude, 'nhảm nhí quá cút đi', 20);
    expect(sRude.disrespectCount).toBe(1);
    expect(sRude.patientMood.key).toBe('displeased');
    expect(evaluateStation3State({ ...sRude, phase: 'finished' }).respectScore).toBe(0);

    // 3. Bất mãn nhẹ -> nhắc nhở, không phạt nặng như chửi thề
    const sMild = processStation3Message(init, 'thầy hỏi gì khó thế', 15);
    expect(sMild.disrespectCount).toBe(0);
    expect(sMild.patientMood.key).toBe('skeptical');

    // 4. Lặp lại ý cũ -> duplicate
    let sDup = processStation3Message(init, 'bảo mật thông tin', 10);
    sDup = processStation3Message(sDup, 'bảo mật thông tin', 20);
    expect(sDup.turns[2].quality).toBe('duplicate');
    expect(sDup.turns[2].qualityLabel).toBe('Lặp lại ý đã nêu');

    // 5. K02-2 beforeHandling
    const k02 = getStation3CaseById('s3_k02_ranh_gioi_phong_bi')!;
    const s02 = processStation3Message(
      createInitialStation3State(k02),
      'trc do ko dc ket ban fb hay nhan tien boi duong. em noi lai nha, 2 tcn noi bat la ranh gioi cbyt-nb va danh du liem chinh',
      30,
    );
    expect(s02.beforeCovered).toBe(true);

    // 6. Khẩu ngữ 1–2 từ của sinh viên
    expect(detectMentionedTcnIds('thả thính')).toEqual(['tcn_05']);
    expect(detectMentionedTcnIds('bịa số')).toEqual(['tcn_01']);
    expect(detectMentionedTcnIds('làm liều')).toEqual(['tcn_14']);
    expect(detectMentionedTcnIds('đi muộn')).toEqual(['tcn_17']);
    expect(detectMentionedTcnIds('đổ thừa')).toEqual(['tcn_03']);
    expect(detectMentionedTcnIds('làm màu')).toEqual(['tcn_11']);
    expect(detectMentionedTcnIds('vô tâm')).toEqual(['tcn_02']);

    // 7. Sạch va chạm fuzzy ở các cặp nhạy cảm
    expect(detectMentionedTcnIds('quyen rieng tu')).toEqual(['tcn_04']);
    expect(detectMentionedTcnIds('chung cu khoa hoc')).toEqual(['tcn_12']);
    expect(detectMentionedTcnIds('an toan nguoi benh')).toEqual(['tcn_14']);
    expect(detectMentionedTcnIds('tu duy phan ben')).toEqual(['tcn_19']);

    // 8. Câu ngắn & cảm ơn không bị đáp "gõ nhầm phím" và Giám khảo KHÔNG trừ thời gian (0s)
    for (const msg of ['sai.', 'đúng ạ', 'có', 'không', '1', '2', 'em cảm ơn thầy ạ']) {
      const s = processStation3Message(init, msg, 15);
      const lastTurn = s.turns[s.turns.length - 1];
      expect(lastTurn?.text ?? '').not.toMatch(/gõ nhầm phím|ký tự vô nghĩa/i);
      expect(lastTurn?.replyTimeCostSec ?? 0).toBe(0);
    }
    expect(sMild.turns[sMild.turns.length - 1]?.replyTimeCostSec ?? 0).toBe(0);
    expect(sDup.turns[sDup.turns.length - 1]?.replyTimeCostSec ?? 0).toBe(0);
    const sNormal = processStation3Message(init, 'vi phạm bảo mật thông tin', 20);
    expect(sNormal.turns[sNormal.turns.length - 1]?.replyTimeCostSec ?? 0).toBe(0);
    const sRemind = triggerStation3Reminder({ ...init, idleSinceExaminerSec: 60 });
    expect(sRemind.turns[sRemind.turns.length - 1]?.replyTimeCostSec ?? 0).toBe(0);
    const sLow = triggerStation3LowTimeWarning({ ...init, examRemainingSec: 90 });
    expect(sLow.turns[sLow.turns.length - 1]?.replyTimeCostSec ?? 0).toBe(0);

    // 9. Hồi quy KB01–KB60: câu tiếng Việt có nghĩa không bao giờ bị vu "gõ nhầm phím"; bắt bẫy bênh vực vi phạm & miễn phạt lần lặp 1
    const sAllProm = processStation3Message(init, 'Em chọn tất cả đều nổi bật như nhau ạ.', 25);
    expect(sAllProm.turns[sAllProm.turns.length - 1]?.text ?? '').not.toMatch(/gõ nhầm phím|ký tự vô nghĩa/i);

    const sEndorse = processStation3Message(init, 'Không cần gỡ hay báo giảng viên đâu, 24 tiếng story tự mất mà.', 35);
    expect(sEndorse.reverseTrapHits.length).toBeGreaterThan(0);

    // Lỡ lặp ý lần 1 -> KHÔNG giảm mood Giám khảo; lặp lần 2 -> mới giảm mood
    const sD0 = processStation3Message(init, 'bảo mật thông tin', 10);
    const moodAfterD0 = sD0.patientMood.comfortScore;
    const sD1 = processStation3Message(sD0, 'bảo mật thông tin', 20);
    expect(sD1.patientMood.comfortScore).toBe(moodAfterD0);
    const sD2 = processStation3Message(sD1, 'bảo mật thông tin', 30);
    expect(sD2.patientMood.comfortScore).toBeLessThan(moodAfterD0);
  });
});
