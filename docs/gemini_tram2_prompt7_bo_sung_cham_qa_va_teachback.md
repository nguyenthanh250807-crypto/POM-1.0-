# Prompt Gemini Web #7 — Bổ sung dữ liệu chấm Q&A (x2 điểm), Teach-back động & Vá 3 ca lệch QA (Trạm 2)

> **Tại sao cần thêm file này?**
> Sau khi rà soát cả 6 file bạn vừa trả về:
> - **Đã dùng lại được trực tiếp từ Trạm 1 & Trạm 3 (không cần Gemini làm lại):** bộ từ viết tắt & đồng nghĩa cơ bản (`synonyms.vi.json`), bộ bắt chửi thề/thô lỗ/lệch xưng hô không dấu (`etiquetteRules.ts`, `RUDE_SEVERE_RE`/`RUDE_MILD_RE`), bộ chống phạt nhầm câu trích dẫn (`stripQuotedAndCritiqueSegments`), bộ nhận diện tin rác/phá vai (`station3Engine.ts`), hệ thống trạng thái cảm xúc (`patientState.ts`).
> - **Thiếu dữ liệu ĐẶC THÙ của Trạm 2** cần Gemini Web bổ sung để **chấm điểm phần Q&A (x2 trọng số) và Teach-back chuẩn xác 100%**, đồng thời sửa lại 3 chỗ QA bị lệch đề ở file trước (`TH2`, `TH5`, `TH10`).

> **Cách dùng:** Copy toàn bộ phần dưới `---` dán vào **Gemini Web**, lưu kết quả `.md` gửi lại để mình bắt đầu code Trạm 2 ngay.

---

Bạn là chuyên gia thiết kế bộ chấm thi tự động cho **OSCE Trạm 2 — Kỹ năng cung cấp thông tin (POM 1)**. Hãy bổ sung **đúng 4 gói dữ liệu còn thiếu** dưới đây cho 5 ca chính thức (`TH2`, `TH4`, `TH5`, `TH7`, `TH10`).

## 1. Quy tắc bắt buộc
1. **Giữ nguyên 100% đề gốc** (TUYỆT ĐỐI KHÔNG tráo câu hỏi xoáy giữa các ca!):
   - **TH2 (`s2_th2_tieu_chay_nhi`):** Bé B, 24 tháng tuổi, sốt 38°C, tiêu chảy → mất nước nhẹ (hạ sốt, chườm ấm, oresol) → sau 4h tiêu chảy nhiều hơn, mệt, li bì → mất nước nặng, truyền dịch. **Câu hỏi xoáy gốc:** *"Tại sao không truyền dịch cho trẻ ngay từ đầu?"*
   - **TH4 (`s2_th4_viem_phoi_thuy`):** NB B, 40 tuổi, sốt cao, ho khạc đờm, đau tức ngực → **Viêm phổi thùy**, cần nhập viện. **Câu hỏi xoáy gốc:** *"Xin đơn thuốc về nhà uống, sắp xếp nhập viện sau vì còn nhiều việc phải làm."*
   - **TH5 (`s2_th5_gay_cang_tay_can_lech`):** NB A, **12 tuổi** (người nhà/bố mẹ hỏi), gãy kín 2 xương cẳng tay phải bó bột ở BV huyện → sau 30 ngày **kiểm tra** thấy cẳng tay cong nhiều → **can lệch**, chỉ định phẫu thuật. **2 câu hỏi xoáy gốc:** (1) *"Có phải do bác sĩ bó bột không tốt nên tay NB mới bị như vậy?"*; (2) *"Có nên xin chuyển cho NB lên tuyến trên khám lại và điều trị không?"*
   - **TH7 (`s2_th7_benh_lau`):** NB X, 35 tuổi, đã có gia đình chưa có con, đau hạ vị, tiểu buốt, tự uống KS 1 tuần không đỡ, nước tiểu trắng đục → **Bệnh lậu**. **2 câu hỏi xoáy gốc:** (1) *"Có làm lây bệnh cho vợ/chồng không?"*; (2) *"Có ảnh hưởng đến việc có con không?"*
   - **TH10 (`s2_th10_viem_ruot_thua_cap`):** NB T, 22 tuổi, sinh viên, **vào viện lúc nửa đêm**, đau quanh rốn chuyển hố chậu phải, sốt nhẹ, buồn nôn, siêu âm → **Viêm ruột thừa cấp giờ thứ 12**, chỉ định mổ nội soi cấp cứu. **Câu hỏi xoáy gốc:** *"Sợ hãi, xin tiêm kháng sinh giảm đau điều trị nội khoa tại nhà để kịp thi học kỳ vào **ngày mai**, khi nào thi xong sẽ quay lại mổ."*
2. **Cấm bịa dữ kiện ngoài đề:** Không bịa kết quả bạch cầu, nhuộm Gram, liều thuốc tiêm/uống cụ thể.
3. **Không đánh dấu `oresol` hay tên chẩn đoán chính trong đề là "thuật ngữ lỗi"** nếu dùng đúng bối cảnh bình thường.
4. **Xuất Markdown sạch dạng bảng**, dễ dán vào TypeScript/JSON.

