# Prompt Gemini Web #2 — Ngân hàng câu hỏi lại 2 chiều & Từ điển thuật ngữ khó hiểu (5 ca Trạm 2)

> **Cách dùng:** Copy toàn bộ phần sau `---` dán vào **Gemini Web**. File này tạo dữ liệu cho cơ chế **bệnh nhân chủ động hỏi lại (điểm x2)** và **bắt bẫy bác sĩ dùng thuật ngữ chuyên ngành không giải thích**. Lưu kết quả `.md` gửi lại để nạp vào `src/utils/station2Jargon.ts` và 5 file `public/cases/s2_th*.json`.

---

Bạn là chuyên gia mô phỏng bệnh nhân chuẩn hóa (Standardized Patient) cho kỳ thi **OSCE Trạm 2 — Kỹ năng cung cấp thông tin (POM 1)**. Hãy xây dựng:
1. **Ngân hàng 6 nhóm câu hỏi mặc định** (dùng chung cho cả 5 ca)
2. **Ngân hàng 5 câu hỏi riêng không trùng lặp cho MỖI ca** (TH2, TH4, TH5, TH7, TH10 — tổng cộng 25 câu hỏi gốc + biến thể)
3. **Từ điển thuật ngữ chuyên ngành (`medicalJargonDictionary`)** để app phát hiện khi bác sĩ dùng từ khó hiểu mà chưa giải thích đời thường.

## 1. Quy tắc bắt buộc
1. **Không bịa dữ kiện ngoài đề:** Câu hỏi của NB/người nhà chỉ xoay quanh 5 tình huống gốc (`TH2` tiêu chảy cấp mất nước nặng ở trẻ 24 tháng, `TH4` viêm phổi thùy cần nhập viện, `TH5` gãy kín 2 xương cẳng tay phải bó bột 30 ngày bị can lệch, `TH7` bệnh lậu ở người 35 tuổi đã có gia đình chưa có con, `TH10` viêm ruột thừa cấp giờ thứ 12 cần mổ nội soi cấp cứu).
2. **Giọng điệu người thường:** Câu hỏi tự nhiên, ngắn gọn (1–2 câu), đúng xưng hô của từng nhân vật (mẹ/bố bé ở TH2 & TH5; người lớn 40t ở TH4; người 35t lo lắng kín đáo ở TH7; sinh viên 22t sợ mổ ở TH10).
3. **Chống hỏi trùng (`coveredTopicId`):** Mỗi câu hỏi phải gắn **đúng 1 mã chủ đề** (`nguyen_nhan`, `trieu_chung_cls`, `dieu_tri`, `nhap_vien_phau_thuat`, `tien_luong_khoi_han`, `bien_chung_di_chung`, `lay_nhiem_di_truyen`, `dinh_duong_cham_soc`, `van_dong_sinh_hoat`, `theo_doi_tai_kham`, `thu_tuc_chi_phi`, `tam_ly_ho_tro`) để code bỏ qua nếu bác sĩ đã giải thích trước đó.
4. **Không trùng câu hỏi xoáy gốc trong đề:**
   - TH2 đã có câu gốc: *"Tại sao không truyền dịch ngay từ đầu?"*
   - TH4 đã có câu gốc: *"Xin đơn thuốc về nhà uống, sắp xếp nhập viện sau vì còn nhiều việc"*
   - TH5 đã có 2 câu gốc: *"Có phải do BS bó bột không tốt?"* & *"Có nên chuyển tuyến trên?"*
   - TH7 đã có 2 câu gốc: *"Có lây cho vợ/chồng không?"* & *"Có ảnh hưởng việc có con không?"*
   - TH10 đã có câu gốc: *"Xin tiêm KS giảm đau về nhà thi xong quay lại mổ"*
5. **Xuất Markdown sạch dạng bảng**, dễ chuyển sang JSON/TypeScript.

## 2. Phần A — 6 nhóm câu hỏi mặc định (viết 6 biến thể tự nhiên/nhóm)

Với mỗi nhóm sau, tạo **6 cách hỏi khác nhau của bệnh nhân/người nhà** (đa dạng thái độ: bình tĩnh, lo lắng, vội vã, ngắn gọn) + `coveredTopicId` + gợi ý ý chính bác sĩ cần trả lời (`expectedAnswerIdeas`):

1. `default_q1_khoi_han` — Bệnh này có điều trị khỏi hẳn không hay bị mạn tính?
2. `default_q2_noi_hay_ngoai` — Có cần nhập viện / phẫu thuật không hay chỉ uống thuốc ở nhà?
3. `default_q3_bat_buoc` — Có bắt buộc phải nhập viện / phẫu thuật ngay bây giờ không?
4. `default_q4_bien_chung` — Liệu có để lại biến chứng hay di chứng lâu dài lên cơ thể không?
5. `default_q5_lay_di_truyen` — Bệnh này có phải bệnh di truyền hoặc truyền nhiễm lây cho người nhà không?
6. `default_q6_an_uong_ve_sinh` — Ăn uống, vệ sinh có cần kiêng khem quá mức không?

