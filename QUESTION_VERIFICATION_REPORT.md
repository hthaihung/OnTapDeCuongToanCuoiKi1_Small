# QUESTION_VERIFICATION_REPORT — Kiểm chứng toán học độc lập 422/422 bản ghi

- Thời gian cập nhật: 2026-12-21T15:56:37.888Z
- Nguồn: `Toan11-OnThi-v2.html` (v2)
- Quy trình: 7 subagent kiểm toán chuyên biệt theo chuyên đề (A1, A2, B, C, D1, D2, E) + 1 subagent phản biện đối soát độc lập (**Agent F**).
- Bằng chứng tính toán chi tiết từng câu (nội dung riêng tư) được lưu tại `.local-bank/verification-evidence.json`.

## 1. Tổng hợp trạng thái (đối chiếu chính xác = 422)

| Trạng thái | Số bản ghi | Ý nghĩa | Đủ ĐK thi tính điểm |
| --- | ---: | --- | :---: |
| `verified` | **389** | Đã đọc, kiểm tra ảnh (nếu có) & giải độc lập, đáp án gốc chính xác | Có |
| `corrected` | **19** | Đáp án bảng tham khảo hoặc đáp án ngắn gốc bị sai/thiếu, đã hiệu chỉnh & kiểm chứng | Có |
| `ambiguous` | **8** | Thiếu giả thiết, nhiều đáp án đúng, lệch ngoặc/đơn vị, thiếu điều kiện | **Không** |
| `invalid` | **6** | Không có phương án đúng hoặc giả thiết làm kết luận sai | **Không** |
| `needs_review` | **0** | Chưa kiểm chứng độc lập hoàn toàn | **Không** |
| **Tổng cộng** | **422** | **372 bài toán duy nhất** | — |

- Tổng bản ghi đã đọc nguồn: **422/422**
- Tổng bản ghi có ảnh đã xem trực quan: **268/268** (48 PNG nội tuyến + 220 WebP)
- Đủ điều kiện chấm tự động MCQ sau kiểm chứng: **256**
- Đủ điều kiện đưa vào đề thi có tính điểm: **408**

## 2. Phát hiện mới quan trọng trong đợt kiểm chứng toàn diện

1. **`exam101-q19` (`corrected`)**: Đề hỏi cả **TXĐ và GTLN, GTNN** của hàm số nhưng đáp án gốc chỉ ghi `Max 5, min −1` (bỏ sót `TXĐ: D = ℝ`).
2. **`exam102-q19` (`corrected`)**: Tương tự, đáp án gốc chỉ ghi `Max 3, min −5` (bỏ sót `TXĐ: D = ℝ`).
3. **`word-g04-q10` (`ambiguous`, khớp bản v2)**: Đọc 4 ảnh PNG của `uₙ = −3n + 1` xác nhận cả **A (`d = −3`)** và **B (`u₁ = −2`)** đều đúng (đã loại khỏi `autoGradable`, giảm từ 257 xuống 256).
4. **`exam101-q21b` (bản thay thế v2)**: Đã kiểm chứng độc lập bằng tọa độ `fractions.Fraction` (`b ∈ {0, 1/3, 2/5, 7/3}`) — thay bằng `N` trung điểm `SA`, chứng minh `(BMN) ∥ (SCD)` là **hoàn toàn đúng**; bản gốc giữ `invalid`.
5. **Lỗi trình bày nhỏ (không làm sai toán, giữ `verified`)**: `word-g02-q10` (phương án D thiếu `y=`), `word-g21-q10`/`pdf-q210` (ảnh in `(AB \\ CD)` thay vì `(AB // CD)`), `word-g14-q07`/`pdf-q137` (ý d thừa cụm từ), `word-g01-q03` (bảng nguồn in lặp mã `2.1`).

## 3. Toàn bộ 33 bản ghi `corrected`, `ambiguous`, `invalid`

