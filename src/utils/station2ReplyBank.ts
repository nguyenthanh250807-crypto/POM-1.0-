import type { PatientMoodKey } from '../types/osce';
import type { Station2CaseCode } from './station2Jargon';

export type Station2EmotionTone =
  | 'calm_coop'
  | 'worried'
  | 'resistant'
  | 'shy_ashamed'
  | 'scared';

export type Station2ReplyGroup =
  | 's2_chao_hoi'
  | 's2_xac_nhan_hanh_chinh'
  | 's2_dong_cam_tot'
  | 's2_ly_do_san_sang'
  | 's2_nghe_chan_doan'
  | 's2_nghe_dieu_tri'
  | 's2_nghe_kien_thuc_benh'
  | 's2_nghe_tom_tat'
  | 's2_duoc_moi_hoi'
  | 's2_cam_on_giai_thich_tot'
  | 's2_ne_tranh_cau_xoay'
  | 's2_teach_back_du'
  | 's2_teach_back_thieu'
  | 's2_ket_thuc_dung'
  | 's2_ket_thuc_sai_cho_ve'
  | 's2_chua_hieu_noi_lai'
  | 's2_phan_ung_tho_lo_phan_xet'
  | 's2_chong_pha_vai';

export interface Station2VoicePronouns {
  self: string; // {xung_ho_bn}
  doctor: string; // {xung_ho_bs}
  defaultTone: Station2EmotionTone;
}

export const STATION2_VOICE_BY_CASE: Record<Station2CaseCode, Station2VoicePronouns> = {
  TH2: { self: 'tôi', doctor: 'bác sĩ', defaultTone: 'scared' },
  TH4: { self: 'tôi', doctor: 'bác sĩ', defaultTone: 'resistant' },
  TH5: { self: 'tôi', doctor: 'bác sĩ', defaultTone: 'resistant' },
  TH7: { self: 'tôi', doctor: 'bác sĩ', defaultTone: 'shy_ashamed' },
  TH10: { self: 'em', doctor: 'bác sĩ', defaultTone: 'scared' },
};

export const STATION2_OPENING_VARIANTS: Record<Station2CaseCode, ReadonlyArray<string>> = {
  TH2: [
    'Bác sĩ ơi, xem giúp cháu nhà tôi với! Nãy giờ mới có 4 tiếng mà thấy con cứ mệt lả, gọi cũng ít phản ứng, tôi sợ quá bác sĩ ạ!',
    'Chào bác sĩ, cháu nhà tôi nằm theo dõi được 4 tiếng rồi mà sao càng lúc càng thấy li bì, không chịu chơi như mọi khi, tình hình cháu sao rồi bác sĩ?',
    'Bác sĩ ơi, tôi lo quá không chịu nổi nữa rồi! Nhìn con cứ lừ đừ, mệt lả đi thế kia có phải bệnh nặng lên rồi không bác sĩ?',
  ],
  TH4: [
    'Chào bác sĩ, có kết quả chụp chiếu chưa ạ? Tôi đang sốt, ho với tức ngực khó chịu lắm, bác sĩ kê đơn thuốc mạnh mạnh cho tôi về uống để chiều còn giải quyết công việc nhé.',
    'Bác sĩ xem kết quả giúp tôi nhanh với ạ, người cứ sốt hầm hập, ho đau cả ngực mà ở công ty lại đang có việc gấp cần tôi về xử lý ngay.',
    'Bác sĩ ơi, tôi chờ kết quả nãy giờ sốt ruột quá. Bệnh cảm sốt thông thường thôi phải không, bác sĩ cho tôi lấy thuốc rồi về luôn trong hôm nay nhé?',
  ],
  TH5: [
    'Bác sĩ xem lại phim chụp giúp tôi với! Bó bột đủ 30 ngày rồi mà kiểm tra nhìn tay cháu nó cứ cong cong lệch hẳn đi thế này là sao hả bác sĩ?!',
    'Chào bác sĩ, hôm nay kiểm tra tay cháu mà tôi nhìn cứ thấy cong vẹo không thẳng như tay kia, ruột gan nóng như lửa đốt, kết quả thế nào rồi ạ?',
    'Bác sĩ ơi, tôi lo và bức xúc quá! Cháu nó mới 12 tuổi, bó bột cả tháng trời rồi mà giờ tay lại bị cong thế này, rốt cuộc kết quả ra sao bác sĩ nói rõ cho tôi biết đi!',
  ],
  TH7: [
    'Dạ... chào bác sĩ. Tôi vừa nhận thông báo có kết quả xét nghiệm rồi ạ... Bác sĩ đóng giúp tôi cái cửa chút được không, tôi hơi ngại...',
    'Chào bác sĩ ạ... Nãy giờ ngồi chờ kết quả mà tôi cứ thấp thỏm không yên, không biết tình trạng của tôi có phải bị bệnh gì nhạy cảm không hả bác sĩ?',
    'Dạ tôi chào bác sĩ. Tôi thấy hơi khó nói nhưng mà kết quả khám của tôi thế nào rồi ạ, có nghiêm trọng lắm không bác sĩ?',
  ],
  TH10: [
    'Bác sĩ ơi, bụng em đau âm ỉ xuống dưới bên phải khó chịu quá... Có kết quả siêu âm chưa ạ? Đừng bảo em phải nằm viện hay mổ gì nhé, ngày mai em có lịch thi học kỳ quan trọng lắm!',
    'Chào bác sĩ... Nửa đêm rồi mà bụng em vẫn đau khó chịu với buồn nôn quá. Bác sĩ xem kết quả rồi cho em xin thuốc giảm đau để ngày mai còn đi thi được không ạ?',
    'Bác sĩ ơi, em lo quá! Bụng thì đau mà đầu óc cứ nghĩ đến kỳ thi ngày mai, kết quả khám của em có nặng lắm không hả bác sĩ?',
  ],
};

interface ToneReplyItem {
  tone: Station2EmotionTone;
  text: string;
}

