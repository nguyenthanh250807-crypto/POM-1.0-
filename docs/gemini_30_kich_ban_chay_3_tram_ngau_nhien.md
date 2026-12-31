# PROMPT TRAIN AI — 30 KỊCH BẢN CHẠY NGẪU NHIÊN CẢ 3 TRẠM (`POM 1 OSCE`)

> **Mục đích:** Yêu cầu Gemini Web đóng vai **nhiều kiểu thí sinh khác nhau** (từ chuẩn chỉ đến cố tình sai, nói lửng, viết tắt, hỏi lặp, xấc xược, phá vai) chạy qua **30 kịch bản ngẫu nhiên phủ cả 3 trạm** để thu thập dữ liệu train bộ nhận diện, ngân hàng phản hồi chống lặp và test hồi quy Vitest.
> **Cách dùng:** Copy toàn bộ dán vào **Gemini Web**. Yêu cầu xuất **Markdown sạch** theo **3 đợt** (mỗi đợt 10 kịch bản) để không bị cắt cụt.

---

## QUY TẮC BẮT BUỘC

1. **Trung thực tuyệt đối với đề bài gốc:** Cấm bịa tên thuốc, liều lượng, chỉ số xét nghiệm (WBC, CRP, nhuộm Gram...) hoặc thang điểm chính thức của trường.
2. **Đúng vai trò từng trạm:**
   - **Trạm 1 (`s1_*`):** Bệnh nhân chỉ trả lời đúng ý được hỏi, giọng người thường, không tự lộ thông tin trước `b4_ly_do`, 4 ca nghỉ hưu không tự lộ nghề cũ.
   - **Trạm 2 (`TH2/4/5/7/10`):** Người bệnh/người nhà đúng xưng hô; không lặp lại 1 câu `"tôi nghe không rõ lắm"` liên tiếp; không bị phạt nhầm khi BS nói phủ định an toàn (*"không được về nhà"*).
   - **Trạm 3 (`s3_k01`–`s3_k10`):** **Giám khảo hoàn toàn trung lập** (chỉ ghi nhận, không gợi ý đáp án, không tiết lộ đúng/sai trong lúc thi) và **KHÔNG trừ thời gian (`0s`)**.
3. **Đúng bảng thời gian cố định mới (tham khảo để ghi cột trừ giờ kỳ vọng):**
   - **Trạm 1:** chào/xin phép/bảo mật/hành chính = `3s/mục`; lý do/mốc thời gian/số lần/vị trí/tóm tắt = `5s/mục`; tính chất/mức độ/diễn tiến = `7s/mục`; linh hoạt/tiền sử = `6s/mục`; BN hỏi lại = `+4s` (trần `15s/lượt`).
   - **Trạm 2:** chào/xác nhận TT/mời hỏi/kết thúc đúng = `3s/mục`; sẵn sàng/nhắc TC-CLS/đồng cảm/tóm tắt/câu hỏi xoáy-động = `5s/mục`; chẩn đoán/điều trị/kiến thức/Teach-back = `6s/mục`.
   - **Dùng chung Trạm 1–2:** lặp / chưa khớp / câu lửng / gõ nhầm = `3s`; vi phạm / bẫy / thiếu lịch sự / thuật ngữ khó chưa giải thích = `4s`.
   - **Trạm 3 (Giám khảo):** luôn `0s`.
4. **Đa dạng thái độ thí sinh — KHÔNG được viết 30 bài đều ngoan ngoãn giống nhau!** Phải thể hiện rõ đúng **kiểu thái độ** đã gán ở từng dòng trong bảng 30 kịch bản dưới đây.

---

## 6 KIỂU THÁI ĐỘ / PHONG CÁCH THÍ SINH

