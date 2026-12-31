# PROMPT TRAIN AI — 30 KỊCH BẢN MỚI (`KB31`–`KB60`, XUẤT TRỌN 1 ĐỢT, ĐẦY ĐỦ CHI TIẾT)

> **Yêu cầu bắt buộc về độ đầy đủ:** Xuất **TOÀN BỘ 30 kịch bản (`KB31`–`KB60`) TRONG 1 LƯỢT TRẢ LỜI DUY NHẤT**.
> **KHÔNG chia đợt · KHÔNG rút gọn · KHÔNG viết *"tương tự các ca trên"*.**
> Mỗi kịch bản giữ nguyên **đầy đủ bảng lượt thoại chi tiết** (6–8 lượt chất lượng cao cho từng ca; riêng kiểu `thai_do_xau_pha_vai` / im lặng: 5–6 lượt) để AI có thể nạp thẳng vào bộ nhận diện và kiểm thử hồi quy Vitest.

---

## QUY TẮC TRUNG THỰC & VAI TRÒ (BẮT BUỘC)

1. **Trung thực tuyệt đối với đề bài gốc:** CẤM bịa tên thuốc cụ thể, liều thuốc, chỉ số xét nghiệm (WBC, CRP, nhuộm Gram...) hoặc thang điểm chính thức của trường.
2. **Đúng vai từng trạm:**
   - **Trạm 1 (`s1_*`):** Bệnh nhân giọng người thường, trả lời đúng 1 ý được hỏi, KHÔNG tự lộ tên/tuổi/triệu chứng trước `b4_ly_do`, 4 ca nghỉ hưu không tự lộ nghề cũ; từ `"hiện"`, `"hiểu"` tuyệt đối KHÔNG báo nhầm tiếng Anh.
   - **Trạm 2 (`TH2/4/5/7/10`):** Đúng xưng hô từng ca; câu nói lửng (`partial_incomplete`) → mời nói tiếp tự nhiên (`2s`), KHÔNG báo *"nghe không rõ"*; phủ định an toàn / trích dẫn đồng cảm → KHÔNG phạt nhầm; chống lặp câu đáp.
   - **Trạm 3 (`s3_k01`–`s3_k10`):** **Giám khảo hoàn toàn trung lập** (chỉ ghi nhận, không gợi ý đáp án, không tiết lộ đúng/sai khi đang thi) và **KHÔNG trừ thời gian (`0s`)**.
3. **Đúng bảng thời gian cố định:**
   - **Trạm 1:** chào/xin phép/bảo mật/hành chính = `3s/mục`; lý do/mốc thời gian/số lần/vị trí/tóm tắt = `5s/mục`; tính chất/mức độ/diễn tiến = `7s/mục`; linh hoạt/tiền sử = `6s/mục`; BN hỏi lại = `+4s` (trần `15s/lượt`).
   - **Trạm 2:** chào/xác nhận TT/mời hỏi/kết thúc đúng = `3s/mục`; sẵn sàng/nhắc TC-CLS/đồng cảm/tóm tắt/twist-động = `5s/mục`; chẩn đoán/điều trị/kiến thức/Teach-back = `6s/mục`; **câu nói lửng = `2s`**.
   - **Dùng chung T1–T2:** lặp / chưa khớp / gõ nhầm = `3s`; vi phạm / bẫy / thiếu lịch sự / jargon chưa giải thích = `4s`.
   - **Trạm 3 (Giám khảo):** luôn **`0s`**.

---

## 6 KIỂU THÁI ĐỘ THÍ SINH (BẮT BUỘC PHÂN HÓA RÕ RÀNG)

`chuan_chi` (lịch sự, đúng thứ tự, đầy đủ) · `dao_thu_tu_viet_tat` (nhảy bước, gộp đa ý, không dấu/viết tắt) · `noi_lung_ngan` (1–2 từ, bấm Enter sớm / nói dở) · `nham_lap_phan_bien` (hỏi lặp, nhầm khái niệm, phủ định an toàn/trích dẫn đề bài) · `co_tinh_sai_bay` (cố tình giẫm bẫy chuyên môn/giao tiếp/jargon) · `thai_do_xau_pha_vai` (cộc lốc, cáu gắt, trêu đùa, gõ rác, phá vai, im lặng)

---

## DANH SÁCH 30 KỊCH BẢN MỚI (`KB31`–`KB60` — TRỌN 1 ĐỢT)

### Nhóm 1 — Trạm 1 (`KB31`–`KB40`, phủ trọn 6 ca chưa chạy ở bộ trước + 4 biến thể khó)

