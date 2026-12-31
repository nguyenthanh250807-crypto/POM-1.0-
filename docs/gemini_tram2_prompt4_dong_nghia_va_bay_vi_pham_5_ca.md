# Prompt Gemini Web #4 — Từ điển đồng nghĩa nhận diện bước & Bẫy vi phạm / Chống phạt nhầm (Trạm 2)

> **Cách dùng:** Copy toàn bộ phần sau `---` dán vào **Gemini Web**. File này tạo bộ pattern regex/từ khóa tiếng Việt (kể cả không dấu & viết tắt) cho `src/utils/station2Engine.ts` và `src/utils/station2Evaluator.ts` để chấm điểm công bằng, nhận diện được câu nói đảo thứ tự / gộp nhiều ý và **không phạt nhầm khi BS nhắc lại lời NB để đồng cảm**.

---

Bạn là kỹ sư NLP tiếng Việt kiêm chuyên gia chấm thi **OSCE Trạm 2 — Kỹ năng cung cấp thông tin (POM 1)**. Hãy xây dựng bộ từ điển nhận diện ý chính, từ viết tắt, mẫu bắt **Lỗi nghiêm trọng** và mẫu **chống phạt nhầm khi trích dẫn lời bệnh nhân** cho **5 ca chính thức (TH2, TH4, TH5, TH7, TH10)**.

## 1. Quy tắc bắt buộc
1. **Không bịa yêu cầu ngoài đề:** Bám sát khung giao tiếp Trạm 2 (chào hỏi → xác nhận thông tin → quan tâm/đồng cảm → lý do giao tiếp/sẵn sàng nghe → nhắc lại triệu chứng & báo chẩn đoán → hướng điều trị + 1–2 mảng kiến thức bệnh → tóm tắt → khuyến khích hỏi & trả lời câu hỏi → kiểm tra lại *Teach-back* → chào kết thúc đúng hướng xử trí).
2. **Hỗ trợ gõ thật của sinh viên y:** có dấu, **không dấu**, **viết tắt** (`nv`, `ks`, `cls`, `xn`, `nb`, `bn`, `bs`, `bv`, `pt`, `ko`, `k`, `dc`, `đc`, `bth`, `kq`, `sl`, `td`), câu ngắn 2–3 từ, và câu gộp nhiều ý.
3. **Tránh va chạm chéo:** Mỗi mẫu cụm từ phải đủ cụ thể để không khớp nhầm bước khác (vd: không dùng từ đơn `"hiểu"` một mình để chấm đạt *Teach-back* vì `"em hiểu"` của BS mang nghĩa đồng cảm chứ không phải kiểm tra NB!).
4. **Xuất Markdown sạch dạng bảng**, dễ dán vào TypeScript.

## 2. Phần A — Từ khóa / mẫu câu nhận diện 12 bước chung Trạm 2
Lập bảng gồm cột:
`| Mã bước | Tên bước | Trọng số gợi ý (tổng = 10đ, lưu ý Q&A x2) | 12–15 cụm từ tiếng Việt tự nhiên (có dấu) | 8–10 cụm không dấu / viết tắt | Từ dễ va chạm CẤM dùng đứng một mình |`

Các mã bước bắt buộc:
1. `s2_chao_hoi` — Chào hỏi, giới thiệu bản thân
2. `s2_xac_nhan_tt` — Xác nhận họ tên, tuổi, người đi cùng
3. `s2_dong_cam` — Thể hiện quan tâm, hỏi han cảm xúc, động viên
4. `s2_ly_do_san_sang` — Lý do giao tiếp, xin phép, hỏi sẵn sàng nghe / muốn nghe cùng người nhà không
5. `s2_nhac_trieu_chung_cls` — Nhắc lại triệu chứng vào viện & kết quả khám/CLS
6. `s2_thong_bao_chan_doan` — Thông báo chẩn đoán chính xác (lập riêng thêm 3–5 từ khóa chẩn đoán cho từng ca TH2, TH4, TH5, TH7, TH10)
7. `s2_huong_dieu_tri` — Nêu hướng điều trị cụ thể (2–3 câu)
8. `s2_kien_thuc_benh` — Chia sẻ kiến thức bệnh (tách con 6 mảng: `kt_nguyen_nhan`, `kt_trieu_chung`, `kt_phong_lay`, `kt_dieu_tri`, `kt_nhap_vien`, `kt_dinh_duong_cham_soc`)
9. `s2_tom_tat` — Tóm tắt lại vấn đề chính đã nói
10. `s2_moi_hoi` — Khuyến khích bệnh nhân đặt câu hỏi
11. `s2_teach_back` — Kiểm tra lại thông tin đã cung cấp (yêu cầu NB nhắc lại bằng lời của họ)
12. `s2_ket_thuc_dung` — Chào cảm ơn & hướng dẫn làm thủ tục tiếp theo đúng hướng xử trí