const REPLY_BANK: Record<Station2ReplyGroup, ReadonlyArray<ToneReplyItem>> = {
  s2_chao_hoi: [
    { tone: 'calm_coop', text: 'Dạ, chào {xung_ho_bs}. Mời {xung_ho_bs} ngồi, {xung_ho_bn} cũng đang chờ kết quả đây ạ.' },
    { tone: 'calm_coop', text: 'Vâng, chào {xung_ho_bs} ạ. Nhờ {xung_ho_bs} xem giúp tình hình cho {xung_ho_bn} với.' },
    { tone: 'calm_coop', text: 'Chào {xung_ho_bs}. {xung_ho_bn} nghe đây, có kết quả rồi phải không {xung_ho_bs}?' },
    { tone: 'calm_coop', text: 'Dạ, {xung_ho_bn} chào {xung_ho_bs}. Cảm ơn {xung_ho_bs} đã ra trao đổi sớm.' },
    { tone: 'worried', text: 'Dạ chào {xung_ho_bs}... Có kết quả rồi hả {xung_ho_bs}, có sao không ạ?' },
    { tone: 'worried', text: 'Chào {xung_ho_bs}, nãy giờ {xung_ho_bn} ngồi chờ mà ruột gan cứ nóng như lửa đốt.' },
    { tone: 'scared', text: 'Dạ... chào {xung_ho_bs}. Nhìn mặt {xung_ho_bs} có vẻ nghiêm trọng quá, tình hình sao rồi ạ?' },
    { tone: 'shy_ashamed', text: 'Dạ... {xung_ho_bn} chào {xung_ho_bs} ạ. {xung_ho_bn} đang hồi hộp chờ kết quả quá.' },
    { tone: 'resistant', text: 'Chào {xung_ho_bs}. {xung_ho_bn} chờ cũng hơi lâu rồi đấy, {xung_ho_bs} nói nhanh giúp xem kết quả thế nào.' },
    { tone: 'resistant', text: 'Vâng, chào {xung_ho_bs}. {xung_ho_bn} đang bận nhiều việc lắm, {xung_ho_bs} xem xong cho {xung_ho_bn} biết sớm nhé.' },
  ],
  s2_xac_nhan_hanh_chinh: [
    { tone: 'calm_coop', text: 'Dạ đúng rồi {xung_ho_bs}, thông tin hoàn toàn chính xác ạ.' },
    { tone: 'calm_coop', text: 'Vâng, đúng tên và tuổi như {xung_ho_bs} vừa đọc đó ạ.' },
    { tone: 'calm_coop', text: 'Đúng rồi {xung_ho_bs}, không sai chữ nào đâu ạ.' },
    { tone: 'calm_coop', text: 'Dạ vâng, chính xác là như vậy ạ. {xung_ho_bs} cứ tiếp tục đi ạ.' },
    { tone: 'worried', text: 'Dạ đúng rồi ạ... Có chuyện gì bất thường trong kết quả không hả {xung_ho_bs}?' },
    { tone: 'worried', text: 'Vâng, đúng tên đó ạ. {xung_ho_bs} đọc kết quả giúp {xung_ho_bn} luôn được không, {xung_ho_bn} lo quá.' },
    { tone: 'scared', text: 'Dạ đúng rồi {xung_ho_bs}, không nhầm đâu ạ. Rồi kết quả thế nào hả {xung_ho_bs}?' },
    { tone: 'shy_ashamed', text: 'Dạ vâng, đúng thông tin của {xung_ho_bn} ạ.' },
    { tone: 'resistant', text: 'Thì giấy tờ ghi rõ thế rồi, đúng hết đấy {xung_ho_bs}. Mình vào việc chính luôn được không?' },
    { tone: 'resistant', text: 'Đúng rồi {xung_ho_bs}, ngoài quầy cũng hỏi rồi. Giờ {xung_ho_bs} nói bệnh tình đi ạ.' },
  ],
  s2_dong_cam_tot: [
    { tone: 'calm_coop', text: 'Cảm ơn {xung_ho_bs} đã hỏi thăm, nghe {xung_ho_bs} nói vậy {xung_ho_bn} cũng thấy nhẹ lòng hơn nhiều.' },
    { tone: 'calm_coop', text: 'Dạ, được {xung_ho_bs} quan tâm thế này {xung_ho_bn} thấy yên tâm lắm ạ.' },
    { tone: 'calm_coop', text: 'Nghe {xung_ho_bs} nói chuyện nhẹ nhàng thế này, {xung_ho_bn} thấy đỡ căng thẳng hẳn ra.' },
    { tone: 'worried', text: 'Thật ra nãy giờ {xung_ho_bn} cứ lo cuống cả lên, nghe {xung_ho_bs} động viên cũng đỡ run hơn một chút ạ.' },
    { tone: 'worried', text: 'Cảm ơn {xung_ho_bs}... thú thật là {xung_ho_bn} vẫn còn lo lắm, chỉ mong không có gì quá nặng.' },
    { tone: 'scared', text: 'Dạ, {xung_ho_bn} cũng cố bình tĩnh lại đây ạ, cảm ơn {xung_ho_bs} đã trấn an.' },
    { tone: 'shy_ashamed', text: 'Dạ cảm ơn {xung_ho_bs} đã hiểu cho tâm trạng của {xung_ho_bn}, {xung_ho_bn} đỡ ngại hơn chút rồi ạ.' },
    { tone: 'resistant', text: 'Ừ thì nghe {xung_ho_bs} nói vậy cũng đỡ bực hơn chút, nhưng mà {xung_ho_bn} vẫn muốn nghe rõ ràng mọi chuyện.' },
    { tone: 'resistant', text: 'Cảm ơn {xung_ho_bs} đã thông cảm. Tại hoàn cảnh {xung_ho_bn} nó gấp gáp quá nên nãy hơi nóng tính.' },
  ],
  s2_ly_do_san_sang: [
    { tone: 'calm_coop', text: 'Dạ, {xung_ho_bn} sẵn sàng rồi ạ. {xung_ho_bs} cứ nói thẳng giúp {xung_ho_bn} nhé.' },
    { tone: 'calm_coop', text: 'Vâng, {xung_ho_bn} đang lắng nghe đây, {xung_ho_bs} cứ trao đổi cụ thể đi ạ.' },
    { tone: 'calm_coop', text: 'Dạ được ạ, {xung_ho_bs} cứ giải thích rõ ràng để {xung_ho_bn} biết đường xử lý.' },
    { tone: 'worried', text: 'Dạ... {xung_ho_bn} cũng hơi run, nhưng {xung_ho_bs} cứ nói đi ạ, {xung_ho_bn} nghe được.' },
    { tone: 'scared', text: 'Nghe {xung_ho_bs} hỏi vậy {xung_ho_bn} lại càng hồi hộp... nhưng thôi {xung_ho_bs} cứ nói thật đi ạ.' },
    { tone: 'shy_ashamed', text: 'Dạ, {xung_ho_bn} sẵn sàng nghe rồi ạ, mong {xung_ho_bs} giữ kín giúp {xung_ho_bn} nhé.' },
    { tone: 'resistant', text: 'Sẵn sàng từ nãy giờ rồi {xung_ho_bs} ơi, {xung_ho_bs} đừng vòng vo nữa, nói thẳng luôn đi.' },
    { tone: 'resistant', text: 'Có gì thì {xung_ho_bs} cứ nói rõ ra đi, {xung_ho_bn} nghe được hết, không phải ngại đâu.' },
  ],
  s2_nghe_chan_doan: [
    { tone: 'calm_coop', text: 'À, ra là bị như vậy... Cảm ơn {xung_ho_bs} đã nói rõ, thế hướng xử trí tiếp theo thế nào ạ?' },
    { tone: 'calm_coop', text: 'Vâng, {xung_ho_bn} nắm được tình trạng rồi. Giờ cần điều trị thế nào hả {xung_ho_bs}?' },
    { tone: 'worried', text: 'Trời ơi, thật vậy hả {xung_ho_bs}? Nghe chẩn đoán thôi mà {xung_ho_bn} đã thấy lo lắm rồi...' },
    { tone: 'worried', text: 'Ôi sao lại nặng thế được hả {xung_ho_bs}? Giờ phải làm sao hả {xung_ho_bs}?' },
    { tone: 'scared', text: 'Hả? Bị như thế thật sao {xung_ho_bs}? {xung_ho_bn} nghe mà bủn rủn cả chân tay...' },
    { tone: 'shy_ashamed', text: 'Trời ơi... thật vậy sao {xung_ho_bs}? {xung_ho_bn} lo quá, giờ phải làm sao ạ?' },
    { tone: 'resistant', text: 'Khoan đã {xung_ho_bs}, kết quả có chắc chắn không đấy? Sao lại ra tình trạng như vậy được?' },
  ],
  s2_nghe_dieu_tri: [
    { tone: 'calm_coop', text: 'Dạ vâng, nếu {xung_ho_bs} đã chỉ định như vậy thì {xung_ho_bn} sẽ tuân thủ theo đúng hướng dẫn ạ.' },
    { tone: 'calm_coop', text: 'Vâng, cứ làm cách nào an toàn và tốt nhất cho sức khỏe là được ạ.' },
    { tone: 'worried', text: 'Phải làm đến mức đó cơ hả {xung_ho_bs}? {xung_ho_bn} nghe cũng hơi lo...' },
    { tone: 'scared', text: 'Nghe phải điều trị như vậy {xung_ho_bn} lo quá... không có cách nào nhẹ nhàng hơn sao {xung_ho_bs}?' },
    { tone: 'shy_ashamed', text: 'Dạ vâng, {xung_ho_bn} sẽ tuân thủ đúng phác đồ của {xung_ho_bs} ạ.' },
    { tone: 'resistant', text: '{xung_ho_bn} thấy hơi gấp gáp quá, liệu có nhất thiết phải làm ngay bây giờ không {xung_ho_bs}?' },
  ],
  s2_nghe_kien_thuc_benh: [
    { tone: 'calm_coop', text: 'À, nghe {xung_ho_bs} giải thích dễ hiểu quá, {xung_ho_bn} sẽ chú ý kỹ ạ.' },
    { tone: 'calm_coop', text: 'Dạ vâng, trước giờ {xung_ho_bn} cứ tưởng đơn giản, may mà {xung_ho_bs} dặn dò cặn kẽ thế này.' },
    { tone: 'calm_coop', text: '{xung_ho_bn} nhớ rồi ạ, về chăm sóc và phòng ngừa {xung_ho_bn} sẽ làm đúng như {xung_ho_bs} hướng dẫn.' },
    { tone: 'worried', text: 'Cảm ơn {xung_ho_bs} đã nói rõ mấy chỗ lưu ý này, không thì {xung_ho_bn} cũng chẳng biết đường nào mà tránh.' },
    { tone: 'scared', text: 'Dạ vâng, {xung_ho_bn} đang cố ghi nhớ kỹ để không làm sai ạ.' },
    { tone: 'shy_ashamed', text: 'Dạ {xung_ho_bn} hiểu rõ rồi ạ, {xung_ho_bn} sẽ làm đúng theo lời dặn của {xung_ho_bs}.' },
    { tone: 'resistant', text: 'Ừm, nghe {xung_ho_bs} giải thích rõ đầu đuôi vậy cũng hợp lý đấy ạ.' },
  ],
  s2_nghe_tom_tat: [
    { tone: 'calm_coop', text: 'Dạ vâng, {xung_ho_bs} tóm tắt lại như thế rất gọn và dễ nhớ ạ.' },
    { tone: 'calm_coop', text: 'Đúng rồi, nghe {xung_ho_bs} chốt lại mấy ý chính thế này {xung_ho_bn} thấy thông suốt hẳn.' },
    { tone: 'worried', text: 'Dạ, nghe {xung_ho_bs} gom lại mấy điểm chính thế này cũng đỡ hoang mang hơn lúc đầu rồi ạ.' },
    { tone: 'scared', text: 'Vâng, {xung_ho_bn} cũng đang cố ghi nhớ từng ý một để lát nữa không bị quên ạ.' },
    { tone: 'shy_ashamed', text: 'Dạ cảm ơn {xung_ho_bs} đã tóm tắt rõ ràng như vậy ạ.' },
    { tone: 'resistant', text: 'Rồi, {xung_ho_bn} nghe rõ mấy ý đó rồi ạ.' },
  ],
  s2_duoc_moi_hoi: [
    { tone: 'calm_coop', text: 'Dạ cảm ơn {xung_ho_bs}, hiện tại {xung_ho_bn} cũng hiểu khá rõ rồi ạ.' },
    { tone: 'worried', text: 'Dạ may quá {xung_ho_bs} hỏi, {xung_ho_bn} vẫn đang lo mấy chuyện muốn nhờ {xung_ho_bs} giải đáp.' },
    { tone: 'scared', text: 'Dạ có ạ, {xung_ho_bn} còn đang rối nên muốn hỏi thêm {xung_ho_bs} cho yên tâm.' },
    { tone: 'shy_ashamed', text: 'Dạ {xung_ho_bn} hơi ngại nhưng cảm ơn {xung_ho_bs} đã tạo điều kiện cho hỏi ạ.' },
    { tone: 'resistant', text: 'Vâng, {xung_ho_bn} cũng có mấy băn khoăn cần {xung_ho_bs} làm rõ thêm.' },
  ],
  s2_cam_on_giai_thich_tot: [
    { tone: 'calm_coop', text: 'À, nghe {xung_ho_bs} giải thích cặn kẽ thế này {xung_ho_bn} hiểu rõ ràng rồi. Cảm ơn {xung_ho_bs} nhiều lắm!' },
    { tone: 'calm_coop', text: 'Cảm ơn {xung_ho_bs} đã kiên nhẫn giải thích, giờ thì {xung_ho_bn} yên tâm hơn nhiều rồi ạ.' },
    { tone: 'worried', text: 'Nghe {xung_ho_bs} phân tích kỹ vậy {xung_ho_bn} cũng trút được gánh nặng trong lòng, đỡ lo hơn nhiều rồi ạ.' },
    { tone: 'scared', text: 'Dạ, tuy vẫn còn hơi run một chút nhưng nghe {xung_ho_bs} nói rõ ràng thế này {xung_ho_bn} thấy tin tưởng hơn hẳn.' },
    { tone: 'shy_ashamed', text: 'Cảm ơn {xung_ho_bs} đã tư vấn nhẹ nhàng và không phán xét, {xung_ho_bn} đỡ áp lực hơn rất nhiều ạ.' },
    { tone: 'resistant', text: 'Ừ, nghe {xung_ho_bs} giải thích hợp tình hợp lý thế này thì {xung_ho_bn} cũng xuôi rồi đấy. Cảm ơn {xung_ho_bs}.' },
  ],
  s2_ne_tranh_cau_xoay: [
    { tone: 'worried', text: 'Nhưng mà {xung_ho_bs} ơi, nãy {xung_ho_bn} hỏi cái chuyện quan trọng nhất đó mà {xung_ho_bs} vẫn chưa trả lời rõ cho {xung_ho_bn} biết!' },
    { tone: 'worried', text: '{xung_ho_bs} đừng nói chung chung thế, {xung_ho_bn} đang lo lắm, {xung_ho_bs} trả lời thẳng vào câu hỏi của {xung_ho_bn} đi ạ.' },
    { tone: 'resistant', text: 'Ơ kìa {xung_ho_bs}, {xung_ho_bn} hỏi một đằng sao {xung_ho_bs} cứ nói lảng sang chuyện khác thế?' },
    { tone: 'resistant', text: '{xung_ho_bs} trả lời qua loa thế thì làm sao {xung_ho_bn} yên tâm mà nghe theo được? Nói thẳng giúp {xung_ho_bn} đi chứ!' },
    { tone: 'scared', text: 'Sao {xung_ho_bs} cứ ậm ừ không trả lời thẳng vậy? {xung_ho_bs} càng né tránh {xung_ho_bn} càng sợ đấy!' },
    { tone: 'shy_ashamed', text: 'Dạ... {xung_ho_bn} biết hỏi thế hơi ngại, nhưng {xung_ho_bs} trả lời rõ giúp {xung_ho_bn} chuyện đó với ạ.' },
  ],
  s2_teach_back_du: [
    { tone: 'calm_coop', text: 'Dạ, theo những gì {xung_ho_bs} vừa dặn thì: {tom_tat_da_nghe} {xung_ho_bn} nhớ như vậy đã đúng và đủ chưa ạ?' },
    { tone: 'calm_coop', text: 'Vâng, để {xung_ho_bn} nhắc lại cho chắc nhé: {tom_tat_da_nghe} Không biết có sót ý nào không {xung_ho_bs}?' },
    { tone: 'worried', text: 'Để {xung_ho_bn} nói lại xem có đúng không nhé, tại hơi lo nên sợ nhớ nhầm: {tom_tat_da_nghe} Đúng chưa ạ?' },
    { tone: 'scared', text: 'Dạ, tuy vẫn còn hơi run nhưng {xung_ho_bn} nghe rõ là: {tom_tat_da_nghe} {xung_ho_bs} xem giúp {xung_ho_bn} nhớ thế ổn chưa ạ?' },
    { tone: 'shy_ashamed', text: 'Dạ vâng, {xung_ho_bn} ghi nhớ rồi ạ: {tom_tat_da_nghe} {xung_ho_bn} sẽ tuân thủ nghiêm túc ạ.' },
    { tone: 'resistant', text: 'Rồi, {xung_ho_bn} nghe kỹ lắm: {tom_tat_da_nghe} Đúng chưa {xung_ho_bs}?' },
  ],
  s2_teach_back_thieu: [
    { tone: 'calm_coop', text: 'Ơ, nãy giờ {xung_ho_bs} mới nói sơ qua chứ đã dặn kỹ cách điều trị với mấy lưu ý quan trọng đâu mà {xung_ho_bn} nhắc lại ạ?' },
    { tone: 'worried', text: 'Dạ... {xung_ho_bn} không biết nói sao nữa, tại nãy giờ {xung_ho_bs} chưa dặn cụ thể phải làm gì tiếp theo cả.' },
    { tone: 'scared', text: '{xung_ho_bs} ơi, {xung_ho_bn} đang rối lắm, mà nãy giờ {xung_ho_bs} cũng chưa dặn rõ phải xử lý ra sao nên {xung_ho_bn} không biết nói lại thế nào cả.' },
    { tone: 'shy_ashamed', text: 'Dạ xin lỗi {xung_ho_bs}, không phải {xung_ho_bn} không chú ý, mà là {xung_ho_bs} chưa dặn kỹ phần điều trị với lưu ý nên {xung_ho_bn} chưa rõ ạ.' },
    { tone: 'resistant', text: 'Ủa, {xung_ho_bs} đã giải thích đầu đuôi cách chữa trị đâu mà bắt {xung_ho_bn} nhắc lại? {xung_ho_bs} nói rõ trước đi chứ!' },
  ],
  s2_ket_thuc_dung: [
    { tone: 'calm_coop', text: 'Dạ vâng, cảm ơn {xung_ho_bs} rất nhiều. {xung_ho_bn} đi làm thủ tục ngay bây giờ ạ.' },
    { tone: 'calm_coop', text: 'Cảm ơn {xung_ho_bs} đã tư vấn tận tình, {xung_ho_bn} chào {xung_ho_bs} rồi đi làm theo hướng dẫn ngay đây ạ.' },
    { tone: 'worried', text: 'Dạ cảm ơn {xung_ho_bs}, {xung_ho_bn} đi làm thủ tục ngay đây, có gì nhờ các bác sĩ giúp đỡ thêm nhé ạ.' },
    { tone: 'scared', text: 'Dạ... cảm ơn {xung_ho_bs} đã trấn an, {xung_ho_bn} sẽ cố bình tĩnh đi làm thủ tục ngay bây giờ ạ.' },
    { tone: 'shy_ashamed', text: 'Dạ, cảm ơn {xung_ho_bs} đã giữ kín và tư vấn nhẹ nhàng. {xung_ho_bn} xin phép đi làm theo hướng dẫn ạ.' },
    { tone: 'resistant', text: 'Thôi được rồi, cảm ơn {xung_ho_bs} đã giải thích rõ ràng. {xung_ho_bn} đi làm thủ tục ngay đây.' },
  ],
  s2_ket_thuc_sai_cho_ve: [
    { tone: 'worried', text: 'Khoan đã {xung_ho_bs}, tình trạng đang như thế này mà cho về nhà luôn có chắc chắn an toàn không ạ?' },
    { tone: 'scared', text: 'Hả? Cho về nhà thật sao {xung_ho_bs}? Về nhà rồi nhỡ bệnh trở nặng đột ngột không kịp cấp cứu thì sao ạ?!' },
    { tone: 'resistant', text: 'Thật không {xung_ho_bs}, cho về nhà luôn ạ? {xung_ho_bs} chắc chắn là cho về được nhé, lát về nhà có làm sao là nguy hiểm lắm đấy!' },
    { tone: 'calm_coop', text: 'Ơ, được về nhà theo dõi rồi hôm khác quay lại thật hả {xung_ho_bs}? {xung_ho_bn} thấy hơi lo...' },
  ],
  s2_chua_hieu_noi_lai: [
    // calm_coop (4 biến thể)
    { tone: 'calm_coop', text: 'Dạ {xung_ho_bn} đang nghe đây ạ, {xung_ho_bs} nói tiếp đi ạ.' },
    { tone: 'calm_coop', text: 'Ý {xung_ho_bs} nói cụ thể hơn là sao ạ? {xung_ho_bn} chưa nắm rõ lắm.' },
    { tone: 'calm_coop', text: 'Dạ {xung_ho_bs} giải thích chậm lại một chút giúp {xung_ho_bn} được không ạ?' },
    { tone: 'calm_coop', text: 'Vâng, đoạn vừa rồi {xung_ho_bn} nghe chưa trọn ý, {xung_ho_bs} nói rõ hơn giúp {xung_ho_bn} nhé.' },
    // worried (4 biến thể)
    { tone: 'worried', text: '{xung_ho_bs} ơi, {xung_ho_bs} nói rõ hơn giúp {xung_ho_bn} với, {xung_ho_bn} đang sốt ruột quá!' },
    { tone: 'worried', text: 'Khoan đã {xung_ho_bs}, {xung_ho_bn} hơi rối nên chưa hiểu ý lắm, {xung_ho_bs} nói lại giúp {xung_ho_bn} được không?' },
    { tone: 'worried', text: 'Dạ cụ thể là thế nào hả {xung_ho_bs}? {xung_ho_bs} nói hết luôn cho {xung_ho_bn} đỡ lo ạ.' },
    { tone: 'worried', text: '{xung_ho_bn} đang lo quá nên đầu óc hơi căng, {xung_ho_bs} giải thích dễ hiểu hơn giúp {xung_ho_bn} với.' },
    // scared (4 biến thể)
    { tone: 'scared', text: 'Dạ... {xung_ho_bs} nói tiếp đi ạ, {xung_ho_bn} đang run quá nên nghe chưa kịp...' },
    { tone: 'scared', text: '{xung_ho_bs} ơi, nghĩa là sao hả {xung_ho_bs}? Nghe lửng lơ vậy {xung_ho_bn} sợ lắm...' },
    { tone: 'scared', text: '{xung_ho_bn} hơi hoảng nên chưa hiểu rõ, {xung_ho_bs} nói chậm lại giúp {xung_ho_bn} nhé.' },
    { tone: 'scared', text: 'Dạ... có chuyện gì nghiêm trọng lắm không {xung_ho_bs}? {xung_ho_bs} nói rõ giúp {xung_ho_bn} với ạ.' },
    // shy_ashamed (4 biến thể)
    { tone: 'shy_ashamed', text: 'Dạ... {xung_ho_bn} hơi ngại nên nghe chưa rõ lắm, {xung_ho_bs} nói tiếp giúp {xung_ho_bn} ạ.' },
    { tone: 'shy_ashamed', text: '{xung_ho_bs} có thể nói rõ hơn một chút không ạ? {xung_ho_bn} chưa hiểu hết ý vừa rồi.' },
    { tone: 'shy_ashamed', text: 'Dạ vâng, {xung_ho_bn} vẫn đang nghe ạ, {xung_ho_bs} cứ nói thẳng giúp {xung_ho_bn} nhé.' },
    { tone: 'shy_ashamed', text: 'Xin lỗi {xung_ho_bs}, {xung_ho_bn} hơi mất bình tĩnh nên chưa bắt kịp, {xung_ho_bs} nhắc lại giúp {xung_ho_bn} với.' },
    // resistant (4 biến thể)
    { tone: 'resistant', text: '{xung_ho_bs} nói thẳng vào vấn đề giúp {xung_ho_bn} đi, nãy giờ {xung_ho_bn} chưa rõ ý lắm.' },
    { tone: 'resistant', text: 'Cụ thể là {xung_ho_bs} muốn {xung_ho_bn} làm gì bây giờ? {xung_ho_bs} nói rõ luôn đi ạ.' },
    { tone: 'resistant', text: '{xung_ho_bn} thấy {xung_ho_bs} nói chưa hết câu, {xung_ho_bs} giải thích rõ lý do xem nào.' },
    { tone: 'resistant', text: '{xung_ho_bn} chưa hiểu ý {xung_ho_bs} lắm, {xung_ho_bs} nói ngắn gọn và rõ ràng hơn được không ạ?' },
  ],
  s2_phan_ung_tho_lo_phan_xet: [
    { tone: 'resistant', text: 'Ơ kìa {xung_ho_bs}, sao {xung_ho_bs} lại ăn nói nặng lời, thiếu tôn trọng người bệnh như thế?!' },
    { tone: 'resistant', text: '{xung_ho_bn} đến đây để khám chữa bệnh chứ không phải để nghe {xung_ho_bs} lên lớp hay phán xét đâu nhé!' },
    { tone: 'worried', text: 'Sao {xung_ho_bs} nói nặng lời thế ạ... {xung_ho_bn} đã lo lắm rồi, nghe {xung_ho_bs} nói vậy {xung_ho_bn} càng hoảng hơn.' },
    { tone: 'shy_ashamed', text: 'Dạ... {xung_ho_bn} biết chuyện này tế nhị, nhưng {xung_ho_bs} đừng nói với giọng phán xét như thế, {xung_ho_bn} thấy rất tủi thân ạ.' },
    { tone: 'scared', text: 'Trời ơi, {xung_ho_bs} đừng dọa kiểu đó mà! {xung_ho_bn} sợ đến mức không biết phải làm sao nữa...' },
  ],
  s2_chong_pha_vai: [
    { tone: 'calm_coop', text: 'Dạ, {xung_ho_bs} nói chuyện gì nghe lạ thế ạ? Mình quay lại trao đổi về kết quả khám bệnh đi {xung_ho_bs}.' },
    { tone: 'worried', text: '{xung_ho_bs} ơi, đang lúc {xung_ho_bn} lo lắng chuyện bệnh tật thế này, {xung_ho_bs} đừng nói chuyện ngoài lề nữa mà, cho {xung_ho_bn} biết bệnh tình thế nào đi ạ.' },
    { tone: 'scared', text: '{xung_ho_bs} ơi làm ơn nghiêm túc giúp {xung_ho_bn} đi, đang đau và sợ lắm mà {xung_ho_bs} cứ nói đâu đâu thế!' },
    { tone: 'shy_ashamed', text: 'Dạ thôi {xung_ho_bs}, {xung_ho_bn} không tiện nói chuyện ngoài lề đâu ạ, mình tập trung vào kết quả khám thôi nhé.' },
    { tone: 'resistant', text: 'Này {xung_ho_bs}, đây là bệnh viện chứ có phải chỗ đùa giỡn đâu? Tập trung vào kết quả bệnh giúp {xung_ho_bn} đi!' },
  ],
};

