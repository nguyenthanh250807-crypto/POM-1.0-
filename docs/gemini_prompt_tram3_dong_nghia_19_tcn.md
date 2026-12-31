# Prompt gửi Gemini Web: Bộ từ điển đồng nghĩa, viết tắt & lỗi chính tả cho 19 TCN (Trạm 3)

> **Mục đích:** Tương đương `synonyms.vi.json` của Trạm 1 — giúp bộ nhận diện Trạm 3 hiểu mượt mọi cách sinh viên Việt Nam gõ nhanh (vd: *"hoạt động nhóm"* → *Làm việc nhóm*, *"giữ kín"* → *Bảo mật thông tin*, lỗi gõ dấu/chính tả nhẹ).

--- BẮT ĐẦU PROMPT ---

Bạn là chuyên gia xử lý ngôn ngữ tự nhiên tiếng Việt (y khoa). Hãy lập **từ điển đồng nghĩa, cách nói đời thường, viết tắt và lỗi gõ chính tả phổ biến của sinh viên Y Việt Nam** cho ĐÚNG **19 Tính chuyên nghiệp (sách tr. 164)** bên dưới để nạp vào bộ nhận diện mờ (ngưỡng khớp ≥ 60%).

Danh sách 19 TCN:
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

## YÊU CẦU ĐẦU RA CHO MỖI TCN
Mỗi mã `tcn_01`..`tcn_19` liệt kê tối thiểu:
- **10 cụm đồng nghĩa đời thường có dấu** (vd `tcn_16`: *"hoạt động nhóm", "làm nhóm", "phối hợp nhóm", "tinh thần đồng đội", "làm việc tập thể", "đoàn kết nhóm", "gắn kết nhóm", "chia việc nhóm"...*)
- **5 viết tắt / không dấu sinh viên hay gõ** (vd: *"bmtt", "lvn", "qlth", "gt", "kbnt"...*)
- **5 lỗi gõ sai chính tả/nhầm âm dễ gặp** (vd: *"tu phan an", "lam vec nhom", "tong trong"...*)
- **3 cụm dễ VA CHẠM (phải TRÁNH bắt nhầm!)** — vd: từ `"nghe"` (*lắng nghe*) vs `"nghề"` (*nghề nghiệp*), từ `"tốt"` chung chung, v.v.

Xuất dạng **bảng Markdown sạch** hoặc **khối JSON** để nạp thẳng vào `src/data/professionalism19.ts`. Không dùng chu trình Gibbs. Không bịa trọng số điểm chính thức.

--- KẾT THÚC PROMPT ---
