# Prompt Gemini Web #6 — Hồ sơ thông tin & Kiến thức mở rộng từng ca bệnh để người học đọc trước / ôn nhanh (5 ca Trạm 2)

> **Cách dùng:** Copy toàn bộ phần sau `---` dán vào **Gemini Web**. File này tạo **nguồn dữ liệu học tập chi tiết (Case Study Feed)** hiển thị ngay trong `Phần học` của Trạm 2 (giúp bạn đọc nắm chắc bức tranh lâm sàng, ý nghĩa triệu chứng, phác đồ khái quát, lỗi hay mất điểm và thẻ ôn nhanh trước khi bấm vào thi chat). Không có ô tự tick bước không lời.

---

Bạn là giảng viên hướng dẫn thực hành lâm sàng **OSCE POM 1** tại Việt Nam. Hãy xây dựng **5 bộ Hồ sơ học tập chi tiết (Case Study Feed)** cho 5 tình huống thi chính thức Trạm 2 (`TH2`, `TH4`, `TH5`, `TH7`, `TH10`) để sinh viên y khoa **đọc, hiểu sâu bản chất ca bệnh và ôn nhanh ngay trên ứng dụng trước khi luyện giao tiếp**.

## 1. Quy tắc bắt buộc
1. **Trung thực y văn tuyệt đối:** Tham chiếu giáo trình chính thống Việt Nam (ĐH Y Hà Nội, Hướng dẫn Bộ Y tế) và nguồn quốc tế uy tín (WHO, CDC, Harrison/Nelson). **Ghi rõ tên nguồn tham khảo** cho từng ca.
2. **Cấm bịa đặt:** Không tự bịa kết quả xét nghiệm chưa có trong đề, không tự bịa liều lượng thuốc/kháng sinh cụ thể hay tỷ lệ phần trăm không có nguồn. Mọi con số, mốc thời gian, tiêu chuẩn phân độ cần đối chiếu phác đồ địa phương phải gắn thẻ `[Cần kiểm chứng]`.
3. **Viết dễ hiểu cho sinh viên y năm 1–2 (POM 1):** Rõ ý, chia thẻ ngắn gọn, dùng bảng so sánh / bullet để dễ lướt nhanh trong 2–3 phút trước khi vào trạm.
4. **Không đổi dữ kiện gốc** của 5 đề thi bên dưới.
5. **Xuất Markdown sạch trực tiếp.** (Nếu dài quá có thể tách 2 đợt: Đợt 1 `TH2, TH4, TH5`; Đợt 2 `TH7, TH10`.)

## 2. Nguyên văn 5 tình huống gốc
- **TH2 (`s2_th2_tieu_chay_nhi`):** Bệnh nhi B, 24 tháng tuổi, sốt 38°C, tiêu chảy. Ban đầu chẩn đoán **Tiêu chảy cấp mất nước nhẹ** (hạ sốt, chườm ấm, uống oresol). Sau 4 tiếng theo dõi: tiêu chảy nhiều hơn, mệt, li bì → **mất nước nặng**, chuyển phác đồ truyền dịch. Người nhà thắc mắc: *"tại sao không truyền dịch cho trẻ ngay từ đầu?"*
- **TH4 (`s2_th4_viem_phoi_thuy`):** Người bệnh B, 40 tuổi, sốt cao, ho khạc đờm, đau tức ngực. Chẩn đoán **Viêm phổi thùy**, cần nhập viện điều trị. NB xin đơn thuốc về nhà uống, sắp xếp nhập viện sau vì còn nhiều việc.
- **TH5 (`s2_th5_gay_cang_tay_can_lech`):** Người bệnh A, 12 tuổi, chơi thể thao ngã, BV huyện chẩn đoán **Gãy kín 2 xương cẳng tay phải**, bó bột. Sau 30 ngày kiểm tra: cẳng tay cong nhiều, chẩn đoán **can lệch**, có chỉ định phẫu thuật. Gia đình hỏi: *"có phải do BS bó bột không tốt không?"* và *"có nên xin chuyển lên tuyến trên không?"*
- **TH7 (`s2_th7_benh_lau`):** Người bệnh X, 35 tuổi, đã có gia đình chưa có con. Đau vùng hạ vị, tiểu buốt, tự mua kháng sinh uống 1 tuần không đỡ, nước tiểu trắng đục. Chẩn đoán **Bệnh lậu**. NB lo: *"có lây cho vợ/chồng không?"* và *"có ảnh hưởng việc có con không?"*
- **TH10 (`s2_th10_viem_ruot_thua_cap`):** Người bệnh T, 22 tuổi, sinh viên, vào viện nửa đêm, đau quanh rốn chuyển hố chậu phải, sốt nhẹ, buồn nôn. Siêu âm chẩn đoán **Viêm ruột thừa cấp giờ thứ 12**, chỉ định phẫu thuật cắt ruột thừa nội soi cấp cứu. NB sợ hãi xin tiêm KS giảm đau về nhà thi học kỳ ngày mai xong quay lại mổ.

