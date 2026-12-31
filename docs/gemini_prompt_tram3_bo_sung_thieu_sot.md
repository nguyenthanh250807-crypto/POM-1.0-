# Prompt cho Gemini Web — Bổ sung toàn bộ thiếu sót thực tế của Trạm 3 (POM 1 — 19 TCN)

> **Bối cảnh:** Đã chạy kiểm thử tự động toàn bộ **10 ca (`K01`–`K10`)** của Trạm 3 (`src/utils/station3Engine.ts`, `src/data/professionalism19.ts`, `src/data/station3Cases.ts`, `src/utils/station3ReplyBank.ts`).
> Tài liệu này tổng hợp **các thiếu sót dữ liệu cần Gemini Web bổ sung** để nạp lại vào app. **TUYỆT ĐỐI KHÔNG dùng chu trình Gibbs**, không bịa tên thuốc/liều lượng/chẩn đoán hay thang điểm chính thức của bộ môn. Mọi dữ liệu tự tạo để luyện tập phải gắn nhãn `[Tình huống luyện tập]`.

---

## Yêu cầu xuất kết quả
- Xuất thành **Markdown sạch**, chia đúng **4 Phần** (A, B, C, D) bên dưới.
- Không cắt cụt giữa chừng; nếu dài hãy ghi rõ `ĐỢT 1` / `ĐỢT 2`.
- Giọng Giám khảo tiếng Việt **tự nhiên như ngoài phòng thi OSCE thật**, chia rõ 2 sắc thái:
  - `binh_tinh` (hỗ trợ, nhắc nhẹ, lịch sự)
  - `ap_luc` (nghiêm hơn, giục tiến độ, nhưng **không xúc phạm thí sinh**)

---

## PHẦN A — Bổ sung ngân hàng câu phản hồi Giám khảo đang mỏng & đang thiếu

### A1. Bổ sung cho 4 nhóm hiện đang ít câu (< 10 câu/giọng)
Viết thêm mỗi giọng đủ **10–15 câu mới** (không trùng câu cũ) cho:
1. `ket_bai` (hiện `binh_tinh=8`, `ap_luc=2` — đang rất thiếu giọng áp lực)
2. `thai_do_xau` (hiện `binh_tinh=3`, `ap_luc=7` — đang rất thiếu giọng bình tĩnh)
3. `lac_de` (hiện `binh_tinh=5`, `ap_luc=5`)
4. `xin_noi_lai_sua_y` (hiện `binh_tinh=18`, `ap_luc=7` — bổ sung giọng áp lực)

### A2. Tạo 6 nhóm phản hồi hội thoại đời thường MỚI (hiện app đang bị lỗi nhận nhầm thành "gõ nhầm phím")
Mỗi nhóm tạo **12 câu `binh_tinh` + 12 câu `ap_luc`**:
1. `chao_hoi_giam_khao` — thí sinh gõ: *"chào thầy"*, *"chào cô ạ"*, *"dạ em nghe rồi"*, *"em bắt đầu nhé"*.
2. `xin_cho_chut_suy_nghi` — thí sinh gõ: *"đợi em suy nghĩ chút ạ"*, *"cho em 10 giây"*, *"hmm"*, *"từ từ ạ"*.
3. `em_khong_biet_cau_nay` — thí sinh gõ: *"em không biết câu này ạ"*, *"câu này em bí rồi"*, *"em không nhớ rõ tên"*.
4. `xin_nhac_lai_cau_hoi` — thí sinh gõ: *"thầy nhắc lại câu hỏi giúp em"*, *"em cần trả lời ý nào tiếp"*, *"nói lại đề giúp em"*.
5. `em_het_y_muon_chot_bai` — thí sinh gõ: *"em hết ý rồi ạ"*, *"em trình bày xong rồi"*, *"em dừng ở đây nhé"*.
6. `xac_nhan_tu_ngu_ngan_ngam` — thí sinh gõ: *"alo"*, *"oke"*, *"vâng"*, *"dạ"*, *"uh"*, *"rồi ạ"*.

---

## PHẦN B — Bổ sung từ khóa khớp tự nhiên & câu hỏi vặn sâu cho 10 ca (`K01`–`K10`)

Hiện trạng kiểm thử:
- Khi thí sinh dùng **lời nói đời thường** (không chép nguyên văn từ khóa mẫu) hoặc **không có cụm `"trước khi"` / `"sau khi"`**, nhiều ca (`K01`, `K03`, `K04`, `K05`, `K07`, `K08`, `K09`) bị chấm thiếu `beforeHandling` hoặc `afterHandling`.
- Riêng **`K03`** đáp án mẫu `beforeHandling` hiện bị `0/1.5` điểm.
- Riêng **`K05`** mục `tcn_11` trích nguyên câu *"trình bày rành mạch như thể mình vừa trực tiếp thăm khám rất kỹ càng"* nhưng không khớp bằng chứng.
- Mỗi ca `K02`–`K10` mới chỉ có **1** `reverseTrapPatterns` và **1** câu hỏi vặn sâu `followUpHint`.

