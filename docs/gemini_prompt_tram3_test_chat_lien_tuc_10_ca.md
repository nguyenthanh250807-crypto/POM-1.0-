# Prompt gửi Gemini Web: Test chat liên tục 6 phút cho cả 10 ca Trạm 3 (`K01` → `K10`)

> **Mục đích:** Tương đương `gemini_prompt_test_chat_lien_tuc_16_ca.md` của Trạm 1 — mô phỏng các phiên thi 6 phút liên tục thật giữa Thí sinh ↔ Giám khảo trên cả 10 ca Trạm 3 để phát hiện mọi điểm nghẽn hội thoại, câu phản hồi lặp hoặc nhận diện sót.

--- BẮT ĐẦU PROMPT ---

Hãy đóng vai **QA Kiểm thử hội thoại liên tục** cho **Trạm 3 — Tính chuyên nghiệp** của ứng dụng web `pom1-osce`. Với mỗi tình huống từ **`K01` đến `K10`**, hãy viết **1 phiên thi 6 phút hoàn chỉnh (8–12 lượt Thí sinh ↔ Giám khảo)** tuân theo đúng cơ chế mới:

- **Không có 1 phút đọc đề khóa riêng**: vào trạm thấy sẵn 1 đoạn văn tình huống + danh sách 4 câu hỏi (1. Liệt kê TCN vi phạm; 2. 2 TCN nổi bật nhất; 3. Trích dẫn câu chữ trong đề; 4. Dựa theo diễn tiến sự việc, bạn sẽ xử trí thế nào?).
- **Không có câu 6 tách riêng hỏi thái độ tôn trọng** — thái độ tôn trọng được chấm ngầm xuyên suốt.
- **Ẩn thời gian trên tin nhắn**, chỉ nhắc khi còn dưới **1 phút 30 giây**.
- **Giám khảo chờ dao động 1p–1p30s** mới nhắc áp lực, không lặp cùng 1 câu.
- **Cho phép thí sinh nói nhầm và xin nói lại**, không bắt buộc theo thứ tự.
- Giám khảo hỏi **nhập vai trực tiếp theo tên nhân vật trong đề** (vd: *"Nếu em là Long..."*, *"Nếu em là Phương..."*).
- Điểm tối đa **10/10** + trạng thái Giám khảo (`binh_tinh / lo_lang / de_dat / kho_chiu`).

## ĐỊNH DẠNG MỖI CA (CHIA 2 ĐỢT: `K01–K05`, RỒI `K06–K10`)
- Đa dạng kiểu thí sinh giữa 10 ca: ca trả lời giỏi, ca hay viết tắt/đảo thứ tự, ca nói nhầm rồi sửa, ca hay gõ nhầm phím (`"gfvsdsd"`), ca hay bị bí phải đợi nhắc 1p–1p30s, ca dính bẫy đổ lỗi/giấu lỗi, ca hay lạc đề, ca cộc lốc!
- Cuối mỗi ca lập **Bảng tóm tắt QA**:
  - Có nhận diện sót từ đồng nghĩa nào không? (vd: *"hoạt động nhóm"*, *"giữ kín"*, *"nói dối"*...)
  - Giám khảo có bị lặp câu hay nói cứng nhắc không?
  - Điểm dự kiến `/10` + 1 đề xuất cải tiến cụ thể cho bộ chấm điểm.

Không sử dụng chu trình Gibbs. Không bịa thuốc, liều lượng hay trọng số điểm chính thức.

--- KẾT THÚC PROMPT ---
