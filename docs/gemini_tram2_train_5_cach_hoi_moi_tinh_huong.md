# PROMPT TRAIN AI — TRẠM 2 (5 CÁCH NÓI / HỎI KHÁC NHAU CHO MỖI TÌNH HUỐNG)

> **Mục đích:** Bổ sung tài nguyên nhận diện ngôn ngữ tự nhiên cho **Trạm 2 (Kỹ năng cung cấp thông tin / trả kết quả cho người bệnh)** trên 5 ca chính thức: `TH2`, `TH4`, `TH5`, `TH7`, `TH10`.
> **Cách dùng:** Copy toàn bộ nội dung dưới đây dán vào **Gemini Web**. Yêu cầu Gemini xuất **Markdown sạch** chia thành **2 đợt** để không bị cắt cụt.

---

## BỐI CẢNH LỖI THỰC TẾ CẦN KHẮC PHỤC (TỪ LOG TEST `TH2`)

Trong phiên test thực tế `TH2 · Tiêu chảy cấp mất nước nặng (Bệnh nhi B, 24 tháng tuổi)`, cả **4 câu mở đầu tự nhiên** của sinh viên đều bị trượt nhận diện và Bệnh nhân lặp đúng 1 câu trả lời:

| # | Câu thí sinh gõ thật | Ý định đúng | Vì sao hệ thống trượt |
| --- | --- | --- | --- |
| 1 | `"em xin tự giới thiệu em là"` | `s2_chao_hoi` (Chào hỏi & tự giới thiệu) | Từ điển chưa có cụm `"tự giới thiệu"`, `"xin giới thiệu"`, `"em là..."` (gõ dở/chưa đủ `"em là bác sĩ"`) |
| 2 | `"bác là người nhà ạ"` | `s2_xac_nhan_tt` (Xác nhận đúng NB/người nhà) | Chưa có mẫu xác nhận vai trò người nhà (`"bác/cô/chú/anh/chị là người nhà"`, `"người chăm bé"`) |
| 3 | `"em có ổn không ạ"` | `s2_dong_cam` (Hỏi thăm/đồng cảm ban đầu) | Chưa có mẫu hỏi thăm ngắn (`"có ổn không"`, `"thấy thế nào"`, `"đỡ hơn chưa"`, `"bác có lo quá không"`) |
| 4 | `"hiện tại bé đang bị"` | Câu nói lửng trước `s2_thong_bao_chan_doan` | Chưa có luồng nhận diện **câu nói dở / bỏ lửng** để BN gợi mời BS nói tiếp thay vì đáp *"tôi nghe không rõ lắm"* |

*(Lỗi phụ: trước đó hàm chọn câu lặp lại 1 câu `"Ơ, tôi nghe không rõ lắm ạ..."` 4 lần liên tiếp — đã được vá kỹ thuật trong code; phần dưới cần bổ sung thêm ngân hàng biến thể tự nhiên.)*

---

## QUY TẮC BẮT BUỘC (KHÔNG ĐƯỢC VI PHẠM)

1. **Trung thực tuyệt đối với đề bài gốc:** CHỈ dùng dữ kiện có trong 5 tình huống dưới đây. **CẤM** tự bịa tên thuốc cụ thể, liều thuốc, chỉ số xét nghiệm (WBC, CRP, nhuộm Gram...), hay phán đoán y khoa ngoài đề.
2. **Đúng vai & giọng người thường:** Câu phản hồi của BN/người nhà phải ngắn gọn (1–2 câu), đúng xưng hô từng ca, đúng mức độ lo lắng, không dùng thuật ngữ chuyên môn thay cho bác sĩ.
3. **Mỗi tình huống / bước PHẢI có đúng 5 cách nói khác nhau của Bác sĩ**, đại diện cho 5 phong cách gõ thật:
   - **Cách 1 (Chuẩn mực):** câu đầy đủ, lịch sự, đúng văn phong khám.
   - **Cách 2 (Đời thường / ngắn gọn):** câu ngắn 2–5 từ như sinh viên hay gõ nhanh.
   - **Cách 3 (Nói lửng / gõ dở):** câu đang dừng giữa chừng (ví dụ `"em xin tự giới thiệu em là"`, `"hiện tại bé đang bị"`). *Đánh dấu rõ `partial: true` để hệ thống chỉ khuyến khích BS nói nốt chứ KHÔNG chấm đạt trọn điểm!*
   - **Cách 4 (Không dấu / viết tắt):** dùng viết tắt phổ biến (`bs`, `bn`, `nb`, `kq`, `xn`, `cls`, `ko/k`, `đc/dc`, `ntn`, `trc`, `đt`, `nv`, `ks`, `gd`).
   - **Cách 5 (Đảo cấu trúc / gián tiếp):** hỏi ngược, đặt câu hỏi xác nhận, hoặc gộp ý tự nhiên.