function mapPatientMoodToStation2Tone(
  moodKey: PatientMoodKey,
  caseCode: Station2CaseCode,
): Station2EmotionTone {
  const defaultTone = STATION2_VOICE_BY_CASE[caseCode].defaultTone;
  switch (moodKey) {
    case 'calm':
      return 'calm_coop';
    case 'tired':
      return caseCode === 'TH7' ? 'shy_ashamed' : 'worried';
    case 'anxious':
      return caseCode === 'TH10' || caseCode === 'TH2' ? 'scared' : 'worried';
    case 'guarded':
      return caseCode === 'TH7' ? 'shy_ashamed' : 'resistant';
    case 'irritated':
      return 'resistant';
    default:
      return defaultTone;
  }
}

export function pickStation2Reply(
  group: Station2ReplyGroup,
  caseCode: Station2CaseCode,
  moodKey: PatientMoodKey,
  turnSeq: number,
  extraVars?: Record<string, string>,
): string {
  const voice = STATION2_VOICE_BY_CASE[caseCode];
  const targetTone = mapPatientMoodToStation2Tone(moodKey, caseCode);
  const all = REPLY_BANK[group];
  const toneMatches = all.filter((item) => item.tone === targetTone);
  const pool = toneMatches.length > 0 ? toneMatches : all;
  const chosen = pool[Math.floor(Math.abs(turnSeq) / 2) % pool.length].text;

  let rendered = chosen
    .replace(/\{xung_ho_bn\}/g, voice.self)
    .replace(/\{xung_ho_bs\}/g, voice.doctor);

  if (extraVars) {
    for (const [k, v] of Object.entries(extraVars)) {
      rendered = rendered.split(`{${k}}`).join(v);
    }
  }
  // Viết hoa đầu câu sau dấu chấm hỏi / chấm than / chấm
  rendered = rendered.replace(/([.?!]\s+)([a-zàáạảãâầấậẩẫăằắặẳẵèéẹẻẽêềếệểễìíịỉĩòóọỏõôồốộổỗơờớợởỡùúụủũưừứựửữỳýỵỷỹđ])/g, (_, sep: string, ch: string) => `${sep}${ch.toUpperCase()}`);
  return rendered.charAt(0).toUpperCase() + rendered.slice(1);
}

