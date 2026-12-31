import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  DEFAULT_RUBRIC_CONFIG,
  SYMPTOM_META,
  SYMPTOM_ORDER,
  type OsceCase,
  type RubricConfig,
} from '../../types/osce';
import {
  computeStructuredReplyTimeCostSec,
  createInitialCaseState,
  exportTranscriptMarkdown,
  finalizeSession,
  getFactReplyTimeCostSec,
  processDoctorMessage,
} from '../caseEngine';
import { lintOsceCase } from '../caseLinter';
import {
  evaluateDoctorTurnQuality,
  evaluateStation1Session,
} from '../station1Evaluator';

const CASES_DIR = path.resolve(process.cwd(), 'public/cases');

function loadPool16(): OsceCase[] {
  const indexJson = JSON.parse(
    fs.readFileSync(path.join(CASES_DIR, 'index.json'), 'utf8'),
  ) as { cases: Array<{ caseId: string; file: string }> };

  return indexJson.cases
    .map((entry) =>
      JSON.parse(
        fs.readFileSync(path.join(CASES_DIR, entry.file), 'utf8'),
      ) as OsceCase,
    )
    .filter((c) => c.station === 1 && c.isPool16 === true);
}

const RUBRIC: RubricConfig = {
  ...DEFAULT_RUBRIC_CONFIG,
  showTimer: false,
  deductTimeOnPatientReply: true,
};

