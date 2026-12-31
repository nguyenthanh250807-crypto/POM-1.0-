# Prompt gửi Gemini Web: Tạo ngân hàng mẫu câu phản hồi linh hoạt của Giám khảo Trạm 3

> **Cách dùng:** Copy từ dòng `--- BẮT ĐẦU PROMPT ---` đến `--- KẾT THÚC PROMPT ---` dán vào **Gemini Web**. Sau khi Gemini trả file Markdown về, gửi lại cho mình để nạp trực tiếp vào `src/utils/station3Engine.ts` (giống cách đã nạp ngân hàng 1.000 câu của Trạm 1).

--- BẮT ĐẦU PROMPT ---

Bạn là chuyên gia thiết kế lời thoại cho **Giám khảo chấm thi OSCE (Trạm 3 — Tính chuyên nghiệp)**. Hãy tạo một **ngân hàng mẫu câu phản hồi tự nhiên, đời thường, đa biến thể, KHÔNG lặp lại máy móc** để thay thế toàn bộ các câu cứng nhắc của Giám khảo.

## BỐI CẢNH ĐÚNG CỦA TRẠM 3
- Sinh viên **vào trạm là thấy sẵn 1 đoạn văn tình huống + danh sách 6 câu hỏi riêng** (liệt kê TCN vi phạm, chọn 2 TCN nổi bật nhất, trích dẫn câu chữ trong đề, ứng xử Trước khi xảy ra, ứng xử Sau khi đã xảy ra, thái độ giao tiếp tôn trọng).
- **Không bắt buộc đúng thứ tự**, sinh viên có thể gõ gộp nhiều ý hoặc nói nhầm rồi **xin nói lại / sửa lại ý**.
- **Giám khảo ẩn thời gian chờ** (dao động 1 phút đến 1 phút 30 giây nếu thí sinh chưa trả lời) và đóng vai trò **tạo áp lực vừa phải** để thí sinh không nghĩ quá lâu đến hết giờ.
- **Không thi chu trình Gibbs.** **Không lộ đáp án** khi nhắc hoặc hỏi vặn. **Không nói giọng robot** kiểu *"Mình đã ghi nhận"* lặp đi lặp lại.
- Chia **2 sắc thái giọng** cho nhiều nhóm:
  - `binh_tinh` (giám khảo bình tĩnh, hỗ trợ vừa phải)
  - `ap_luc` (giám khảo nghiêm hơn, hối thời gian hoặc khó chịu khi thí sinh lan man/đổ lỗi/thiếu tôn trọng).

## SỐ LƯỢNG MẪU CÂU BẮT BUỘC (TỔNG 300+ CÂU — XUẤT MARKDOWN SẠCH)

Chia đúng **12 nhóm**, mỗi nhóm **20–30 câu khác nhau hoàn toàn** (ngắn gọn 1–2 câu, tự nhiên như giảng viên Y khoa Việt Nam nói trong phòng thi):

1. **`nhac_ap_luc_bat_dau` (30 câu):** Khi sinh viên im lặng quá 1p–1p30s chưa nói câu nào — nhắc nhẹ tạo áp lực thời gian nhưng không lộ đáp án.
2. **`nhac_ap_luc_giua_bai` (30 câu):** Khi sinh viên đang trả lời dở rồi im lặng lâu — nhắc tiếp tục ngắn gọn, đa dạng.
3. **`go_loan_khong_ro_nghia` (30 câu):** Khi sinh viên gõ loạn/nhầm bàn phím/vô nghĩa (`"gfvsdsd"`, `"cdấ"`, `"???"`, `"..."`) — hỏi lại tự nhiên, tuyệt đối **không** khen hay nói *"đã ghi nhận"*.
4. **`xin_noi_lai_sua_y` (25 câu):** Khi sinh viên nhận nói nhầm và xin nói lại/đổi ý (`"em nhầm"`, `"cho em sửa"`, `"ý em là..."`) — đồng ý thoải mái, tạo tâm lý an toàn.
5. **`ghi_nhan_tu_nhien` (30 câu):** Các câu nối ngắn tự nhiên khi thí sinh vừa nói trúng ý để chuyển sang ý tiếp theo (tránh lặp 1 mẫu *"Mình đã ghi nhận"*).
6. **`hoi_thieu_trich_dan` (25 câu):** Khi thí sinh chỉ kể tên TCN suông mà chưa dẫn câu chữ/hành động cụ thể trong đoạn văn.
7. **`hoi_thieu_2_noi_bat` (20 câu):** Khi thí sinh liệt kê nhiều lỗi nhưng chưa chốt rõ đúng 2 TCN nổi bật nhất.
8. **`hoi_thieu_truoc_xay_ra` (25 câu):** Khi thí sinh chỉ nói khắc phục hậu quả mà quên nhánh phòng ngừa **TRƯỚC** khi sự cố xảy ra.
9. **`hoi_thieu_sau_xay_ra` (25 câu):** Khi thí sinh quên nhánh xin lỗi / báo cáo / khắc phục **SAU** khi vi phạm xảy ra.
10. **`canh_bao_liet_ke_tran_lan` (20 câu):** Khi thí sinh kể cả 12–19 TCN ("kể hết cho chắc ăn").
11. **`phan_ung_bay_vi_pham_nguoc` (25 câu):** Khi thí sinh đề xuất xúi giấu lỗi, đổ lỗi cho người bệnh/bạn học, làm cố tiếp, giữ phong bì... (hỏi vặn sắc bén để thí sinh tự nhận ra mâu thuẫn, không lộ đáp án).
12. **`thai_do_xau_lac_de_ket_bai` (30 câu):** Chia 3 tiểu mục × 10 câu: *(a)* thí sinh nói thiếu tôn trọng/cộc lốc, *(b)* lạc đề sang hỏi triệu chứng/kê đơn thuốc, *(c)* chốt bài khi thí sinh đã trả lời đủ cả 6 ý.

## ĐỊNH DẠNG ĐẦU RA

Trình bày thành **bảng Markdown** hoặc **danh sách đánh số** theo đúng từng mã nhóm (`nhac_ap_luc_bat_dau`, …), mỗi dòng ghi rõ:
- `1. [binh_tinh] "..."`
- `2. [ap_luc] "..."`

> **Lưu ý:** Nếu sợ dài quá giới hạn 1 lượt chat, xuất **Nhóm 1–6** trước rồi dừng chờ mình gõ `"tiếp tục 7–12"`. Không nhắc tới từ `"bảng kiểm"`, `"chu trình Gibbs"`, `"điểm số"` hay `"đáp án"` trong lời thoại Giám khảo. Không bịa tên thuốc, liều lượng hay chẩn đoán y khoa.

--- KẾT THÚC PROMPT ---
