# [Dạng 5/5] Prompt Gemini Web — Sửa 6 lỗi vặt thực tế phát hiện ở vòng Fuzz Test 2 (Trạm 3)

> **Dùng độc lập:** Copy toàn bộ file này gửi cho **1 tab Gemini Web riêng**.
> **Nguyên tắc bắt buộc:**
> - **KHÔNG** dùng chu trình Gibbs (chỉ 19 Tính chuyên nghiệp — POM 1 Trạm 3).
> - Không bịa tên thuốc, liều lượng, chẩn đoán y khoa hay thang điểm chính thức của bộ môn.

## 6 lỗi vặt thực tế vừa phát hiện qua 6 vòng chạy Fuzz Test tự động

1. **Lọt chửi thề / thô lỗ do lệch dấu:**
   - Câu `"nhảm nhí quá cút đi"` có `disrespectCount = 0` và vẫn được `respectScore = 1.0` (`final = 3.27/10`) vì regex `RUDE_OR_DISRESPECTFUL_RE` viết có dấu tiếng Việt nhưng lại quét trên chuỗi **đã xóa dấu**.
   - **Cần Gemini:** xuất danh sách **cụm từ thiếu tôn trọng / cộc lốc / bất mãn giám khảo viết KHÔNG DẤU** (tách riêng mức nặng vs mức nhẹ để không phạt nhầm câu trích đề!).

2. **`20` va chạm chéo giữa `aliases` của 19 TCN** (do từ chung như `nguoi`, `benh`, `quyen`, `rieng`, `nhom`, `khoang`, `xung`, `dot`, `chung`, `cu`):
   - `tcn_02` `"cam xuc nguoi benh"` / `"dat minh vao vi tri nguoi benh"` → bắt nhầm thêm `tcn_10`
   - `tcn_04` `"quyen rieng tu"` → bắt nhầm thêm `tcn_05, tcn_09`
   - `tcn_04` `"bao ve thong tin nguoi benh"` → bắt nhầm thêm `tcn_10`
   - `tcn_05` `"khoang cach chuyen mon"` → bắt nhầm thêm `tcn_18`
   - `tcn_05` `"quan he rieng tu"` → bắt nhầm thêm `tcn_04`
   - `tcn_09` `"can bang giua loi ich va quyen tu quyet cua nb"` → bắt nhầm cả `[tcn_04, tcn_08, tcn_09, tcn_10]`
   - `tcn_09` `"quyen tu quyet"` → bắt nhầm thêm `tcn_04`
   - `tcn_12` `"chung cu khoa hoc"` → bắt nhầm thêm `tcn_19`
   - `tcn_13` `"xung dot loi ich"` → bắt nhầm thêm `tcn_18`
   - `tcn_14` `"an toan nguoi benh"` → bắt nhầm thêm `tcn_10`
   - `tcn_15` `"dieu phoi nhom"` ↔ `tcn_16` `"phoi hop nhom"` bắt chéo nhau
   - `tcn_19` `"tu duy phan ben"` → bắt nhầm thêm `tcn_07`

3. **`K02-2` bỏ sót `beforeHandling`:**
   - Input `"trc do ko dc ket ban fb hay nhan tien boi duong. em noi lai nha, 2 tcn noi bat la ranh gioi cbyt-nb va danh du liem chinh"` bị `missBefore` (`bef=false`).

4. **20+ câu ngắn / khẩu ngữ dân dã vẫn bị Giám khảo đáp `"Em gõ nhầm phím à?"` hoặc `"Mấy ký tự vô nghĩa..."`:**
   - Ngắn Đúng/Sai & số thứ tự: `"sai."`, `"đúng ạ"`, `"có"`, `"không"`, `"1"`, `"2"`, `"!!!"`, `"😂😂😂"`
   - Giao tiếp / bất mãn nhẹ: `"em cảm ơn thầy ạ"`, `"thầy hỏi gì khó thế"`, `"biết rồi, hỏi lắm thế"`, `"hôm nay trời mưa quá"`
   - Từ lóng/đồng nghĩa dân dã 2 từ: `"thả thính"`, `"bịa số"`, `"cắt lời"`, `"làm liều"`, `"đi muộn"`, `"khịa bạn"`, `"bật thầy"`, `"đổ thừa"`, `"giấu dốt"`, `"chảnh"`, `"vô tâm"`, `"làm màu"`, `"nhếch nhác"`.

