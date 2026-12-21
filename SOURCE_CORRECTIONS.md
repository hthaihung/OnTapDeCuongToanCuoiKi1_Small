# SOURCE_CORRECTIONS — Nhật ký hiệu chỉnh & phân loại lỗi nguồn (v2)

Tổng số bản ghi khác `verified`: **33** (`corrected`: 19, `ambiguous`: 8, `invalid`: 6). Mọi đề gốc và đáp án tham khảo gốc đều được giữ nguyên tách biệt.

| ID | Trạng thái | Đáp án kiểm chứng | Đủ ĐK thi | Tóm tắt nguyên nhân / hiệu chỉnh |
| --- | --- | --- | :---: | --- |
| `word-g03-q03` | `invalid` | x = π/6 + k2π hoặc x = 5π/6 + k2π (k ∈ ℤ) | Không | Đề gốc bị lỗi: không có phương án nào biểu diễn đủ tập nghiệm (D thiếu họ 5π/6 + k2π). |
| `word-g03-q07` | `invalid` | x = ±2π/3 + 2kπ (k ∈ ℤ) | Không | Bảng gốc ghi D nhưng không phương án nào đúng: nghiệm đúng là x = ±2π/3 + 2kπ (k ∈ ℤ). |
| `word-g03-q08` | `invalid` | x = π/6 + kπ (k ∈ ℤ) | Không | Bảng gốc ghi C nhưng ảnh công thức C ghi x = −π/6 + kπ (sai dấu); không có phương án nào đúng. |
| `word-g03-q10` | `ambiguous` | D | Không | D đúng và chuẩn quy cách (thống nhất đơn vị độ). Tuy nhiên A viết trộn độ và radian (30° + k2π), trong quy ước nghiêm ngặt nếu quy đổi 2π rad = 360° sẽ tương đương D. |
| `word-g04-q10` | `ambiguous` | A và B đều đúng (không chấm một đáp án) | Không | Xác nhận ảnh PNG (d = −3, u₁ = −2, u₁₀ = −31, S₅ = −35): với uₙ = −3n + 1 thì cả A và B đều đúng (u₁₀ = −29, S₅ = −40). Bổ sung tường minh examEligible: false và gợi ý bản sửa. |
| `word-g05-q09` | `corrected` | D | Có | Override verified → corrected: bảng đáp án nguồn ghi sai A (2). Thực tế q = u₃/u₂ = 6/(−3) = −2 (D). Ngân hàng JSON đã lưu D nhưng phải gắn status=corrected để giữ dấu vết hiệu đính. |
| `word-g06-q01` | `ambiguous` | D (chỉ khi không giả thiết sẵn b ≠ 0) | Không | Override verified → ambiguous per canonical policy. Ảnh PNG (lim u_n=a, lim v_n=b) không nêu giả thiết giới hạn hữu hạn a, b ∈ ℝ và phương án D (lim u_n/v_n = a/b) chỉ sai do thiếu điều kiện b ≠ 0 (và v_n ≠ 0); nếu ngầm hiểu b ≠ 0 theo ký hiệu phân thức thì cả bốn phương án đều đúng. |
| `word-g08-q10` | `corrected` | A | Có | Override verified → corrected: bảng đáp án nguồn ghi sai B ("Chỉ trên (0;+∞)"). Đa thức f(x)=x³−2x+4 liên tục trên ℝ (A). Ngân hàng JSON đã lưu A. |
| `word-g09-q09` | `corrected` | A | Có | Override verified → corrected: bảng đáp án nguồn ghi sai B (AC). Giao tuyến của (ABC) và (ABD) trong tứ diện ABCD là AB (A). Ngân hàng JSON đã lưu A. |
| `word-g09-q10` | `corrected` | D | Có | Override verified → corrected: bảng đáp án nguồn ghi sai B (một mặt phẳng). Qua ba điểm thẳng hàng có vô số mặt phẳng (D). Ngân hàng JSON đã lưu D. |
| `word-g10-q10` | `corrected` | A | Có | Override verified → corrected: bảng đáp án nguồn ghi sai D (chéo nhau). Hai đường thẳng có duy nhất 1 điểm chung là cắt nhau (A). Ngân hàng JSON đã lưu A. |
| `word-g12-q10` | `corrected` | C | Có | Override verified → corrected: bảng đáp án nguồn ghi sai B (đúng hai mặt phẳng). Qua điểm M ∉ (P) có duy nhất một mặt phẳng song song với (P) (C). Ngân hàng JSON đã lưu C. |
| `word-g13-q08` | `corrected` | ĐĐSĐ | Có | Override verified → corrected (shared WebP ref-148 với pdf-q148): bảng đáp án nguồn ghi sai ý c đúng (ĐĐĐĐ). Thực tế d=6, x=4, u₁..u₅ = [4,10,16,22,28], u₅=28≠38, S₅=80 ⇒ ĐĐSĐ. |
| `word-g14-q05` | `ambiguous` | Đ??Đ (thiếu giả thiết đáy ABCD) | Không | Xác nhận ảnh WebP a8939be60505.webp ghi thiếu mô tả đáy sau dấu phẩy ("Cho hình chóp S.ABCD, ABCD."). Đã kiểm tra Python: ý b và c phụ thuộc loại tứ giác đáy. Chuẩn hóa examEligible: false. |
| `word-g14-q08` | `corrected` | ĐĐSS | Có | Override verified → corrected (shared WebP ref-138 với pdf-q138): bảng đáp án nguồn ghi sai ý c đúng. Kiểm tra affine 3D: (ACD′) là x−y+z=0; tại M là 1/2, tại I là 1 nên MI cắt (ACD′) ⇒ ĐĐSS. |
| `word-g14-q10` | `ambiguous` | Đ?SS (lỗi diễn đạt ở ý b và ý d) | Không | Xác nhận ảnh WebP 95efe570d1fa.webp: ý b gọi A′M′ là "mặt phẳng A′M′"; ý d ghi "hai giao tuyến". Chuẩn hóa examEligible: false. |
| `word-g15-q09` | `corrected` | 4 | Có | Override verified → corrected: bảng nhanh nguồn ghi sai 3. Nghiệm x = −π/6 + kπ trên (−π, 3π) ứng với k ∈ {0,1,2,3} ⇒ 4 nghiệm. |
| `word-g15-q10` | `corrected` | 6 | Có | Override verified → corrected: bảng nhanh nguồn ghi sai 5 (bỏ sót một đầu mút). Nghiệm x = kπ (cos x = ±1 ≠ 0) trên đoạn đóng [0, 5π] ứng với k ∈ {0,1,2,3,4,5} ⇒ 6 nghiệm. |
| `word-g16-q08` | `ambiguous` | Không duy nhất (T = 7 chỉ khi lấy đoạn lớn nhất [−3;4]) | Không | Thiếu cụm "đoạn lớn nhất" (mọi đoạn con [a;b] ⊆ [−3;4] đều hợp lệ nên T = b−a ∈ (0;7]) và lệch ngoặc "đoạn (a;b)". Chuẩn hóa examEligible: false. |
| `word-g17-q01` | `corrected` | 285 | Có | Override verified → corrected: bảng đáp án nguồn ghi sai 19696 (trái với khấu hao). Thực tế 1200·0,75⁵ = 284,765625 ≈ 285 triệu đồng. |
| `word-g17-q04` | `corrected` | 99,90234375 | Có | Override verified → corrected: bảng đáp án nguồn tự làm tròn 100 mg dù đề không yêu cầu làm tròn. Giá trị chính xác: 50·(1−0,5¹⁰)/0,5 = 25575/256 = 99,90234375 mg. |
| `word-g18-q07` | `corrected` | 0,6 | Có | Override verified → corrected: bảng nhanh nguồn ghi sai 0,4 (là NC/SC) và bài in nhầm số 7 giữa nhóm 18. Menelaus trong ΔSDC cho SN/SC = 3/5 = 0,6. |
| `word-g20-q10` | `corrected` | m ≠ (−15 ± √237)/6 | Có | Override verified → corrected (shared WebP ref-200 với pdf-q200): lời giải tham khảo thay sai nhánh trái m²+5m thành 2m+3 (cho m ≠ −4/3). Đề ảnh gốc ghi m²+5m, lim_{x→1⁺}=1/3 ⇒ gián đoạn ⇔ 3m²+15m−1 ≠ 0 ⇔ m ≠ (−15 ± √237)/6. |
| `word-g21-q08` | `invalid` | a, b đều sai (theo đề gốc SM = 1/3 SA) | Không | Xác nhận ảnh WebP be5a6c3ff818.webp ghi SM=1/3 SA, BN=1/3 BC, AP=1/3 AD. Kiểm chứng Python 3D: MN·n_(SCD) = −1/3 ≠ 0, MP·n_(SCD) = −1/3 ≠ 0 ⇒ cả hai kết luận cần chứng minh đều sai. Chuẩn hóa examEligible: false. |
| `pdf-q135` | `ambiguous` | Đ??Đ (thiếu giả thiết đáy ABCD) | Không | Đồng bộ shared WebP ref-135 với word-g14-q05. Ảnh gốc thiếu mô tả đáy ABCD. Chuẩn hóa examEligible: false. |
| `pdf-q138` | `corrected` | ĐĐSS | Có | Override verified → corrected (đồng bộ cặp shared WebP ref-138 với word-g14-q08): bảng đáp án nguồn ghi sai ý c đúng. Thực tế MI cắt (ACD′) ⇒ ĐĐSS. |
| `pdf-q140` | `ambiguous` | Đ?SS (lỗi diễn đạt ở ý b và ý d) | Không | Đồng bộ shared WebP ref-140 với word-g14-q10. Chuẩn hóa examEligible: false. |
| `pdf-q148` | `corrected` | ĐĐSĐ | Có | Override verified → corrected (đồng bộ cặp shared WebP ref-148 với word-g13-q08): bảng đáp án nguồn ghi sai ý c đúng. Thực tế u₅=28≠38, S₅=80 ⇒ ĐĐSĐ. |
| `pdf-q200` | `corrected` | m ≠ (−15 ± √237)/6 | Có | Override verified → corrected (đồng bộ cặp shared WebP ref-200 với word-g20-q10): lời giải tham khảo thay sai nhánh trái m²+5m thành 2m+3. Ảnh gốc xác nhận m²+5m ⇒ m ≠ (−15 ± √237)/6. |
| `pdf-q208` | `invalid` | a, b đều sai (theo đề gốc SM = 1/3 SA) | Không | Đồng bộ shared WebP ref-208 với word-g21-q08. Chuẩn hóa examEligible: false. |
| `exam101-q19` | `corrected` | TXĐ: D = ℝ; Max 5, min −1 | Có | Đề yêu cầu tìm cả TXĐ lẫn GTLN/GTNN; originalAnswer chỉ ghi "Max 5, min −1", bổ sung "TXĐ: D = ℝ". |
| `exam101-q21` | `invalid` | a đúng, b sai (không thể chứng minh (MGI) ∥ (SCD)) | Không | Kiểm chứng độc lập Python 3D (b ∈ {0, 1/3, 2/5, 7/3}): S, G, M thẳng hàng nên S ∈ (MGI) ∩ (SCD) trong khi M ∉ (SCD) ⇒ hai mặt phẳng cắt nhau. Đã kiểm chứng độc lập bản thay thế exam101-q21b v2 (N = mid(SA), chứng minh (BMN) ∥ (SCD)): hoàn toàn đúng với mọi b. |
| `exam102-q19` | `corrected` | TXĐ: D = ℝ; Max 3, min −5 | Có | Đề yêu cầu tìm cả TXĐ lẫn GTLN/GTNN; originalAnswer chỉ ghi "Max 3, min −5", bổ sung "TXĐ: D = ℝ". |
