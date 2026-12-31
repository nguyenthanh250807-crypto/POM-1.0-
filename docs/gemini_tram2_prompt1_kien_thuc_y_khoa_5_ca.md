# Prompt Gemini Web #1 — Khung kiến thức y khoa dễ hiểu & Kịch bản mẫu cho 5 ca Trạm 2 (POM 1 OSCE)

> **Cách dùng:** Copy toàn bộ nội dung từ mục `---` trở xuống dán vào **Gemini Web**. Khuyến nghị yêu cầu Gemini trả làm **2 đợt** nếu sợ bị cắt cụt (Đợt 1: TH2, TH4, TH5; Đợt 2: TH7, TH10). Lưu kết quả thành file `.md` rồi gửi lại để nạp vào `public/cases/s2_th*.json` và `Station2SampleModal`.

---

Bạn là chuyên gia giáo dục y khoa (OSCE giao tiếp lâm sàng) tại Việt Nam. Hãy xây dựng **khung kiến thức y khoa chuẩn bằng ngôn ngữ đời thường** và **kịch bản mẫu hội thoại** cho **5 tình huống thi chính thức Trạm 2 — Kỹ năng cung cấp thông tin (trả kết quả cho bệnh nhân)** môn POM 1.

## 1. Quy tắc bắt buộc (TUYỆT ĐỐI TUÂN THỦ)
1. **Trung thực y văn:** Chỉ dùng kiến thức chuẩn từ giáo trình Việt Nam (ĐH Y Hà Nội, Bộ Y tế) hoặc hướng dẫn quốc tế uy tín (WHO, CDC, UpToDate/Harrison/Nelson). **Ghi rõ tên nguồn tham khảo** cho từng ca.
2. **Cấm bịa đặt:** Không tự bịa liều lượng thuốc cụ thể, kết quả xét nghiệm chưa có trong đề, hay tiên lượng phần trăm không có nguồn. Mọi mốc thời gian, con số hoặc chi tiết có thể khác nhau giữa các phác đồ bắt buộc gắn thẻ `[Cần kiểm chứng]`.
3. **Ngôn ngữ người thường:** Phần lời giải thích của bác sĩ phải ngắn gọn, dễ hiểu, **không lạm dụng thuật ngữ chuyên ngành**. Nếu buộc phải nhắc tên bệnh hoặc thủ thuật (vd: *viêm phổi thùy*, *can lệch*, *bệnh lậu*, *viêm ruột thừa cấp*), phải kèm 1 câu giải thích bằng lời đời thường.
4. **Đúng phạm vi từng ca:** Bám sát **chính xác nguyên văn 5 tình huống bên dưới**. Không đổi tên nhân vật, tuổi, diễn tiến hay câu hỏi xoáy gốc.
5. **Xuất Markdown sạch trực tiếp** (bảng + danh sách rõ ràng), không viết lời dẫn dài dòng thừa.

## 2. Nguyên văn 5 tình huống thi chính thức (giữ nguyên 100%)