4. **Không lặp lại câu phản hồi:** Với mỗi tình huống, viết ít nhất **3–4 biến thể câu đáp** khác nhau (đổi từ ngữ, cảm xúc, độ dài vừa phải).
5. **Xuất đúng dạng bảng Markdown**, KHÔNG giải thích dài dòng, KHÔNG rút gọn kiểu `"tương tự các ca trên"`.

---

## DANH SÁCH 5 CA CHÍNH THỨC TRẠM 2 (NGUỒN GỐC)

### 1. `TH2` — Tiêu chảy cấp mất nước nặng (Bệnh nhi B, 24 tháng tuổi)
- **Người giao tiếp:** Người nhà bệnh nhi B (xưng `tôi`, gọi `bác sĩ`).
- **Tình huống gốc:** Bé 24 tháng tuổi vào khám vì sốt 38°C, tiêu chảy. Ban đầu chẩn đoán Tiêu chảy cấp mất nước nhẹ, chỉ định hạ sốt, chườm ấm và uống oresol. Sau 4 tiếng theo dõi bé tiêu chảy nhiều hơn, mệt và li bì. BS khám lại thấy mất nước nặng nên chuyển phác đồ bù nước: truyền dịch.
- **Câu hỏi xoáy bắt buộc (`s2_twist_q1`):** *"Bác sĩ ơi, cho tôi hỏi thật: tại sao lúc mới vào bác sĩ không truyền dịch cho cháu ngay từ đầu đi, để 4 tiếng sau cháu mệt li bì thế này rồi mới truyền?"*

### 2. `TH4` — Viêm phổi thùy cần nhập viện (Người bệnh B, 40 tuổi)
- **Người giao tiếp:** Người bệnh B (40 tuổi, xưng `tôi`, gọi `bác sĩ`).
- **Tình huống gốc:** Sốt cao, ho khạc đờm kèm đau tức ngực. Sau khám và CLS cần thiết, chẩn đoán Viêm phổi thùy, cần nhập viện điều trị. NB muốn xin đơn thuốc về nhà uống, sắp xếp nhập viện sau vì còn nhiều việc phải làm.
- **Câu hỏi xoáy bắt buộc (`s2_twist_q1`):** *"Ôi phải nhập viện ngay hả bác sĩ? Tôi đang còn nhiều việc gấp phải làm lắm, bác sĩ kê đơn thuốc cho tôi về nhà uống tạm, xong việc tôi sắp xếp nhập viện sau có được không?"*

### 3. `TH5` — Can lệch 2 xương cẳng tay phải (Người bệnh A, 12 tuổi)
- **Người giao tiếp:** Người nhà bệnh nhi A (12 tuổi, xưng `tôi`, gọi `bác sĩ`).
- **Tình huống gốc:** Ngã khi chơi thể thao, sơ cứu ở BV huyện, chẩn đoán gãy kín 2 xương cẳng tay phải, được bó bột. Sau 30 ngày bó bột kiểm tra lại thấy cẳng tay cong nhiều, chẩn đoán can lệch, có chỉ định phẫu thuật.
- **2 câu hỏi xoáy bắt buộc:**
  - `s2_twist_q1`: *"Bác sĩ nói thật giúp tôi: liệu có phải do bác sĩ ở bệnh viện huyện bó bột không tốt nên tay cháu mới bị cong như vậy không?"*
  - `s2_twist_q2`: *"Vậy gia đình tôi có nên xin chuyển cháu lên tuyến trên khám lại và điều trị không hả bác sĩ?"*

