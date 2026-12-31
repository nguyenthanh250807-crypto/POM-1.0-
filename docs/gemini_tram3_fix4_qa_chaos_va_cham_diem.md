# [Dạng 4/4] Prompt Gemini Web — Thiết kế kịch bản kiểm thử biên, Chaos QA & Rà soát thang điểm `/10` (Trạm 3)

> **Dùng độc lập:** Copy toàn bộ file này gửi cho **1 tab Gemini Web riêng**.
> **Nguyên tắc bắt buộc:**
> - **KHÔNG** dùng chu trình Gibbs.
> - Thang điểm tối đa của Trạm 3 là **`10 / 10`** (không bịa đây là thang điểm chính thức của bộ môn — ghi rõ `[Thang tham chiếu luyện tập]`).

## Lỗi thực tế cần kiểm tra & hoàn thiện
- Thí sinh **im lặng hoàn toàn (`0` tin nhắn)** hết 6 phút hiện vẫn được **`0.45 / 10` điểm** (do `respectScore` mặc định cho `0.7/1.0`, sau khi trừ `moodDelta = -0.25` vẫn còn `0.45`).
- Cần kiểm tra kỹ các tình huống biên khi thí sinh:
  - Gõ 1 câu chào hỏi rồi dừng đến hết giờ
  - Trả lời ngược thứ tự (Sau → Trước → Trích dẫn → 2 nổi bật → Liệt kê)
  - Gõ không dấu, viết tắt (`bmtt`, `tcn 4`, `ko`, `dc`, `xl`)
  - Tự sửa ý giữa chừng (*"em nhầm, 2 lỗi nổi bật nhất phải là..."*)
  - Trích dẫn nguyên văn câu xấu trong đề bài (`K01`, `K06`, `K09`)
  - Nói lẫn câu đời thường (*"chào thầy, đợi em chút ạ... à em thấy..."*)

## Yêu cầu xuất (Markdown sạch, đủ 2 phần)

### Phần 1 — Quy tắc chấm điểm biên cho `respectScore` & `finalScore10`
Viết bảng quy tắc công bằng (tối đa `10/10`) cho 6 tình huống biên:
1. `0` tin nhắn (im lặng hết giờ)
2. Chỉ gửi câu giao tiếp đời thường / `"không biết"` (không có nội dung phân tích)
3. Gõ lặp lại 1 câu giống hệt nhiều lần
4. Nêu đủ nội dung đúng nhưng nói thô lỗ / dính bẫy vi phạm ngược
5. Nêu đúng `4/5` hoặc `5/6` TCN vi phạm nhưng quên trích dẫn đề
6. Nói nhầm lần 1 rồi tự sửa lại đúng ở lần 2

### Phần 2 — Bộ 30 lượt test Chaos QA (3 lượt / ca cho `K01`–`K10`)
Xuất bảng 5 cột:
`| Ca | Input thí sinh (giống gõ vội phòng thi) | Ý đúng cần nhận diện | Bẫy KHÔNG ĐƯỢC kích hoạt nhầm | Câu phản hồi Giám khảo kỳ vọng |`

Đảm bảo bao phủ đủ 3 kiểu trên mỗi ca:
- **Lượt 1:** Có trích dẫn nguyên văn câu xấu trong đề (có ngoặc kép hoặc *"trong đề có..."*).
- **Lượt 2:** Gõ ngược thứ tự + viết tắt/không dấu + sửa lại ý giữa chừng.
- **Lượt 3:** Mở đầu bằng câu giao tiếp đời thường (`"chào thầy"`, `"đợi em chút"`, `"em hết ý rồi"`) hoặc câu trả lời xử trí dễ cộng nhầm TCN.
