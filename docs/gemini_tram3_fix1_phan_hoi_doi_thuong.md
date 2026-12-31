# [Dạng 1/4] Prompt Gemini Web — Ngân hàng câu phản hồi Giám khảo đời thường & Bù nhóm mỏng (Trạm 3)

> **Dùng độc lập:** Copy toàn bộ file này gửi cho **1 tab Gemini Web riêng**.
> **Nguyên tắc bắt buộc:**
> - **KHÔNG** dùng chu trình Gibbs (chỉ thi 19 Tính chuyên nghiệp — POM 1 Trạm 3).
> - Giọng Giám khảo tiếng Việt tự nhiên như phòng thi OSCE thật, **không xúc phạm thí sinh**.
> - Chia rõ 2 sắc thái: `binh_tinh` (hỗ trợ, nhắc nhẹ) vs `ap_luc` (nghiêm hơn, giục tiến độ).

## Lỗi thực tế cần xử lý
Khi tự chạy kiểm thử Trạm 3, các câu giao tiếp đời thường của thí sinh bị Giám khảo mắng nhầm thành gõ nhầm phím:
- `"chào thầy"`, `"chào cô ạ"`, `"dạ em nghe rồi"`, `"đợi em suy nghĩ chút ạ"`, `"em không biết câu này ạ"`, `"thầy nhắc lại câu hỏi giúp em được không"`, `"em hết ý rồi ạ"` → đều nhận câu `"Em gõ nhầm phím à? Em nhập lại rõ ràng hơn giúp thầy/cô nhé."`
- `"alo"`, `"oke"`, `"uh"`, `"hmm"` → bị nhận diện là `gibberish` và mắng `"Mấy ký tự vô nghĩa này không tính là câu trả lời đâu em nhé, gõ lại ngay đi"`.

Ngoài ra, 4 nhóm trong ngân hàng câu Giám khảo (`315` câu) hiện đang quá mỏng:
- `ket_bai`: `binh_tinh=8`, `ap_luc=2`
- `thai_do_xau`: `binh_tinh=3`, `ap_luc=7`
- `lac_de`: `binh_tinh=5`, `ap_luc=5`
- `xin_noi_lai_sua_y`: `binh_tinh=18`, `ap_luc=7`

## Yêu cầu xuất (Markdown sạch, đủ không cắt cụt)

### Phần 1 — Bù câu cho 4 nhóm mỏng
Bổ sung câu mới (không trùng lặp, tự nhiên) sao cho **mỗi giọng có thêm ít nhất 12 câu mới** cho:
1. `ket_bai` (ưu tiên giọng `ap_luc` vì mới có 2 câu)
2. `thai_do_xau` (ưu tiên giọng `binh_tinh` vì mới có 3 câu — giữ nghiêm túc, lịch sự, không cay nghiệt)
3. `lac_de` (bổ sung cả `binh_tinh` và `ap_luc`)
4. `xin_noi_lai_sua_y` (ưu tiên giọng `ap_luc` vì mới có 7 câu)

### Phần 2 — Tạo 6 nhóm hội thoại đời thường MỚI
Với **mỗi nhóm**, xuất:
- **12 câu `binh_tinh`**
- **12 câu `ap_luc`**
- **10 mẫu cụm từ / viết tắt không dấu** giúp code nhận diện đúng ý thí sinh (tránh nhầm sang gõ loạn phím `gfvsdsd`, `cdấ`).

6 nhóm bắt buộc:
1. `chao_hoi_giam_khao` — *"chào thầy"*, *"chào cô ạ"*, *"dạ em nghe rồi"*, *"em bắt đầu nhé"*.
2. `xin_cho_chut_suy_nghi` — *"đợi em suy nghĩ chút ạ"*, *"cho em 10 giây"*, *"hmm"*, *"từ từ ạ"*.
3. `em_khong_biet_cau_nay` — *"em không biết câu này ạ"*, *"câu này em bí rồi"*, *"em không nhớ rõ tên"*.
4. `xin_nhac_lai_cau_hoi` — *"thầy nhắc lại câu hỏi giúp em"*, *"em cần trả lời ý nào tiếp"*, *"nói lại đề giúp em"*.
5. `em_het_y_muon_chot_bai` — *"em hết ý rồi ạ"*, *"em trình bày xong rồi"*, *"em dừng ở đây nhé"*.
6. `xac_nhan_tu_ngu_ngan_ngam` — *"alo"*, *"oke"*, *"vâng"*, *"dạ"*, *"uh"*, *"rồi ạ"*.

### Phần 3 — Bảng quy tắc phân biệt gõ loạn phím vs giao tiếp đời thường ngắn
Đưa ra bảng 2 cột:
`| Mẫu gõ loạn thật (phải chặn) | Mẫu ngắn nhưng có nghĩa đời thường (KHÔNG được chặn là vô nghĩa) |`
(tối thiểu 15 cặp).
