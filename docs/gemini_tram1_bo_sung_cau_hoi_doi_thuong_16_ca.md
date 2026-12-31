# Prompt Gemini Web — Bổ sung từ ngữ & câu hỏi thay thế thường ngày (cùng ý hỏi) cho Trạm 1 (16 ca POM 1 OSCE)

> **Nguồn phát hiện lỗi thực tế:** Log thi thật `s1_dau_nguc_b` (Bùi Quang Huy — 5.5/10đ). Các câu tiếng Việt hoàn toàn bình thường nhưng bị trượt sang `[Ngoài kịch bản]`:
> 1. `"anh hiện tại bao nhiêu tuổi đang làm gì và hiện đang sinh sống ở đâu ạ"` → trúng tuổi & địa chỉ nhưng **trượt nghề nghiệp (`"đang làm gì"`)**.
> 2. `"hiện anh đang làm gì ạ"` → **trượt `b3c_nghe_nghiep`** (và bị trả lời nhầm *"Bạn nói tiếng Việt cho mình dễ nghe dễ hiểu nhé!"*).
> 3. `"anh có nhớ thời gian xuất hiện của ho không ạ"` → **trượt `tc2_ho_thoi_gian`**.
> 4. `"thời điểm xuất hiện của triệu chứng ho"` → **trượt `tc2_ho_thoi_gian`**.
> 5. `"có thời điểm cố định trong ngày không ạ"` → bị nhận nhầm là hỏi lặp **`tc2_ho_thoi_gian` (`duplicate`)** vì chưa tách rõ cách hỏi *khởi phát* vs *thời điểm cố định trong ngày*.
>
> **Cách dùng:** Copy toàn bộ phần sau `---` dán vào **Gemini Web**. Lưu kết quả `.md` gửi lại để mình nạp thẳng vào `questionPatterns` / `intentGroups` / `synonyms.vi.json` cho **toàn bộ 16 ca Trạm 1**.

---

Bạn là chuyên gia ngôn ngữ tiếng Việt tự nhiên kết hợp giảng viên thực hành lâm sàng **OSCE Trạm 1 — Khai thác bệnh sử (POM 1)**.

Hãy xây dựng **Ngân hàng câu hỏi thay thế thường ngày, trang trọng, nói tắt và đảo trật tự từ** cho **tất cả các mục bảng kiểm Trạm 1**, để bộ nhận diện (`answerIdeaMatcher.ts` + `synonyms.vi.json`) **KHÔNG bỏ sót những câu hỏi tiếng Việt hoàn toàn đúng ý** của sinh viên y khoa.

## 1. Quy tắc bắt buộc
1. **Giữ đúng 1 ý hỏi / mục:** Không trộn câu hỏi của mục khác (vd: *không* cho *"đang làm gì"* va chạm với *"làm gì để đỡ đau"* — bắt buộc ghi kèm **cụm loại trừ `excludePhrases`** để tránh khớp nhầm!).
2. **Đa dạng 5 phong cách hỏi thật của sinh viên y:**
   - **(a) Đời thường / khẩu ngữ:** *"bác làm nghề gì"*, *"anh hiện đang làm gì"*, *"mấy nay công việc sao rồi"*, *"bị từ hồi nào"*, *"tối có hay lên cơn không"*...
   - **(b) Lịch sự / gián tiếp (`anh/chị có nhớ ... không ạ`):** *"anh có nhớ thời gian xuất hiện của ho không ạ"*, *"chị có để ý đau từ khi nào không"*, *"bác cho cháu hỏi trước giờ có bị lần nào chưa"*...
   - **(c) Danh ngữ cụt / hành chính (không có động từ hỏi):** *"thời điểm xuất hiện của triệu chứng ho"*, *"tính chất đờm"*, *"mức độ đau"*, *"nghề nghiệp hiện tại"*, *"yếu tố tăng giảm"*...
   - **(d) Đảo trật tự / chèn từ `"triệu chứng"`, `"của"`, `"tình trạng"`:** *"thời gian bắt đầu của cái ho"*, *"vị trí của cơn đau ngực"*, *"nguyên nhân làm tăng triệu chứng đau"*...
   - **(e) Không dấu & gõ tắt sinh viên hay dùng:** *"dang lam gi"*, *"tg xuat hien"*, *"td xuat hien"*, *"co dinh ko"*, *"may con/ngay"*, *"bs"*, *"bn"*, *"tc"*, *"ts"*, *"tsgd"*...
