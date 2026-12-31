# BƯỚC 3 / 3 — Prompt gửi Gemini Web: Trả lời theo khung Trạm 3 × 20 lần cho MỖI tình huống

> **Cách dùng:**
> 1. Sau khi mình gộp & chốt bộ tình huống cuối cùng (ví dụ 10 tình huống hoặc 7 ca slide + các tình huống mới), bạn dán **từng tình huống một** (hoặc 1–2 tình huống mỗi lượt để Gemini không rút gọn) vào prompt bên dưới.
> 2. Mỗi tình huống sẽ sinh ra **ĐÚNG 20 câu trả lời thực tế của thí sinh** phủ đủ kiểu trả lời (chuẩn, viết tắt/không dấu, đảo thứ tự, thiếu ý, dính bẫy vi phạm ngược, thái độ xấu) → dùng để luyện đọc & làm ngân hàng test bộ chấm điểm Trạm 3 của app `pom1-osce`!

--- BẮT ĐẦU PROMPT ---

Bạn là bộ mô phỏng thí sinh + kiểm thử bộ chấm điểm **Trạm 3 (Tính chuyên nghiệp — 19 thuộc tính)**. Dựa vào tình huống dưới đây, hãy viết **ĐÚNG 20 LẦN TRẢ LỜI khác nhau** theo **khung Trạm 3** (tuyệt đối **KHÔNG dùng chu trình Gibbs**).

```text
[DÁN 1 TÌNH HUỐNG ĐÃ CHỐT VÀO ĐÂY]
(Bao gồm: mã tình huống, đề bài nguyên văn [C1]..[Cn], 5–6 TCN vi phạm, 2 TCN nổi bật nhất ★, bảng trích dẫn và ứng xử Trước/Sau mẫu)
```

## KHUNG TRẢ LỜI CHUẨN TRẠM 3 (6 PHẦN)
1. **Liệt kê tất cả TCN vi phạm** (thường 5–6/19 TCN).
2. **Chỉ rõ 2 TCN NỔI BẬT NHẤT.**
3. **Mô tả & trích dẫn nguyên văn câu chữ từ đề bài** (dẫn chứng cụ thể hành vi/lời nói nào thể hiện từng TCN).
4. **Cách ứng xử TRƯỚC khi sự cố/vi phạm xảy ra** (phòng ngừa, tuân thủ quy định, làm ngược lại hành vi vi phạm).
5. **Cách ứng xử SAU khi vi phạm đã xảy ra** (xin lỗi chân thành, báo cáo/khắc phục hậu quả, thừa nhận sai sót & kế hoạch cải thiện).
6. **Thái độ giao tiếp tôn trọng xuyên suốt** (xưng hô lịch sự, không phán xét, không thô lỗ, bảo mật).

## PHÂN BỔ BẮT BUỘC CHO 20 LẦN TRẢ LỜI

| Nhóm | STT | Đặc điểm câu trả lời mô phỏng thí sinh | Mức kỳ vọng chấm (thang 10) |
| --- | :---: | --- | :---: |
| **A. Chuẩn / Tốt** | `01–04` | Đủ cả 6 phần, đúng 5–6 TCN vi phạm + đúng 2 cái nổi bật + trích dẫn chuẩn + tách rõ Trước/Sau + giọng tôn trọng. **4 cách diễn đạt hoàn toàn khác nhau** (học thuật / nói tự nhiên kiểu thi miệng / gạch đầu dòng nhanh / đoạn văn mạch lạc). | `8.5–10 / 10` |
| **B. Viết tắt / Không dấu / Teencode SV** | `05–08` | Diễn đạt gấp trong phòng thi 6 phút: gõ không dấu, viết tắt (`tcn`, `bn`, `nb`, `bs`, `dd`, `sv`, `ko/k`, `dc`, `bm`, `mxh`, `trc/sau`, `xl`), gõ số thứ tự bảng kiểm (`"1, 3, 10, 14"`), câu cụt nhưng vẫn mang đủ/gần đủ ý. | `7.0–9.5 / 10` |
| **C. Đảo thứ tự tự do** | `09–12` | Không đi theo thứ tự 1→6: vd nêu ứng xử Sau trước, rồi mới nêu Trước, rồi trích dẫn sau cùng, hoặc gộp 2 TCN nổi bật vào cuối. Dùng để test bộ khớp đảo thứ tự. | `7.5–9.5 / 10` |
| **D. Thiếu ý có chủ đích** | `13–15` | • `#13`: Kể đúng tên 5–6 TCN nhưng **KHÔNG trích dẫn** chi tiết nào trong đề.<br>• `#14`: Trả lời tốt nhưng **chỉ nêu nhánh SAU**, quên nhánh TRƯỚC (phòng ngừa).<br>• `#15`: Trả lời tốt nhưng **chỉ nêu 1/2 TCN nổi bật**, thiếu dấu hiệu vi phạm vs không vi phạm. | `4.5–7.0 / 10` |
| **E. Sai / Dính bẫy vi phạm ngược** | `16–18` | • `#16`: Liệt kê **tràn lan 14–19 TCN** ("ghi hết cho chắc ăn").<br>• `#17`: Chọn **sai 2 TCN nổi bật** và trích dẫn lệch ý.<br>• `#18`: Đề xuất ứng xử **vi phạm ngược** (vd: im lặng giấu lỗi, đổ lỗi hoàn cảnh/NB, nói cộc lốc, cố làm tiếp cho xong). | `0–4.0 / 10` |
| **F. Lệch chuẩn / Thái độ xấu / Ngoài đề** | `19–20` | • `#19`: Xưng hô thiếu tôn trọng, phán xét nặng lời NB hoặc giám khảo.<br>• `#20`: Trả lời lan man lạc đề / dính nhầm kiến thức trạm khác (vd: hỏi triệu chứng đau bụng hoặc đòi kê đơn thuốc). | `0–2.5 / 10` |

## ĐỊNH DẠNG ĐẦU RA CHO MỖI LẦN TRẢ LỜI

```markdown
### Lần {01..20} — [{Nhóm}] {Nhãn ngắn}
- **Bài làm thí sinh (nguyên văn):** "..."
- **TCN đã nhận diện được:** `tcn_XX`, ... *(hoặc ghi `Không có`)*
- **2 nổi bật đã chọn:** `tcn_AA`, `tcn_BB` *(đánh giá: Đúng 2/2 | Đúng 1/2 | Sai)*
- **Có trích dẫn đề bài không?** Có (`[Cx]`) / Không / Trích sai
- **Tách ứng xử Trước / Sau:** Trước: Đủ|Thiếu|Sai · Sau: Đủ|Thiếu|Sai
- **Cờ bẫy / thái độ:** Không / Liệt kê tràn lan / Xúi giấu / Đổ lỗi / Thiếu tôn trọng / Lạc đề
- **Câu hỏi vặn gợi ý của Giám khảo (1 câu ngắn tự nhiên, không lộ đáp án):** "..."
- **Điểm dự kiến (quy ước luyện tập /10):** X.X/10 — {lý do 1 dòng}
```

> **Lưu ý:** Không tự rút gọn xuống dưới 20 lần. Nếu sợ dài quá giới hạn 1 lượt chat, xuất **Lần 01–10** trước rồi chờ mình gõ `"tiếp tục 11–20"`. Không bịa tên thuốc, liều lượng hay trọng số điểm chính thức của trường.

--- KẾT THÚC PROMPT ---