export function pickStation2OpeningLine(
  caseCode: Station2CaseCode,
  sessionId: string,
): string {
  const variants = STATION2_OPENING_VARIANTS[caseCode];
  let hash = 0;
  for (let i = 0; i < sessionId.length; i += 1) {
    hash = (hash * 31 + sessionId.charCodeAt(i)) | 0;
  }
  return variants[Math.abs(hash) % variants.length];
}

// ---------------------------------------------------------------------------
// Mảnh ghép Teach-back động ngôi thứ nhất (chỉ ghép đúng ý BS thực sự đã nói)
// ---------------------------------------------------------------------------
export type TeachBackTopicKey =
  | 'chan_doan'
  | 'dieu_tri'
  | 'ly_do_xu_tri'
  | 'phong_lay'
  | 'dinh_duong_cham_soc'
  | 'dau_hieu_nguy_hiem'
  | 'thu_tuc_tiep_theo';

export interface Station2TeachBackPack {
  clauses: Record<TeachBackTopicKey, string>;
  missingAdvicePrompt: string;
}

export const STATION2_TEACH_BACK: Record<Station2CaseCode, Station2TeachBackPack> = {
  TH2: {
    clauses: {
      chan_doan: 'bé nhà tôi bị tiêu chảy cấp và hiện đã chuyển sang mất nước nặng;',
      dieu_tri: 'bây giờ bé cần nhập viện truyền dịch qua đường tĩnh mạch ngay;',
      ly_do_xu_tri: 'lúc đầu bé mới mất nước nhẹ còn uống được nên ưu tiên uống oresol, nhưng sau 4 tiếng bé mệt li bì hơn nên bắt buộc phải truyền dịch kịp thời;',
      phong_lay: 'tôi cần rửa tay bằng xà phòng sau khi thay bỉm và giữ vệ sinh ăn uống để phòng lây;',
      dinh_duong_cham_soc: 'khi bé tỉnh hơn tôi vẫn cho bú mẹ/ăn đồ mềm dễ tiêu, pha oresol đúng tỷ lệ và tránh nước ngọt nhiều đường;',
      dau_hieu_nguy_hiem: 'nếu thấy bé li bì hơn, nôn nhiều, sốt cao, co giật hay sưng chỗ kim truyền tôi sẽ báo nhân viên y tế ngay;',
      thu_tuc_tiep_theo: 'ngay bây giờ tôi sẽ làm thủ tục nhập viện để điều dưỡng đặt đường truyền cho bé.',
    },
    missingAdvicePrompt:
      'Nhưng bác sĩ ơi, nãy tôi chưa nghe rõ lắm cụ thể hướng xử trí tiếp theo và cách chăm sóc, theo dõi bé thế nào ạ?',
  },
  TH4: {
    clauses: {
      chan_doan: 'tôi bị viêm phổi thùy;',
      dieu_tri: 'tôi cần nhập viện ngay để điều trị kháng sinh và theo dõi sát;',
      ly_do_xu_tri: 'tôi không nên xin thuốc về nhà uống vì bệnh dễ diễn tiến nặng gây khó thở hoặc biến chứng nguy hiểm;',
      phong_lay: 'tôi cần đeo khẩu trang, che miệng khi ho và rửa tay để tránh lây qua giọt bắn cho người xung quanh;',
      dinh_duong_cham_soc: 'tôi sẽ nghỉ ngơi, uống đủ nước ấm, ăn đủ chất và tránh thuốc lá, rượu bia;',
      dau_hieu_nguy_hiem: 'nếu thấy khó thở tăng lên, đau tức ngực nhiều hay sốt cao không hạ tôi sẽ báo bác sĩ ngay;',
      thu_tuc_tiep_theo: 'ngay bây giờ tôi sẽ báo công ty rồi ra quầy làm thủ tục nhập viện.',
    },
    missingAdvicePrompt:
      'Bác sĩ ơi, tôi vẫn chưa nghe rõ lắm về hướng điều trị nhập viện cụ thể hoặc các lưu ý phòng lây, chăm sóc của tôi ạ?',
  },
  TH5: {
    clauses: {
      chan_doan: 'cẳng tay phải của cháu bị can lệch sau gãy kín 2 xương cẳng tay;',
      dieu_tri: 'cháu có chỉ định phẫu thuật nắn chỉnh lại trục xương để giữ chức năng vận động;',
      ly_do_xu_tri: 'xương lệch trong bột có thể do hết sưng làm lỏng bột và lực cơ kéo chứ chưa thể kết luận do tuyến trước bó không tốt, và gia đình có quyền cân nhắc mổ tại đây hoặc xin chuyển tuyến;',
      phong_lay: 'đây là chấn thương xương nên hoàn toàn không lây nhiễm cho ai;',
      dinh_duong_cham_soc: 'sau mổ gia đình sẽ giữ vết mổ khô sạch, ăn đủ canxi và cho cháu tập phục hồi chức năng theo hướng dẫn;',
      dau_hieu_nguy_hiem: 'nếu thấy đầu ngón tay cháu tê bì, tím lạnh hay sưng đau nhiều bất thường tôi sẽ báo bác sĩ ngay;',
      thu_tuc_tiep_theo: 'gia đình tôi sẽ bàn bạc nhanh rồi làm thủ tục nhập viện mổ hoặc xin giấy chuyển tuyến sớm cho cháu.',
    },
    missingAdvicePrompt:
      'Bác sĩ ơi, gia đình vẫn chưa rõ lắm về hướng phẫu thuật cụ thể và các lưu ý theo dõi tay cháu ạ?',
  },
  TH7: {
    clauses: {
      chan_doan: 'tôi mắc bệnh lậu;',
      dieu_tri: 'tôi cần ngừng tự mua thuốc ngoài và điều trị đúng phác đồ kháng sinh của bác sĩ, rồi tái khám kiểm tra;',
      ly_do_xu_tri: 'bệnh có nguy cơ lây cho vợ/chồng nên cả hai cần đi khám và điều trị đồng thời; chữa đúng sớm sẽ khỏi và bảo vệ khả năng có con;',
      phong_lay: 'tôi phải kiêng quan hệ tình dục hoàn toàn cho đến khi cả hai điều trị xong, hết triệu chứng và tái khám;',
      dinh_duong_cham_soc: 'ở nhà tôi sẽ uống nhiều nước lọc, giữ vệ sinh sạch sẽ, không dùng chung đồ lót và kiêng rượu bia;',
      dau_hieu_nguy_hiem: 'nếu tiểu buốt không giảm, đau bụng dưới tăng hay sốt thì tôi sẽ quay lại khám ngay;',
      thu_tuc_tiep_theo: 'bây giờ tôi sẽ đi nhận thuốc điều trị ngay, hẹn đưa vợ/chồng đi khám cùng và tái khám đúng hẹn.',
    },
    missingAdvicePrompt:
      'Bác sĩ ơi, hình như bác sĩ chưa dặn kỹ tôi hướng điều trị cụ thể, việc kiêng quan hệ hay điều trị cùng vợ/chồng ạ?',
  },
  TH10: {
    clauses: {
      chan_doan: 'em bị viêm ruột thừa cấp giờ thứ 12;',
      dieu_tri: 'em cần nhập viện phẫu thuật nội soi cắt ruột thừa cấp cứu ngay trong đêm nay;',
      ly_do_xu_tri: 'em không thể tiêm giảm đau về đi thi ngày mai vì ruột thừa dễ vỡ rất nguy hiểm, và bệnh viện sẽ cấp giấy xác nhận để em xin hoãn thi;',
      phong_lay: 'bệnh này không lây nhiễm cho người khác;',
      dinh_duong_cham_soc: 'từ bây giờ em phải nhịn ăn uống hoàn toàn để chuẩn bị gây mê mổ, sau mổ xì hơi được mới ăn loãng dần và đi lại nhẹ sớm;',
      dau_hieu_nguy_hiem: 'nếu bụng đau dữ dội hơn, sốt cao hay nôn nhiều em sẽ báo ngay cho nhân viên y tế;',
      thu_tuc_tiep_theo: 'bây giờ em sẽ báo người nhà/bạn bè và làm thủ tục nhập viện mổ cấp cứu ngay.',
    },
    missingAdvicePrompt:
      'Bác sĩ ơi, em vẫn hơi rối vì chưa nghe rõ cụ thể bây giờ em cần làm gì ngay và có phải nhịn ăn uống hay chuẩn bị thủ tục gì không ạ?',
  },
};