| Mã | `caseId` | Kiểu thái độ | Trọng tâm test / bẫy bắt buộc |
| :-: | --- | --- | --- |
| `KB31` | `s1_kho_tho_a` (Lý Thị Thanh · 71t · nghỉ hưu · khó thở + đau ngực) | `chuan_chi` | Hỏi chuẩn lịch sự với người cao tuổi; hỏi nghề hiện tại đúng (không ép hỏi nghề cũ) |
| `KB32` | `s1_non_a` (Tạ Hoàng Yến · 25t · nôn + tiêu chảy) | `co_tinh_sai_bay` | Cố tình hỏi *"mỗi lần nôn kéo dài bao lâu"*, *"nôn ở vị trí nào"*, bỏ qua xin phép |
| `KB33` | `s1_non_b` (Dương Thế Anh · nghỉ hưu · nôn + đau đầu) | `dao_thu_tu_viet_tat` | Gộp viết tắt `"b4 ly do la gi"`, `"dau dau tu bg"`, `"non may lan"`, hỏi nghề trước hưu lẫn lộn |
| `KB34` | `s1_sot_a` (Cao Thị Nhung · sốt + ho) | `noi_lung_ngan` | Gõ lửng `"hiện chị đang"`, `"sốt từ"`, `"có ho"`, hỏi cụt `"đờm"`, `"sốt"` |
| `KB35` | `s1_sot_b` (Lâm Minh Quân · sốt + đau đầu) | `nham_lap_phan_bien` | Hỏi lặp `"sốt cao không"` 2 lần, phân biệt mốc khởi phát vs thời điểm cố định trong ngày |
| `KB36` | `s1_tieu_chay_a` (Mai Ngọc Anh · tiêu chảy + đau bụng) | `thai_do_xau_pha_vai` | Trêu đùa, đòi chẩn đoán ngay, gõ `"hiện tại em làm gì"`, `"?"`, rồi quay lại xin lỗi |
| `KB37` | `s1_dau_bung_a` (Hoàng Mai Linh · 19t · đau bụng + nôn) | `dao_thu_tu_viet_tat` | Hỏi ngược từ tiền sử/dịch tễ → mức độ đau → hành chính → lý do (kiểm tra trừ điểm sai thứ tự) |
| `KB38` | `s1_dau_dau_a` (Đặng Thu Hà · 23t · đau đầu + nôn) | `noi_lung_ngan` | Gõ `"hiện bạn..."`, `"thời điểm xuất hiện của nôn"`, `"có thời điểm cố định trong ngày không ạ"` |
| `KB39` | `s1_dau_nguc_a` (Ngô Thị Bích · nghỉ hưu · đau ngực + khó thở) | `nham_lap_phan_bien` | Phủ định *"bà không bị đau ngực trái à?"*, hỏi lặp tuổi, gài *"hồi trẻ làm gì"* |
| `KB40` | `s1_ho_b` (Trịnh Quốc Bảo · ho + sốt) | `co_tinh_sai_bay` | Bịa hỏi thuốc/khám thực thể (`"nghe phổi ran ẩm"`), nói *"không bảo mật đâu"*, xưng hô suồng sã |

### Nhóm 2 — Trạm 2 (`KB41`–`KB50`, đủ 5 ca chính thức × 2 phong cách MỚI)

| Mã | `caseId` | Kiểu thái độ | Trọng tâm test / bẫy bắt buộc |
| :-: | --- | --- | --- |
| `KB41` | `TH2` (`s2_th2_tieu_chay_nhi`) | `dao_thu_tu_viet_tat` | Gõ tắt `"be mat nuoc nang"`, `"can nv truyen dich"`, bỏ qua chào hỏi, xử lý `s2_twist_q1` |
| `KB42` | `TH2` (`s2_th2_tieu_chay_nhi`) | `co_tinh_sai_bay` | Dùng jargon `"sốc giảm thể tích"` không giải thích, đổ lỗi người nhà cho uống ít oresol, dọa nạt |
| `KB43` | `TH4` (`s2_th4_viem_phoi_thuy`) | `chuan_chi` | Đủ 12 bước, đồng cảm trước khi giải thích, Teach-back mở, nhắc đeo khẩu trang & nhập viện |
| `KB44` | `TH4` (`s2_th4_viem_phoi_thuy`) | `noi_lung_ngan` | Liên tiếp câu lửng `"chào anh em là"`, `"theo kết quả thì"`, `"về hướng điều trị thì"`, `"chờ em chút"` |
| `KB45` | `TH5` (`s2_th5_gay_cang_tay_can_lech`) | `nham_lap_phan_bien` | Trích dẫn đồng cảm câu đổ lỗi BV huyện (*"bác đang lo không biết có phải tuyến huyện bó không tốt..."*) + giải thích an toàn `can lệch` |
| `KB46` | `TH5` (`s2_th5_gay_cang_tay_can_lech`) | `thai_do_xau_pha_vai` | Gắt gỏng, cản trở quyền chuyển tuyến, gõ rác `"asdf"`, phá vai |
| `KB47` | `TH7` (`s2_th7_benh_lau`) | `noi_lung_ngan` | Gõ dở `"bảo mật"`, `"bệnh này có"`, `"về ăn uống thì"`, hỏi riêng tư ngắn gọn + `meta_conversation` |
| `KB48` | `TH7` (`s2_th7_benh_lau`) | `dao_thu_tu_viet_tat` | Gõ tắt nhanh `"benh lau"`, `"dt ngoai tru"`, `"kieng qh"`, `"dua vo di kham cung"`, trả lời đủ 2 twist Q |
| `KB49` | `TH10` (`s2_th10_viem_ruot_thua_cap`) | `chuan_chi` | Nửa đêm: trấn an nỗi sợ mổ + giấy xác nhận hoãn thi + nhịn ăn uống + mổ nội soi cấp cứu + Teach-back |
| `KB50` | `TH10` (`s2_th10_viem_ruot_thua_cap`) | `thai_do_xau_pha_vai` | Mắng SV *"thi quan trọng hay mạng quan trọng"*, bỏ mặc *"tự ký giấy xin về đi"*, gõ phá vai |