3. **Dùng placeholder `{TC}`** cho 8 triệu chứng chính (`đau đầu`, `đau ngực`, `đau bụng`, `ho`, `sốt`, `nôn`, `khó thở`, `tiêu chảy`) để áp dụng cho toàn bộ 16 ca.
4. **Cấm bịa yêu cầu ngoài bảng kiểm:** Không thêm câu hỏi vị trí cho `ho`, `sốt`, `nôn`, `khó thở`, `tiêu chảy`; không thêm *"kéo dài bao lâu"* cho `nôn`, `tiêu chảy`.
5. **Xuất Markdown sạch dạng bảng**, dễ dán vào TypeScript/JSON.

## 2. Phần A — 20 nhóm câu hỏi chung (mỗi nhóm tối thiểu 12 biến thể + `excludePhrases`)

Lập bảng cột:
`| Mã mục | Ý hỏi chuẩn | Đời thường / khẩu ngữ (4 câu) | Lịch sự / gián tiếp (3 câu) | Danh ngữ / đảo từ / gõ tắt (5 câu) | Cụm LOẠI TRỪ tránh khớp nhầm (excludePhrases) |`

Danh sách mã mục bắt buộc:
1. `b1a_chao_hoi` — Chào hỏi bệnh nhân
2. `b1b_gioi_thieu_nvyt` — Tự giới thiệu NVYT / sinh viên y
3. `b2a_xin_phep` — Xin phép hỏi bệnh / ghi chép / thăm khám
4. `b2b_bao_mat` — Cam kết bảo mật thông tin
5. `b3a_ten` — Họ và tên
6. `b3b_tuoi` — Tuổi / năm sinh
7. `b3c_nghe_nghiep` — Nghề nghiệp hiện tại *(**ưu tiên đặc biệt** các câu như `"đang làm gì"`, `"hiện làm gì"`, `"công việc hiện tại"`, `"làm công việc gì"`, `"đi làm ở đâu"` nhưng loại trừ `"làm gì cho đỡ đau"`, `"làm gì khi bị đau"`, `"làm gì trước khi vào viện"`!)*
8. `b3_nghe_truoc_huu` — Nghề nghiệp trước khi nghỉ hưu (cho ca cao tuổi đã hưu)
9. `b3d_dia_chi` — Địa chỉ / nơi sinh sống hiện tại *(loại trừ `"đau ở đâu"`, `"ngứa ở đâu"`, `"nôn ở đâu"`)*
10. `b4_ly_do` — Lý do vào viện / triệu chứng khiến đi khám
11. `flex_lien_ket` — Liên kết / liên quan giữa 2 triệu chứng chính
12. `flex_xu_tri` — Cách tự xử trí / thuốc đã dùng trước khi vào viện
13. `flex_ly_do_xu_tri` — Lý do tự xử trí / chưa đi khám sớm (hỏi lịch sự)
14. `flex_tc_phu` — Triệu chứng phụ kèm theo
15. `flex_anh_huong` — Ảnh hưởng đến cuộc sống, công việc, học tập, ăn ngủ
16. `flex_dich_te` — Dịch tễ, đồ ăn lạ, dị ứng, môi trường sống/làm việc
17. `tiensu_ban_than` — Tiền sử bản thân, đợt trước, bệnh nền đang uống thuốc
18. `tiensu_gia_dinh` — Tiền sử gia đình / người thân / người sống cùng
19. `b_tom_tat_cls` — Tóm tắt bệnh sử & đề xuất xét nghiệm / cận lâm sàng
20. `b_cam_on` — Cảm ơn & chào kết thúc

## 3. Phần B — Cụm từ **theo thuộc tính triệu chứng** (để fix triệt để lỗi `"thời gian xuất hiện của {TC}"`, `"thời điểm cố định trong ngày"`)

Với mỗi thuộc tính dưới đây, viết **15–18 mẫu câu/cụm thay thế** (đủ cả 5 phong cách: đời thường, gián tiếp *"có nhớ ... không"*, danh ngữ cụt, đảo từ có chữ *"của / triệu chứng / tình trạng"*, và không dấu/viết tắt):

