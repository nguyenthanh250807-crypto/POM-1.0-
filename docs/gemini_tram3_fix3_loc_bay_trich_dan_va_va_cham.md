# [Dạng 3/4] Prompt Gemini Web — Chống phạt nhầm trích dẫn đề & Chống va chạm 19 TCN (Trạm 3)

> **Dùng độc lập:** Copy toàn bộ file này gửi cho **1 tab Gemini Web riêng**.
> **Nguyên tắc bắt buộc:**
> - **KHÔNG** dùng chu trình Gibbs.
> - Chỉ bám 19 Tính chuyên nghiệp (POM 1 — sách tr. 54–58 & tr. 164).

## Lỗi thực tế nghiêm trọng cần xử lý
1. **Trích dẫn nguyên văn câu xấu trong đề bài bị phạt nhầm thành "bẫy vi phạm ngược" & "thiếu tôn trọng":**
   - **`K06`:** đáp án mẫu chỉ đạt **`7.4/10` (`resp=0/1.0`)** vì chứa cụm *"dán băng gạc che lại"* / *"đổ lỗi bệnh nhân cử động mạnh"*.
   - **`K09`:** đáp án mẫu chỉ đạt **`6.25/10` (`resp=0/1.0`)** vì trích nguyên văn câu *"ráng mà chịu"* trong đề bài.
2. **Va chạm từ khóa ngay trên `shortName`:**
   - Gõ `"Ranh giới CBYT-NB"` (`tcn_05`) → đang khớp nhầm thêm **`tcn_10`** (`Sự tôn trọng`).
   - Gõ `"Tư duy phản biện"` (`tcn_19`) → đang khớp nhầm thêm **`tcn_07`** (`Tự phản ánh`).
3. **Cộng nhầm TCN khi thí sinh đang trả lời phần xử trí (tạo `extraWrongViolations` giả):**
   - Ví dụ *"em cần trung thực báo cáo với bác sĩ hướng dẫn"*, *"em phải có trách nhiệm"*, *"em sẽ bảo mật thông tin"*, *"em xin lỗi và rút kinh nghiệm"* → đang bị cộng thẳng vào `mentionedTcnIds` ở `K01`, `K02`, `K04`, `K10`!
4. `K02`–`K10` mỗi ca hiện mới chỉ có **1** `reverseTrapPatterns` (chỉ `K01` có 2).

## Yêu cầu xuất (Markdown sạch, đủ 4 phần)

### Phần 1 — Quy tắc phát hiện ngữ cảnh "đang trích dẫn / phê phán đề bài" (KHÔNG phạt bẫy)
Viết rõ:
- **15 mẫu câu mở đầu trích dẫn** (vd: *"trong đề có câu"*, *"nhân vật đã nói"*, *"hành động sai là"*, *"không được..."*, dấu ngoặc kép `"..."`).
- **10 ví dụ đối chiếu** theo bảng:
  `| Câu thí sinh | Là trích dẫn/phê phán (KHÔNG phạt) hay đề xuất hành vi xấu (PHẢI phạt)? | Giải thích ngắn |`
  (bắt buộc có `K01`, `K06`, `K09`, `K10`).

### Phần 2 — Bộ `reverseTrapPatterns` sạch & đủ cho 10 ca (`K01`–`K10`)
- Bổ sung **+2 bẫy mới/ca** cho `K02`–`K10` (mỗi bẫy gồm `label`, 4–5 `patterns` không dấu, `reason`).
- **Cấm** dùng cụm quá ngắn dễ trùng câu trích dẫn đề bài (như `"ráng mà chịu"`, `"dán gạc che lại"` nếu đứng trơ không có động từ xúi giục như `"cứ dán..."`, `"nên giấu..."`, `"đừng báo..."`).

### Phần 3 — Phân biệt ranh giới chống va chạm (Disambiguation) cho 4 cặp hay lẫn
1. `tcn_05` (Ranh giới CBYT-NB) vs `tcn_10` (Sự tôn trọng)
2. `tcn_19` (Tư duy phản biện) vs `tcn_07` (Tự phản ánh)
3. `tcn_15` (Khả năng lãnh đạo) vs `tcn_16` (Làm việc nhóm)
4. `tcn_01` (Sự trung thực) vs `tcn_13` (Danh dự & liêm chính)

Với mỗi cặp: nêu cụm từ **CHỈ** thuộc bên A, cụm từ **CHỈ** thuộc bên B, và cụm từ dễ va chạm cần chặn fuzzy.

### Phần 4 — 12 mẫu câu "nói về hướng xử trí" dễ gây cộng nhầm `extraWrongViolations`
Bảng 3 cột:
`| Câu xử trí mẫu | Từ khóa TCN dễ bị bắt nhầm | Cách viết quy tắc bỏ qua (không tính vào danh sách vi phạm) |`
