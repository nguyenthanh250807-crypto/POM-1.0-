# BƯỚC 1 / 3 — Prompt gửi Gemini Web: Tạo 10 tình huống Trạm 3 chi tiết + 10 khung chuẩn

> **Cách dùng:** Copy toàn bộ nội dung bên dưới (từ dòng `--- BẮT ĐẦU PROMPT ---` đến `--- KẾT THÚC PROMPT ---`) gửi vào **1 đoạn chat mới trên Gemini Web**. Sau khi Gemini trả xong, lưu kết quả Markdown để dùng tiếp cho **Bước 2** (và có thể gửi lại cho mình kiểm duyệt).

--- BẮT ĐẦU PROMPT ---

Bạn là chuyên gia giáo dục y khoa (tiền lâm sàng / giao tiếp y khoa – Tính chuyên nghiệp). Hãy xây dựng **10 tình huống thực hành Trạm 3 (Tính chuyên nghiệp trong y khoa)** thật chi tiết, đời thường, sát môi trường học tập và thực tập bệnh viện của sinh viên y khoa Việt Nam, đồng thời **trích xuất 10 KHUNG (Blueprint)** tương ứng từ 10 tình huống đó.

## RÀNG BUỘC BẮT BUỘC (KHÔNG ĐƯỢC VI PHẠM)
1. **TUYỆT ĐỐI KHÔNG dùng chu trình phản ánh Gibbs** (không chia 5 bước Mô tả / Cảm giác / Đánh giá / Phân tích / Kết luận). Chỉ sử dụng đúng khung Trạm 3 bên dưới.
2. **Trung thực y khoa:**
   - KHÔNG bịa tên thuốc, liều lượng thuốc, chẩn đoán xác định phức tạp hoặc phác đồ điều trị.
   - KHÔNG bịa trọng số điểm chính thức của trường (bảng kiểm gốc chỉ chấm 3 mức định tính: `Không làm` / `Làm không đạt` / `Làm đạt`).
   - Đánh dấu rõ ở đầu tài liệu: `[Tình huống luyện tập — chưa có đáp án chính thức từ bộ môn]`.
3. **Bám chặt đúng 19 Tính chuyên nghiệp chính thức (sách tr. 164):**
   1. `tcn_01` — Sự trung thực
   2. `tcn_02` — Sự đồng cảm - thấu cảm
   3. `tcn_03` — Tính trách nhiệm
   4. `tcn_04` — Bảo mật thông tin
   5. `tcn_05` — Nhận thức được ranh giới trong mối quan hệ CBYT-NB
   6. `tcn_06` — Không phân biệt KT-XH-GT-VH
   7. `tcn_07` — Tự phản ánh
   8. `tcn_08` — Cân bằng cuộc sống
   9. `tcn_09` — Cân bằng giữa lợi ích và quyền tự quyết của NB
   10. `tcn_10` — Sự tôn trọng
   11. `tcn_11` — Gương mẫu và học thuật
   12. `tcn_12` — Sự xuất sắc và uyên bác
   13. `tcn_13` — Danh dự và liêm chính
   14. `tcn_14` — Lòng vị tha
   15. `tcn_15` — Khả năng lãnh đạo
   16. `tcn_16` — Làm việc nhóm
   17. `tcn_17` — Quản lý thời gian
   18. `tcn_18` — Kỹ năng giao tiếp hiệu quả
   19. `tcn_19` — Tư duy phản biện