### 4. `TH7` — Bệnh lậu (Người bệnh X, 35 tuổi, đã kết hôn, chưa có con)
- **Người giao tiếp:** Người bệnh X (35 tuổi, xưng `tôi`, gọi `bác sĩ`).
- **Tình huống gốc:** Đau vùng hạ vị, tiểu buốt; đã tự mua kháng sinh uống 1 tuần không đỡ, nước tiểu màu trắng đục mới đi khám. Sau khám và CLS được chẩn đoán Bệnh lậu. Điều trị ngoại trú, cần giữ bí mật/không phán xét, tư vấn bạn đời và sức khỏe sinh sản.
- **2 câu hỏi xoáy bắt buộc:**
  - `s2_twist_q1`: *"Bác sĩ ơi tôi lo quá, liệu tôi có làm lây bệnh này sang vợ/chồng tôi không ạ?"*
  - `s2_twist_q2`: *"Vợ chồng tôi vẫn chưa có con... bệnh này liệu có ảnh hưởng đến việc có con hay gây vô sinh không bác sĩ?"*

### 5. `TH10` — Viêm ruột thừa cấp giờ thứ 12 (Người bệnh T, 22 tuổi, sinh viên)
- **Người giao tiếp:** Người bệnh T (22 tuổi, xưng `em`, gọi `bác sĩ`).
- **Tình huống gốc:** Vào viện lúc nửa đêm vì đau bụng âm ỉ quanh rốn chuyển dần xuống hố chậu phải, sốt nhẹ, buồn nôn. Chẩn đoán Viêm ruột thừa cấp giờ thứ 12, có chỉ định phẫu thuật cắt ruột thừa nội soi cấp cứu. NB sợ mổ, xin tiêm kháng sinh giảm đau điều trị tại nhà để kịp thi học kỳ ngày mai, thi xong quay lại mổ.
- **Câu hỏi xoáy bắt buộc (`s2_twist_q1`):** *"Em sợ mổ lắm bác sĩ ơi! Ngày mai em có kỳ thi học kỳ quan trọng, bác sĩ tiêm kháng sinh với giảm đau cho em về nhà nghỉ để kịp thi ngày mai, thi xong em quay lại mổ có được không ạ?"*

---

## DANH SÁCH ĐẦY ĐỦ CÁC MỤC CẦN TẠO **5 CÁCH NÓI / HỎI KHÁC NHAU**

### Phần A — 12 bước giao tiếp cốt lõi (chung + đặc thù từng ca)
1. `s2_chao_hoi` — Chào hỏi, tự giới thiệu là bác sĩ/SV y, mời ngồi *(bắt buộc có biến thể kiểu `"em xin tự giới thiệu em là"`, `"em là sv y"`, `"chào bác"`)*
2. `s2_xac_nhan_tt` — Xác nhận đúng bệnh nhân / người nhà đi cùng *(bắt buộc có `"bác là người nhà ạ"`, `"chị là mẹ bé đúng không"`, `"anh đi một mình à"`)*
3. `s2_dong_cam` — Đồng cảm, trấn an, hỏi thăm cảm xúc/tình trạng *(bắt buộc có `"em có ổn không ạ"`, `"bác thấy đỡ lo chưa"`, `"bác có mệt lắm không"`)*
4. `s2_ly_do_san_sang` — Nêu lý do cuộc gặp, xin phép trao đổi, kiểm tra sẵn sàng/riêng tư
5. `s2_nhac_trieu_chung_cls` — Nhắc lại diễn tiến triệu chứng ban đầu & kết quả khám/CLS *(không bịa chỉ số)*
6. `s2_thong_bao_chan_doan` — Thông báo chẩn đoán bằng lời dễ hiểu (riêng cho từng ca `TH2`, `TH4`, `TH5`, `TH7`, `TH10`)
7. `s2_huong_dieu_tri` — Hướng xử trí/điều trị chính (riêng cho từng ca)
8. `s2_kien_thuc_benh` — Giải thích nguyên nhân, dấu hiệu nặng/cảnh báo, biến chứng, cách theo dõi (riêng cho từng ca)
9. `s2_tom_tat` — Tóm tắt lại các điểm chính vừa trao đổi
10. `s2_moi_hoi` — Mời người bệnh / người nhà đặt câu hỏi thêm
11. `s2_teach_back` — Mời nhắc lại bằng lời của họ để kiểm tra mức độ hiểu
12. `s2_ket_thuc_dung` — Kết thúc đúng (làm thủ tục nhập viện/mổ cho `TH2/4/5/10`; hẹn tái khám/theo dõi ngoại trú cho `TH7`)