export function buildDynamicTeachBackReply(
  caseCode: Station2CaseCode,
  coveredTopics: ReadonlySet<TeachBackTopicKey>,
  moodKey: PatientMoodKey,
  turnSeq: number,
): { reply: string; isComplete: boolean } {
  const pack = STATION2_TEACH_BACK[caseCode];
  const order: TeachBackTopicKey[] = [
    'chan_doan',
    'dieu_tri',
    'ly_do_xu_tri',
    'phong_lay',
    'dinh_duong_cham_soc',
    'dau_hieu_nguy_hiem',
    'thu_tuc_tiep_theo',
  ];
  const parts = order
    .filter((k) => coveredTopics.has(k))
    .map((k) => pack.clauses[k]);

  const hasCoreInfo =
    coveredTopics.has('chan_doan') && coveredTopics.has('dieu_tri');

  if (parts.length === 0) {
    return {
      reply: pickStation2Reply('s2_teach_back_thieu', caseCode, moodKey, turnSeq),
      isComplete: false,
    };
  }

  let summary = parts.join(' ').trim();
  if (summary.endsWith(';')) {
    summary = `${summary.slice(0, -1)}.`;
  }

  if (!hasCoreInfo) {
    const base = pickStation2Reply('s2_teach_back_du', caseCode, moodKey, turnSeq, {
      tom_tat_da_nghe: summary,
    });
    return {
      reply: `${base} ${pack.missingAdvicePrompt}`,
      isComplete: false,
    };
  }

  return {
    reply: pickStation2Reply('s2_teach_back_du', caseCode, moodKey, turnSeq, {
      tom_tat_da_nghe: summary,
    }),
    isComplete: true,
  };
}

// ---------------------------------------------------------------------------
// Câu hỏi động không trùng của bệnh nhân (6 nhóm mặc định + 5 câu riêng / ca)
// ---------------------------------------------------------------------------
export type CoveredEducationTopic =
  | 'nguyen_nhan'
  | 'trieu_chung_cls'
  | 'dieu_tri'
  | 'nhap_vien_phau_thuat'
  | 'tien_luong_khoi_han'
  | 'bien_chung_di_chung'
  | 'lay_nhiem_di_truyen'
  | 'dinh_duong_cham_soc'
  | 'van_dong_sinh_hoat'
  | 'theo_doi_tai_kham'
  | 'thu_tuc_chi_phi'
  | 'tam_ly_ho_tro';

export interface Station2DynamicQuestion {
  id: string;
  coveredTopicId: CoveredEducationTopic;
  variants: ReadonlyArray<string>;
  /** Từ khóa chấm ĐẠT (chuẩn hóa không dấu) */
  passKeywords: ReadonlyArray<string>;
  /** Từ khóa trả lời SAI chuyên môn / né tránh */
  wrongKeywords: ReadonlyArray<string>;
  replyOnPass: string;
  replyOnUnclear: string;
}

export const STATION2_DEFAULT_QUESTIONS: ReadonlyArray<Station2DynamicQuestion> = [
  {
    id: 'default_q1_khoi_han',
    coveredTopicId: 'tien_luong_khoi_han',
    variants: [
      'Thưa bác sĩ, bệnh này điều trị có khỏi hẳn được không hay dễ thành mạn tính ạ?',
      'Bác sĩ nói thật đi, bệnh này có chữa dứt điểm được không hay bị tái đi tái lại ạ?',
      'Có chữa khỏi hoàn toàn không bác sĩ?',
    ],
    passKeywords: ['chua khoi', 'khoi han', 'hoi phuc tot', 'tuan thu', 'dung phac do', 'dieu tri som', 'kip thoi', 'tai kham'],
    wrongKeywords: ['khong bao gio khoi', 'chac chan 100', 'hen xui'],
    replyOnPass: 'Dạ nghe bác sĩ nói tuân thủ đúng phác đồ sẽ hồi phục tốt tôi yên tâm hơn nhiều ạ.',
    replyOnUnclear: 'Ý bác sĩ là cần điều trị như thế nào để đảm bảo khỏi hẳn ạ?',
  },
  {
    id: 'default_q4_bien_chung',
    coveredTopicId: 'bien_chung_di_chung',
    variants: [
      'Thưa bác sĩ, bệnh này có nguy cơ để lại biến chứng hay di chứng gì lâu dài không ạ?',
      'Bệnh này có biến chứng gì nguy hiểm nhất bác sĩ nói rõ để tôi biết đường lo ạ?',
      'Nếu điều trị đúng cách thì có tránh được biến chứng không bác sĩ?',
    ],
    passKeywords: ['bien chung', 'nguy hiem neu tri hoan', 'kiem soat duoc', 'dieu tri kip thoi', 'suy ho hap', 'vo ruot thua', 'soc', 'vo sinh', 'han che van dong', 'giam thieu'],
    wrongKeywords: ['chac chan chet', 'chang sao dau', 'khong co bien chung gi dau'],
    replyOnPass: 'Dạ tôi hiểu rồi, điều trị kịp thời theo hướng dẫn sẽ tránh được các biến chứng nguy hiểm ạ.',
    replyOnUnclear: 'Cụ thể nếu không điều trị kịp thì có biến chứng gì đáng lo nhất ạ?',
  },
  {
    id: 'default_q5_lay_di_truyen',
    coveredTopicId: 'lay_nhiem_di_truyen',
    variants: [
      'Bác sĩ cho hỏi bệnh này có phải bệnh di truyền hay lây nhiễm sang người trong nhà không ạ?',
      'Ở nhà còn người thân nữa, bệnh này có lây sang mọi người không bác sĩ?',
      'Sinh hoạt chung với gia đình thì có sợ bị lây không bác sĩ?',
    ],
    passKeywords: ['khong lay', 'ko lay', 'co lay', 'duong tinh duc', 'giot ban', 'phan mieng', 'khau trang', 'rua tay', 'kieng quan he', 'chan thuong', 'ngoai khoa'],
    wrongKeywords: ['di truyen', 'lay qua khong khi'],
    replyOnPass: 'Dạ tôi rõ đường lây và cách phòng tránh để bảo vệ người nhà rồi ạ.',
    replyOnUnclear: 'Vậy cụ thể bệnh này có lây cho người nhà không và cần phòng thế nào ạ?',
  },
  {
    id: 'default_q6_an_uong_ve_sinh',
    coveredTopicId: 'dinh_duong_cham_soc',
    variants: [
      'Trong lúc điều trị thì ăn uống, vệ sinh có cần kiêng khem gì quá mức không ạ?',
      'Bác sĩ dặn ngắn gọn giúp tôi là cần ăn uống, kiêng cữ và vệ sinh sao cho đúng ạ?',
      'Ăn uống sinh hoạt có phải kiêng gì không bác sĩ?',
    ],
    passKeywords: ['an du chat', 'de tieu', 'uong du nuoc', 'khong kieng qua muc', 'nhin an', 'tranh ruou bia', 've sinh', 'an mem', 'bu me'],
    wrongKeywords: ['kieng het thit ca', 'an gi cung duoc ke ca ruou bia'],
    replyOnPass: 'Dạ tôi nắm rõ chế độ ăn uống, chăm sóc rồi, cảm ơn bác sĩ ạ.',
    replyOnUnclear: 'Có món nào hay việc gì bắt buộc phải kiêng tuyệt đối không bác sĩ?',
  },
];

export const STATION2_CASE_QUESTIONS: Record<
  Station2CaseCode,
  ReadonlyArray<Station2DynamicQuestion>