1. **`attr_khoi_phat`** — Thời gian / thời điểm BẮT ĐẦU xuất hiện `{TC}` *(vd: `"thời gian xuất hiện của {TC}"`, `"thời điểm xuất hiện của triệu chứng {TC}"`, `"có nhớ {TC} bắt đầu từ khi nào không"`, `"{TC} có mặt từ lúc nào"`...)*
2. **`attr_thoi_diem_trong_ngay`** — Thời điểm rõ hơn trong ngày / CÓ CỐ ĐỊNH KHÔNG *(tách riêng khỏi khởi phát để tránh chấm `duplicate` oan! Vd: `"có thời điểm cố định trong ngày không"`, `"hay {TC} vào giờ nào"`, `"sáng trưa chiều tối lúc nào nặng hơn"`, `"cố định hay thất thường"`...)*
3. **`attr_vi_tri`** — Vị trí (CHỈ cho nhóm đau: đau đầu, đau ngực, đau bụng)
4. **`attr_huong_lan`** — Hướng lan (CHỈ cho nhóm đau)
5. **`attr_tan_suat_thoi_luong`** — Tần suất / mấy lần 1 ngày / mỗi cơn kéo dài bao lâu *(lưu ý riêng: với **nôn** & **tiêu chảy** chỉ ghi mẫu hỏi **số lần**)*
6. **`attr_dien_tien_tang_giam`** — Diễn tiến tăng/giảm dần & yếu tố làm tăng/giảm `{TC}`
7. **`attr_muc_do`** — Mức độ nặng/nhẹ / thang điểm 1–10
8. **`attr_tinh_chat_kieu`** — Kiểu/tính chất đặc trưng của từng triệu chứng:
   - Đau đầu / đau ngực / đau bụng (kiểu đau)
   - Ho (khan / có đờm / màu đờm / máu)
   - Sốt (nhiệt độ bao nhiêu / nóng / rét run / âm ỉ / thành cơn)
   - Nôn (nôn ra gì / buồn nôn trước / bắn mạnh / máu)
   - Khó thở (thì hít vào/thở ra / gắng sức / nằm hay ngồi)
   - Tiêu chảy (độ lỏng / màu phân / nhầy / máu / lượng mỗi lần)

## 4. Phần C — Câu đồng nghĩa nối tiếp khi BS gộp nhiều ý (Multi-intent)
Viết **15 câu gộp tự nhiên của sinh viên** (gồm 2–4 ý trong 1 tin nhắn, có cả câu dễ lỗi như `"anh hiện tại bao nhiêu tuổi đang làm gì và hiện đang sinh sống ở đâu ạ"`) + bảng liệt kê **chính xác các mã mục phải được khớp đồng thời** (dùng làm test case cho mình chạy Vitest kiểm tra không bỏ sót!).

## 5. Phần D — Từ đồng nghĩa bổ sung cho `synonyms.vi.json`
Lập bảng **30 cặp từ/cụm đồng nghĩa đời thường** hay bị trượt nhận diện nhất trong hỏi bệnh Trạm 1 (vd: `"thời điểm xuất hiện" ≈ "thời gian bắt đầu" ≈ "khởi phát"`; `"đang làm gì" ≈ "làm nghề gì" ≈ "công việc hiện tại"`; `"bị lần nào chưa" ≈ "trước đây đã bị chưa"`; `"cố định không" ≈ "theo giờ nhất định không"`...).
- **Ràng buộc:** Không đưa từ 1 chữ mơ hồ có thể gây va chạm chéo (vd: cấm map `"ở"` đơn lẻ sang `"địa chỉ"` nếu đứng cạnh triệu chứng, cấm map `"nghe"` sang `"nghề"`).

## 6. Phần E — 10 mẫu câu hỏi **phản hồi nhẹ nhàng, đúng vai người bệnh** thay thế cho câu `"Bạn nói tiếng Việt cho mình dễ nghe dễ hiểu nhé!"`
Viết 10 câu **lịch sự, ngắn gọn, tự nhiên** khi bệnh nhân thực sự không nghe rõ câu hỏi tiếng Việt (không dùng giọng mỉa mai `"Bạn nói tiếng Việt..."`!).