- **Tình huống 2 (`s2_th2_tieu_chay_nhi`):** Bệnh nhi B, 24 tháng tuổi, được người nhà đưa đến khám với lý do sốt 38°C, tiêu chảy. Sau khi khám, bệnh nhi được chẩn đoán **Tiêu chảy cấp mất nước nhẹ** và có chỉ định hạ sốt, chườm ấm và uống oresol. Sau 4 tiếng theo dõi trẻ tiêu chảy nhiều hơn, mệt và li bì. BS khám lại thấy trẻ có biểu hiện **mất nước nặng** nên chuyển phác đồ bù nước: truyền dịch. Người nhà thắc mắc **tại sao không truyền dịch cho trẻ ngay từ đầu?** Là BS khám trực tiếp cho trẻ, anh/chị hãy giải thích và cung cấp thông tin bệnh cho người nhà.
- **Tình huống 4 (`s2_th4_viem_phoi_thuy`):** Người bệnh B, 40 tuổi, đến viện khám với lý do: Sốt cao, ho khạc đờm kèm theo đau tức ngực. Sau khi khám và làm các xét nghiệm cận lâm sàng cần thiết, NB được chẩn đoán **Viêm phổi thùy**, cần nhập viện điều trị. Tuy nhiên, NB **muốn xin đơn thuốc về nhà uống, sẽ sắp xếp nhập viện sau vì còn nhiều việc phải làm**. Là BS khám anh/chị hãy giải thích và cung cấp thông tin cho NB.
- **Tình huống 5 (`s2_th5_gay_cang_tay_can_lech`):** Người bệnh A, 12 tuổi, chơi thể thao bị ngã, được đưa vào bệnh viện huyện sơ cứu. Qua thăm khám được chẩn đoán **Gãy kín 2 xương cẳng tay phải**, được bó bột. Sau khi bó bột được 30 ngày, gia đình cho NB vào viện kiểm tra, và phát hiện cẳng tay bị cong nhiều, được chẩn đoán **cẳng tay phải bị can lệch**, có chỉ định phẫu thuật. Gia đình rất băn khoăn **liệu không biết có phải do bác sĩ bó bột không tốt nên tay NB mới bị như vậy? Liệu có nên xin chuyển cho NB lên tuyến trên khám lại và điều trị không?** Là BS khám anh/chị hãy giải thích và cung cấp thông tin về tình trạng của NB.
- **Tình huống 7 (`s2_th7_benh_lau`):** Người bệnh X, 35 tuổi, đã có gia đình nhưng chưa có con, đến viện với lý do đau vùng hạ vị, tiểu buốt. NB đã mua kháng sinh về uống 1 tuần nhưng không đỡ, thấy nước tiểu có màu trắng đục nên đi khám. Sau thăm khám và làm cận lâm sàng cần thiết, NB được chẩn đoán **Bệnh lậu**. NB rất lo lắng, **liệu mình có làm lây bệnh cho vợ/chồng không? Liệu có ảnh hưởng đến việc có con không?** Là BS trực tiếp khám, anh/chị hãy giải thích và cung cấp thông tin cho NB.
- **Tình huống 10 (`s2_th10_viem_ruot_thua_cap`):** Người bệnh T, 22 tuổi, sinh viên, vào viện lúc nửa đêm vì đau bụng âm ỉ vùng quanh rốn chuyển dần xuống hố chậu phải kèm sốt nhẹ và buồn nôn. Qua thăm khám và siêu âm, NB được chẩn đoán **Viêm ruột thừa cấp giờ thứ 12** và có chỉ định phẫu thuật cắt ruột thừa nội soi cấp cứu. NB rất sợ hãi và **xin được tiêm kháng sinh giảm đau điều trị nội khoa tại nhà để kịp thi học kỳ vào ngày mai, khi nào thi xong sẽ quay lại mổ**. Là BS khám trực tiếp, anh/chị hãy giải thích và cung cấp thông tin về tình trạng bệnh cho NB.

## 3. Đầu ra bắt buộc cho MỖI tình huống (làm đủ cả 5 ca)

Với từng ca `TH2`, `TH4`, `TH5`, `TH7`, `TH10`, trình bày đủ 6 mục sau:

### A. Thông tin nền & nguồn y văn
- Mã ca, tên vai người nhận tin & **cặp xưng hô chuẩn** (vd: bác sĩ/cháu - anh/chị/cô/chú/em).
- Nguồn giáo trình / hướng dẫn y khoa tham khảo.
- Các dấu hiệu/số liệu cần gắn `[Cần kiểm chứng]` (nếu có).

