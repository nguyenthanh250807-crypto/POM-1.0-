import type { OsceCase, PatientFact } from '../types/osce';
import type { RubricState } from './rubricScorer';

export interface ParsedPatientIdentity {
  fullName: string | null;
  ageText: string | null;
  occupationText: string | null;
}

export type AutoScratchpadGroup = 'hanh_chinh' | 'ly_do' | 'trieu_chung' | 'tien_su' | 'khac';

export interface AutoScratchpadItem {
  factId: string;
  label: string;
  value: string;
  group: AutoScratchpadGroup;
  order: number;
}

/**
 * Tách thông tin hiển thị dạng `"Họ tên (XX tuổi, nghề nghiệp)"` thành 3 phần độc lập
 * để chỉ tiết lộ đúng phần Bác sĩ đã hỏi.
 */
export function parsePatientDisplayName(displayName: string): ParsedPatientIdentity {
  const trimmed = displayName.trim();
  const match = trimmed.match(/^([^(]+?)\s*\(([^)]+)\)\s*$/);
  if (!match) {
    return {
      fullName: trimmed || null,
      ageText: null,
      occupationText: null,
    };
  }
  const fullName = match[1].trim() || null;
  const inside = match[2].trim();
  const parts = inside
    .split(',')
    .map((p) => p.trim())
    .filter(Boolean);

  let ageText: string | null = null;
  let occupationText: string | null = null;
  for (const part of parts) {
    if (!ageText && /\btuổi\b/i.test(part)) {
      ageText = part;
    } else if (!occupationText) {
      occupationText = part;
    } else {
      occupationText = `${occupationText}, ${part}`;
    }
  }
  return { fullName, ageText, occupationText };
}

function wasFactAsked(rubricState: RubricState, factId: string): boolean {
  return (rubricState.items[factId]?.askCount ?? 0) > 0;
}

function cleanReplyForNote(reply: string): string {
  return reply
    .replace(/\s*\[dữ kiện luyện tập\]\s*/gi, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * Trả về nhãn bệnh nhân hiển thị ở header và mỗi bong bóng chat theo đúng tiến độ khai thác:
 * - Trước khi hỏi tên/tuổi/nghề: ẩn hoàn toàn danh tính.
 * - Hỏi tên -> chỉ hiện tên.
 * - Hỏi tuổi -> hiện thêm tuổi.
 * - Hỏi nghề -> hiện thêm nghề.
 * - Khi hết giờ / đã nộp bài (`isRevealed`): hiện đầy đủ.
 */
export function getProgressivePatientLabel(
  osceCase: OsceCase,
  rubricState: RubricState,
  isExamMode: boolean,
  isRevealed: boolean,
): string {
  if (isRevealed) {
    return osceCase.patientProfile.displayName;
  }
  if (!osceCase.primarySymptom) {
    return osceCase.patientProfile.displayName;
  }

  const parsed = parsePatientDisplayName(osceCase.patientProfile.displayName);
  const askedCombined = wasFactAsked(rubricState, 'b3_hanh_chinh');
  const askedName = askedCombined || wasFactAsked(rubricState, 'b3a_ten');
  const askedAge = askedCombined || wasFactAsked(rubricState, 'b3b_tuoi');
  const askedJob = askedCombined || wasFactAsked(rubricState, 'b3c_nghe_nghiep');

  if (!askedName && !askedAge && !askedJob) {
    return isExamMode
      ? 'Bệnh nhân (ẩn danh — tự khai thác)'
      : 'Bệnh nhân (chưa khai thác)';
  }

  const baseName = askedName && parsed.fullName ? parsed.fullName : 'Bệnh nhân';
  const details: string[] = [];
  if (askedAge && parsed.ageText) {
    details.push(parsed.ageText);
  }
  if (askedJob && parsed.occupationText) {
    details.push(parsed.occupationText);
  }
  return details.length > 0 ? `${baseName} (${details.join(', ')})` : baseName;
}

const SKIP_SCRATCHPAD_IDS = new Set([
  'b1a_chao_hoi',
  'b1b_gioi_thieu_nvyt',
  'b2a_xin_phep',
  'b2b_bao_mat',
  'b_cam_on',
  'b_tom_tat_cls',
]);

function classifyGroup(factId: string): AutoScratchpadGroup {
  if (factId.startsWith('b3') || factId === 's2_xac_nhan_tt') return 'hanh_chinh';
  if (factId === 'b4_ly_do' || factId === 's2_nhac_trieu_chung_cls') return 'ly_do';
  if (
    factId.startsWith('tc1_') ||
    factId.startsWith('tc2_') ||
    factId === 's2_thong_bao_chan_doan' ||
    factId === 's2_huong_dieu_tri' ||
    factId === 's2_kien_thuc_benh'
  ) {
    return 'trieu_chung';
  }
  if (factId.startsWith('tiensu_')) return 'tien_su';
  return 'khac';
}

function getFactShortLabel(fact: PatientFact): string {
  switch (fact.id) {
    case 'b3a_ten':
      return 'Họ tên';
    case 'b3b_tuoi':
      return 'Tuổi';
    case 'b3c_nghe_nghiep':
      return 'Nghề nghiệp';
    case 'b3_nghe_truoc_huu':
      return 'Nghề trước hưu';
    case 'b3d_dia_chi':
      return 'Địa chỉ';
    case 'b4_ly_do':
      return 'Lý do vào viện';
    case 'tiensu_ban_than':
      return 'Tiền sử bản thân';
    case 'tiensu_gia_dinh':
      return 'Tiền sử gia đình';
    default:
      return fact.shortHint?.trim() || fact.stage;
  }
}

/**
 * Tổng hợp các dữ kiện Bác sĩ ĐÃ HỎI (`askCount > 0`) để tự động hiển thị trong Bản nháp
 * (chỉ trích nguyên thông tin bệnh nhân đã trả lời trong ca, không bịa, không ghi đè ghi chú tay).
 */
export function extractAutoScratchpadItems(
  osceCase: OsceCase,
  rubricState: RubricState,
): AutoScratchpadItem[] {
  const parsed = parsePatientDisplayName(osceCase.patientProfile.displayName);
  const items: AutoScratchpadItem[] = [];

  for (const fact of osceCase.facts) {
    if (fact.direction === 'patient_asks') continue;
    if (SKIP_SCRATCHPAD_IDS.has(fact.id)) continue;
    const stateItem = rubricState.items[fact.id];
    if (!stateItem || stateItem.askCount <= 0) continue;

    let value = cleanReplyForNote(fact.patientReply);
    if (fact.id === 'b3a_ten' && parsed.fullName) {
      value = parsed.fullName;
    } else if (fact.id === 'b3b_tuoi' && parsed.ageText) {
      value = parsed.ageText;
    } else if (fact.id === 'b3c_nghe_nghiep' && parsed.occupationText) {
      value = parsed.occupationText;
    }

    if (!value) continue;
    items.push({
      factId: fact.id,
      label: getFactShortLabel(fact),
      value,
      group: classifyGroup(fact.id),
      order: fact.order,
    });
  }

  return items.sort((a, b) => a.order - b.order);
}

export function formatAutoScratchpadText(items: ReadonlyArray<AutoScratchpadItem>): string {
  return items.map((item) => `- ${item.label}: ${item.value}`).join('\n');
}