### Yêu cầu Gemini bổ sung cho **từng ca `K01` → `K10`**:
| Trường cần bổ sung | Số lượng / ca | Quy tắc |
| --- | --- | --- |
| `beforeHandlingKeywords` (paraphrase đời thường, không dấu) | +8 cụm/ca | Phải khớp được cả câu ngắn không có chữ *"trước khi"* (vd: *"kiểm tra lại trước"*, *"không được làm liều"*) |
| `afterHandlingKeywords` (paraphrase đời thường, không dấu) | +8 cụm/ca | Phải khớp được cả câu ngắn không có chữ *"sau khi"* (vd: *"gặp riêng nói lời xin lỗi"*, *"trình báo lại ngay"*) |
| `evidenceItems` synonym (`matchKeywords` không dấu) | +3 cụm/mục TCN (ưu tiên `K05 tcn_11`) | Lấy theo cách sinh viên diễn đạt lại tình tiết, tránh từ quá chung 1 âm tiết |
| `reverseTrapPatterns` (bẫy ứng xử vi phạm ngược) | +2 bẫy mới/ca | Ghi rõ `label`, 4–5 `patterns` không dấu, `reason` — **TUYỆT ĐỐI tránh cụm từ quá ngắn trùng câu trích dẫn đề bài** (lưu ý `K06` *"dán gạc che lại"* và `K09` *"ráng mà chịu"* đang bị phạt nhầm khi thí sinh trích đề!) |
| `followUpHints` (câu hỏi vặn sâu của Giám khảo) | +3 câu/ca | Xoay quanh diễn tiến tình huống, không hỏi lại câu đã trả lời, không dùng tên *"Khôi — lớp trưởng"* (chỉ dùng *"Khôi"*) |

---

## PHẦN C — Dọn va chạm từ khóa & bổ sung bộ đồng nghĩa chống nhiễu cho 19 TCN

Hiện trạng kiểm thử phát hiện **2 cặp va chạm ngay trên `shortName`**:
1. Gõ `"Ranh giới CBYT-NB"` (`tcn_05`) → đang khớp nhầm thêm **`tcn_10`** (`Sự tôn trọng`).
2. Gõ `"Tư duy phản biện"` (`tcn_19`) → đang khớp nhầm thêm **`tcn_07`** (`Tự phản ánh`).

Ngoài ra, khi thí sinh trả lời **phần xử trí** (ví dụ: *"em cần trung thực báo cáo"*, *"em phải có trách nhiệm"*, *"em sẽ bảo mật thông tin"*, *"em xin lỗi và rút kinh nghiệm"*), hệ thống đang tự cộng thẳng các mã đó vào danh sách `mentionedTcnIds` (tạo ra lỗi `extraWrongViolations` giả ở `K01`, `K02`, `K04`, `K10`).

### Yêu cầu Gemini xuất:
1. **Bảng phân biệt ranh giới nhận diện (Disambiguation)** cho 4 cặp hay lẫn nhất:
   - `tcn_05` (Ranh giới CBYT-NB) vs `tcn_10` (Sự tôn trọng)
   - `tcn_19` (Tư duy phản biện) vs `tcn_07` (Tự phản ánh)
   - `tcn_15` (Khả năng lãnh đạo) vs `tcn_16` (Làm việc nhóm)
   - `tcn_01` (Trung thực) vs `tcn_13` (Danh dự & liêm chính)
2. **10 câu trả lời mẫu chỉ nêu hướng xử trí (KHÔNG liệt kê TCN vi phạm)** kèm giải thích những cụm từ dễ gây hiểu nhầm sang TCN không có trong đề.

---

## PHẦN D — Bộ test hội thoại hỗn loạn (Chaos QA) cho 10 ca `K01`–`K10`

Hãy viết **30 lượt test thực tế** (3 lượt/ca) mô phỏng sinh viên gõ vội trong phòng thi OSCE:
1. **Trích dẫn nguyên văn câu xấu trong đề bài** (có ngoặc kép hoặc chữ *"trong đề có câu..."*) — để kiểm tra app **không** phạt nhầm thành bẫy vi phạm ngược hoặc thiếu tôn trọng (bắt buộc có `K01`, `K06`, `K09`).
2. **Gõ ngược thứ tự + không dấu + viết tắt + sửa lại ý giữa chừng** (*"em nham, 2 loi chinh la..."*).
3. **Nói lẫn câu giao tiếp đời thường + nội dung đúng** (*"chào thầy, đợi em chút... à lỗi nổi bật là..."*).

Với mỗi lượt test, ghi rõ bảng:
`| Ca | Input thí sinh | Ý đúng mong đợi | Bẫy KHÔNG ĐƯỢC kích hoạt nhầm | Câu phản hồi Giám khảo lý tưởng |`