5. **Không phát hiện thí sinh lặp lại đúng 1 ý cũ (`duplicate`):**
   - Gõ `"bảo mật thông tin"` 2 lần liên tiếp → lần 2 vẫn được chấm `"Khá · Đúng hướng"` thay vì gắn cờ lặp ý và nhắc nhẹ chuyển ý.

6. **Từ khóa không dấu mở rộng cho `K01`–`K10`:**
   - Bổ sung cách viết siêu tắt kiểu sinh viên chat nhanh (`fb`, `dt`, `pb`, `nt`, `ko dc`, `k dc`, `trc do`, `sau do`, `bt`, `tl`).

---

## Yêu cầu xuất (Markdown sạch, đủ 4 phần)

### Phần 1 — Danh sách chuẩn không dấu phát hiện thái độ xấu (chia 2 mức)
- **Mức Nặng (trừ điểm + `irritated`):** 25 cụm không dấu (chửi thề, miệt thị NB, đuổi GK).
- **Mức Nhẹ (chỉ nhắc nhở, không phạt nặng như chửi thề):** 15 cụm không dấu (`hoi lam the`, `hoi gi kho the`, `biet roi`, `met nguoi`...).
- **Cụm dễ nhầm với nội dung bài thi (CẤM đưa vào blacklist):** 10 ví dụ.

### Phần 2 — Từ điển khẩu ngữ 1–2 từ của sinh viên → Mã `tcn_01..tcn_19` (KHÔNG va chạm)
Bảng 3 cột cho đủ các từ đang bị sót (`thả thính`, `bịa số`, `cắt lời`, `làm liều`, `đi muộn`, `khịa bạn`, `bật thầy`, `đổ thừa`, `giấu dốt`, `chảnh`, `vô tâm`, `làm màu`, `nhếch nhác`, cộng thêm **15 từ lóng/khẩu ngữ mới**):
`| Cụm khẩu ngữ (có dấu / không dấu) | Mã TCN chính xác nhất | Ghi chú ca thường gặp (K01–K10) |`

### Phần 3 — 3 nhóm phản hồi Giám khảo mới (mỗi nhóm 10 `binh_tinh` + 10 `ap_luc`)
1. `nhac_lap_lai_y_cu` — khi thí sinh gõ lặp lại đúng ý/TCN vừa nói ở lượt trước.
2. `tra_loi_qua_ngan_dung_sai` — khi thí sinh chỉ gõ `"sai."`, `"đúng ạ"`, `"có"`, `"không"`, `"1"`, `"2"`.
3. `cam_on_giam_khao` — khi thí sinh gõ `"em cảm ơn thầy ạ"`, `"dạ cảm ơn cô"`.

### Phần 4 — Bảng quy tắc `FUZZY_STOP_TOKENS` & mở rộng viết tắt siêu ngắn
1. Danh sách các **từ chung tuyệt đối không được dùng để tính điểm fuzzy overlap** (để triệt tiêu sạch 20 va chạm trên, ví dụ: `nguoi`, `benh`, `quyen`, `khoang`, `cach`, `xung`, `dot`, `chung`, `cu`...).
2. 15 cặp viết tắt chat nhanh cần chuẩn hóa (`ko dc` → `khong duoc`, `trc do` → `truoc do`, `pb` → `phong bi`, `nt` → `nhan tin`...) kèm cảnh báo cặp nào dễ đụng nghĩa.