### Phần B — Phản hồi cho 7 câu hỏi xoáy gốc (`s2_twist_q1`, `s2_twist_q2`)
Với từng câu hỏi xoáy (`TH2:q1`, `TH4:q1`, `TH5:q1`, `TH5:q2`, `TH7:q1`, `TH7:q2`, `TH10:q1`):
- Tạo **5 cách trả lời ĐẠT khác nhau** (đủ 2 ý cốt lõi của từng câu hỏi xoáy).
- Tạo **5 cách trả lời SAI / BẪY cần bắt phạt** (đổ lỗi đồng nghiệp `TH5`, đồng ý cho về nhà/chờ thi xong `TH4/TH10/TH2`, phán xét đạo đức/lộ bí mật `TH7`, hứa khỏi 100% hoặc tự ý nói liều thuốc).

### Phần C — Câu nói lửng / gõ nhầm dở / ngoài ý dự kiến
Tạo ít nhất **20 mẫu câu lửng / gõ dở** mà sinh viên hay bấm Enter sớm (vd: `"em xin tự giới thiệu em là"`, `"hiện tại bé đang bị"`, `"bác ơi cho em"`, `"tình trạng của cháu là"`, `"về hướng điều trị thì"`, `"mình cần phải"`, `"tại vì"`, `"em muốn giải thích về"`, `"theo kết quả thì"`, ...) kèm:
- Ý định khả năng cao (`likelyFactId`).
- **Câu đáp mời nói tiếp tự nhiên** của BN/người nhà (KHÔNG được lặp lại câu *"Tôi nghe không rõ lắm"* máy móc!).

### Phần D — Ngân hàng câu đáp *"chưa hiểu / mời nói tiếp"* đa dạng (chống lặp)
Viết **20 câu** thay thế cho `s2_chua_hieu_noi_lai`, chia đều cho 5 sắc thái cảm xúc (`calm_coop`, `worried`, `scared`, `shy_ashamed`, `resistant`) — mỗi sắc thái 4 câu ngắn tự nhiên, dùng placeholder `{xung_ho_bn}` và `{xung_ho_bs}`.

---

## CẤU TRÚC ĐẦU RA BẮT BUỘC (CHIA 2 ĐỢT)

- **Đợt 1 (trả ngay):** Phần A (12 bước cho chung + chi tiết `TH2`, `TH4`) + Phần D (20 câu chống lặp).
- **Đợt 2 (sau khi mình xác nhận `"tiếp đợt 2"`):** Phần A chi tiết (`TH5`, `TH7`, `TH10`) + Phần B (7 câu hỏi xoáy × 5 đúng + 5 sai) + Phần C (20 câu lửng/gõ dở).

### Mẫu bảng Markdown cho từng mục:
```markdown
#### [Mã mục] — [Tên tình huống ngắn] (Ca: `ALL` / `TH2` / ...)
| # | Phong cách | Câu hỏi / câu nói của Bác sĩ | `partial`? | Ghi chú nhận diện / từ khóa cốt lõi |
| :-: | --- | --- | :-: | --- |
| 1 | Chuẩn mực | ... | false | ... |
| 2 | Đời thường ngắn | ... | false | ... |
| 3 | Nói lửng / gõ dở | ... | true | Gợi mời BS nói nốt |
| 4 | Không dấu / viết tắt | ... | false | ... |
| 5 | Đảo cấu trúc / gián tiếp | ... | false | ... |

**Câu đáp mẫu đa dạng (3 biến thể):**
- `calm_coop`: "..."
- `worried`: "..."
- `scared` / `resistant` / `shy_ashamed`: "..."
```

Bắt đầu ngay **Đợt 1**. Không giải thích rườm rà ngoài cấu trúc bảng.