## 3. Cấu trúc bắt buộc cho MỖI ca (đủ 8 mục thông tin để feed vào app học)

### 1. Thẻ tóm tắt nhanh (Quick Card — đọc trong 15 giây)
- **Ai là người nghe tin?** · **Cặp xưng hô chuẩn** · **Cảm xúc ban đầu của họ**
- **Bệnh / tình trạng chính** · **Hướng xử trí bắt buộc** · **1 thông điệp sống còn cần nhớ nhất**

### 2. Giải thích "Vì sao ca này xảy ra như vậy?" (Bức tranh lâm sàng ngắn gọn)
- **Liên kết triệu chứng → chẩn đoán** (dạng bảng 2 cột: `Chi tiết trong đề` | `Ý nghĩa giúp BS kết luận / xử trí`)
- **Diễn tiến tự nhiên nếu KHÔNG xử trí đúng** (3 gạch đầu dòng ngắn, dễ hiểu cho NB nghe được)

### 3. Kiến thức nền sinh viên hay bị hỏi vặn khi vào trạm (Q&A học nhanh)
- Lập bảng **5–6 câu hỏi chuyên môn cơ bản ở mức giao tiếp bệnh nhân** (vd: TH2 phân biệt mất nước nhẹ vs nặng bằng dấu hiệu đời thường, vì sao ưu tiên oresol trước; TH4 vì sao viêm phổi thùy phải nhập viện chứ không tự mua thuốc; TH5 những nguyên nhân khách quan khiến bó bột 30 ngày vẫn can lệch; TH7 vì sao tự uống kháng sinh 1 tuần không đỡ và nguy cơ lây/sinh sản; TH10 vì sao ruột thừa giờ 12 không trì hoãn chờ thi được).
- Kèm cột **`Cách nói đời thường cho NB dễ hiểu`** và **`Nguồn tham khảo`**.

### 4. Bảng dịch "Thuật ngữ y khoa → Câu nói bình dân" (6–8 cặp/ca)
- Cột: `Từ dễ lỡ miệng nói` | `Cách nói thay thế dễ hiểu` | `Vì sao nên đổi`.

### 5. Checklist "Nên nói / Không nên nói" (So sánh trực diện)
- 4–5 cặp đối chiếu: `✅ Câu nói chuẩn (được cộng điểm)` vs `❌ Câu nói dễ mất điểm / lỗi nghiêm trọng`.

### 6. Dấu hiệu nguy hiểm / Theo dõi cần dặn người bệnh & người nhà
- 4–5 gạch đầu dòng cụ thể bằng lời đời thường (vd: trẻ li bì/không uống được/đi ngoài dồn dập; khó thở tăng/tím tái; sưng đau tê bì đầu ngón sau bó bột/mổ; đau bụng tăng đột ngột toàn bụng...).

### 7. Chăm sóc, Dinh dưỡng & Phòng ngừa sau buổi tư vấn (tùy ca)
- Ngắn gọn 3–4 ý thực tế (bắt buộc nhấn mạnh **dinh dưỡng/bù dịch** ở TH2, **phòng lây hô hấp** ở TH4, **vận động/phục hồi tay** ở TH5, **an toàn tình dục & khám bạn đời** ở TH7, **nhịn ăn trước mổ & chăm sóc sau mổ** ở TH10).

### 8. 3 "Bẫy tâm lý" & Lỗi mất điểm kinh điển thí sinh hay mắc nhất trong ca này
- Liệt kê đúng 3 lỗi phổ biến nhất + cách tránh trong 1 câu ngắn gọn.
