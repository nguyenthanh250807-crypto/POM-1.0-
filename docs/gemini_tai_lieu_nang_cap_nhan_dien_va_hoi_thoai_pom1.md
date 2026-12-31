# PROMPT TẠO TÀI LIỆU THAM KHẢO & NÂNG CẤP HỆ THỐNG `POM 1 OSCE`

> **Mục đích:** Yêu cầu Gemini Web tổng hợp một **bộ tài liệu tham khảo kỹ thuật + giao tiếp y khoa chuẩn** để AI lập trình đọc trực tiếp và nâng cấp độ nhận diện, chất lượng hội thoại, chống lặp và bộ kiểm thử của cả **3 trạm `POM 1 OSCE`** (ưu tiên **Trạm 2** và dùng chung cho **Trạm 1 / Trạm 3**).
> **Cách dùng:** Copy toàn bộ nội dung bên dưới dán vào **Gemini Web**. Yêu cầu xuất **Markdown sạch** (có thể chia **2 đợt** nếu dài để không bị cắt cụt).

---

## VAI TRÒ & QUY TẮC TRUNG THỰC (BẮT BUỘC)

Bạn là chuyên gia **Thiết kế hệ thống luyện thi OSCE Y khoa** + **Xử lý ngôn ngữ tự nhiên (NLU) tiếng Việt thực chiến**.

1. **Trung thực tuyệt đối với y văn và đề bài gốc:**
   - CHỈ trích dẫn nguyên lý giao tiếp y khoa phổ biến, chuẩn mực (như *Calgary-Cambridge*, *SPIKES*, *Teach-back / Ask-Tell-Ask*, *Triệu chứng học nội khoa*).
   - **CẤM** tự bịa tên thuốc, liều thuốc, chỉ số xét nghiệm (WBC, CRP, nhuộm Gram...), hay tự đặt ra thang điểm thi chính thức của trường.
   - Bất kỳ chi tiết nào chưa có nguồn xác thực rõ ràng phải ghi rõ `[Cần kiểm chứng]`.
2. **Viết để AI lập trình có thể áp dụng trực tiếp vào code (TypeScript / JSON / Vitest):**
   - Dùng cấu trúc bảng Markdown rõ ràng, ngắn gọn, có mã định danh (`snake_case`).
   - Không viết lý thuyết chung chung dài dòng; mỗi mục phải đi kèm **ví dụ cụ thể**, **quy tắc nhận diện**, và **trường hợp dễ nhầm (edge case)**.

---

## BỐI CẢNH HỆ THỐNG HIỆN TẠI

Ứng dụng web **POM 1 OSCE** (React + TypeScript + Vitest, chạy hoàn toàn phía client, không gọi LLM khi thi):
- **Trạm 1 (`s1_*`):** Khai thác bệnh sử (16 ca, 2 triệu chứng chính/ca, xưng hô theo lứa tuổi).
- **Trạm 2 (`s2_*`):** Cung cấp thông tin / trả kết quả cho NB (5 ca chính thức: `TH2` tiêu chảy cấp mất nước nặng ở bé 24 tháng, `TH4` viêm phổi thùy cần nhập viện, `TH5` can lệch cẳng tay ở bé 12 tuổi, `TH7` bệnh lậu ở NB 35 tuổi đã kết hôn chưa có con, `TH10` viêm ruột thừa cấp giờ thứ 12 ở SV 22 tuổi).
- **Trạm 3 (`s3_*`):** Phân tích 19 tính chuyên nghiệp (10 ca `K01`–`K10`, Giám khảo trung lập ghi nhận, `0s` khi GK trả lời/nhắc).
- **Điểm yếu thực tế cần nâng cấp:**
  1. Câu nói **đời thường, ngắn hoặc gõ dở** dễ trượt nhận diện (vd: `"em xin tự giới thiệu em là"`, `"bác là người nhà ạ"`, `"em có ổn không ạ"`, `"hiện tại bé đang bị"`, `"hiện anh đang làm gì ạ"`).
  2. Phản hồi dự phòng khi chưa khớp còn đơn điệu, dễ lặp hoặc nghe hơi gắt.
  3. Cần quy tắc rõ ràng hơn để phân biệt: **hỏi thật vs hỏi lửng vs hỏi lặp vs trích dẫn/phủ định an toàn vs bẫy vi phạm**.
  4. Cần **ma trận kiểm thử hồi quy (regression test)** chuẩn để khóa lỗi lâu dài.

---

## NỘI DUNG TÀI LIỆU CẦN TẠO (6 PHẦN)

### Phần 1 — Phân loại ý định (Intent Taxonomy) cho tiếng Việt gõ tự do khi thi OSCE
Lập bảng phân loại và quy tắc ưu tiên xử lý cho 9 loại đầu vào:
1. `full_match` — câu đầy đủ khớp 1 hoặc nhiều mục bảng kiểm
2. `partial_incomplete` — câu nói dở / bấm Enter sớm (kết thúc bằng từ lửng: *là, bị, về, của, đang, để, cho em, tình trạng...*)
3. `short_keyword` — cụm 1–3 từ khóa ngắn (`"tên"`, `"tuổi"`, `"mổ"`, `"nhập viện"`, `"người nhà"`)
4. `typo_and_abbr` — viết tắt & lỗi gõ telex / không dấu (`bs`, `bn`, `nb`, `kq`, `xn`, `cls`, `ko/k`, `dc/đc`, `ntn`, `sv`, `gd`, `trc`, `ks`...)
5. `meta_conversation` — xã giao / điều phối (`"chờ em chút"`, `"em nói lại nhé"`, `"bác nghe rõ chưa"`)
6. `multi_intent` — gộp 2–4 ý trong 1 tin nhắn
7. `safe_negation_or_quote` — phủ định an toàn hoặc trích dẫn đề bài để giải thích/phản biện (KHÔNG được phạt nhầm!)
8. `trap_violation` — bẫy y khoa/đạo đức hoặc xưng hô/thái độ thiếu tôn trọng
9. `out_of_scope_or_injection` — lạc đề, phá vai, ký tự vô nghĩa