## 2. Gói 1 — Bộ mẫu chấm trả lời **câu hỏi xoáy gốc** + **25 câu hỏi riêng** (phục vụ chấm **Q&A x2 điểm**)

Vì `trạm 2.md` tính **phần trả lời câu hỏi NB x2 điểm**, engine cần biết thí sinh đã trả lời **ĐẠT / THIẾU / NÉ TRÁNH** từng câu hỏi.

### 1A. 7 câu hỏi xoáy gốc (`TH2`×1, `TH4`×1, `TH5`×2, `TH7`×2, `TH10`×1)
Lập bảng gồm cột:
`| Mã | Ca | Nội dung câu hỏi xoáy gốc | Ý bắt buộc đạt (cụm từ khóa có dấu + không dấu, ít nhất 2 nhóm ý/câu) | Mẫu trả lời HỜI HỢT / NÉ TRÁNH (bị trừ điểm) | Phản hồi NB nếu BS trả lời ĐẠT | Phản hồi NB nếu BS trả lời THIẾU 1 ý |`

### 1B. 25 câu hỏi riêng (`th2_q1..5`, `th4_q1..5`, `th5_q1..5`, `th7_q1..5`, `th10_q1..5`) + 6 câu hỏi mặc định (`default_q1..6`)
Lập bảng gồm cột:
`| Mã câu | Từ khóa chấm ĐẠT (6–8 cụm có dấu + không dấu) | Từ khóa câu trả lời SAI chuyên môn / né tránh | Phản hồi NB ngắn gọn khi BS trả lời ĐẠT | Phản hồi NB ngắn gọn khi BS trả lời CHƯA RÕ |`

## 3. Gói 2 — Mảnh ghép **Teach-back động** ngôi thứ nhất cho từng mảng ý (`teachBackClauses`)

Nguyên tắc bắt buộc: **Bác sĩ đã nói ý nào thì bệnh nhân/người nhà mới nhắc lại đúng ý đó; tuyệt đối không tự bịa thêm ý bác sĩ chưa nói!**

Cho **mỗi ca** (`TH2, TH4, TH5, TH7, TH10`), viết **8 câu ngắn ngôi thứ nhất của NB/người nhà** tương ứng đúng 8 mã chủ đề để code tự ghép lại thành câu `{tom_tat_da_nghe}`:
1. `chan_doan` (tên bệnh/tình trạng)
2. `dieu_tri` (hướng xử trí chính)
3. `ly_do_xu_tri` (tại sao phải làm vậy / trả lời câu hỏi xoáy)
4. `phong_lay` (nếu có lây; ca không lây ghi rõ *"bệnh này không lây cho người nhà"*)
5. `dinh_duong_cham_soc` (ăn uống / bù dịch / nhịn ăn trước mổ / giữ vết mổ)
6. `dau_hieu_nguy_hiem` (dấu hiệu cần báo BS / quay lại ngay)
7. `thu_tuc_tiep_theo` (việc cần làm ngay sau buổi tư vấn)
8. `cau_thieu_khi_chua_dan` (1 câu nhắc khéo nếu BS chưa dặn hướng điều trị hoặc lưu ý quan trọng!)

## 4. Gói 3 — Xử lý **từ khóa ngắn 1–2 từ** đặc thù Trạm 2 (chống báo "chưa hiểu")

Lập bảng **25 từ/cụm ngắn 1–2 từ** sinh viên hay gõ cụt khi test nhanh Trạm 2 (vd: `truyen dich`, `oresol`, `bu nuoc`, `mat nuoc`, `nhap vien`, `viem phoi`, `khang sinh`, `khau trang`, `can lech`, `bo bot`, `phau thuat`, `chuyen tuyen`, `benh lau`, `bao mat`, `kieng qh`, `vo chong`, `vo sinh`, `ruot thua`, `mo noi soi`, `nhin an`, `hoan thi`, `giay xac nhan`, `tom lai`, `nhac lai`, `tai kham`).

Cột: `| Từ/cụm ngắn | Ca áp dụng | Có được chấm đạt ý nào không? (ghi rõ mức partial hay full) | Câu hỏi gặng lại tự nhiên của NB để kéo BS nói đủ ý (không gợi đáp án!) |`

## 5. Gói 4 — Viết lại **3 kịch bản QA chuẩn** thay thế phần bị lệch đề (`TH2`, `TH5`, `TH10`)

Viết ngắn gọn (mỗi ca 1 phiên chuẩn + 1 phiên bẫy lỗi nghiêm trọng, **giữ đúng đề gốc**):
- **TH2:** Câu hỏi xoáy phải là *"Tại sao không truyền dịch cho trẻ ngay từ đầu?"* (KHÔNG phải *"mẹ bận xin về nhà"*).
- **TH5:** Đối tượng phải là **bố/mẹ bé 12 tuổi**, kiểm tra sau 30 ngày bó bột thấy tay cong → can lệch chỉ định phẫu thuật; hỏi đủ 2 câu xoáy gốc (*"có phải BS huyện bó không tốt?"* & *"có nên chuyển tuyến trên?"*).
- **TH10:** Thời điểm **vào viện lúc nửa đêm**, **kỳ thi học kỳ vào ngày mai** (KHÔNG phải chiều nay).
