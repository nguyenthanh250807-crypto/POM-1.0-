# BƯỚC 2 / 3 — Prompt gửi Gemini Web: Từ 10 khung → tạo chi tiết 30 tình huống (3 biến thể × 10 khung)

> **Cách dùng:**
> 1. Sau khi hoàn tất **Bước 1**, copy toàn bộ **10 Khung tình huống (`K01` → `K10`)** từ Phần B của Bước 1.
> 2. Dán vào đúng vị trí `[DÁN 10 KHUNG TỪ BƯỚC 1 VÀO ĐÂY]` trong prompt bên dưới rồi gửi Gemini Web.
> 3. Vì 30 tình huống rất dài, chia làm **3 đợt** (mỗi đợt 10–12 tình huống hoặc 3–4 khung) để Gemini không cắt cụt.

--- BẮT ĐẦU PROMPT ---

Dưới đây là **10 khung tình huống Trạm 3 (`K01` → `K10`)** về **19 Tính chuyên nghiệp**. Hãy phát triển **mỗi khung thành ĐÚNG 3 tình huống chi tiết khác biệt hoàn toàn** → tổng cộng **30 tình huống** (`K01_v1`, `K01_v2`, `K01_v3`, …, `K10_v3`).

```text
[DÁN 10 KHUNG TỪ BƯỚC 1 VÀO ĐÂY]
```

## RÀNG BUỘC BẮT BUỘC
1. **TUYỆT ĐỐI KHÔNG dùng chu trình Gibbs.**
2. **Đời thường, hợp lý, thường gặp nhất (không kịch hóa quá mức):**
   - Mỗi biến thể (`v1`, `v2`, `v3`) của cùng một khung **phải khác nhau hoàn toàn** về: họ tên nhân vật, độ tuổi, nghề nghiệp/hoàn cảnh người bệnh, khoa/phòng/giảng đường, thời điểm, cách diễn đạt câu chữ và tình tiết kích hoạt.
   - Đánh giá thêm **1 dòng `Mức độ thường gặp` (`Rất hay gặp` / `Hay gặp` / `Ít gặp hơn`)** để mình có thể lọc lại các tình huống hợp lý và phổ biến nhất.
3. **Giữ đúng cấu trúc TCN của khung:**
   - Mỗi tình huống vẫn phải có **5–6 TCN vi phạm** (đúng mã `tcn_01` → `tcn_19`), và thể hiện **cực kỳ rõ ràng 2 TCN NỔI BẬT NHẤT** (`★`).
   - Câu chữ trong đề bài phải **tự nhiên như đề thi thật** (không viết thẳng tên TCN như *"vì thiếu trung thực nên..."*, mà **diễn tả hành vi/lời nói cụ thể** để sinh viên tự phát hiện!).
4. **Trung thực y khoa:** Không bịa tên thuốc, liều lượng thuốc, chẩn đoán phức tạp hay trọng số điểm thi chính thức. Gắn nhãn `[Tình huống luyện tập]`.
5. **Chia 3 đợt xuất để không bị cắt cụt:**
   - **Đợt 1:** `K01` → `K04` (12 tình huống) — làm ngay, rồi dừng chờ mình gõ `"tiếp tục đợt 2"`.
   - **Đợt 2:** `K05` → `K07` (9 tình huống).
   - **Đợt 3:** `K08` → `K10` (9 tình huống) + **Bảng xếp hạng Top 10–15 biến thể hợp lý & thường gặp nhất** (mỗi khung chọn ra 1 biến thể xuất sắc nhất kèm lý do 1 câu).

## ĐỊNH DẠNG MỖI TÌNH HUỐNG (MARKDOWN SẠCH)

#### `{Mã_khung}_v{1|2|3}` — {Tên ngắn gọn}
- **Mức độ thường gặp:** {Rất hay gặp / Hay gặp / Ít gặp hơn}
- **Bối cảnh:** {Khoa/phòng, vai trò, thời điểm}
- **Đề bài nguyên văn (6–9 câu tự nhiên, chia `[C1]`…`[Cn]`):**
  - `[C1]` ...
- **TCN vi phạm (5–6 mã):** `tcn_XX` (tên), ...
- **2 TCN nổi bật nhất (`★`):** `tcn_AA` (tên), `tcn_BB` (tên)
- **Trích dẫn bằng chứng (`[Cx]` → `tcn_XX`):**
  - `tcn_XX` ← `[Cx]` "..." *(lý do ngắn)*
- **Ứng xử mẫu 2 nhánh:**
  - **Trước khi xảy ra (Phòng ngừa):** ...
  - **Sau khi đã xảy ra (Khắc phục):** ...
- **Từ khóa nhận diện hành vi (không lộ thẳng tên TCN):** `` `...` ``, `` `...` ``

--- KẾT THÚC PROMPT ---