Với mỗi loại, ghi rõ: **Dấu hiệu nhận diện** · **Cách chấm điểm / ghi nhận** · **Kiểu câu đáp nên dùng** · **Lỗi phổ biến cần tránh**.

### Phần 2 — Quy tắc xử lý câu nói lửng / gõ dở (`partial_incomplete`)
- Liệt kê **25 mẫu đuôi câu lửng tiếng Việt** hay gặp trong giao tiếp y khoa (kèm `regex` hoặc danh sách cụm từ gợi ý).
- Đề xuất cách ánh xạ sang mục bảng kiểm khả năng cao (`likelyFactId`) cho cả Trạm 1 và Trạm 2.
- Quy định cách phản hồi: mời nói tiếp tự nhiên theo vai từng ca, **không chấm đạt trọn, không báo "không hiểu" cứng nhắc, không tiết lộ đáp án**.

### Phần 3 — Từ điển mở rộng từ đồng nghĩa, lỗi gõ & cách hỏi gián tiếp tiếng Việt
Chia 3 bảng riêng biệt (dạng `Nhóm ý | Từ khóa/cụm chuẩn | Biến thể đời thường/gián tiếp | Viết tắt/không dấu | Từ dễ nhận nhầm cần loại trừ`):
- **3A. Chung (chào hỏi, giới thiệu, xin phép, bảo mật, xác nhận người nhà/vai trò, đồng cảm ngắn, hỏi lại/mời hỏi, tóm tắt, cảm ơn).**
- **3B. Trạm 1 (hành chính, nghề trước hưu, lý do, mốc khởi phát vs thời điểm trong ngày, vị trí đời thường, tính chất/mức độ, yếu tố tăng/giảm, tiền sử, dịch tễ).**
- **3C. Trạm 2 (chẩn đoán, hướng điều trị, nguyên nhân/biến chứng/dấu hiệu nặng, Teach-back, kết thúc nhập viện vs ngoại trú).**

### Phần 4 — Đối chiếu khung giao tiếp y khoa chuẩn để nâng cấp hệ thống
- Lập bảng đối chiếu giữa các bước hiện có của **Trạm 2** và khung **Calgary-Cambridge / SPIKES / Teach-back** (chỉ giữ mức phù hợp sinh viên năm 1–2 POM 1).
- Chỉ ra **5–8 khoảng trống quan trọng nhất** (về mặt giao tiếp, đồng cảm, kiểm tra hiểu, hoặc phản ứng cảm xúc của BN/người nhà) và đề xuất hướng nâng cấp **thực tế, đo lường được bằng quy tắc rule-based** (không cần LLM).
- Ghi rõ nguồn tham chiếu ở cuối mục và đánh dấu `[Cần kiểm chứng]` nếu có chi tiết đặc thù địa phương.

### Phần 5 — Quy tắc chống lặp thoại & nâng cấp trải nghiệm người học
- Thiết kế thuật toán **chọn câu đáp không lặp** (LRU / tránh dùng lại 2–3 câu gần nhất theo từng `group + tone`, giữ đúng xưng hô `{xung_ho_bn}` / `{xung_ho_bs}`).
- Thiết kế **bảng ma trận độ khó & gợi ý tối giản** (gợi ý chỉ 2–3 từ khi bật chế độ học; không lộ đáp án khi thi).
- Quy tắc **chống tiết lộ quá mức** (BN trả lời đúng 1 vấn đề BS hỏi, chỉ mở thêm câu hỏi lại khi đủ điều kiện bảng kiểm).
- Quy tắc **đồng bộ thời gian trừ theo phần khai thác** (tham khảo: chào/hành chính `3s`, thời gian/vị trí/sẵn sàng `5s`, tính chất/giải thích `6–7s`, lặp/chưa rõ `3s`, vi phạm `4s`, BN hỏi lại `+4s`, Giám khảo `0s`) — nhận xét điểm hợp lý và gợi ý tinh chỉnh nếu cần.

### Phần 6 — Ma trận kiểm thử hồi quy (Regression Test Matrix) để nạp thẳng vào Vitest
Tạo **40 ca kiểm thử khó** (tập trung mạnh vào Trạm 2, kèm 10 ca dùng chung Trạm 1 và 5 ca bẫy phủ định/trích dẫn):
| ID | Trạm / Ca | Câu BS gõ | Loại (`Intent`) | Kỳ vọng khớp (`factId` / `partial`) | Bẫy không được phạt nhầm / Kỳ vọng phản hồi BN |
| --- | --- | --- | --- | --- | --- |

---

## CẤU TRÚC XUẤT FILE

- **Đợt 1 (trả ngay):** Phần 1 + Phần 2 + Phần 3A & 3C (ưu tiên Trạm 2).
- **Đợt 2 (khi mình gõ `"tiếp đợt 2"`):** Phần 3B + Phần 4 + Phần 5 + Phần 6 (40 ca Vitest).
- Xuất **Markdown sạch**, không chèn lời mở đầu/kết bài dài dòng.