describe('Trạm 1 · Ngân hàng 16 tình huống, Ẩn/trừ giờ & Script đánh giá', () => {
  const pool = loadPool16();

  it('mặc định ẩn đồng hồ (showTimer=false) và bật trừ 5–10s khi BN trả lời', () => {
    expect(DEFAULT_RUBRIC_CONFIG.showTimer).toBe(false);
    expect(DEFAULT_RUBRIC_CONFIG.deductTimeOnPatientReply).toBe(true);
    expect(DEFAULT_RUBRIC_CONFIG.hintsEnabled).toBe(false);
  });

  it('đủ đúng 16 ca (8 triệu chứng × 2 ca A/B), mỗi ca đủ 2 triệu chứng chính hợp lý & lint 0 lỗi / 0 cảnh báo', () => {
    expect(pool).toHaveLength(16);

    for (const sym of SYMPTOM_ORDER) {
      const group = pool.filter((c) => c.primarySymptom === sym);
      expect(group, `Triệu chứng ${sym}`).toHaveLength(2);
      expect(group.map((c) => c.caseVariant).sort()).toEqual(['A', 'B']);
    }

    for (const c of pool) {
      expect(c.secondarySymptom, `${c.caseId} thiếu secondarySymptom`).toBeDefined();
      expect(c.secondarySymptom).not.toBe(c.primarySymptom);
      expect(c.facts.some((f) => f.id.startsWith('tc1_')), `${c.caseId} thiếu tc1_`).toBe(true);
      expect(c.facts.some((f) => f.id.startsWith('tc2_')), `${c.caseId} thiếu tc2_`).toBe(true);

      // Không để lộ "CÓ hỏi vị trí" / "KHÔNG hỏi vị trí" trong tiêu đề hay personaNote
      expect(c.title).not.toMatch(/hỏi vị trí|chỉ hỏi số lần/i);
      expect(c.patientProfile.personaNote ?? '').not.toMatch(/hỏi vị trí|chỉ hỏi số lần/i);

      // Lý do vào viện phải nêu cả 2 triệu chứng chính
      const reasonFact = c.facts.find((f) => f.id === 'b4_ly_do')!;
      const pLabel = SYMPTOM_META[c.primarySymptom!].label.toLowerCase();
      const sLabel = SYMPTOM_META[c.secondarySymptom!].label.toLowerCase();
      expect(reasonFact.patientReply.toLowerCase(), `${c.caseId} b4 thiếu ${pLabel}`).toContain(pLabel);
      expect(reasonFact.patientReply.toLowerCase(), `${c.caseId} b4 thiếu ${sLabel}`).toContain(sLabel);

      const lint = lintOsceCase(c);
      expect(lint.errors, `${c.caseId} errors`).toEqual([]);
      expect(lint.warnings, `${c.caseId} warnings`).toEqual([]);
      expect(lint.isValid).toBe(true);
    }
  });

  it('16 ca có hành chính khác biệt hoàn toàn & openingLine không lộ triệu chứng/tên/tuổi', () => {
    const names = new Set<string>();
    const ages = new Set<string>();
    const jobs = new Set<string>();

    const forbiddenOpeningWords = [
      'đau đầu',
      'đau ngực',
      'đau bụng',
      'khó thở',
      'tiêu chảy',
      'bị ho',
      'bị sốt',
      'bị nôn',
    ];

    const forbiddenFabricatedMedsOrDx = [
      'paracetamol',
      'ibuprofen',
      'amoxicillin',
      'azithromycin',
      'omeprazol',
      'nhồi máu cơ tim',
      'viêm ruột thừa',
      'ung thư',
      'sốt xuất huyết',
      'viêm phổi',
    ];

    for (const c of pool) {
      const dn = c.patientProfile.displayName;
      const namePart = dn.split('(')[0].trim();
      const ageMatch = dn.match(/(\d+)\s*tuổi/);
      const jobPart = dn.split(',')[1]?.replace(')', '').trim() ?? '';

      expect(names.has(namePart), `Trùng tên: ${namePart}`).toBe(false);
      names.add(namePart);

      expect(ageMatch, `Thiếu tuổi ở ${dn}`).not.toBeNull();
      const ageVal = ageMatch![1];
      expect(ages.has(ageVal), `Trùng tuổi ${ageVal} ở ${dn}`).toBe(false);
      ages.add(ageVal);

      // Chỉ kiểm tra không trùng nghề trong cùng cặp triệu chứng (vì có 4 BN đã nghỉ hưu ở 4 triệu chứng khác nhau)
      if (!jobPart.includes('đã nghỉ hưu')) {
        expect(jobs.has(jobPart), `Trùng nghề ${jobPart}`).toBe(false);
        jobs.add(jobPart);
      }

      const openingLower = c.patientProfile.openingLine.toLowerCase();
      for (const word of forbiddenOpeningWords) {
        expect(openingLower, `openingLine lộ '${word}' ở ${c.caseId}`).not.toContain(word);
      }
      expect(openingLower, `openingLine lộ tên ở ${c.caseId}`).not.toContain(namePart.toLowerCase());

      // Đảm bảo không chẩn đoán/thuốc cụ thể bịa đặt trong toàn bộ lời đáp
      const allReplies = c.facts.map((f) => f.patientReply.toLowerCase()).join(' ');
      for (const bad of forbiddenFabricatedMedsOrDx) {
        expect(allReplies, `${c.caseId} chứa từ chẩn đoán/thuốc cụ thể: ${bad}`).not.toContain(bad);
      }
    }

    // Kiểm tra các cặp nghỉ hưu có bắt buộc b3_nghe_truoc_huu
    const retiredCases = pool.filter((c) => c.patientProfile.displayName.includes('đã nghỉ hưu'));
    expect(retiredCases.length).toBeGreaterThanOrEqual(4);
    for (const rc of retiredCases) {
      expect(rc.facts.some((f) => f.id === 'b3_nghe_truoc_huu')).toBe(true);
    }
  });

  it('forbiddenRules bắt đúng bẫy trên toàn bộ 16 ca & 0 báo nhầm câu hỏi hợp lệ', () => {
    for (const c of pool) {
      const sym = c.primarySymptom!;

      // Luôn có forbid_blame_why
      const blameRes = processDoctorMessage(
        createInitialCaseState(c, RUBRIC),
        'Vì sao ko đi khám sớm?',
        10,
      );
      expect(blameRes.penalties.map((p) => p.ruleId), c.caseId).toContain('forbid_blame_why');

      // Câu hành chính "họ tên ở đâu" KHÔNG bao giờ bị phạt nhầm (kể cả ca Ho)
      const adminSafe = processDoctorMessage(
        createInitialCaseState(c, RUBRIC),
        'Cho hỏi họ tên gì, địa chỉ ở đâu?',
        5,
      );
      expect(adminSafe.penalties, `Báo nhầm hành chính ở ${c.caseId}`).toEqual([]);
      expect(adminSafe.matches.map((m) => m.factId), c.caseId).toContain('b3a_ten');
      expect(adminSafe.matches.map((m) => m.factId), c.caseId).toContain('b3d_dia_chi');

      // Kiểm tra b3c_nghe_nghiep KHÔNG khớp chéo flex_anh_huong trên cả 16 ca
      const jobSafe = processDoctorMessage(
        createInitialCaseState(c, RUBRIC),
        'Bác làm nghề gì ạ?',
        6,
      );
      expect(jobSafe.matches.map((m) => m.factId), c.caseId).toEqual(['b3c_nghe_nghiep']);

      // Câu lý do lịch sự "Tại sao đến khám?" KHÔNG bị phạt
      const reasonSafe = processDoctorMessage(
        createInitialCaseState(c, RUBRIC),
        'Tại sao hôm nay đến khám?',
        5,
      );
      expect(reasonSafe.penalties, `Báo nhầm lý do ở ${c.caseId}`).toEqual([]);

      // Kiểm tra bẫy vị trí & kéo dài bao lâu cho CẢ 2 triệu chứng chính (primarySymptom & secondarySymptom)
      const probeLocMap: Record<string, string> = {
        ho: 'Vị trí ho ở đâu ạ?',
        sot: 'Sốt ở chỗ nào ạ?',
        non: 'Nôn ở vị trí nào ạ?',
        kho_tho: 'Khó thở ở vùng nào ạ?',
        tieu_chay: 'Đi cầu ở chỗ nào ạ?',
      };
      for (const sKey of [sym, c.secondarySymptom!]) {
        const sMeta = SYMPTOM_META[sKey];
        if (!sMeta.askLocation) {
          const locTrap = processDoctorMessage(
            createInitialCaseState(c, RUBRIC),
            probeLocMap[sKey],
            15,
          );
          expect(locTrap.penalties.length, `Sót bẫy vị trí ${sKey} ở ${c.caseId}`).toBeGreaterThan(0);
        }
        if (sMeta.countOnlyNoDuration) {
          const durMsg =
            sKey === 'non' ? 'Mỗi lần nôn kéo dài bao lâu?' : 'Đi tiêu kéo dài bao lâu?';
          const durTrap = processDoctorMessage(
            createInitialCaseState(c, RUBRIC),
            durMsg,
            20,
          );
          expect(durTrap.penalties.length, `Sót bẫy duration ${sKey} ở ${c.caseId}`).toBeGreaterThan(0);
        }
      }

      // Kiểm tra hỏi thời gian khởi phát TC1 & TC2 KHÔNG khớp chéo nhau hoặc flex_lien_ket / flex_tc_phu
      const onsetMap: Record<string, string> = {
        dau_dau: 'đau đầu từ bao giờ?',
        dau_nguc: 'đau ngực từ bao giờ?',
        dau_bung: 'đau bụng từ bao giờ?',
        ho: 'bị ho từ bao giờ?',
        sot: 'bị sốt từ bao giờ?',
        non: 'bị nôn từ bao giờ?',
        kho_tho: 'bị khó thở từ bao giờ?',
        tieu_chay: 'bị tiêu chảy từ bao giờ?',
      };
      const tc1Res = processDoctorMessage(
        createInitialCaseState(c, RUBRIC),
        onsetMap[sym],
        11,
      );
      expect(tc1Res.matches.map((m) => m.factId), `Khớp chéo TC1 ở ${c.caseId}`).toEqual([
        `tc1_${sym}_thoi_gian`,
      ]);
      const tc2Res = processDoctorMessage(
        createInitialCaseState(c, RUBRIC),
        onsetMap[c.secondarySymptom!],
        12,
      );
      expect(tc2Res.matches.map((m) => m.factId), `Khớp chéo TC2 ở ${c.caseId}`).toEqual([
        `tc2_${c.secondarySymptom!}_thoi_gian`,
      ]);
      // Đảm bảo "cháu" / "ăn cháo" không khớp nhầm b1a_chao_hoi
      const chauRes = processDoctorMessage(
        createInitialCaseState(c, RUBRIC),
        'cháu nghe bác nói ăn cháo rồi',
        13,
      );
      expect(chauRes.matches.map((m) => m.factId), `Khớp nhầm chào ở ${c.caseId}`).not.toContain('b1a_chao_hoi');
    }
  });

  it('thời gian BN trả lời trừ nhẹ cố định theo phần khai thác & miễn trừ lần hỏi lặp thứ 1 (từ lần 2 mới trừ)', () => {
    // Trạm 1: cố định nhẹ nhàng (1–3s/mục, trần 6s/lượt)
    expect(getFactReplyTimeCostSec('b1a_chao_hoi')).toBe(1);
    expect(getFactReplyTimeCostSec('b2a_xin_phep')).toBe(1);
    expect(getFactReplyTimeCostSec('b2b_bao_mat')).toBe(1);
    expect(getFactReplyTimeCostSec('b3a_ten')).toBe(1);
    expect(getFactReplyTimeCostSec('b4_ly_do')).toBe(2);
    expect(getFactReplyTimeCostSec('tc1_dau_bung_thoi_gian')).toBe(2);
    expect(getFactReplyTimeCostSec('tc1_dau_bung_muc_do')).toBe(3);
    expect(getFactReplyTimeCostSec('flex_xu_tri')).toBe(3);
    expect(getFactReplyTimeCostSec('tiensu_ban_than')).toBe(3);
    expect(getFactReplyTimeCostSec('b_tom_tat_cls')).toBe(2);

    // Trạm 2: cố định nhẹ nhàng (1–3s/mục)
    expect(getFactReplyTimeCostSec('s2_chao_hoi')).toBe(1);
    expect(getFactReplyTimeCostSec('s2_dong_cam')).toBe(2);
    expect(getFactReplyTimeCostSec('s2_thong_bao_chan_doan')).toBe(3);
    expect(getFactReplyTimeCostSec('s2_twist_q1')).toBe(2);

    // Cộng dồn hợp lý, trần 6s, miễn trừ lần lặp 1 (0s) và trừ từ lần lặp 2 (2s)
    expect(computeStructuredReplyTimeCostSec({ kind: 'matched', matchedFactIds: ['b2a_xin_phep', 'b2b_bao_mat'] })).toBe(2);
    expect(computeStructuredReplyTimeCostSec({ kind: 'matched', matchedFactIds: ['b3b_tuoi', 'b3d_dia_chi'] })).toBe(2);
    expect(computeStructuredReplyTimeCostSec({ kind: 'matched', matchedFactIds: ['b3a_ten'] })).toBe(1);
    expect(computeStructuredReplyTimeCostSec({ kind: 'matched', matchedFactIds: ['b3a_ten'], hasPatientFollowUpQuestion: true })).toBe(3);
    expect(computeStructuredReplyTimeCostSec({ kind: 'matched', matchedFactIds: ['tc1_dau_bung_muc_do', 'tc2_non_tinh_chat_muc_do', 'flex_xu_tri'] })).toBe(6);
    expect(computeStructuredReplyTimeCostSec({ kind: 'duplicate', duplicateOccurrence: 1 })).toBe(0);
    expect(computeStructuredReplyTimeCostSec({ kind: 'duplicate', duplicateOccurrence: 2 })).toBe(2);
    expect(computeStructuredReplyTimeCostSec({ kind: 'partial' })).toBe(1);
    expect(computeStructuredReplyTimeCostSec({ kind: 'meta' })).toBe(0);
    expect(computeStructuredReplyTimeCostSec({ kind: 'out_of_script' })).toBe(1);
    expect(computeStructuredReplyTimeCostSec({ kind: 'penalty' })).toBe(2);

    // Kiểm tra thực tế qua nhiều ca: cùng hỏi tên luôn trừ ĐÚNG 1s
    const costsForName = pool.slice(0, 5).map((c) => {
      const r = processDoctorMessage(
        createInitialCaseState(c, RUBRIC),
        'Cho tôi hỏi họ tên đầy đủ của bạn là gì?',
        10,
      );
      expect(r.matches.map((m) => m.factId)).toContain('b3a_ten');
      expect(r.patientTurn?.replyTimeCostSec).toBe(r.replyTimeCostSec);
      return r.replyTimeCostSec;
    });
    expect(new Set(costsForName)).toEqual(new Set([1]));

    const c = pool[0];
    let s = createInitialCaseState(c, RUBRIC);
    const twoItemRes = processDoctorMessage(
      s,
      'Chào bạn, mình là sinh viên y phụ trách khám hôm nay.',
      8,
    );
    expect(twoItemRes.replyTimeCostSec).toBe(2);
    expect(twoItemRes.patientTurn?.replyTimeCostSec).toBe(2);
    s = twoItemRes.nextState;
    const moodAfterFirst = s.patientMood.comfortScore;

    // Lỡ hỏi lặp LẦN 1 -> KHÔNG trừ giây (0s) và KHÔNG trừ comfortScore
    const dup1 = processDoctorMessage(s, 'Chào bạn, mình là sinh viên y phụ trách khám hôm nay.', 15);
    expect(dup1.replyTimeCostSec).toBe(0);
    expect(dup1.nextState.patientMood.comfortScore).toBeGreaterThanOrEqual(moodAfterFirst);
    s = dup1.nextState;

    // Hỏi lặp LẦN 2 -> BẮT ĐẦU trừ 2s
    const dup2 = processDoctorMessage(s, 'Chào bạn, mình là sinh viên y phụ trách khám hôm nay.', 22);
    expect(dup2.replyTimeCostSec).toBe(2);
  });

  it('hồi quy s1_dau_nguc_b: nhận diện "đang làm gì", "thời gian xuất hiện của ho" & KHÔNG báo nhầm tiếng Anh với chữ "hiện"', () => {
    const chestCase = pool.find((x) => x.caseId === 's1_dau_nguc_b')!;
    let state = createInitialCaseState(chestCase, RUBRIC);

    const r1 = processDoctorMessage(state, 'hiện anh đang làm gì ạ', 15);
    state = r1.nextState;
    expect(r1.matches.map((m) => m.factId)).toContain('b3c_nghe_nghiep');
    expect(r1.patientReply).not.toMatch(/nói tiếng Việt/i);

    const r2 = processDoctorMessage(state, 'anh có nhớ thời gian xuất hiện của ho không ạ', 30);
    state = r2.nextState;
    expect(r2.matches.map((m) => m.factId)).toContain('tc2_ho_thoi_gian');

    const r3 = processDoctorMessage(
      createInitialCaseState(chestCase, RUBRIC),
      'thời điểm xuất hiện của triệu chứng ho',
      30,
    );
    expect(r3.matches.map((m) => m.factId)).toContain('tc2_ho_thoi_gian');
    expect(r3.patientReply).not.toMatch(/nói tiếng Việt/i);

    const r4 = processDoctorMessage(
      createInitialCaseState(chestCase, RUBRIC),
      'hiện tại bác thấy trong người sao ạ',
      10,
    );
    expect(r4.patientReply).not.toMatch(/nói tiếng Việt/i);
  });

  it('evaluateStation1Session & evaluateDoctorTurnQuality hoạt động đúng và lưu Bản nháp vào báo cáo', () => {
    const c = pool.find((x) => x.caseId === 's1_non_a')!;
    let state = createInitialCaseState(c, RUBRIC);

    // 1. Tốt (đúng ý & thứ tự)
    const r1 = processDoctorMessage(state, 'Chào bạn, em là sinh viên y phụ trách khám.', 5);
    state = r1.nextState;
    expect(evaluateDoctorTurnQuality(r1.doctorTurn!).kind).toBe('good');

    // 2. Hỏi lặp
    const r2 = processDoctorMessage(state, 'Chào bạn, em là sinh viên y phụ trách khám.', 12);
    state = r2.nextState;
    expect(evaluateDoctorTurnQuality(r2.doctorTurn!).kind).toBe('duplicate');

    // 3. Vi phạm quy tắc (hỏi nôn kéo dài bao lâu)
    const r3 = processDoctorMessage(state, 'Mỗi lần nôn kéo dài bao lâu?', 20);
    state = r3.nextState;
    expect(evaluateDoctorTurnQuality(r3.doctorTurn!).kind).toBe('bad');

    // 4. Ngoài kịch bản
    const r4 = processDoctorMessage(state, 'Hôm nay trời mưa to không?', 28);
    state = r4.nextState;
    expect(evaluateDoctorTurnQuality(r4.doctorTurn!).kind).toBe('out_of_script');

    // 5. Nhảy qua B2, B3 hỏi B4 -> skipped B2, B3
    const r5 = processDoctorMessage(state, 'Lý do bạn vào viện hôm nay là gì?', 35);
    state = r5.nextState;

    // 6. Hỏi bù B3 -> fair (late_recovered)
    const r6 = processDoctorMessage(state, 'Cho hỏi họ tên tuổi nghề nghiệp địa chỉ?', 42);
    state = r6.nextState;
    expect(evaluateDoctorTurnQuality(r6.doctorTurn!).kind).toBe('fair');

    const finalized = finalizeSession(state, 180, undefined, {
      mode: 'exam',
      scratchpadText: 'Tên Yến, 25t, lễ tân KS, nôn từ sáng.',
    });
    expect(finalized.record.mode).toBe('exam');
    expect(finalized.record.scratchpadText).toContain('Tên Yến');
    expect(finalized.record.replyTimeDeductedSec).toBeGreaterThanOrEqual(8);

    const report = evaluateStation1Session(finalized.record, c);
    // Lặp lại câu chào + giới thiệu trúng cả b1a_chao_hoi và b1b_gioi_thieu_nvyt -> 2 mục lặp
    expect(report.duplicateCount).toBe(2);
    expect(report.outOfScriptCount).toBe(1);
    expect(report.penaltyTotal).toBe(1);
    expect(report.domains.some((d) => d.key === 'hanh_chinh')).toBe(true);
    expect(report.domains.some((d) => d.key === 'ket_thuc' && d.status === 'missing')).toBe(true);
    expect(report.improvements.length).toBeGreaterThan(0);

    const md = exportTranscriptMarkdown(finalized.record, c);
    expect(md).toContain('Bản nháp của học viên');
    expect(md).toContain('Tên Yến');
  });

  it('kiểm tra thứ tự: đảo trong cùng nhóm (chào, phép, hành chính, TC2 trước TC1) vẫn on_time; trả lời BN hỏi lại sau TC2 vẫn on_time', () => {
    const dual = JSON.parse(
      fs.readFileSync(path.join(CASES_DIR, 's1_dau_dau_non.json'), 'utf8'),
    ) as OsceCase;
    let s = createInitialCaseState(dual, RUBRIC);
    const seq: Array<{ msg: string; checkId: string; expectOutcome: string }> = [
      { msg: 'chào bác ạ', checkId: 'b1a_chao_hoi', expectOutcome: 'on_time' },
      { msg: 'em là nhân viên y tế ạ', checkId: 'b1b_gioi_thieu_nvyt', expectOutcome: 'on_time' },
      { msg: 'em hứa bảo mật thông tin ạ', checkId: 'b2b_bao_mat', expectOutcome: 'on_time' },
      { msg: 'em xin phép thăm khám cho bác', checkId: 'b2a_xin_phep', expectOutcome: 'on_time' },
      { msg: 'bác làm nghề gì ạ', checkId: 'b3c_nghe_nghiep', expectOutcome: 'on_time' },
      { msg: 'bác tên gì ạ', checkId: 'b3a_ten', expectOutcome: 'on_time' },
      { msg: 'bác sống ở đâu ạ', checkId: 'b3d_dia_chi', expectOutcome: 'on_time' },
      { msg: 'bác bao nhiêu tuổi ạ', checkId: 'b3b_tuoi', expectOutcome: 'on_time' },
      { msg: 'lý do bác vào viện là gì', checkId: 'b4_ly_do', expectOutcome: 'on_time' },
      // Hỏi TC2 (Nôn) TRƯỚC TC1 (Đau đầu) -> vẫn on_time (không bị phạt nhảy bước!)
      { msg: 'bác thường hay nôn lúc nào ạ', checkId: 'tc2_non_thoi_gian', expectOutcome: 'on_time' },
      { msg: 'tần số nôn', checkId: 'tc2_non_so_lan', expectOutcome: 'on_time' },
      { msg: 'bác nôn nhiều không ạ', checkId: 'tc2_non_tinh_chat_muc_do', expectOutcome: 'on_time' },
      // Quay sang hỏi TC1 (Đau đầu) -> kích hoạt câu BN hỏi lại kiểu đau
      { msg: 'đau đầu ở vị trí nào', checkId: 'tc1_dau_dau_vi_tri', expectOutcome: 'on_time' },
      // Trả lời ngay câu BN hỏi lại (dù TC2 order cao hơn đã hỏi trước) -> PHẢI on_time!
      { msg: 'đau âm ỉ hay đau tức hay đau nhói ạ', checkId: 'tc1_patient_ask_mo_ta_dau', expectOutcome: 'on_time' },
    ];
    let t = 5;
    for (const step of seq) {
      const res = processDoctorMessage(s, step.msg, t);
      t += 6;
      s = res.nextState;
      expect(
        s.rubricState.items[step.checkId]?.outcome,
        `Step "${step.msg}" -> ${step.checkId}`,
      ).toBe(step.expectOutcome);
    }
  });

  it('cho phép hỏi lệch thứ tự tự do & nối tiếp tự nhiên không lặp tên triệu chứng (không bị lỗi [Chưa có thông tin])', () => {
    const chestCase = pool.find((x) => x.caseId === 's1_dau_nguc_a')!;
    let s = createInitialCaseState(chestCase, RUBRIC);

    // Đảo thứ tự hoàn toàn: vào thẳng nghề nghiệp -> lý do -> triệu chứng -> câu nối tiếp không lặp "đau ngực"
    const turns: Array<{ msg: string; expectedId: string; expectOutcome?: string }> = [
      { msg: 'bác làm nghề gì người ở đâu ạ', expectedId: 'b3c_nghe_nghiep', expectOutcome: 'on_time' },
      { msg: 'nghề của bác là gì', expectedId: 'b3c_nghe_nghiep' }, // duplicate check
      { msg: 'lý do bác vào viện', expectedId: 'b4_ly_do', expectOutcome: 'on_time' },
      { msg: 'lúc nào thì bác đau ngực ạ', expectedId: 'tc1_dau_nguc_thoi_gian', expectOutcome: 'on_time' },
      { msg: 'bác đau âm ỉ hay đau nhức ạ', expectedId: 'tc1_dau_nguc_muc_do', expectOutcome: 'on_time' },
      // Câu nối tiếp lược bỏ "ngực" -> phải hiểu ngữ cảnh đau ngực!
      { msg: 'bác đau nhiều lần trong ngày không ạ', expectedId: 'tc1_dau_nguc_dien_tien', expectOutcome: 'on_time' },
      { msg: 'đau nhất vùng nào ạ', expectedId: 'tc1_dau_nguc_vi_tri', expectOutcome: 'on_time' },
      // Tuyệt đối không khớp nhầm flex_tc_phu ("dau hong" ~ "dau khong")
      { msg: 'đau có lan đi đâu không', expectedId: 'tc1_dau_nguc_vi_tri' },
      // Quay lại chào hỏi sau khi đã hỏi triệu chứng -> vẫn trả lời bình thường, bị ghi nhận late_recovered
      { msg: 'chào bác ạ', expectedId: 'b1a_chao_hoi', expectOutcome: 'late_recovered' },
      { msg: 'em là nhân viên y tế ạ', expectedId: 'b1b_gioi_thieu_nvyt', expectOutcome: 'late_recovered' },
      // Khó thở nối tiếp
      { msg: 'nằm có khó thở không', expectedId: 'tc2_kho_tho_dien_tien', expectOutcome: 'on_time' },
      { msg: 'khó thở lúc nào', expectedId: 'tc2_kho_tho_thoi_gian', expectOutcome: 'on_time' },
      // Gia đình & tóm tắt
      { msg: 'nhà có ai bị tương tự không', expectedId: 'tiensu_gia_dinh', expectOutcome: 'on_time' },
      { msg: 'xin tóm tắt lại và mời bác đi xét nghiệm', expectedId: 'b_tom_tat_cls', expectOutcome: 'on_time' },
    ];

    let t = 5;
    for (const step of turns) {
      const res = processDoctorMessage(s, step.msg, t);
      t += 6;
      s = res.nextState;
      expect(res.outOfScript, `Không được báo ngoài kịch bản: "${step.msg}"`).toBe(false);
      expect(
        res.matches.map((m) => m.factId),
        `Câu "${step.msg}"`,
      ).toContain(step.expectedId);
      expect(
        res.matches.map((m) => m.factId),
        `Không được khớp nhầm flex_tc_phu: "${step.msg}"`,
      ).not.toContain('flex_tc_phu');
      if (step.expectOutcome) {
        expect(
          s.rubricState.items[step.expectedId]?.outcome,
          `Outcome "${step.msg}" -> ${step.expectedId}`,
        ).toBe(step.expectOutcome);
      }
    }

    // Kiểm tra thêm hỏi triệu chứng TRƯỚC b4_ly_do -> vẫn trả lời đúng, ghi nhận out_of_order
    const sOut = createInitialCaseState(chestCase, RUBRIC);
    const outRes = processDoctorMessage(sOut, 'đau ngực ở vùng nào', 5);
    expect(outRes.outOfScript).toBe(false);
    expect(outRes.matches.map((m) => m.factId)).toEqual(['tc1_dau_nguc_vi_tri']);
    expect(outRes.nextState.rubricState.items['tc1_dau_nguc_vi_tri'].outcome).toBe('out_of_order');
  });
});