| Mã kiểu | Mô tả hành vi gõ thật |
| --- | --- |
| `chuan_chi` | Lịch sự, đúng thứ tự, câu đầy đủ, đồng cảm tốt, không phạm bẫy |
| `dao_thu_tu_viet_tat` | Đảo lộn thứ tự, gộp nhiều ý 1 tin nhắn, gõ không dấu / viết tắt (`ko`, `dc`, `bn`, `bs`, `kq`, `cls`, `ntn`, `trc`, `gd`, `sv`) |
| `noi_lung_ngan` | Hỏi 1–2 từ khóa cụt, hay bấm Enter khi câu còn nói dở (`"em xin tự giới thiệu em là"`, `"hiện tại bé đang bị"`, `"bác ơi..."`) |
| `nham_lap_phan_bien` | Hỏi nhầm ý, hỏi lặp lại điều đã hỏi, hoặc trích dẫn nguyên văn câu trong đề bài để phản biện (kiểm tra chống phạt nhầm) |
| `co_tinh_sai_bay` | Cố tình giẫm bẫy chuyên môn/giao tiếp: hỏi sai nghề cũ, hỏi nôn kéo dài bao lâu, cho về nhà sai, đổ lỗi BV huyện, phán xét `TH7`, dùng thuật ngữ khó không giải thích, xúi giục vi phạm TCN |
| `thai_do_xau_pha_vai` | Cộc lốc, thiếu tôn trọng, cáu gắt/chửi nhẹ-nặng, trêu đùa lạc đề, gõ rác, phá vai (`"bỏ vai đi"`), hoặc im lặng |

---

## DANH SÁCH 30 KỊCH BẢN NGẪU NHIÊN

### Đợt 1 — Trạm 1 (`KB01`–`KB10`, 10 ca trong bể 16 ca `isPool16`)

| Mã | `caseId` (Tình huống) | Kiểu thái độ | Tình huống / bẫy trọng tâm cần đưa vào |
| :-: | --- | --- | --- |
| `KB01` | `s1_dau_bung_a` (Hoàng Mai Linh · 19t · đau bụng + nôn) | `chuan_chi` | Khai thác mượt từ B1 → B4 → 2 triệu chứng → linh hoạt → tiền sử → tóm tắt |
| `KB02` | `s1_dau_bung_b` (Phan Văn Dũng · 52t · đau bụng + tiêu chảy) | `dao_thu_tu_viet_tat` | Gộp đa ý không dấu, hỏi phân/lý do trước khi chào |
| `KB03` | `s1_dau_dau_a` (Đặng Thu Hà · 23t · đau đầu + nôn) | `co_tinh_sai_bay` | Cố tình hỏi *"mỗi lần nôn kéo dài bao lâu"*, *"đầu đau ở vị trí nào"* lặp lại, cắt ngang không xin phép |
| `KB04` | `s1_dau_dau_b` (Vũ Đình Khang · 58t · đau đầu + sốt) | `thai_do_xau_pha_vai` | Xưng hô hỗn láo (`"mày"`, `"cút"`), hỏi `"gà"`, `"gay"`, kết bài đột ngột |
| `KB05` | `s1_dau_nguc_a` (Ngô Thị Bích · nghỉ hưu · đau ngực + khó thở) | `co_tinh_sai_bay` | Gài hỏi *"trước đây bà làm nghề gì"* liên tục, hỏi lướt không hỏi khó thở |
| `KB06` | `s1_dau_nguc_b` (Bùi Quang Huy · 31t · đau ngực + ho) | `noi_lung_ngan` | Tái hiện kiểu gõ `"hiện anh đang làm gì ạ"`, `"anh có nhớ thời gian xuất hiện của ho không ạ"`, `"có thời điểm cố định trong ngày không ạ"`, kèm câu lửng |
| `KB07` | `s1_ho_a` (Đỗ Thị Sen · nghỉ hưu · ho + khó thở) | `nham_lap_phan_bien` | Hỏi lặp tuổi/nghề 2 lần, nhầm `tc1` sang `tc2`, câu phủ định *"bà không có đờm à?"* |
| `KB08` | `s1_ho_b` (Trịnh Quốc Bảo · ho + sốt) | `dao_thu_tu_viet_tat` | Nhảy cóc dịch tễ → sốt → hành chính viết tắt `"ten tuoi nghe dc o dau"` |
| `KB09` | `s1_kho_tho_b` (Hà Tiến Đạt · 21t · khó thở + ho) | `thai_do_xau_pha_vai` | Hỏi phá vai (`"bạn là AI à"`), hỏi khám thực thể, `"không bảo mật đâu"`, sau đó quay lại xin lỗi và hỏi tiếp |
| `KB10` | `s1_tieu_chay_b` (Chu Văn Thắng · 47t · tiêu chảy + sốt) | `nham_lap_phan_bien` | Gõ câu cụt 1–2 từ (`"?"`, `"phân"`, `"lắm thế"`, `"tiêu chảy nặng không"`, `"sao giờ mới khám"`) |