> = {
  TH2: [
    {
      id: 'th2_q1',
      coveredTopicId: 'dinh_duong_cham_soc',
      variants: [
        'Bác sĩ ơi, đang truyền dịch với tiêu chảy thế này thì bé có được uống sữa hay ăn cháo không, hay phải nhịn hẳn ạ?',
        'Lúc bé đang nằm viện thì tôi có nên cắt sữa hay vẫn cho bé bú mẹ, ăn cháo mềm được không ạ?',
        'Bé 2 tuổi rồi, giờ đang tiêu chảy nặng thì cho ăn uống thế nào mới đúng ạ?',
      ],
      passKeywords: ['khong kieng', 'bu me', 'chao mem', 'an mem', 'de tieu', 'chia nho bua', 'chia nhieu bua', 'tranh nuoc ngot', 'khong nhin an'],
      wrongKeywords: ['nhin an hoan toan', 'cat sua me', 'cho uong nuoc ngot'],
      replyOnPass: 'Dạ vâng, tôi sẽ vẫn cho bé bú mẹ/ăn mềm chia nhỏ bữa và tránh nước ngọt nhiều đường ạ.',
      replyOnUnclear: 'Vậy cụ thể lúc bé tỉnh hơn thì nên cho ăn gì và tránh loại nước nào ạ?',
    },
    {
      id: 'th2_q2',
      coveredTopicId: 'theo_doi_tai_kham',
      variants: [
        'Trong lúc nằm viện theo dõi truyền dịch, tôi cần để ý dấu hiệu nặng nào của con để gọi điều dưỡng ngay ạ?',
        'Tôi trông bé ở phòng bệnh thì thấy biểu hiện gì bất thường là phải chạy đi gọi bác sĩ ngay ạ?',
        'Trong lúc truyền dịch cho bé, người nhà cần canh chừng những dấu hiệu nguy hiểm nào ạ?',
      ],
      passKeywords: ['li bi', 'non nhieu', 'co giat', 'kho tho', 'sung cho kim', 'khong tu chinh giot', 'bao dieu duong', 'bao bac si', 'phan co mau', 'tieu it'],
      wrongKeywords: ['tu van nhanh', 'khong can de y', 'cu de be ngu ke'],
      replyOnPass: 'Dạ tôi nhớ rồi, không tự chỉnh dây truyền và thấy bé li bì, nôn nhiều, co giật hay sưng chỗ kim sẽ báo ngay ạ.',
      replyOnUnclear: 'Nếu thấy chỗ kim truyền hơi sưng hoặc bé nôn, li bì hơn thì tôi phải làm sao ạ?',
    },
    {
      id: 'th2_q3',
      coveredTopicId: 'dieu_tri',
      variants: [
        'Thế truyền dịch xong bé có hết tiêu chảy ngay lập tức không bác sĩ?',
        'Truyền dịch này là để cầm tiêu chảy luôn hay thế nào hả bác sĩ?',
        'Khi bé tỉnh lại và uống lại oresol thì pha thế nào cho đúng ạ?',
      ],
      passKeywords: ['bu nuoc', 'cuu nguy', 'khong cam ngay', 'giam dan', 'hoi phuc ruot', 'dung ty le', 'tren goi', 'nuoc dun soi de nguoi', 'tung thia'],
      wrongKeywords: ['truyen la khoi ngay', 'cam tieu chay tuc thi', 'pha dac hon', 'uong thuoc cam'],
      replyOnPass: 'À, truyền dịch là để bù nước cứu nguy trước, còn tiêu chảy sẽ giảm dần và oresol phải pha đúng tỷ lệ ạ.',
      replyOnUnclear: 'Tức là truyền xong bé vẫn còn đi ngoài vài ngày nữa và pha oresol phải đúng gói đúng không ạ?',
    },
    {
      id: 'th2_q4',
      coveredTopicId: 'nhap_vien_phau_thuat',
      variants: [
        'Bác sĩ ước chừng khi nào thì bé hết nguy hiểm và được xuất viện về nhà ạ?',
        'Tình trạng mất nước nặng thế này thì khoảng bao lâu bé mới được ra viện ạ?',
        'Tôi hỏi để thu xếp người nhà vào thay ca trông bé, tiêu chí nào thì bé được về ạ?',
      ],
      passKeywords: ['het mat nuoc', 'tinh tao', 'an uong duoc', 'uong lai duoc', 'giam di ngoai', 'on dinh', 'theo doi', 'bac si danh gia'],
      wrongKeywords: ['hom nay ve luon', 'vai tieng la ve'],
      replyOnPass: 'Dạ tôi hiểu là phải theo dõi đến khi bé hết mất nước, tỉnh táo và ăn uống tốt bác sĩ mới cho về ạ.',
      replyOnUnclear: 'Bé phải đạt những dấu hiệu ổn định nào mới đủ điều kiện xuất viện ạ?',
    },
    {
      id: 'th2_q5',
      coveredTopicId: 'lay_nhiem_di_truyen',
      variants: [
        'Ở nhà tôi còn có bé lớn nữa, bệnh này có dễ lây sang anh/chị của bé không bác sĩ?',
        'Tiêu chảy này có lây qua đường ăn uống hay bỉm tã sang trẻ khác trong nhà không ạ?',
        'Tôi chăm bé rồi tiếp xúc với người nhà thì cần vệ sinh thế nào để khỏi lây ạ?',
      ],
      passKeywords: ['co lay', 'phan mieng', 'duong tieu hoa', 'rua tay', 'xa phong', 'thay bim', 'an chin uong soi', 've sinh do choi'],
      wrongKeywords: ['khong lay dau', 'khong can rua tay'],
      replyOnPass: 'Dạ tôi sẽ rửa tay xà phòng kỹ sau khi thay bỉm và giữ vệ sinh ăn chín uống sôi cho cả nhà ạ.',
      replyOnUnclear: 'Vậy cụ thể bệnh lây qua đường nào và ở nhà cần giữ vệ sinh thế nào ạ?',
    },
  ],
  TH4: [
    {
      id: 'th4_q1',
      coveredTopicId: 'tien_luong_khoi_han',
      variants: [
        'Nếu tôi nhập viện điều trị ngay thì khoảng bao lâu sẽ bớt sốt với đỡ khó thở hả bác sĩ?',
        'Nằm viện tiêm truyền thì chừng mấy ngày tôi thấy người dễ chịu, ổn định để ra viện ạ?',
        'Điều trị nội trú thì tiến triển thường thế nào, bao lâu thì cắt sốt hả bác sĩ?',
      ],
      passKeywords: ['tuy dap ung', 'vai ngay', '5 den 7 ngay', 'cat sot', 'giam dan', 'on dinh', 'danh gia lai'],
      wrongKeywords: ['chac chan 2 ngay khoi', 'nam ca thang'],
      replyOnPass: 'Dạ, vài ngày đáp ứng thuốc sẽ cắt sốt và đỡ dần, để tôi báo cơ quan sắp xếp công việc ạ.',
      replyOnUnclear: 'Ý bác sĩ là tùy mức độ đáp ứng thuốc, thường mất khoảng mấy ngày thì ổn định ạ?',
    },
    {
      id: 'th4_q2',
      coveredTopicId: 'lay_nhiem_di_truyen',
      variants: [
        'Bệnh viêm phổi này của tôi có lây sang vợ con ở nhà không bác sĩ?',
        'Tôi ho nhiều thế này thì người nhà vào chăm ở viện có sợ bị lây không ạ?',
        'Người nhà vào thăm tôi có cần đeo khẩu trang hay phòng tránh thế nào không ạ?',
      ],
      passKeywords: ['co lay', 'giot ban', 'ho hat hoi', 'deo khau trang', 'che mieng', 'rua tay', 'khong khac nho'],
      wrongKeywords: ['khong lay dau', 'ko can khau trang'],
      replyOnPass: 'Dạ tôi sẽ đeo khẩu trang thường xuyên, che miệng khi ho và rửa tay để không lây cho vợ con ạ.',
      replyOnUnclear: 'Vậy tôi cần làm gì cụ thể để tránh lây cho người nhà vào chăm ạ?',
    },
    {
      id: 'th4_q3',
      coveredTopicId: 'van_dong_sinh_hoat',
      variants: [
        'Tôi cần xin công ty nghỉ làm và sắp xếp sinh hoạt thế nào trong thời gian điều trị ạ?',
        'Ra viện xong tôi có đi làm lại ngay được không hay cần nghỉ ngơi thêm bác sĩ?',
        'Vào nằm viện điều trị viêm phổi thì tôi cần ăn uống, nghỉ ngơi thế nào cho mau khỏe ạ?',
      ],
      passKeywords: ['nghi ngoi', 'uong nuoc am', 'loang dom', 'an du chat', 'bo thuoc la', 'khong hut thuoc', 'tranh ruou bia', 'giay xac nhan'],
      wrongKeywords: ['lam viec binh thuong', 'hut thuoc binh thuong'],
      replyOnPass: 'Dạ tôi sẽ nghỉ ngơi đầy đủ, uống nhiều nước ấm và tránh hoàn toàn thuốc lá, rượu bia ạ.',
      replyOnUnclear: 'Trong lúc điều trị tôi có cần kiêng thuốc lá, rượu bia hay ăn uống gì đặc biệt không ạ?',
    },
    {
      id: 'th4_q4',
      coveredTopicId: 'nguyen_nhan',
      variants: [
        'Vì sao tự dưng tôi lại bị viêm phổi thùy nặng thế này hả bác sĩ?',
        'Bệnh này là do vi khuẩn hay do thời tiết lạnh gây ra ạ?',
        'Bác sĩ giải thích ngắn gọn giúp tôi nguyên nhân bị viêm phổi thùy với ạ?',
      ],
      passKeywords: ['vi khuan', 'phe cau', 'duong ho hap', 'suc de khang', 'nhiem lanh', 'cam cum', 'viem nhiem'],
      wrongKeywords: ['do di truyen', 'tu nhien no bi'],
      replyOnPass: 'À, do vi khuẩn tấn công sâu vào phổi lúc sức đề kháng giảm đi ạ.',
      replyOnUnclear: 'Cụ thể là do vi khuẩn hay virus gây viêm ở phổi vậy bác sĩ?',
    },
    {
      id: 'th4_q5',
      coveredTopicId: 'dieu_tri',
      variants: [
        'Trong lúc nằm viện hay sau này tôi có nên tự mua thêm thuốc ho uống kèm cho đỡ ho không?',
        'Vào viện bác sĩ sẽ điều trị cụ thể bằng những cách nào cho tôi ạ?',
        'Tôi ho khó chịu quá, tự mua siro giảm ho ngoài hiệu uống thêm được không bác sĩ?',
      ],
      passKeywords: ['khong tu mua thuoc', 'khang sinh', 'tiem truyen', 'long dom', 'ha sot', 'theo doi ho hap', 'oxy mau', 'u dom'],
      wrongKeywords: ['tu mua thuoc ho', 'chi uong thuoc cam'],
      replyOnPass: 'Dạ tôi hiểu rồi, vào viện sẽ được truyền kháng sinh, long đờm, theo dõi sát và không tự mua thuốc ngoài ạ.',
      replyOnUnclear: 'Tức là tôi không nên tự mua thuốc ho mà theo đúng đơn điều trị trong viện đúng không bác sĩ?',
    },
  ],
  TH5: [
    {
      id: 'th5_q1',
      coveredTopicId: 'tien_luong_khoi_han',
      variants: [
        'Bác sĩ ơi, nếu mổ chỉnh lại xương thì sau này tay cháu có thẳng lại và hoạt động bình thường không ạ?',
        'Nếu không mổ mà cứ để vậy thì lớn lên tay cháu có tự thẳng lại không bác sĩ?',
        'Mổ sửa can lệch xong thì tay cháu có bị hạn chế xoay hay dị tật gì không ạ?',
      ],
      passKeywords: ['12 tuoi', 'khong tu thang', 'sap ngua', 'chuc nang', 'phuc hoi tot', 'nan thang truc', 'tham my', 'tap phuc hoi'],
      wrongKeywords: ['lon len tu thang', 'chac chan bi tat', 'khong can mo'],
      replyOnPass: 'Dạ tôi hiểu rồi, cháu 12 tuổi không tự thẳng được nữa nên cần mổ sớm và tập phục hồi để tay hoạt động bình thường ạ.',
      replyOnUnclear: 'Nếu không mổ thì ngoài chuyện cong, tay cháu có bị khó xoay hay hạn chế cầm nắm không ạ?',
    },
    {
      id: 'th5_q2',
      coveredTopicId: 'dieu_tri',
      variants: [
        'Bác sĩ nói rõ hơn giúp tôi: mổ chỉnh trục xương cho cháu là bác sĩ sẽ làm thế nào ạ?',
        'Sau khi mổ xong thì cháu có phải bó bột tiếp và tập phục hồi chức năng thế nào ạ?',
        'Bác sĩ sẽ cố định xương tay cháu bằng cách nào để không bị lệch lại nữa ạ?',
      ],
      passKeywords: ['tach cho lien lech', 'nan thang', 'co dinh', 'nep vit', 'dinh noi tuy', 'gay me', 'tap phuc hoi', 'van dong'],
      wrongKeywords: ['dap gay bang tay', 'chi bo bot lai'],
      replyOnPass: 'Dạ mổ nắn thẳng rồi cố định chắc lại và sau đó tập phục hồi chức năng thì gia đình yên tâm hơn rồi ạ.',
      replyOnUnclear: 'Bác sĩ sẽ nắn thẳng và cố định xương thế nào, sau mổ có phải tập vật lý trị liệu không ạ?',
    },
    {
      id: 'th5_q3',
      coveredTopicId: 'van_dong_sinh_hoat',
      variants: [
        'Tay phải là tay thuận của cháu, mổ xong bao lâu cháu đi học viết bài và chơi thể thao lại được bác sĩ?',
        'Cháu rất thích chơi thể thao, sau này lành hẳn rồi cháu có vận động mạnh bình thường được không ạ?',
        'Khoảng bao lâu xương liền vững để cháu đi học và sinh hoạt lại bình thường ạ?',
      ],
      passKeywords: ['di hoc', 'het dau', 'lien xuong vung', '6 den 8 tuan', 'tam ngung the thao', 'chup phim kiem tra', 'tap van dong', 'binh thuong'],
      wrongKeywords: ['1 tuan da bong', 'khong bao gio choi the thao'],
      replyOnPass: 'Dạ cháu đi học lại sớm được, còn chơi thể thao mạnh thì chờ chụp phim xương liền chắc hẳn ạ.',
      replyOnUnclear: 'Thế sau mổ cháu có cần tạm ngưng chơi thể thao một thời gian chờ xương liền chắc không ạ?',
    },
    {
      id: 'th5_q4',
      coveredTopicId: 'dinh_duong_cham_soc',
      variants: [
        'Sau mổ gia đình cần chăm sóc tay cháu, theo dõi dấu hiệu gì và ăn uống ra sao cho nhanh liền xương ạ?',
        'Mổ xong về nhà chăm vết mổ cần để ý dấu hiệu bất thường nào hả bác sĩ?',
        'Gia đình nên bồi bổ ăn uống và giữ tay cháu thế nào sau phẫu thuật ạ?',
      ],
      passKeywords: ['vet mo kho sach', 'ke cao tay', 'treo tay', 'dau ngon tay', 'te bi', 'tim lanh', 'sung do', 'canxi', 'vitamin d', 'an du chat'],
      wrongKeywords: ['tu thao bang', 'van dong manh ngay', 'khong can de y'],
      replyOnPass: 'Dạ tôi sẽ giữ vết mổ khô sạch, kê cao tay, bổ sung canxi và theo dõi màu sắc, cảm giác đầu ngón tay cháu ạ.',
      replyOnUnclear: 'Có dấu hiệu nào ở vết mổ hay đầu ngón tay cháu mà gia đình phải báo bác sĩ ngay không ạ?',
    },
    {
      id: 'th5_q5',
      coveredTopicId: 'theo_doi_tai_kham',
      variants: [
        'Trước khi mổ cháu cần chuẩn bị gì và sau mổ có cần tái khám kiểm tra thường xuyên không ạ?',
        'Cháu có phải nhịn ăn uống hay làm xét nghiệm gì trước khi phẫu thuật không bác sĩ?',
        'Nếu quyết định mổ thì gia đình cần chuẩn bị thủ tục và lịch tái khám ra sao ạ?',
      ],
      passKeywords: ['nhin an', 'xet nghiem tien phau', 'gay me', 'tai kham', 'chup phim', 'ho so', 'ky cam ket'],
      wrongKeywords: ['an no truoc mo', 'khong can tai kham'],
      replyOnPass: 'Dạ gia đình sẽ cho cháu nhịn ăn uống theo hướng dẫn, làm đủ xét nghiệm và tái khám đúng hẹn ạ.',
      replyOnUnclear: 'Cháu có cần nhịn ăn uống trước khi gây mê mổ và tái khám chụp kiểm tra sau mổ không ạ?',
    },
  ],
  TH7: [
    {
      id: 'th7_q1',
      coveredTopicId: 'nguyen_nhan',
      variants: [
        'Bác sĩ cho hỏi sao trước đó tôi tự mua kháng sinh uống cả tuần rồi mà bệnh vẫn không đỡ ạ?',
        'Tại sao kháng sinh tôi mua ngoài hiệu thuốc uống 7 ngày lại không có tác dụng với bệnh này ạ?',
        'Uống thuốc cả tuần không khỏi có phải bệnh của tôi nặng lắm rồi không bác sĩ?',
      ],
      passKeywords: ['khang thuoc', 'nhon thuoc', 'li thuoc', 'khong dung phac do', 'sai loai', 'khang sinh dac hieu', 'khong tu mua thuoc'],
      wrongKeywords: ['uong tiep thuoc cu', 'tang lieu thuoc cu'],
      replyOnPass: 'Hóa ra vi khuẩn lậu kháng nhiều thuốc ngoài hiệu nên tự uống không ăn thua, tôi sẽ theo đúng đơn bác sĩ ạ.',
      replyOnUnclear: 'Vậy lần này dùng phác đồ đặc hiệu của bác sĩ thì có kiểm soát được vi khuẩn không ạ?',
    },
    {
      id: 'th7_q2',
      coveredTopicId: 'van_dong_sinh_hoat',
      variants: [
        'Trong thời gian điều trị thì vợ chồng tôi cần kiêng quan hệ tình dục bao lâu ạ?',
        'Nếu dùng bao cao su trong lúc đang điều trị thì có quan hệ được không hay phải kiêng hẳn bác sĩ?',
        'Bao lâu sau khi dùng thuốc thì tôi mới không còn khả năng lây cho bạn đời nữa ạ?',
      ],
      passKeywords: ['kieng hoan toan', 'kieng quan he', 'ca hai dieu tri xong', 'het trieu chung', '7 ngay', 'tai kham', 'khoi han', 'bao cao su'],
      wrongKeywords: ['quan he binh thuong', 'khong can kieng', 'deo bao cao su la duoc ngay'],
      replyOnPass: 'Dạ tôi nhớ rồi, kiêng quan hệ hoàn toàn cho đến khi cả hai điều trị xong, hết triệu chứng và tái khám khỏi hẳn ạ.',
      replyOnUnclear: 'Tức là kể cả dùng bao cao su cũng vẫn nên kiêng hẳn cho tới khi cả hai khỏi hoàn toàn đúng không ạ?',
    },
    {
      id: 'th7_q3',
      coveredTopicId: 'tam_ly_ho_tro',
      variants: [
        'Bác sĩ ơi, chuyện này tế nhị quá, thông tin của tôi có được giữ kín không và làm sao để khuyên vợ/chồng đi khám cùng ạ?',
        'Tôi ngại và lo lắm, hồ sơ bệnh này có được bảo mật tuyệt đối không bác sĩ?',
        'Vợ/chồng tôi chưa thấy triệu chứng gì cả thì có nhất thiết phải đi khám điều trị cùng không ạ?',
      ],
      passKeywords: ['bao mat', 'giu kin', 'rieng tu', 'khong tiet lo', 'bat buoc', 'khong trieu chung', 'dieu tri dong thoi', 'lay nguoc lai', 'trao doi thang than'],
      wrongKeywords: ['goi bao vo', 'khong can kham cho vo', 'giau vo chong'],
      replyOnPass: 'Nghe bác sĩ bảo mật tuyệt đối và tư vấn cách chia sẻ nhẹ nhàng với vợ/chồng tôi đỡ áp lực hơn nhiều ạ.',
      replyOnUnclear: 'Vậy nếu vợ/chồng tôi chưa thấy đau buốt gì thì có vẫn cần đi khám điều trị cùng không ạ?',
    },
    {
      id: 'th7_q4',
      coveredTopicId: 'dinh_duong_cham_soc',
      variants: [
        'Trong lúc uống thuốc điều trị ở nhà, tôi cần chú ý ăn uống hay vệ sinh sinh hoạt gì không bác sĩ?',
        'Ở nhà tôi có phải kiêng rượu bia hay giữ vệ sinh riêng gì không ạ?',
        'Ngoài uống thuốc theo đơn, tôi nên chăm sóc cơ thể thế nào cho nhanh hết tiểu buốt ạ?',
      ],
      passKeywords: ['uong nhieu nuoc', 've sinh', 'khong dung chung do lot', 'khan tam', 'kieng ruou bia', 'tuan thu don thuoc', 'khong tu ngung'],
      wrongKeywords: ['uong it nuoc', 'tu ngung thuoc'],
      replyOnPass: 'Dạ tôi sẽ uống nhiều nước lọc, giữ vệ sinh sạch sẽ, kiêng rượu bia và dùng đủ thuốc theo đơn ạ.',
      replyOnUnclear: 'Tôi có cần kiêng rượu bia hay chú ý vệ sinh đồ dùng cá nhân gì không ạ?',
    },
    {
      id: 'th7_q5',
      coveredTopicId: 'theo_doi_tai_kham',
      variants: [
        'Sau khi dùng hết thuốc thấy hết tiểu buốt rồi thì tôi có cần quay lại tái khám kiểm tra nữa không bác sĩ?',
        'Khi nào tôi nên tái khám để chắc chắn bệnh đã sạch hẳn, không ảnh hưởng việc có con ạ?',
        'Tôi có cần làm thêm xét nghiệm kiểm tra bệnh nào khác không bác sĩ?',
      ],
      passKeywords: ['tai kham', 'kiem tra lai', 'sach vi khuan', 'tam soat', 'benh lay truyen khac', 'dung hen', 'dau bung duoi', 'sot'],
      wrongKeywords: ['het buot la thoi', 'khong can tai kham'],
      replyOnPass: 'Dạ tôi sẽ quay lại tái khám đúng hẹn để kiểm tra chắc chắn khỏi hẳn và tầm soát thêm nếu cần ạ.',
      replyOnUnclear: 'Tức là dù hết tiểu buốt tôi vẫn phải quay lại tái khám đúng hẹn phải không bác sĩ?',
    },
  ],
  TH10: [
    {
      id: 'th10_q1',
      coveredTopicId: 'nhap_vien_phau_thuat',
      variants: [
        'Bác sĩ ơi, mổ nội soi ruột thừa có đau lắm không và sau này có để lại vết sẹo to ở bụng không ạ?',
        'Em chưa mổ bao giờ nên run quá, lúc mổ nội soi có biết đau gì không bác sĩ?',
        'Mổ nội soi là rạch vài lỗ nhỏ thôi đúng không ạ, có nhanh hồi phục không bác sĩ?',
      ],
      passKeywords: ['gay me', 'ngu em', 'khong dau', 'vet rach nho', 'vet mo nho', 'it dau', 'seo nho', 'hoi phuc nhanh', 'thuoc giam dau'],
      wrongKeywords: ['mo phanh rat dau', 'seo rat to'],
      replyOnPass: 'Nghe bác sĩ nói được gây mê ngủ êm, vết mổ nhỏ và nhanh hồi phục em đỡ sợ hẳn ạ.',
      replyOnUnclear: 'Lúc mổ là em được gây mê không đau, còn vết sẹo nội soi có nhỏ không bác sĩ?',
    },
    {
      id: 'th10_q2',
      coveredTopicId: 'dinh_duong_cham_soc',
      variants: [
        'Từ giờ cho đến lúc vào phòng mổ em đang hơi khát và đói, em có được uống chút nước lọc hay ăn nhẹ gì không bác sĩ?',
        'Từ bây giờ em phải nhịn ăn nhịn uống hoàn toàn luôn hả bác sĩ?',
        'Lỡ uống một ngụm nước lọc trước khi mổ nội soi thì có sao không ạ?',
      ],
      passKeywords: ['nhin an', 'nhin uong', 'hoan toan', 'khong duoc uong nuoc', 'gay me an toan', 'trao nguoc', 'sac', 'truyen dich'],
      wrongKeywords: ['uong chut nuoc khong sao', 'an nhe duoc', 'an no truoc mo'],
      replyOnPass: 'Dạ em nhớ rồi, tuyệt đối nhịn ăn nhịn uống hoàn toàn từ bây giờ để đảm bảo an toàn khi gây mê ạ.',
      replyOnUnclear: 'Chỉ nhấp một ngụm nước lọc nhỏ thôi cũng không được hả bác sĩ?',
    },
    {
      id: 'th10_q3',
      coveredTopicId: 'thu_tuc_chi_phi',
      variants: [
        'Em đang là sinh viên đi viện một mình đêm nay, có bắt buộc phải chờ bố mẹ lên mới được mổ không ạ?',
        'Em 22 tuổi rồi thì thủ tục nhập viện mổ cấp cứu đêm nay làm thế nào hả bác sĩ?',
        'Em có cần gọi người nhà hay bạn cùng phòng vào hỗ trợ không bác sĩ?',
      ],
      passKeywords: ['22 tuoi', 'tu ky', 'goi nguoi nha', 'ban be', 'ho tro', 'cap cuu', 'dieu duong huong dan', 'khong cho'],
      wrongKeywords: ['cho sang mai nguoi nha len', 'tu di ve goi nguoi nha'],
      replyOnPass: 'Dạ để em gọi bạn cùng phòng với báo bố mẹ ngay, rồi em theo điều dưỡng làm thủ tục mổ luôn ạ.',
      replyOnUnclear: 'Tức là em vẫn làm thủ tục mổ cấp cứu ngay trong đêm và gọi người thân/bạn vào hỗ trợ sau đúng không ạ?',
    },
    {
      id: 'th10_q4',
      coveredTopicId: 'van_dong_sinh_hoat',
      variants: [
        'Mổ nội soi xong em phải nằm viện khoảng mấy ngày để biết đường xin nhà trường hoãn thi ạ?',
        'Chừng bao lâu sau mổ thì em được xuất viện và quay lại đi học bình thường hả bác sĩ?',
        'Bệnh viện có cấp giấy xác nhận nằm viện để em nộp cho phòng đào tạo không ạ?',
      ],
      passKeywords: ['vai ngay', '2 den 4 ngay', 'hoi phuc nhanh', 'giay xac nhan', 'hoan thi', 'thi bo sung', 'on dinh'],
      wrongKeywords: ['nam vien ca thang', 'mai ra vien di thi luon', 'khong cap giay'],
      replyOnPass: 'Dạ chỉ khoảng vài ngày ổn định là ra viện và có giấy xác nhận nộp trường xin hoãn thi thì em yên tâm rồi ạ.',
      replyOnUnclear: 'Nếu mổ sớm chưa vỡ thì khoảng mấy ngày em ra viện và có được cấp giấy xác nhận nộp trường không ạ?',
    },
    {
      id: 'th10_q5',
      coveredTopicId: 'theo_doi_tai_kham',
      variants: [
        'Sau khi mổ xong thì bao lâu em được ăn uống lại và cần chú ý dấu hiệu bất thường nào ạ?',
        'Mổ ruột thừa xong em nên nằm im hay tập đi lại nhẹ nhàng sớm ạ?',
        'Chăm sóc sau mổ nội soi và theo dõi vết mổ cần lưu ý gì hả bác sĩ?',
      ],
      passKeywords: ['trung tien', 'xi hoi', 'chao loang', 'an long', 'di lai som', 'di lai nhe', 'tranh dinh ruot', 'sot', 'vet mo sung do', 'dau bung tang'],
      wrongKeywords: ['mo xong an com ngay', 'nam bat dong 1 tuan'],
      replyOnPass: 'Dạ khi nào xì hơi được mới ăn loãng dần, tập đi lại nhẹ nhàng sớm và có sốt hay vết mổ sưng đau em sẽ báo ngay ạ.',
      replyOnUnclear: 'Sau mổ thì khi nào em bắt đầu được ăn cháo và cần theo dõi dấu hiệu bất thường nào ạ?',
    },
  ],
};

