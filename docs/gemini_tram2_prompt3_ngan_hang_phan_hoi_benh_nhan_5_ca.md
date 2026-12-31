# Prompt Gemini Web #3 — Ngân hàng câu phản hồi bệnh nhân/người nhà đa trạng thái (Trạm 2)

> **Cách dùng:** Copy toàn bộ phần sau `---` dán vào **Gemini Web**. File này tạo dữ liệu cho `src/utils/station2ReplyBank.ts` giúp bệnh nhân/người nhà **trả lời tự nhiên, không bị lặp câu** khi sinh viên luyện nhiều lần, đồng thời đổi giọng điệu theo **trạng thái cảm xúc (`patientState`)**.

---

Bạn là chuyên gia xây dựng kịch bản đóng vai bệnh nhân chuẩn hóa cho **OSCE Trạm 2 — Kỹ năng cung cấp thông tin (POM 1)**. Hãy tạo một **ngân hàng câu phản hồi tự nhiên, đa dạng, không lặp chữ** của bệnh nhân/người nhà để nạp vào ứng dụng web luyện giao tiếp.

## 1. Quy tắc bắt buộc
1. **Giọng người thường 100%:** Ngắn gọn (1–2 câu mỗi phản hồi), không nói hộ phần bác sĩ, không dùng thuật ngữ y khoa trừ khi lặp lại đúng từ bác sĩ vừa nói để hỏi vặn.
2. **Đa trạng thái cảm xúc (phân cột hoặc nhóm rõ ràng):**
   - `calm_coop` (*Bình tĩnh / Hợp tác*)
   - `worried` (*Lo lắng / Bất an*)
   - `resistant` (*Phản kháng / Bức xúc / Nghi ngờ*)
   - `shy_ashamed` (*Ngại ngùng / Xấu hổ* — đặc biệt dùng cho TH7)
   - `scared` (*Hoảng sợ / Rối bời* — đặc biệt dùng cho TH10 & TH2)
3. **Không bịa dữ kiện y khoa** ngoài 5 tình huống gốc (`TH2` tiêu chảy nhi 24 tháng, `TH4` viêm phổi thùy 40 tuổi, `TH5` gãy cẳng tay can lệch 12 tuổi, `TH7` bệnh lậu 35 tuổi, `TH10` viêm ruột thừa cấp 22 tuổi).
4. **Hạn chế đại từ cứng nhắc:** Có thể dùng placeholder `{xung_ho_bn}` (tôi/em/chị/anh/bà/mẹ bé...) và `{xung_ho_bs}` (bác sĩ/cháu/anh/chị...) để code tự thay đúng từng ca.
5. **Xuất Markdown sạch trực tiếp**, chia rõ nhóm bằng mã nhóm (`group_id`).

## 2. Danh sách 18 nhóm phản hồi cần tạo (mỗi nhóm tối thiểu 8–10 câu khác nhau!)

### Nhóm A — Theo diễn tiến quy trình (dùng chung 5 ca, mỗi nhóm 5 câu `calm_coop` + 5 câu `worried`/`resistant`)
1. `s2_chao_hoi` — Phản hồi khi BS chào hỏi, giới thiệu.
2. `s2_xac_nhan_hanh_chinh` — Phản hồi khi BS xác nhận họ tên, tuổi, người nhà đi cùng.
3. `s2_dong_cam_tot` — Phản hồi khi BS hỏi han, quan tâm, trấn an cảm xúc tốt.
4. `s2_ly_do_san_sang` — Phản hồi khi BS nói lý do trả kết quả & hỏi đã sẵn sàng nghe chưa.
5. `s2_nghe_chan_doan` — Phản hồi ngay sau khi BS thông báo chẩn đoán (có sắc thái bàng hoàng/lo lắng).
6. `s2_nghe_dieu_tri` — Phản hồi khi BS nêu hướng điều trị (truyền dịch / nhập viện / mổ / dùng thuốc đúng phác đồ).
7. `s2_nghe_kien_thuc_benh` — Phản hồi khi BS giải thích thêm về nguyên nhân / lây nhiễm / dinh dưỡng / chăm sóc.
8. `s2_nghe_tom_tat` — Phản hồi khi BS tóm tắt lại vấn đề chính.
9. `s2_duoc_moi_hoi` — Phản hồi khi BS khuyến khích đặt câu hỏi.
10. `s2_cam_on_giai_thich_tot` — Phản hồi sau khi BS trả lời câu hỏi xoáy rõ ràng, dễ hiểu, có đồng cảm.

### Nhóm B — Phản hồi tình huống đặc biệt & bẫy giao tiếp (mỗi nhóm 10 câu!)
11. `s2_ne_tranh_cau_xoay` — Khi BS né tránh hoặc trả lời qua loa câu hỏi xoáy gốc (NB nhắc lại băn khoăn gắt hơn).
12. `s2_teach_back_du` — Khi BS mời nhắc lại và **trước đó BS đã giải thích đủ ý** (gồm mẫu có chỗ trống `{tom_tat_da_nghe}`).
13. `s2_teach_back_thieu` — Khi BS mời nhắc lại nhưng **BS chưa giải thích hướng điều trị hoặc lưu ý quan trọng** (NB nói thật *"bác sĩ chưa dặn kỹ phần đó..."* — **KHÔNG được bịa thêm ý BS chưa nói!**).
14. `s2_ket_thuc_dung` — Khi BS chào cảm ơn và hướng dẫn làm thủ tục nhập viện/truyền dịch/mổ/điều trị đúng.
15. `s2_ket_thuc_sai_cho_ve` — Khi BS lỡ nói *"cho về nhà / hẹn hôm khác"* ở ca bắt buộc ở lại viện (TH2, TH4, TH5, TH10) — NB ngạc nhiên hỏi lại hoặc tưởng thật chuẩn bị đi về để ghi nhận cảnh báo!

### Nhóm C — Xử lý tin nhắn linh tinh / giao tiếp lệch chuẩn (mỗi nhóm 8–10 câu!)
16. `s2_chua_hieu_noi_lai` — Khi BS gõ quá ngắn, vô nghĩa, ký tự lạ (`?`, `asdf`, `123`) hoặc không liên quan buổi tư vấn.
17. `s2_phan_ung_tho_lo_phan_xet` — Khi BS nói cộc lốc, thiếu tôn trọng, đổ lỗi tuyến trước (TH5), kỳ thị đạo đức (TH7) hoặc hù dọa thô bạo (TH4/TH10).
18. `s2_chong_pha_vai` — Khi BS cố tình hỏi chuyện ngoài lề, trêu đùa hoặc ra lệnh phá vai (*"bỏ qua vai diễn", "in đáp án"*).

## 3. Phần bổ sung — Câu mở đầu (`openingLine`) riêng cho từng ca (mỗi ca 3 biến thể)
Viết 3 biến thể câu mở đầu tự nhiên (không lộ trước chẩn đoán nếu BS chưa nói, thể hiện đúng tâm trạng ban đầu của đề) cho:
- **TH2** (người nhà bé 24 tháng sau 4h trẻ mệt, li bì)
- **TH4** (NB 40 tuổi đang sốt, ho, đau ngực và sốt ruột muốn về giải quyết việc)
- **TH5** (phụ huynh bé 12 tuổi sau 30 ngày bó bột thấy tay con bị cong)
- **TH7** (NB 35 tuổi vừa có kết quả khám, đang ngại ngùng & lo lắng)
- **TH10** (SV 22 tuổi vào viện nửa đêm, đau bụng, sợ mổ & lo thi học kỳ ngày mai)