| ID | Trạng thái | Đáp án gốc | Đáp án kiểm chứng | Tự chấm | Đủ ĐK thi |
| --- | --- | --- | --- | :---: | :---: |
| `word-g03-q03` | `invalid` | Không có phương án đầy đủ | x = π/6 + k2π hoặc x = 5π/6 + k2π (k ∈ ℤ) | Không | Không |
| `word-g03-q07` | `invalid` | Không có phương án đầy đủ | x = ±2π/3 + 2kπ (k ∈ ℤ) | Không | Không |
| `word-g03-q08` | `invalid` | Không có phương án đầy đủ | x = π/6 + kπ (k ∈ ℤ) | Không | Không |
| `word-g03-q10` | `ambiguous` | D | D | Không | Không |
| `word-g04-q10` | `ambiguous` | A và B | A và B đều đúng (không chấm một đáp án) | Không | Không |
| `word-g05-q09` | `corrected` | D | D | Có | Có |
| `word-g06-q01` | `ambiguous` | D | D (chỉ khi không giả thiết sẵn b ≠ 0) | Không | Không |
| `word-g08-q10` | `corrected` | A | A | Có | Có |
| `word-g09-q09` | `corrected` | A | A | Có | Có |
| `word-g09-q10` | `corrected` | D | D | Có | Có |
| `word-g10-q10` | `corrected` | A | A | Có | Có |
| `word-g12-q10` | `corrected` | C | C | Có | Có |
| `word-g13-q08` | `corrected` | ĐĐSĐ | ĐĐSĐ | Không | Có |
| `word-g14-q05` | `ambiguous` | Đ??Đ | Đ??Đ (thiếu giả thiết đáy ABCD) | Không | Không |
| `word-g14-q08` | `corrected` | ĐĐSS | ĐĐSS | Không | Có |
| `word-g14-q10` | `ambiguous` | Đ?SS | Đ?SS (lỗi diễn đạt ở ý b và ý d) | Không | Không |
| `word-g15-q09` | `corrected` | 4 | 4 | Không | Có |
| `word-g15-q10` | `corrected` | 6 | 6 | Không | Có |
| `word-g16-q08` | `ambiguous` | 7 nếu lấy toàn miền | Không duy nhất (T = 7 chỉ khi lấy đoạn lớn nhất [−3;4]) | Không | Không |
| `word-g17-q01` | `corrected` | 285 | 285 | Không | Có |
| `word-g17-q04` | `corrected` | 99,90234375 | 99,90234375 | Không | Có |
| `word-g18-q07` | `corrected` | 0,6 | 0,6 | Không | Có |
| `word-g20-q10` | `corrected` | m ≠ (−15 ± √237)/6 | m ≠ (−15 ± √237)/6 | Không | Có |
| `word-g21-q08` | `invalid` | a, b đều sai | a, b đều sai (theo đề gốc SM = 1/3 SA) | Không | Không |
| `pdf-q135` | `ambiguous` | Đ??Đ | Đ??Đ (thiếu giả thiết đáy ABCD) | Không | Không |
| `pdf-q138` | `corrected` | ĐĐSS | ĐĐSS | Không | Có |
| `pdf-q140` | `ambiguous` | Đ?SS | Đ?SS (lỗi diễn đạt ở ý b và ý d) | Không | Không |
| `pdf-q148` | `corrected` | ĐĐSĐ | ĐĐSĐ | Không | Có |
| `pdf-q200` | `corrected` | m ≠ (−15 ± √237)/6 | m ≠ (−15 ± √237)/6 | Không | Có |
| `pdf-q208` | `invalid` | a, b đều sai | a, b đều sai (theo đề gốc SM = 1/3 SA) | Không | Không |
| `exam101-q19` | `corrected` | Max 5, min −1 | TXĐ: D = ℝ; Max 5, min −1 | Không | Có |
| `exam101-q21` | `invalid` | a đúng, b sai | a đúng, b sai (không thể chứng minh (MGI) ∥ (SCD)) | Không | Không |
| `exam102-q19` | `corrected` | Max 3, min −5 | TXĐ: D = ℝ; Max 3, min −5 | Không | Có |

## 4. Danh sách ID còn `needs_review`

**Không còn ID nào ở trạng thái `needs_review` (0/422).**
