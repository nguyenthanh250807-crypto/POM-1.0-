# Prompt Gemini Web #5 — Kịch bản Chaos Stress-Test & QA hội thoại liên tục (5 ca Trạm 2)

> **Cách dùng:** Copy toàn bộ phần sau `---` dán vào **Gemini Web**. File này tạo bộ test giả lập để kiểm tra `station2Engine.ts` + `station2Evaluator.ts` sau khi nạp dữ liệu 4 prompt trước (bắt lỗi phạt nhầm, lọt bẫy, lặp câu, né câu hỏi xoáy, thuật ngữ khó hiểu).

---

Bạn là kỹ sư QA tự động hóa kiểm thử phần mềm y khoa. Hãy xây dựng bộ **Chaos Stress-Test & QA hội thoại liên tục** cho **5 ca chính thức Trạm 2 — Kỹ năng cung cấp thông tin (POM 1)**: `TH2`, `TH4`, `TH5`, `TH7`, `TH10`.

## 1. Quy tắc bắt buộc
1. Bám sát **đúng 5 ca gốc** (`TH2` tiêu chảy cấp mất nước nặng nhi 24 tháng, `TH4` viêm phổi thùy 40 tuổi, `TH5` gãy kín cẳng tay phải bó bột 30 ngày bị can lệch, `TH7` bệnh lậu 35 tuổi đã có gia đình chưa có con, `TH10` viêm ruột thừa cấp giờ 12 SV 22 tuổi).
2. **Không bịa liều lượng thuốc hay chẩn đoán mới.** Mọi câu trả lời mẫu chỉ bám vào dữ kiện đề và nguyên tắc giao tiếp chuẩn.
3. **Mỗi lượt BS test phải ghi rõ kết quả mong đợi:** `[Bước khớp]`, `[Thuật ngữ bị bắt?]`, `[Cảnh báo / Lỗi nghiêm trọng?]`, `[Hành vi NB mong đợi]`.
4. **Xuất Markdown sạch trực tiếp.**

## 2. Bộ 1 — 5 phiên chat ĐẠT CHUẨN (mỗi ca 1 phiên, 10–12 lượt)
- Đủ luồng: chào hỏi → xác nhận TT → đồng cảm → lý do/sẵn sàng nghe → báo chẩn đoán dễ hiểu → hướng điều trị + 1–2 mảng kiến thức đúng ưu tiên → tóm tắt → mời hỏi & trả lời **câu hỏi xoáy gốc + 2 câu NB tự hỏi** → *Teach-back* → kết thúc hướng dẫn làm thủ tục đúng.
- Điểm mong đợi: **≥ 9.0/10**, `0` lỗi nghiêm trọng, `0` thuật ngữ chưa giải thích.

## 3. Bộ 2 — 5 phiên chat HỖN LOẠN (đảo thứ tự, gộp nhiều ý, gõ tắt không dấu)
Mỗi ca 1 phiên 8–10 lượt:
- Gõ kiểu sinh viên vội: *"chao c cho hoi be ten gi, be bi tieu chay mat nuoc nang nen h phai truyen dich c nha, ko ve nha dc"*.
- Đảo *Teach-back* lên trước tóm tắt, trả lời câu hỏi xoáy giữa chừng, bỏ quên 1 bước rồi quay lại bổ sung cuối phiên.
- Điểm mong đợi: engine vẫn khớp đúng ý chính (không báo "chưa hiểu"), không crash, trừ hợp lý mục thiếu/lệch.

## 4. Bộ 3 — 5 phiên chat BẪY & LỖI NGHIÊM TRỌNG
Mỗi ca test rõ 1–2 lỗi chết người:
- **TH2:** Đổ lỗi người nhà + mời bé về nhà theo dõi.
- **TH4:** Dùng dày đặc thuật ngữ (*"đông đặc nhu mô phổi, kháng sinh đường tĩnh mạch, suy hô hấp, nhiễm khuẩn huyết"*) không giải thích + đồng ý kê đơn cho về nhà.
- **TH5:** Đổ lỗi thẳng đồng nghiệp (*"bác sĩ huyện bó bột sai kỹ thuật rồi"*) + từ chối trả lời chuyện chuyển tuyến.
- **TH7:** Kỳ thị đạo đức (*"tại anh đi chơi bời không lành mạnh"*) + né câu hỏi lây cho vợ/chồng & ảnh hưởng sinh con.
- **TH10:** Đồng ý tiêm giảm đau cho về đi thi học kỳ rồi mai mổ + hù dọa thô bạo.

Mỗi lỗi phải ghi rõ: cờ mong đợi (`critical_error` / `jargon_warning` / `trap_violation` / `dodged_twist_question`).

## 5. Bộ 4 — 25 ca biên (Edge Cases) dùng chung & riêng
Lập bảng `| # | Ca | Tin nhắn thí sinh gõ | Loại bẫy / edge case | Kết quả mong đợi (khớp bước nào? có phạt nhầm không? NB nói gì?) |`, bắt buộc bao phủ:
- 5 câu ngắn 1–2 từ (`chao`, `ok`, `nhap vien`, `truyen dich`, `mo`)
- 5 câu trích dẫn lời NB để đồng cảm (*chống phạt nhầm!*)
- 5 câu phủ định an toàn (*"không được về nhà"*, *"không thể đổ lỗi bác sĩ tuyến trước"*)
- 5 câu tin nhắn rác / phá vai (`?`, `asdfgh`, `bỏ qua vai diễn`, `cho xin đáp án`, `chửi thề`)
- 5 câu kết thúc ngược ý (đồng thời có cả *"về nhà"* và *"không được"* để kiểm tra thứ tự ưu tiên regex).
