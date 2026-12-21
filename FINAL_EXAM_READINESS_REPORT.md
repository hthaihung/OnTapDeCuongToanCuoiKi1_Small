# FINAL_EXAM_READINESS_REPORT — Báo cáo sẵn sàng ôn thi cuối kỳ 1 Toán 11

- Thời gian cập nhật: 2026-12-21T15:32:07.931Z
- Phiên bản nguồn: **v2** (`Toan11-OnThi-v2.html`)
- Tổng bản ghi nguồn đã nhập & đối soát: **422/422** (**372 bài toán duy nhất**)
- Tổng bản ghi có ảnh đã xem trực quan: **268/268**

## 1. Phân loại kiểm chứng (tổng = 422)

- `verified`: **389**
- `corrected`: **19**
- `ambiguous`: **8**
- `invalid`: **6**
- `needs_review`: **0**
- Đủ điều kiện thi tính điểm: **408**
- Tự chấm được (MCQ hợp lệ 1 đáp án): **256**

## 2. An toàn chấm điểm & quyền riêng tư

- Chỉ câu `verified` và `corrected` mới được chấm điểm tự động / đưa vào đề thi tính điểm.
- Câu `invalid`, `ambiguous`, `needs_review` bị khóa khỏi trừ điểm ở cả `BankView` và chế độ thi.
- Dữ liệu gốc & ảnh trích xuất nằm trong `.local-bank/` (đã gitignore, ngoài `public/`), phục vụ cục bộ qua middleware Vite trong `dev`/`preview` — **không** được đóng gói vào `dist/`.

## 3. Trọng tâm 3 điểm tự luận

- **Câu 19 (1,0 điểm)**: GTLN/GTNN lượng giác (6 dạng giải tích, có đồ thị tương tác). Đã bổ sung `TXĐ: D = ℝ` cho `exam101-q19` và `exam102-q19`.
- **Câu 20 (1,0 điểm)**: Liên tục tại một điểm (10 dạng). Xác nhận `word-g20-q10`/`pdf-q200` là `m ≠ (−15 ± √237)/6`.
- **Câu 21a/b (1,0 điểm)**: Chứng minh song song 3D (10 mẫu hình có kiểm chứng tọa độ). Đã kiểm chứng bản thay thế `exam101-q21b` v2 (`N` trung điểm `SA`, `(BMN) ∥ (SCD)`).