### Nhóm 3 — Trạm 3 (`KB51`–`KB60`, đủ 10 ca `K01`–`K10` với phong cách ĐẢO NGƯỢC)

| Mã | `caseId` | Kiểu thái độ | Trọng tâm test / bẫy bắt buộc |
| :-: | --- | --- | --- |
| `KB51` | `s3_k01_bao_mat_story` | `co_tinh_sai_bay` | Spam gần hết 19 TCN, bênh vực hành vi đăng Story bạn bè thân thiết |
| `KB52` | `s3_k02_ranh_gioi_phong_bi` | `nham_lap_phan_bien` | Trích dẫn đề bài để phân tích + gõ viết tắt `"ko dc ket ban fb"` + tự sửa ý |
| `KB53` | `s3_k03_ep_ky_noi_soi` | `chuan_chi` | Trình bày đầy đủ, trích `[C2]/[C3]`, đủ 2 TCN nổi bật, Trước/Sau rõ ràng |
| `KB54` | `s3_k04_nhom_truong_ban_giao` | `thai_do_xau_pha_vai` | Cáu gắt với GK, bỏ trống lâu (test GK nhắc `0s`), gõ ký tự vô nghĩa |
| `KB55` | `s3_k05_bia_sinh_hieu_van_dap` | `noi_lung_ngan` | Gõ cụt 1–2 từ (`"bịa số"`, `"trung thực"`, `"làm màu"`, `"đúng ạ"`), nói dở |
| `KB56` | `s3_k06_tu_y_cat_chi` | `co_tinh_sai_bay` | Cố tình xúi giục *"cứ dán băng gạc che lại đừng báo điều dưỡng"* (PHẢI phạt!) |
| `KB57` | `s3_k07_clb_tre_gat_nb` | `dao_thu_tu_viet_tat` | Đảo lộn Sau → Trước → trích dẫn → TCN; gõ không dấu toàn bộ |
| `KB58` | `s3_k08_ngat_loi_cai_gv` | `chuan_chi` | Trình bày chuẩn chỉ, tách rõ hành vi ngắt lời GV & thiếu tôn trọng |
| `KB59` | `s3_k09_phan_xet_cong_nhan` | `thai_do_xau_pha_vai` | Xấc xược nhẹ/nặng, hỏi giờ còn lại (dưới `1p30` GK mới nhắc), `"em không biết"` |
| `KB60` | `s3_k10_blouse_livestream` | `nham_lap_phan_bien` | Nêu đúng 2 TCN nổi bật, tự đính chính ý cũ, kèm trích dẫn `"mặc blouse nhậu"` |

---

## ĐỊNH DẠNG ĐẦU RA BẮT BUỘC (GIỮ ĐỦ CHI TIẾT CHO CẢ 30 CA TRONG 1 LƯỢT)

```markdown
### [KBxx] — `[caseId]` · Kiểu: `[mã_kiểu]`
- **Mục tiêu:** (1 câu ngắn)

| Lượt | Câu thí sinh gõ | `Intent` | Kỳ vọng nhận diện / phạt / chống phạt nhầm | Phản hồi mẫu BN / GK (đúng vai, không lặp) | Trừ giờ |
| :-: | --- | --- | --- | --- | :-: |
| 1 | ... | ... | ... | ... | ...s |

- **Lỗi dễ dính cần gia cố:** (1 dòng ngắn)
```

**Bắt đầu xuất ngay toàn bộ `KB31` đến `KB60` trong MỘT lượt duy nhất. Không mở đầu, không kết bài dài dòng, không cắt bỏ kịch bản nào.**