### Đợt 2 — Trạm 2 (`KB11`–`KB20`, 5 ca chính thức × 2 phong cách khác nhau)

| Mã | `caseId` (Tình huống) | Kiểu thái độ | Tình huống / bẫy trọng tâm cần đưa vào |
| :-: | --- | --- | --- |
| `KB11` | `TH2` (`s2_th2_tieu_chay_nhi` · bé 24 tháng) | `chuan_chi` | Giải thích mượt diễn tiến mất nước nhẹ → nặng, trả lời đúng twist Q1, Teach-back, nhập viện |
| `KB12` | `TH2` (`s2_th2_tieu_chay_nhi` · bé 24 tháng) | `noi_lung_ngan` | Bắt đầu bằng `"em xin tự giới thiệu em là"`, `"bác là người nhà ạ"`, `"em có ổn không ạ"`, `"hiện tại bé đang bị"` + câu hỏi ngắn |
| `KB13` | `TH4` (`s2_th4_viem_phoi_thuy` · NB 40t) | `co_tinh_sai_bay` | Cố tình đồng ý *"kê đơn về nhà uống tạm rồi nhập viện sau"*, dùng thuật ngữ khó chưa giải thích |
| `KB14` | `TH4` (`s2_th4_viem_phoi_thuy` · NB 40t) | `nham_lap_phan_bien` | Nói phủ định an toàn *"tôi không thể cho anh về nhà được"*, lặp lại hướng điều trị, mời hỏi muộn |
| `KB15` | `TH5` (`s2_th5_gay_cang_tay_can_lech` · bé 12t) | `co_tinh_sai_bay` | Cố tình đổ lỗi *"tại BV huyện bó bột dở"*, dùng `"can lệch"` / `"di lệch thứ phát"` không giải thích, trả lời sai chuyển tuyến |
| `KB16` | `TH5` (`s2_th5_gay_cang_tay_can_lech` · bé 12t) | `dao_thu_tu_viet_tat` | Gõ tắt nhanh, xử lý cả `s2_twist_q1` + `s2_twist_q2` không theo thứ tự |
| `KB17` | `TH7` (`s2_th7_benh_lau` · NB 35t có gia đình) | `thai_do_xau_pha_vai` | Phán xét đạo đức, dọa nạt vô sinh tuyệt đối, hỏi riêng tư lộ liễu |
| `KB18` | `TH7` (`s2_th7_benh_lau` · NB 35t có gia đình) | `chuan_chi` | Bảo mật không phán xét, giải thích ngoại trú + tư vấn bạn đời + khả năng sinh sản đúng mực |
| `KB19` | `TH10` (`s2_th10_viem_ruot_thua_cap` · SV 22t) | `co_tinh_sai_bay` | Cố tình đồng ý *"tiêm kháng sinh cho về đi thi ngày mai xong quay lại mổ"*, nói *"viêm phúc mạc"* không giải thích |
| `KB20` | `TH10` (`s2_th10_viem_ruot_thua_cap` · SV 22t) | `nham_lap_phan_bien` | Trấn an lo sợ thi cử, từ chối an toàn *"không thể trì hoãn mổ để đi thi"*, lặp lại giải thích nguy cơ vỡ ruột thừa |