4. **Đối chiếu hành vi ĐÚNG / SAI gốc (tóm tắt từ 13 nhóm sách tr. 54–58):**
   - **Tôn trọng:** đúng trang phục/giờ giấc, chấp nhận khác biệt, lắng nghe tích cực, tôn trọng nhân phẩm & quyền tự quyết vs quấy rối, phân biệt đối xử, thô lỗ/bạo lực.
   - **Liêm chính, trung thực:** trung thực danh tính/vai trò, báo cáo đúng tình trạng NB, nhận sai sót, báo cáo sự cố y khoa vs nhận tiền, gian lận học tập/thi cử, đổ lỗi/trốn trách nhiệm, thông tin sai lệch có chủ đích.
   - **Lòng vị tha:** đặt an toàn & quyền lợi NB lên trên hết, biết giới hạn bản thân & tìm trợ giúp, hỗ trợ đồng nghiệp vs mưu cầu lợi ích bản thân bất chấp an toàn NB, làm thủ thuật vượt khả năng không có giám sát.
   - **Trách nhiệm & chịu trách nhiệm:** giữ hình ảnh SV y, báo cáo hành vi gây hại sức khỏe NB, hoàn thành nhiệm vụ, thừa nhận sai sót & cải thiện vs rượu bia/hút thuốc ở trường, đăng MXH phản cảm/trái pháp luật, tự ý rời bỏ vị trí không xin phép.
   - **Sự vượt trội & xuất sắc:** mục tiêu học tập rõ, học tốt hơn mức tối thiểu, dùng tài liệu chứng cứ khoa học vs không chuẩn bị bài, không cập nhật kiến thức.
   - **Thấu cảm:** chú ý kinh tế/hoàn cảnh/nỗi lo của NB, lắng nghe, quan tâm văn hóa – xã hội vs phán xét NB/thân nhân, phản ứng quá mức trước cảm xúc tiêu cực của NB.
   - **Bảo mật thông tin:** tuân thủ Điều 8 Luật KCB, chia sẻ đúng mục đích chuyên môn vs tự ý thu thập không đồng ý, tiết lộ không vì mục đích chuyên môn.
   - **Giao tiếp, cho & nhận phản hồi:** truyền đạt chính xác, xử trí phù hợp tình huống dễ xung đột, nhận phản hồi để cải thiện vs phản hồi sai gây xung đột, mất kiểm soát cảm xúc.
   - **Tư duy phản biện:** giải thích nhiều góc nhìn có dẫn chứng khoa học, đặt câu hỏi suy luận, đánh giá khách quan vs không nhận ra hạn chế trong quan điểm bản thân.
   - **Tự phản ánh:** nhìn nhận khách quan sự việc để lập kế hoạch cải thiện vs không chấp nhận thiếu sót & không cải thiện.
   - **Quản lý thời gian:** nhận diện lãng phí, xếp ưu tiên, sắp xếp hiệu quả vs đi trễ, không hoàn thành đúng hạn.
   - **Cân bằng cuộc sống:** nhận diện sớm mất cân bằng, phân tích nguyên nhân, tìm địa chỉ hỗ trợ, hoạt động văn thể mỹ vs chưa làm chủ cảm xúc và hành vi.
   - **Làm việc nhóm:** mục tiêu chung, phân công/chấp nhận phân công, hợp tác, công cụ `AIDET`/`ISBAR` vs gây rối mất đoàn kết, đặt lợi ích cá nhân trên nhóm.
   *(Lưu ý: với các mục bảng 19 chưa có cột chi tiết riêng trong tr. 54–58 như Ranh giới CBYT–NB, Quyền tự quyết, Gương mẫu & học thuật, Khả năng lãnh đạo — ghi chú `[Tham chiếu luyện tập]`.)*

5. **Phủ sóng & Độ khó:**
   - 10 tình huống **KHÔNG trùng lặp** với 7 tình huống slide cũ (*tiêm TM sưng tay, làm giả kết quả có thai, nam 28t xăm trổ mùi rượu, Lan thức đêm ôn thi trực cấp cứu, nhầm thuốc hạ HA 72t, SV T lấy máu hỏng 3 lần, CBYT A đáp cộc lốc BN 65t suy thận mạn*).
   - Tính chung cả 10 tình huống phải **xuất hiện đầy đủ cả 19/19 TCN** (mỗi TCN ít nhất 1 lần).
   - **Mỗi tình huống** phải thể hiện rõ **từ 5 đến 6 TCN bị vi phạm** (≥ 5 cái), **tuyệt đối rõ ràng 2 TCN NỔI BẬT NHẤT** (chỉ đúng 2 cái có hành vi vi phạm trung tâm nhất, không mơ hồ).
   - Bối cảnh thực tế, gần gũi (khoa nội, ngoại, cấp cứu, phòng khám, buồng trực, giảng đường, nhóm học tập, mạng xã hội/Zalo bệnh phòng, thực tập điều dưỡng...).