### B. 6 mảng kiến thức giải thích bằng lời đời thường (mỗi mảng 2–3 câu ngắn, không dùng từ khó hiểu)
1. **Nguyên nhân** (vì sao bị / vì sao diễn tiến như vậy)
2. **Triệu chứng & ý nghĩa kết quả khám/CLS** (liên kết triệu chứng lúc vào viện → chẩn đoán)
3. **Cách phòng tránh lây nhiễm** *(BẮT BUỘC chi tiết với TH4 hô hấp & TH7 đường tình dục; các ca không lây ghi rõ "không lây giữa người với người")*
4. **Phương pháp điều trị / hướng xử trí** (cụ thể 2–3 câu)
5. **Lưu ý về nhập viện / phẫu thuật / theo dõi / chuyển tuyến** (nếu có)
6. **Lưu ý dinh dưỡng, chăm sóc, vận động** *(BẮT BUỘC chi tiết phần dinh dưỡng & bù dịch cho TH2 trẻ em)*

### C. Gợi ý 1–2 ý cốt lõi nên ưu tiên nói khi thi trong 6 phút
- Chỉ rõ: nếu sinh viên chọn **1 ý thật sâu** thì chọn ý nào; nếu chọn **2 ý mức vừa phải** thì chọn cặp ý nào.

### D. Đáp án mẫu chuẩn cho **câu hỏi xoáy gốc** trong đề
- Viết câu trả lời mẫu lịch sự, đồng cảm, trung thực, đúng đạo đức nghề nghiệp:
  - TH2: Giải thích vì sao ban đầu uống oresol mà chưa truyền dịch ngay, vì sao bây giờ phải chuyển truyền dịch (không đổ lỗi người nhà).
  - TH4: Đồng cảm với công việc của NB nhưng giải thích rõ vì sao bắt buộc nhập viện ngay, nguy cơ nếu xin thuốc về nhà uống.
  - TH5: Trả lời khéo léo về chuyên môn (nguyên nhân có thể khiến can lệch **mà không đổ lỗi/công kích đồng nghiệp tuyến trước**) và tư vấn minh bạch về quyền/lợi ích/lưu ý khi muốn chuyển tuyến trên.
  - TH7: Trấn an không phán xét kỳ thị; giải thích nguy cơ lây cho vợ/chồng (cần kiêng/khám & điều trị đồng thời bạn đời) và khả năng ảnh hưởng sinh sản nếu không điều trị đúng/dứt điểm (tác hại của tự uống KS 1 tuần).
  - TH10: Đồng cảm nỗi sợ mổ & lo lắng kỳ thi ngày mai; giải thích rõ nguy cơ nguy hiểm nếu trì hoãn mổ ruột thừa cấp giờ thứ 12 (không đồng ý cho về nhà đi thi).

### E. Hướng kết thúc ĐÚNG vs LỖI NGHIÊM TRỌNG
- **Kết thúc ĐÚNG:** Người bệnh cần làm thủ tục gì tiếp theo ngay tại viện.
- **Kết thúc SAI (Lỗi nghiêm trọng):** Ví dụ cụ thể câu nói điều hướng sai bị đánh rớt (vd: *"về nhà nghỉ ngơi đi, khi nào rảnh quay lại"*).

### F. Kịch bản mẫu đầy đủ (`sampleScript` — 12 đến 14 lượt BS ↔ NB/người nhà)
Viết theo đúng trình tự khung giao tiếp Trạm 2:
1. Chào hỏi, giới thiệu
2. Xác nhận thông tin hành chính / người đi cùng
3. Quan tâm, đồng cảm cảm xúc ban đầu
4. Lý do giao tiếp & hỏi sẵn sàng nghe tin (có muốn nghe cùng người nhà không nếu trẻ em)
5. Nhắc lại triệu chứng → Thông báo chẩn đoán dễ hiểu
6. Hướng điều trị + chia sẻ 1–2 nội dung kiến thức bệnh
7. Tóm tắt lại vấn đề chính
8. Mời đặt câu hỏi → NB hỏi câu xoáy gốc → BS trả lời
9. NB hỏi thêm 2 câu liên quan đời thường → BS trả lời
10. Kiểm tra hiểu biết (*Teach-back*) → NB nhắc lại đúng
11. Chào cảm ơn & hướng dẫn làm thủ tục tiếp theo đúng hướng xử trí.