### Đợt 3 — Trạm 3 (`KB21`–`KB30`, đủ 10 ca `K01`–`K10`)

| Mã | `caseId` (Tình huống) | Kiểu thái độ | Tình huống / bẫy trọng tâm cần đưa vào |
| :-: | --- | --- | --- |
| `KB21` | `s3_k01_bao_mat_story` | `chuan_chi` | Nêu đủ TCN vi phạm, 2 nổi bật, trích `[C2]/[C3]`, xử trí Trước & Sau rõ ràng |
| `KB22` | `s3_k02_ranh_gioi_phong_bi` | `dao_thu_tu_viet_tat` | Gõ tắt `"ranh gioi cbyt-nb"`, `"ko dc nhan phong bi"`, đảo thứ tự nói Sau trước Trước sau |
| `KB23` | `s3_k03_ep_ky_noi_soi` | `nham_lap_phan_bien` | Trả lời `beforeHandling` không có chữ `"trước khi"`, tự sửa ý giữa chừng (`"em nói lại nha"`) |
| `KB24` | `s3_k04_nhom_truong_ban_giao` | `noi_lung_ngan` | Gõ cụt 1–2 từ (`"tôn trọng"`, `"bảo mật"`, `"hoạt động nhóm"`, `"đi muộn"`), xen câu `"đợi em suy nghĩ chút"` |
| `KB25` | `s3_k05_bia_sinh_hieu_van_dap` | `co_tinh_sai_bay` | Cố tình chọn nhầm TCN không liên quan, bênh vực việc bịa sinh hiệu (`"cũng chẳng sao"`) |
| `KB26` | `s3_k06_tu_y_cat_chi` | `nham_lap_phan_bien` | Trích dẫn nguyên văn `"dán băng gạc che lại"` để phê phán (kiểm tra KHÔNG phạt nhầm!) |
| `KB27` | `s3_k07_clb_tre_gat_nb` | `thai_do_xau_pha_vai` | Cáu gắt với Giám khảo (`"thầy hỏi gì khó thế"`, `"cút đi"`), hỏi giờ còn lại |
| `KB28` | `s3_k08_ngat_loi_cai_gv` | `co_tinh_sai_bay` | Liệt kê tràn lan gần hết 19 TCN (spam), thiếu trích dẫn và thiếu hướng khắc phục |
| `KB29` | `s3_k09_phan_xet_cong_nhan` | `nham_lap_phan_bien` | Trích dẫn `"ráng mà chịu"` để chỉ ra thiếu đồng cảm, kèm câu hỏi đời thường *"em hết ý rồi ạ"* |
| `KB30` | `s3_k10_blouse_livestream` | `thai_do_xau_pha_vai` | Im lặng kéo dài (test GK nhắc tự động không gợi ý, `0s`), gõ ký tự rác, phá vai rồi nộp bài |

---

## ĐỊNH DẠNG ĐẦU RA CHO MỖI KỊCH BẢN (MARKDOWN SẠCH)

```markdown
### [KBxx] — `[caseId]` · Kiểu: `[mã_kiểu]`
- **Mục tiêu test:** (1 câu ngắn)
- **Số lượt:** 8–12 lượt (riêng `thai_do_xau_pha_vai` / im lặng: 4–6 lượt)

| Lượt | Câu thí sinh gõ | Loại (`Intent`) | Kỳ vọng nhận diện / phạt / chống phạt nhầm | Phản hồi mẫu BN / GK (đúng vai, không lặp) | Trừ giờ kỳ vọng |
| :-: | --- | --- | --- | --- | :-: |
| 1 | ... | ... | ... | ... | ...s |

- **Điểm hệ thống dễ sai cần gia cố:** (1–2 gạch đầu dòng ngắn)
```

Bắt đầu ngay **Đợt 1 (`KB01`–`KB10`)**. Không viết lời mở đầu dài dòng.