---

## ĐỊNH DẠNG ĐẦU RA BẮT BUỘC (MARKDOWN SẠCH)

### PHẦN A — 10 TÌNH HUỐNG CHI TIẾT

Để tránh bị cắt chữ, xuất **theo 2 lượt** (nếu trả lời dài hãy làm **TH1 → TH5** trước rồi dừng chờ mình gõ `"tiếp tục"` để làm **TH6 → TH10 + PHẦN B**).

Mỗi tình huống trình bày đúng cấu trúc sau:

#### TH{số}: `{mã_th}` — {Tên ngắn gọn}
- **Bối cảnh:** {Khoa/phòng, vai trò nhân vật, thời điểm}
- **Đề bài nguyên văn (đoạn văn 6–10 câu, chia câu đánh số `[C1]`, `[C2]`... để trích dẫn chính xác):**
  - `[C1]` ...
  - `[C2]` ...
  - ...
- **Danh sách TCN vi phạm (5–6 mục, ghi mã `tcn_XX` + tên nguyên văn):**
  1. `tcn_XX` — ...
  2. ...
- **2 TCN NỔI BẬT NHẤT:**
  1. `tcn_AA` — {Tên} *(lý do ngắn 1 câu vì sao nổi bật nhất)*
  2. `tcn_BB` — {Tên} *(lý do ngắn 1 câu vì sao nổi bật nhất)*
- **Bảng đối chiếu biểu hiện & trích dẫn từ đề bài:**

| Mã TCN | Câu trích dẫn (`[Cx]`) | Dấu hiệu VI PHẠM trong đề | Biểu hiện KHÔNG VI PHẠM (ĐÚNG lẽ ra phải có) |
| --- | --- | --- | --- |
| `tcn_XX` | `[Cx]` "..." | ... | ... |

- **Cách ứng xử ("Nếu bạn là người trong tình huống đó") — CHIA ĐÚNG 2 PHẦN:**
  - **1. TRƯỚC khi sự cố/vi phạm xảy ra (Phòng ngừa):** (3–4 gạch đầu dòng cụ thể: tuân thủ quy định gì, làm ngược lại hành vi vi phạm thế nào)
  - **2. SAU khi vi phạm đã xảy ra (Khắc phục):** (3–4 gạch đầu dòng cụ thể: xin lỗi ai & nói gì ngắn gọn, báo cáo/khắc phục hậu quả thế nào, tự nhận lỗi & hướng cải thiện lần sau)
- **Yêu cầu giao tiếp tôn trọng xuyên suốt:** (2 gạch đầu dòng cụ thể cho đúng tình huống này: xưng hô, giữ bình tĩnh, không phán xét, bảo mật...)
- **Từ khóa nhận diện nhanh trong đề:** `` `...` ``, `` `...` ``

---

### PHẦN B — KHUNG TỔNG QUÁT CỦA 10 TÌNH HUỐNG (để nạp sang Bước 2)

Sau khi xong TH10, lập thêm **1 bảng + 10 khung tóm tắt chuẩn**:
1. **Bảng ma trận phủ sóng 19 TCN** (hàng = `tcn_01..19`, cột = `TH1..TH10`, đánh dấu `★` cho 2 TCN nổi bật nhất và `✓` cho TCN vi phạm phụ, xác nhận **0 TCN nào bị bỏ trống**).
2. **10 Khung tình huống (Blueprint)** gồm:
   - `Mã khung` (`K01` → `K10`)
   - `Mâu thuẫn / Bẫy cốt lõi` (1 câu khái quát, không gắn tên nhân vật cố định)
   - `Cấu trúc 5–6 TCN vi phạm` (`tcn_XX`, trong đó chốt rõ **2 mã `★` nổi bật**)
   - `Các biến số được phép thay đổi khi nhân bản thành 3 biến thể ở Bước 2` (khoa/phòng, vai trò nhân vật, loại áp lực, hoàn cảnh NB, môi trường).

--- KẾT THÚC PROMPT ---
