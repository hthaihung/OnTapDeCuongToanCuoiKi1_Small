# GENERATOR_COVERAGE_MATRIX — Ma trận bao phủ bộ sinh biến thể (21 nhóm câu)

Phân loại thực tế sau khi đối chiếu với toàn bộ **372 bài toán duy nhất (422 bản ghi)** đã kiểm chứng:

| Câu | Nhóm kiến thức | Phân loại bao phủ | Chế độ sinh biến thể hiện có | Dạng còn thiếu / ghi chú |
| :---: | --- | --- | --- | --- |
| 1 | Công thức lượng giác | `Fully parameterized` | trig_identity (cộng, nhân đôi, hằng đẳng thức cơ bản, nhận diện công thức sai) | Biến thể tích-thành-tổng nâng cao |
| 2 | Hàm số lượng giác | `Fully parameterized` | trig_func (TXĐ, chu kỳ, chẵn/lẻ, tập giá trị, điều kiện mẫu) | Hợp căn + phân thức phức tạp |
| 3 | Phương trình lượng giác cơ bản | `Fully parameterized` | trig_eq_basic (sin, cos, tan, cot, giá trị đặc biệt, đổi đối số) | PT chứa tham số m |
| 4 | Cấp số cộng (CSC) | `Fully parameterized` | csc (u_n, công sai d, số hạng ẩn, tổng S_n) | Hệ 2 PT bậc 2 về CSC |
| 5 | Cấp số nhân (CSN) | `Fully parameterized` | csn (u_n, q âm/dương, số hạng ẩn, S_n hữu hạn) | Tích n số hạng đầu |
| 6 | Giới hạn dãy số | `Fully parameterized` | lim_seq (phân thức, khác bậc, mũ, căn thức) | Dãy truy hồi đặc biệt |
| 7 | Giới hạn hàm số | `Fully parameterized` | lim_func (thay trực tiếp, nhân tử, liên hợp, ±∞, một phía) | Giới hạn lượng giác mở rộng |
| 8 | Hàm số liên tục cơ bản | `Fully parameterized` | cont_basic (định nghĩa, TXĐ, gián đoạn, hàm sơ cấp) | Liên tục hàm hợp nâng cao |
| 9 | Đại cương hình không gian | `Partially parameterized` | geom_basic (xác định mp, giao tuyến, chéo nhau) | Một số câu lý thuyết cố định (Fixed only) |
| 10 | Hai đường thẳng song song / chéo nhau | `Partially parameterized` | geom_lines (//, chéo, cắt, trùng) | Một số câu nhận định cố định |
| 11 | Đường thẳng song song mặt phẳng | `Partially parameterized` | geom_line_plane (điều kiện //, lăng trụ, hình hộp) | Giao tuyến theo tính chất // nâng cao |
| 12 | Hai mặt phẳng song song | `Partially parameterized` | geom_plane_plane (điều kiện //, lăng trụ, hình hộp) | Thiết diện song song phức hợp |
| 13 | Đúng/Sai CSC (4 ý) | `Fully parameterized` | tf_csc (độc lập ngẫu nhiên Đ/S từng ý: u1, d, u_k, S_n, số hạng dương) | Kết hợp điều kiện tham số |
| 14 | Đúng/Sai Hình học không gian (4 ý) | `Partially parameterized` | tf_geom (tứ diện, chóp HCN, lăng trụ; đảo thứ tự & Đ/S độc lập) | Hình hộp & 2 HBH cụ thể kiểu đề PDF |
| 15 | Trả lời ngắn: PT lượng giác | `Fully parameterized` | short_trig (7 modes: đếm nghiệm, nghiệm dương nhỏ nhất/lớn nhất, tổng nghiệm, bậc 2, khoảng mở/đóng) | PT bậc 2 hỗn hợp nâng cao |
| 16 | Trả lời ngắn: Liên tục / tham số | `Fully parameterized` | short_cont (4 modes: paramLin, paramQuad, đếm m nguyên, khoảng/căn) | Đoạn lớn nhất chứa tham số |
| 17 | Trả lời ngắn: CSN ứng dụng | `Fully parameterized` | short_csn (7 modes: khấu hao, tăng trưởng, diện tích, bóng nảy, truy hồi tuyến tính, tổng nhóm) | Bài toán lãi kép đổi lãi suất theo kỳ |
| 18 | Trả lời ngắn: Thales / trọng tâm | `Fully parameterized` | short_thales (thales, trọng tâm, thiết diện chóp) | Bài giao tuyến Menelaus kiểu g18-q07 |
| 19 | Tự luận: GTLN / GTNN lượng giác (1đ) | `Fully parameterized` | essay_gtln (6 modes: linear, sq, mix, double_angle, quad_sin, narrow) | Hàm phân thức lượng giác (ngoài trọng tâm) |
| 20 | Tự luận: Liên tục tại điểm (1đ) | `Fully parameterized` | essay_cont (10 modes: direct, removable, factor, radical, piecewise, paramLin/Quad, discontinuity_cond) | Liên tục trên toàn khoảng với tham số |
| 21 | Tự luận: Chứng minh song song (1đ) | `Fully parameterized` | essay_geom (10 mẫu 3D có kiểm chứng tọa độ: HBH, HCN, hình thang, tứ diện trung điểm/Thales, trọng tâm, 2 HBH, tâm đáy, lăng trụ tam giác, hình hộp) | Các tỉ số lệch tổng quát có dựng điểm phụ |

## Ghi chú riêng về nguồn đã kiểm chứng

- Các câu `invalid`/`ambiguous` (`word-g03-q03/q07/q08/q10`, `word-g04-q10`, `word-g06-q01`, `word-g14-q05/pdf-q135`, `word-g14-q10/pdf-q140`, `word-g16-q08`, `word-g21-q08/pdf-q208`, `exam101-q21`) **không** được dùng để chấm điểm gốc; bộ sinh biến thể luôn tạo câu hợp lệ tương đương.
- Trọng tâm 3 điểm tự luận (Câu 19, 20, 21a/b) đều đạt mức **Fully parameterized**.
