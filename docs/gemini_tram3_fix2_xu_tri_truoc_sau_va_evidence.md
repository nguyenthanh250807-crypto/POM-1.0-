# [Dạng 2/4] Prompt Gemini Web — Sửa khớp Xử trí Trước/Sau, Trích dẫn `K05` & Câu hỏi vặn `K01`–`K10`

> **Dùng độc lập:** Copy toàn bộ file này gửi cho **1 tab Gemini Web riêng**.
> **Nguyên tắc bắt buộc:**
> - **KHÔNG** dùng chu trình Gibbs.
> - **KHÔNG** bịa tên thuốc, liều lượng, chẩn đoán y khoa hay trọng số điểm chính thức của bộ môn.
> - Mọi dữ liệu luyện tập bổ sung ghi rõ `[Tình huống luyện tập]`.

## Lỗi thực tế cần xử lý
1. **Khớp xử trí Trước/Sau phụ thuộc quá nặng vào cụm `"trước khi"` / `"sau khi"`:**
   - Riêng **`K03`** (ép bệnh nhân cao tuổi ở quê ký giấy nội soi) đáp án mẫu `beforeHandling` bị chấm **`0/1.5` điểm**!
   - **7/10 ca** (`K01`, `K03`, `K04`, `K05`, `K07`, `K08`, `K09`) nếu thí sinh viết đáp án mẫu đầu tiên mà **không** kèm cụm đánh dấu `"trước khi"` / `"sau khi"` thì `detectHandlingSplit` trả về `false`.
2. **`K05` mục `tcn_11`** tự trích nguyên câu `"trình bày rành mạch như thể mình vừa trực tiếp thăm khám rất kỹ càng"` nhưng `detectEvidenceMatches` trả về **`[]`** (không khớp!).
3. **`K10`** hàm tách tên nhân vật đang trả về **`"Khôi — lớp trưởng"`** thay vì **`"Khôi"`**.
4. Mỗi ca `K02`–`K10` hiện mới chỉ có **1 câu hỏi vặn sâu** (`followUpHint`).

## Danh sách 10 ca Trạm 3 (`K01`–`K10`)
- **K01 (Phương):** Đăng Story phiếu xét nghiệm người bệnh cùng trường lên Facebook (`tcn_04`, `tcn_10`, `tcn_02`, `tcn_03`, `tcn_07`, `tcn_11`).
- **K02 (Hoàng):** Nhận phong bì và hứa xin đổi sang phòng dịch vụ sớm (`tcn_05`, `tcn_13`, `tcn_01`, `tcn_06`, `tcn_14`).
- **K03 (Hương):** Ép bệnh nhân cao tuổi ở quê ký giấy nội soi vì sợ trễ giờ học tiếng Anh (`tcn_09`, `tcn_06`, `tcn_02`, `tcn_10`, `tcn_18`, `tcn_17`).
- **K04 (Long):** Nhóm trưởng đi ăn sáng quá giờ, trình bệnh án thiếu rồi quát bạn cùng nhóm (`tcn_15`, `tcn_16`, `tcn_03`, `tcn_17`, `tcn_18`).
- **K05 (Kiên):** Bịa chỉ số sinh hiệu khi thi vấn đáp lâm sàng và đổ lỗi cho người bệnh (`tcn_01`, `tcn_12`, `tcn_13`, `tcn_11`, `tcn_19`, `tcn_03`).
- **K06 (Hải):** Tự ý cắt chỉ vết mổ chưa liền để đủ chỉ tiêu sổ thực tập (`tcn_14`, `tcn_03`, `tcn_01`, `tcn_07`, `tcn_10`).
- **K07 (Mai):** Chạy quá nhiều CLB, đi trễ và quát bệnh nhân lớn tuổi ở khoa Khám bệnh (`tcn_08`, `tcn_17`, `tcn_18`, `tcn_02`, `tcn_07`).
- **K08 (Việt):** Cắm cúi ghi chép khi hỏi bệnh ở phòng khám và cãi lại bác sĩ dự giờ (`tcn_07`, `tcn_18`, `tcn_02`, `tcn_10`, `tcn_12`).
- **K09 (Thư):** Chỉ trích nữ công nhân tăng ca bỏ cữ thuốc và áp đặt lịch ăn uống cứng nhắc (`tcn_19`, `tcn_02`, `tcn_10`, `tcn_18`, `tcn_09`).
- **K10 (Khôi):** Mặc blouse đi ăn vỉa hè uống bia và livestream tự nhận bác sĩ quảng cáo trà giảm cân (`tcn_11`, `tcn_03`, `tcn_01`, `tcn_12`, `tcn_13`, `tcn_19`).

## Yêu cầu xuất (Markdown sạch — chia từng ca `K01` → `K10`)
Với **từng ca**, xuất bảng gồm:
1. **`beforeHandlingKeywords` (mới, không dấu, ≥ 10 cụm/ca):** dùng lời nói đời thường tự nhiên, **ưu tiên `K03`** để khớp cả khi thí sinh không gõ chữ `"trước khi"`.
2. **`afterHandlingKeywords` (mới, không dấu, ≥ 10 cụm/ca):** dùng lời nói đời thường tự nhiên, khớp cả khi thí sinh không gõ chữ `"sau khi"`.
3. **2 câu trả lời mẫu Trước + 2 câu trả lời mẫu Sau viết bằng giọng sinh viên thật** (1 câu có `"trước khi/sau khi"`, 1 câu **không có** từ đánh dấu nhưng vẫn phải nhận diện được rõ ràng).
4. **Bổ sung `matchKeywords` (không dấu, +3 cụm/mục TCN)** cho `evidenceItems` khi sinh viên diễn đạt lại bằng lời của mình (**bắt buộc sửa `K05 tcn_11`**).
5. **3 câu hỏi vặn sâu của Giám khảo (`followUpHints`)** theo đúng tên nhân vật (chỉ dùng `"Khôi"` cho `K10`), hỏi nhập vai tự nhiên trước/sau sự cố.
