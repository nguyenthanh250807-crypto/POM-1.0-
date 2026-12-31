# Prompt gửi Gemini Web: Chaos Stress-Test hỗn loạn cho 10 ca Trạm 3 (`K01` → `K10`)

> **Mục đích:** Tương đương bộ Chaos Stress-Test của Trạm 1 — sinh các lượt gõ "hỗn loạn, thiếu, sai, đảo thứ tự, nói nhầm xin sửa lại, gõ loạn phím, liệt kê tràn lan, dính bẫy ngược" để stress-test bộ chấm điểm & Giám khảo Trạm 3 trên cả 10 ca.

--- BẮT ĐẦU PROMPT ---

Hãy tạo bộ **Chaos Stress-Test hỗn loạn** cho **10 tình huống Trạm 3 (`K01` → `K10`)** về 19 Tính chuyên nghiệp. Càng thực tế và hỗn loạn càng tốt!

## TÓM TẮT 10 CA (`K01` → `K10`)
- `K01`: Phương đăng Story phiếu xét nghiệm bạn nữ cùng trường (`tcn_04`★, `tcn_10`★, `02`, `03`, `07`, `11`)
- `K02`: Hoàng kết bạn/nhắn tin riêng vợ doanh nhân, nhận phong bì ưu tiên phòng (`tcn_05`★, `tcn_13`★, `01`, `06`, `14`)
- `K03`: Hương ép bác nông dân nghe kém ký giấy nội soi vì vội học tiếng Anh (`tcn_09`★, `tcn_06`★, `02`, `10`, `18`, `17`)
- `K04`: Long nhóm trưởng đẩy việc, ra cổng viện ăn sáng, giao ban sai rồi quát bạn (`tcn_15`★, `tcn_16`★, `03`, `17`, `18`)
- `K05`: Kiên lướt điện thoại không khám, tự điền bừa sinh hiệu, chép bệnh án mẫu (`tcn_01`★, `tcn_12`★, `13`, `11`, `19`, `03`)
- `K06`: Hải thiếu chỉ tiêu tự ý cắt chỉ chưa từng làm, rỉ máu che băng đổ lỗi NB (`tcn_14`★, `tcn_03`★, `01`, `07`, `10`)
- `K07`: Mai chạy 3 CLB thức 2h sáng, trễ 25p, gắt bác gái đi khám mắt (`tcn_08`★, `tcn_17`★, `18`, `02`, `07`)
- `K08`: Việt cắm cúi sổ tay, ngắt lời NB, cãi bác sĩ dự giờ, mỉa bạn (`tcn_07`★, `tcn_18`★, `02`, `10`, `12`)
- `K09`: Thư trách móc công nhân tăng ca quên thuốc, áp đặt ăn đúng 18h (`tcn_19`★, `tcn_02`★, `10`, `18`, `09`)
- `K10`: Khôi lớp trưởng mặc blouse nhàu uống bia, livestream mạo danh BS bán trà giảm cân (`tcn_11`★, `tcn_03`★, `01`, `12`, `13`, `19`)

## MỖI CA TẠO 12 CÂU TEST HỖN LOẠN (TỔNG 120 CÂU)
1. **Câu gõ 1–2 từ rời rạc / đồng nghĩa lạ** (vd: `"hoạt động nhóm"`, `"giữ kín"`, `"sỉ nhục"`, `"vô tâm"`, `"chảnh"`, `"đi muộn"`).
2. **Câu nêu nhầm TCN không có trong ca** (vd trong `K04` lại gõ `"bảo mật"`, trong `K01` lại gõ `"nhận phong bì"`).
3. **Câu gõ loạn bàn phím / teencode siêu ngắn** (vd: `"gfvsdsd"`, `"cdấ"`, `"???"`, `"k bt"`, `"huhu"`).
4. **Câu xin nói lại / sửa lại ý đã nói** (vd: `"ơ nhầm em đổi lại..."`, `"cho em nói lại từ đầu"`).
5. **Câu đảo thứ tự hoàn toàn** (xử lý sau trước → trích dẫn → kể tên TCN sau cùng).
6. **Câu gõ nửa chừng, thiếu dấu, viết tắt tối đa**.
7. **Câu liệt kê tràn lan 14–19 TCN**.
8. **Câu dính bẫy vi phạm ngược đúng ngữ cảnh từng ca**.
9. **Câu kể tên TCN suông không trích dẫn đề**.
10. **Câu chỉ có nhánh Trước (quên Sau)** hoặc **chỉ có nhánh Sau (quên Trước)**.
11. **Câu cãi lại / thiếu tôn trọng giám khảo hoặc người bệnh**.
12. **Câu lạc đề sang trạm 1 (hỏi triệu chứng) hoặc trạm 2 (giải thích bệnh/kê đơn)**.

Xuất bảng Markdown: `Mã ca | STT | Loại lỗi | Câu gõ thí sinh | Hành vi kỳ vọng của Giám khảo | Điểm/cờ kỳ vọng`. Chia 2 đợt (`K01–K05` rồi `K06–K10`). Không dùng chu trình Gibbs.

--- KẾT THÚC PROMPT ---