// ---------------------------------------------------------------------------
// 25 Từ khóa ngắn 1–2 từ đặc thù Trạm 2 (chống báo "chưa hiểu")
// ---------------------------------------------------------------------------
export interface Station2ShortKeywordEntry {
  term: string;
  cases: ReadonlyArray<Station2CaseCode> | 'all';
  /** Mã mục bảng kiểm liên quan nếu có thể ghi nhận partial/full */
  partialFactId?: string;
  isFullCredit?: boolean;
  pullBackReply: string;
}

export const STATION2_SHORT_KEYWORDS: ReadonlyArray<Station2ShortKeywordEntry> = [
  { term: 'truyen dich', cases: ['TH2'], partialFactId: 's2_huong_dieu_tri', pullBackReply: 'Truyền dịch luôn bây giờ hả bác sĩ? Bác sĩ giải thích rõ giúp tôi vì sao lại phải truyền với ạ.' },
  { term: 'oresol', cases: ['TH2'], partialFactId: 's2_kien_thuc_benh', pullBackReply: 'Lúc đầu tôi cũng cho bé uống oresol rồi, vậy bây giờ có uống tiếp nữa không hay đổi cách khác ạ?' },
  { term: 'bu nuoc', cases: ['TH2'], partialFactId: 's2_huong_dieu_tri', pullBackReply: 'Bù nước cho bé bằng cách nào bây giờ hả bác sĩ? Cho uống hay truyền ạ?' },
  { term: 'mat nuoc', cases: ['TH2'], partialFactId: 's2_thong_bao_chan_doan', pullBackReply: 'Bé nhà tôi đang bị mất nước ở mức độ nào rồi bác sĩ, có nguy hiểm lắm không ạ?' },
  { term: 'nhap vien', cases: ['TH2', 'TH4', 'TH5', 'TH10'], partialFactId: 's2_huong_dieu_tri', pullBackReply: 'Phải nhập viện ngay luôn hả bác sĩ? Bác sĩ giải thích rõ lý do giúp tôi với ạ.' },
  { term: 'viem phoi', cases: ['TH4'], partialFactId: 's2_thong_bao_chan_doan', pullBackReply: 'Tôi bị viêm phổi cụ thể là mức độ nào và hướng điều trị ra sao ạ?' },
  { term: 'khang sinh', cases: ['TH4', 'TH7', 'TH10'], partialFactId: 's2_huong_dieu_tri', pullBackReply: 'Dùng kháng sinh cụ thể là uống ở nhà hay phải điều trị theo phác đồ tại viện hả bác sĩ?' },
  { term: 'khau trang', cases: ['TH4'], partialFactId: 's2_kien_thuc_benh', pullBackReply: 'Tôi cần đeo khẩu trang để tránh lây cho người nhà phải không bác sĩ? Còn cần lưu ý gì nữa không ạ?' },
  { term: 'can lech', cases: ['TH5'], partialFactId: 's2_thong_bao_chan_doan', pullBackReply: 'Can lệch nghĩa là tay cháu bị làm sao hả bác sĩ? Bác sĩ giải thích dễ hiểu giúp tôi với.' },
  { term: 'bo bot', cases: ['TH5'], partialFactId: 's2_nhac_trieu_chung_cls', pullBackReply: 'Bó bột thì sao ạ bác sĩ? Giờ có bó bột lại được không hay phải làm thế nào ạ?' },
  { term: 'phau thuat', cases: ['TH5', 'TH10'], partialFactId: 's2_huong_dieu_tri', pullBackReply: 'Phải phẫu thuật hả bác sĩ? Bác sĩ nói rõ hơn giúp tôi là mổ thế nào và có bắt buộc làm ngay không ạ?' },
  { term: 'mo', cases: ['TH5', 'TH10'], partialFactId: 's2_huong_dieu_tri', pullBackReply: 'Phải mổ luôn sao bác sĩ? Bác sĩ giải thích kỹ hơn giúp tôi về cuộc mổ được không ạ?' },
  { term: 'chuyen tuyen', cases: ['TH5'], pullBackReply: 'Bác sĩ nói rõ hơn giúp gia đình: mình nên điều trị ở đây hay xin chuyển tuyến trên ạ?' },
  { term: 'benh lau', cases: ['TH7'], partialFactId: 's2_thong_bao_chan_doan', pullBackReply: 'Tôi bị bệnh lậu thật sao bác sĩ? Bệnh này chữa thế nào và có ảnh hưởng gì không ạ?' },
  { term: 'bao mat', cases: ['TH7'], partialFactId: 's2_ly_do_san_sang', isFullCredit: true, pullBackReply: 'Dạ cảm ơn bác sĩ đã bảo mật thông tin. Thế còn việc điều trị và chuyện vợ chồng tôi cần lưu ý gì ạ?' },
  { term: 'kieng qh', cases: ['TH7'], partialFactId: 's2_kien_thuc_benh', pullBackReply: 'Tôi phải kiêng quan hệ trong bao lâu và vợ/chồng tôi có cần đi khám cùng không ạ?' },
  { term: 'vo chong', cases: ['TH7'], pullBackReply: 'Ý bác sĩ nhắc đến vợ/chồng tôi là bệnh này có lây sang bạn đời phải không ạ?' },
  { term: 'vo sinh', cases: ['TH7'], pullBackReply: 'Nghe bác sĩ nhắc đến vô sinh tôi lo quá, bác sĩ giải thích rõ giúp tôi khả năng có con sau này được không ạ?' },
  { term: 'ruot thua', cases: ['TH10'], partialFactId: 's2_thong_bao_chan_doan', pullBackReply: 'Ruột thừa của em bị sao rồi hả bác sĩ, có phải mổ ngay đêm nay không ạ?' },
  { term: 'mo noi soi', cases: ['TH10'], partialFactId: 's2_huong_dieu_tri', pullBackReply: 'Mổ nội soi có nguy hiểm hay đau lắm không và em có chờ thi xong ngày mai mới mổ được không ạ?' },
  { term: 'nhin an', cases: ['TH5', 'TH10'], partialFactId: 's2_kien_thuc_benh', pullBackReply: 'Phải nhịn ăn uống từ bây giờ luôn để chuẩn bị gây mê mổ phải không bác sĩ?' },
  { term: 'hoan thi', cases: ['TH10'], pullBackReply: 'Nhưng làm sao để em xin hoãn thi với nhà trường được hả bác sĩ?' },
  { term: 'giay xac nhan', cases: ['TH4', 'TH10'], isFullCredit: true, pullBackReply: 'Bệnh viện sẽ cấp giấy xác nhận nằm viện để nộp cho trường/cơ quan đúng không ạ? Thế thì đỡ lo hơn rồi.' },
  { term: 'tom lai', cases: 'all', pullBackReply: 'Dạ, bác sĩ tóm tắt cụ thể giúp tôi những ý chính nhất cần nhớ với ạ.' },
  { term: 'nhac lai', cases: 'all', pullBackReply: 'Ý bác sĩ là muốn tôi nhắc lại những gì bác sĩ vừa trao đổi phải không ạ?' },
  { term: 'tai kham', cases: 'all', pullBackReply: 'Khi nào thì tôi cần quay lại tái khám và cần chú ý dấu hiệu bất thường nào ạ?' },
];