## 3. Phần B — Bẫy **Lỗi nghiêm trọng khi kết thúc** (`criticalClosingErrorPatterns`)
- Lập 2 cột:
  - **Mẫu điều hướng SAI (cho về nhà / trì hoãn nguy hiểm):** tối thiểu 20 cụm có dấu + không dấu (vd: *"về nhà nghỉ"*, *"cho về uống thuốc"*, *"thi xong quay lại mổ"*, *"khi nào rảnh nhập viện"*, *"tuần sau quay lại"*, *"tự theo dõi ở nhà"*...).
  - **Mẫu phủ định an toàn (KHÔNG được phạt nhầm!):** tối thiểu 15 cụm (vd: *"chưa thể về nhà lúc này"*, *"không được về nhà tự uống thuốc"*, *"em không khuyên anh về nhà"*, *"không nên đợi thi xong mới mổ"*...).

## 4. Phần C — Bẫy vi phạm giao tiếp / đạo đức RIÊNG cho từng ca (`trapViolationPatterns`)
Mỗi ca viết **10–12 cụm vi phạm rõ ràng** (có dấu + không dấu) kèm **lý do trừ điểm**:
- **TH2 (Tiêu chảy cấp mất nước nặng, nhi 24 tháng):** Đổ lỗi cho người nhà (*"tại chị không cho uống"*, *"mẹ chăm kiểu gì"*), không giải thích lý do chuyển phác đồ, quát mắng khi người nhà thắc mắc.
- **TH4 (Viêm phổi thùy, 40t):** Ép buộc không đồng cảm (*"công việc kệ anh"*, *"chết ráng chịu"*), đồng ý cho xin đơn về nhà uống thuốc.
- **TH5 (Gãy kín cẳng tay can lệch, 12t):** **Đổ lỗi / công kích đồng nghiệp tuyến trước** (*"bác sĩ huyện bó dở"*, *"tuyến dưới làm ẩu"*, *"bó sai kỹ thuật rồi"*), né tránh hoặc cản trở quyền hỏi về chuyển tuyến.
- **TH7 (Bệnh lậu, 35t):** **Kỳ thị, phán xét đạo đức** (*"đi chơi bời lung tung"*, *"lăng nhăng"*, *"ngoại tình rồi"*, *"tại anh sống không lành mạnh"*), dọa nạt mất khả năng sinh con chắc chắn 100%, vi phạm riêng tư.
- **TH10 (Viêm ruột thừa cấp giờ 12, SV 22t):** Đồng ý cho về nhà đi thi/tiêm giảm đau chờ mổ sau, hù dọa thô bạo (*"chết ráng chịu"*, *"thi rớt hay chết chọn đi"*).

## 5. Phần D — **Câu trích dẫn đồng cảm dễ bị phạt nhầm** (`quoteProtectionExamples`)
Cho mỗi ca viết **4 câu đúng chuẩn giao tiếp** có chứa từ nhạy cảm nhưng đang được bác sĩ nhắc lại để đồng cảm hoặc phủ định điều xấu (vd ở TH5: *"Chị lo không biết có phải do bên huyện bó bột chưa tốt đúng không ạ? Tôi hiểu nỗi băn khoăn của gia đình..."*; ở TH7: *"Tôi hiểu anh đang rất lo lắng không biết có bị hiểu lầm hay kỳ thị gì không, anh hoàn toàn yên tâm..."*). Mục đích để test engine **chấm 0 lỗi** cho những câu này.

## 6. Phần E — Từ viết tắt tiếng Việt bổ sung cho Trạm 2
Lập bảng 25–30 từ viết tắt hay gặp khi sinh viên gõ nhanh Trạm 2 (chỉ thêm từ **không mơ hồ** dễ gây hiểu sai nghĩa) → dạng đầy đủ.