## 3. Phần B — 5 câu hỏi riêng cho MỖI ca (25 câu gốc + 3 biến thể/câu = 75 biến thể)

Với từng ca `TH2`, `TH4`, `TH5`, `TH7`, `TH10`, lập bảng gồm các cột:
`| Mã câu (vd: th2_q1) | coveredTopicId | Câu hỏi gốc tự nhiên | 3 biến thể câu chữ khác nhau | Ý chính bác sĩ phải giải thích được (không bịa số liệu/liều thuốc) |`

Gợi ý hướng khai thác (không trùng câu gốc):
- **TH2 (Tiêu chảy cấp mất nước nặng, trẻ 24 tháng):** ăn uống/sữa trong lúc tiêu chảy & truyền dịch; dấu hiệu nặng cần báo điều dưỡng ngay; trẻ sốt 38°C thì chườm/chăm sóc thế nào; thời gian theo dõi tại viện; có lây cho bé khác trong nhà không (vệ sinh tay/tã); có cần kiêng đồ ăn hẳn không.
- **TH4 (Viêm phổi thùy, NB 40t):** bao lâu thì bớt sốt/khó thở nếu nằm viện (nêu mức khái quát, không cam kết cứng); có lây cho vợ con ở nhà không; có cần xin nghỉ làm bao lâu; cần mang theo/lưu ý gì khi nằm viện; uống thuốc rồi có tái phát không; có nên tự mua thuốc ho kèm không.
- **TH5 (Gãy kín 2 xương cẳng tay phải can lệch, NB 12t):** mổ xong tay bé có thẳng lại bình thường không; sau mổ phải bó bột/tập phục hồi thế nào; bé có quay lại chơi thể thao được không; có ảnh hưởng đến việc viết/học bằng tay phải không; nếu phẫu thuật thì cần lưu ý chăm sóc vết mổ & biến chứng chung gì.
- **TH7 (Bệnh lậu, NB 35t đã kết hôn chưa có con):** tại sao uống KS tự mua 1 tuần không đỡ (nguy cơ kháng thuốc / sai phác đồ); có cần đưa vợ/chồng đi khám và điều trị cùng không; trong lúc điều trị cần kiêng quan hệ bao lâu; làm sao nói chuyện với bạn đời mà không đổ vỡ; có phải bệnh tự khỏi không; khi nào cần tái khám kiểm tra khỏi hẳn.
- **TH10 (Viêm ruột thừa cấp giờ 12, SV 22t):** mổ nội soi có để lại sẹo to hay đau lắm không; từ giờ tới lúc mổ có được ăn uống gì không (nhịn ăn); nằm viện khoảng mấy ngày để xin hoãn thi; có cần báo bố mẹ/người nhà ký giấy không; sau mổ ăn uống/đi lại thế nào.

## 4. Phần C — Từ điển thuật ngữ chuyên ngành (`medicalJargonDictionary`, tối thiểu 35 mục)

Bao phủ cả 5 ca (mỗi ca ≥ 6–7 thuật ngữ dễ lỡ miệng nói ra khi thi), lập bảng gồm:
`| Mã (vd: j_01) | Ca liên quan | Thuật ngữ chuyên ngành (kèm biến thể không dấu) | Nghĩa đời thường gợi ý | Từ khóa chứng tỏ BS ĐÃ giải thích kèm (nếu có thì KHÔNG phạt) | Câu hỏi vặn lại tự nhiên của NB nếu BS nói mà không giải thích |`

Ví dụ các nhóm thuật ngữ bắt buộc có:
- **TH2:** *mất nước nặng / nhẹ*, *rối loạn điện giải*, *sốc giảm thể tích*, *truyền dịch tĩnh mạch*, *li bì*, *bù dịch đường uống (oresol)*, *tiêu chảy mất nước độ C*
- **TH4:** *viêm phổi thùy*, *đông đặc nhu mô phổi*, *kháng sinh đường tĩnh mạch*, *suy hô hấp*, *nhiễm khuẩn huyết*, *cận lâm sàng*, *tràn dịch màng phổi*
- **TH5:** *can lệch*, *gãy kín 2 xương cẳng tay*, *di lệch*, *kết hợp xương*, *phục hồi chức năng*, *chèn ép khoang*, *đóng đinh nội tủy / nẹp vít*
- **TH7:** *song cầu khuẩn lậu*, *bệnh lây truyền qua đường tình dục (STIs)*, *kháng kháng sinh*, *viêm vùng chậu / viêm mào tinh*, *vô sinh thứ phát*, *điều trị kháng sinh theo phác đồ*
- **TH10:** *viêm ruột thừa cấp*, *viêm phúc mạc*, *áp xe ruột thừa*, *vỡ ruột thừa / thủng ruột thừa*, *phẫu thuật nội soi*, *gây mê nội khí quản*, *điều trị bảo tồn / nội khoa*
