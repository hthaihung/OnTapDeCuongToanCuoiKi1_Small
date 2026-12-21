# Báo cáo Kiểm chứng Toán học & Hoàn thiện Website Toán 11 HKI

**Ngày thực hiện:** 2026-12-21  
**Repository:** https://github.com/hthaihung/OnTapDeCuongToanCuoiKi1_Small  
**Commit cơ sở đã kiểm toán:** `fd25e63f3642a9a07dce3749290a9cf84cdcc4ab` (`fd25e63`)  
**Trạng thái working tree ban đầu:** Sạch (`## master...origin/master`), không có thay đổi chưa commit. Không push/merge/deploy trong lượt này.

---

## 1. Tóm tắt kết quả các lỗi BUG-01 → BUG-16

| Mã lỗi | Mô tả ngắn | Trạng thái | Cách khắc phục & vị trí |
|---|---|---|---|
| **BUG-01** | `paramQuad` tính sai `cCoef = r1*r2 - limVal` làm nghiệm trung gian sai | **Đã sửa & kiểm chứng** | Đổi sang `cCoef = r1*r2 + limVal` với `r1 !== r2` trong `src/math/generators.ts`, tự kiểm tra phương trình gốc & biệt thức Δ > 0 trên **10.000 đề biến thể** |
| **BUG-02** | `thales` sinh tam giác suy biến/không tồn tại (`12,20,8` và `12,6,4`) | **Đã sửa & kiểm chứng** | Thêm `isValidTriangle(a,b,c)` (bất đẳng thức tam giác chặt) trong `src/math/geometry3d.ts` và bounded rejection sampling (tối đa 40 lần + fallback hợp lệ `18,15,12`) |
| **BUG-03** | Chấm số dùng tolerance toàn cục `0.01` chấp nhận `6.009`, `3.009`, `256.009`, `30.009` | **Đã sửa & kiểm chứng** | Thêm hệ thống `AnswerSpec` 12 kiểu chặt chẽ trong `src/math/grading.ts`, dùng chung cho luyện tập, bài tập cố định và thi thử (`src/math/examGrading.ts`) |
| **BUG-04** | Parser sai thứ tự ưu tiên `-2^2 = 4` | **Đã sửa & kiểm chứng** | Viết lại precedence trong `src/math/parser.ts` (lũy thừa kết hợp phải và chặt hơn dấu âm đơn ngôi): `-2^2 = -4`, `(-2)^2 = 4`, `2^-2 = 0.25`, `2^3^2 = 512`, `-(2+3)^2 = -25`, không dùng `eval` |
| **BUG-05** | MCQ bị thiếu phương án (chỉ còn 3 lựa chọn) ở câu 4, câu 7 | **Đã sửa & kiểm chứng** | Nâng cấp `makeUniqueMcq` loại trùng **theo giá trị toán học tương đương** (`mathEquivKey`: `1/2 = 2/4 = 0.5 = 0,5`) và tự bổ sung distractor số hợp lệ, đảm bảo đúng 4 lựa chọn khác nhau + 1 đáp án đúng, xáo trộn Fisher-Yates |
| **BUG-06** | Gợi ý dấu của CSN sai khi `q > 0` với số mũ lẻ | **Đã sửa & kiểm chứng** | Thêm `geometricPowerSignHint(u1, q, exp)` trong `src/math/generators.ts` xét đủ `q > 0`, `q < 0` (chẵn/lẻ), `q = 0` và dấu của `u1` |
| **BUG-07** | Giải thích quan hệ hai đường cùng song song mặt phẳng chưa nêu đủ trường hợp chéo nhau | **Đã sửa & kiểm chứng** | Cập nhật câu chữ chuẩn xác trong `src/math/generators.ts` và `src/data/lessons.ts`, phân biệt rõ cắt nhau (đồng phẳng trong mặt song song) và chéo nhau (không đồng phẳng) |
| **BUG-08** | Lời giải tự luận GTLN/GTNN (câu 19) thiếu TXĐ, biến đổi đổi chiều, họ nghiệm `x` và `k ∈ Z` | **Đã sửa & kiểm chứng** | Hoàn thiện lời giải đầy đủ chuẩn thi cho `linear`, `sq`, `mix`, `narrow` với công thức họ nghiệm chính xác bằng `Rational` và rubric khớp từng bước |
| **BUG-09** | Ghép hai ô input cặp số bằng dấu phẩy làm hỏng số thập phân Việt Nam (`3,0`, `2,0`) | **Đã sửa & kiểm chứng** | Tách `parseIndependentPair(rawA, rawB)` và truyền mảng `[pairA, pairB]` độc lập trong `PracticeCard.tsx` và `TopicsView.tsx` |
| **BUG-10** | Thiếu dấu `$` đóng trong chế độ `mix` của GTLN/GTNN | **Đã sửa & kiểm chứng** | Sửa cân bằng `$` và kiểm tra tự động bằng `validateLatexText` (KaTeX `throwOnError: true`) |
| **BUG-11** | Đồ thị GTLN/GTNN tìm cực trị bằng quét mẫu tolerance `0.04` | **Đã sửa & kiểm chứng** | Thêm bộ giải giải tích `src/math/trigExtrema.ts` tính chính xác các điểm biên & điểm tới hạn, kiểm tra sai số `|f(x) - y| < 1e-10` |
| **BUG-12** | Thiếu điều kiện toán học trên một số thẻ nhớ công thức | **Đã sửa & kiểm chứng** | Bổ sung `n ≠ m` (`fc-csc-2`), `t =` (`fc-gtln-4`), phân biệt điểm trong vs đầu mút (`fc-lim-4`), tam giác không suy biến & cùng đỉnh (`fc-geom-3`), `a ≠ 0` (`fc-trig-4`) |
| **BUG-13** | Câu Đúng/Sai mới làm 1–3 ý vẫn bị đếm là hoàn tất | **Đã sửa & kiểm chứng** | Thêm `getQuestionCompletion` trả 3 trạng thái `unanswered` / `partial` / `completed`, hiển thị badge **"Đang làm dở"**, chip `.partial` trên bản đồ câu hỏi và cảnh báo chi tiết khi xác nhận nộp bài |
| **BUG-14** | Tracking thành thạo chưa reset khi xem lời giải / không chặn nộp lặp / thiếu cửa sổ trượt | **Đã sửa & kiểm chứng** | Nâng cấp `TopicStat` (migration an toàn v1→v2) với `rollingQualifyingHashes`, `needsReview`, `subTypeStats`; chặn nộp lặp trên `PracticeCard.tsx`; xem gợi ý hoặc lời giải đều phá chuỗi thành thạo |
| **BUG-15** | Lịch sử thi chưa đồng bộ khi đổi quy tắc tính điểm Đ/S hoặc tự chấm sau khi nộp | **Đã sửa & kiểm chứng** | Thêm `syncHistoryWithSession` + `clampSelfScore` (Q19/Q20: `0–1`, Q21a/21b: `0–0,5`, tổng: `0–10`); không coi tự luận chưa chấm là `0`; ghi rõ đây là giả định luyện tập, không phải quy định chính thức |
| **BUG-16** | Gợi ý đáp án bị lộ ngay trong đề bài (`(Dùng pi/2)`, `(Dùng pi/8)`) và placeholder | **Đã sửa & kiểm chứng** | Thay bằng hướng dẫn trung lập `"Có thể nhập π hoặc pi."`, xóa gợi ý đáp án trong đề bài và placeholder |

---

## 2. Mở rộng bao phủ đề thi & chất lượng sư phạm

- **Xáo trộn chuẩn xác:** Thay toàn bộ `.sort(() => rng() - 0.5)` bằng Fisher-Yates thuần túy (`src/math/rng.ts`, Mulberry32 PRNG).
- **Câu 13 (Đúng/Sai CSC):** Cả 4 ý `a, b, c, d` đều được ngẫu nhiên hóa độc lập (tỷ lệ đúng/sai quanh ~50%) và suy giá trị chân lý trực tiếp từ `(u1, d)`, bao gồm cả biến thể tính tổng các số hạng dương khi dãy giảm.
- **Câu 14 (Đúng/Sai Hình học):** Bổ sung câu hỏi dựa trên **cấu hình hình học cụ thể** (tứ diện ba trung điểm, hình chóp đáy hình chữ nhật tâm O) bên cạnh lý thuyết song song.
- **Bộ giải lượng giác (`src/math/trigRoots.ts`):** Hỗ trợ đầy đủ `sin`, `cos`, `tan`, `cot` với các giá trị đặc biệt, **không bao giờ fallback âm thầm**, thêm `sumRootsPi`, `smallestPositivePi`, `largestRootPi` và `solveTrigRootUnion`.
- **Câu 21 (8 mẫu hình học không gian đã kiểm chứng 3D):** Thay thế mẫu lặp hình chữ nhật bằng 8 mẫu riêng biệt trong `src/math/geometryTemplates.ts`:
  1. `pyramid_parallelogram` (Bài 1.21)
  2. `pyramid_rectangle` (Đề A Câu 21)
  3. `pyramid_trapezoid` (Đáy hình thang `AB = 2CD`)
  4. `tetra_midpoints` (Tứ diện 3 trung điểm)
  5. `tetra_thales` (Tứ diện tỉ lệ Thales `2/3`)
  6. `pyramid_centroids` (Tứ diện trọng tâm mặt bên)
  7. `two_parallelograms` (Hai hình bình hành không đồng phẳng)
  8. `pyramid_base_center` (Hình chóp tâm đáy O & trung điểm `SB, SC`)
  Tất cả 8 mẫu đều qua hàm `verifyTemplateGeometry` kiểm tra song song 3D (tích có hướng) và khoảng cách phân biệt hai mặt phẳng, kèm lời giải tổng hợp lớp 11 (không dùng vectơ).
- **Định dạng LaTeX sạch (`src/math/latexFormat.ts`):** Loại bỏ `+ -`, `- -`, `+ 0`, `1x`, `-1x` thông qua `fmtLinear`, `fmtQuadratic`, `fmtFactor`, `fmtTrigArg`.

---

## 3. Các tệp chính đã thêm / sửa

**Thêm mới:**
- `src/math/rng.ts`
- `src/math/latexFormat.ts`
- `src/math/grading.ts`
- `src/math/trigExtrema.ts`
- `src/math/geometryTemplates.ts`
- `src/math/examGrading.ts`
- `src/math/__tests__/independentVerify.test.ts`
- `MATH_VERIFICATION_REPORT.md`

**Cập nhật:**
- `src/math/parser.ts`, `src/math/trigRoots.ts`, `src/math/geometry3d.ts`, `src/math/generators.ts`
- `src/types/index.ts`
- `src/data/examA.ts`, `src/data/lessons.ts`, `src/data/flashcards.ts`
- `src/store/useAppStore.ts`
- `src/components/PracticeCard.tsx`, `src/components/visuals/TrigMinMaxVisualizer.tsx`, `src/components/visuals/Geometry3DVisualizer.tsx`
- `src/views/TopicsView.tsx`, `src/views/ExamView.tsx`, `src/views/ErrorBookView.tsx`
- `src/styles/app.css`
- `src/math/__tests__/mathEngine.test.ts`
- `package.json` (thêm script `"verify:math"`)

---

## 4. Kết quả kiểm chứng tự động

- **`npm.cmd run test`** (gồm cả regression suite & independent high-volume suite):
  - **2 file test, 23/23 tests PASS** (12,93 giây).
  - **10.000 đề biến thể (`seed 1..10000`)** đã kiểm chứng độc lập:
    - 100% có đủ 21 câu lớn, tổng điểm 10,0.
    - 100% MCQ có đúng 4 lựa chọn khác nhau về mặt toán học và đúng 1 đáp án đúng (đã kiểm cả seed hồi quy `1, 2, 3, 13, 257`).
    - 100% câu 13 đúng/sai khớp trực tiếp với `(u1, d)` gốc và cả 4 ý đều có tỷ lệ đúng/sai cân bằng.
    - 100% câu 15 khớp bộ giải nghiệm lượng giác hữu tỉ chính xác.
    - 100% câu 16 (`paramQuad`) nghiệm trung gian `r1, r2` thay vào đúng phương trình gốc, `r1 !== r2`, tổng đúng `r1 + r2`.
    - 100% câu 18 (`thales`) thỏa mãn bất đẳng thức tam giác chặt trên cả tam giác ngoài và trong.
    - Cả **8/8 mẫu hình học Q21** đều được sử dụng và vượt kiểm tra 3D vector.
  - **18.000 câu hỏi ngẫu nhiên (3.000 mẫu × 6 chế độ generator):** kiểm tra cân bằng dấu `$` / `$$`, không dấu kép `+ -` / `- -`, MCQ 4 lựa chọn phân biệt.
  - **Audit KaTeX `throwOnError: true`:** Toàn bộ **Đề thử A**, **30 flashcard**, **mục tiêu bài học & tất cả bài đổi số cố định**, và **8 mẫu hình học Q21** không có lỗi cú pháp LaTeX.
- **`npm.cmd run build`**: `tsc -b && vite build` thành công (**0 lỗi TypeScript**).

*Lưu ý phương pháp:* Kiểm chứng mẫu hữu hạn (10.000 đề, 18.000 câu) chứng minh độ tin cậy thực nghiệm rất cao trên không gian tham số hiện tại, nhưng không phải chứng minh hình thức cho mọi đầu vào ngoài miền đã thiết kế.

---

## 5. Tình trạng ngân hàng gốc 210 câu

Trong workspace hiện **không có** hai tệp gốc:
- `ĐỀ-CƯƠNG-ÔN-TẬP-CUỐI-HỌC-KỲ-I-MÔN-TOÁN-LỚP-11-NĂM-HỌC-1.docx`
- `ĐÁN-ÁN-THAM-KHẢO-TÓM-TẮT.pdf`

Vì vậy ứng dụng **không** tự bịa hoặc tuyên bố đã nhập 210 câu gốc; chỉ sử dụng nội dung chính xác từ `Toan-11-HKI-Hoc-va-Luyen-De.md`, **Đề thử A** đã đối chiếu đáp án (Phần 10) và bộ sinh biến thể đã kiểm chứng độc lập. Các ghi chú sai khác của tài liệu gốc (`9.15`, `10.15`, `1.17`, `7.18`, `3.13c`, `8.21`) vẫn được hiển thị rõ cho học sinh.

---

## 6. Kết quả Browser Smoke Test

Đã chạy smoke test tại `http://localhost:5173` (desktop `1440×900` và mobile `360×800`):
- **Tải trang & Console:** HTTP 200, **0 console errors**, **0 Vite error overlay**.
- **Chuyên đề · Cấp số cộng (`PracticeCard`):** Gửi đáp án sai → hiện phản hồi + nhãn lỗi `"nhầm dấu"` & ghi vào Sổ lỗi; mở gợi ý 1/3; bấm **"Đổi số"** sinh biến thể mới. **PASS**
- **Chuyên đề · GTLN & GTNN (`TrigMinMaxVisualizer`):** Hiển thị đúng `min y = 2`, `max y = 8` với 3 điểm cực trị giải tích trên đồ thị. **PASS**
- **Chuyên đề · Hình học không gian (`Geometry3DVisualizer`):** Xoay và chuyển trạng thái `"Giả thiết"` / `"Ý a"` / `"Ý b"` hoạt động sạch, không bị cắt nhãn. **PASS**
- **Thi thử · Đề thử A:**
  - Câu 1 = B (`Đúng · 0,25đ`).
  - Câu 13 chỉ làm ý `a` → hiện badge `"Đang làm dở"`, chip `.partial`, bản đồ câu hỏi không đếm là hoàn tất (`2/21 hoàn tất`), hộp thoại xác nhận nộp liệt kê `"Câu 13 (đang làm dở)"`.
  - Câu 15 nhập **`6.009`** → bị chấm **`Chưa đúng · 0đ`** (`"Đáp án phải là số nguyên chính xác (6)."`).
  - Tự luận Phần IV chưa chấm hiện `"— / 3 · Chưa chấm xong"` và tổng `"—"`.
  - Tự chấm Câu 19 = `1`, tải lại trang → khôi phục đúng `Phần I–III: 0,5 / 7`, `Phần IV: 1 / 3 · Chưa chấm xong`, `Tổng tạm tính: 1,5 / 10` và đồng bộ lịch sử thi thử (`1 (tạm)`, `1,5*`). **PASS**
- **Mobile `360×800`:** `"Chuyên đề"` PASS (0px overflow). `"Hôm nay"` ban đầu có overflow ~19px do `.btn-lg` (`white-space: nowrap`) và thiếu `min-width: 0` trên `.panel`/`.panel-muted`; sau khi sửa `src/styles/app.css` và kiểm tra lại: **PASS (0px horizontal page overflow, 0 console errors)**.

---

## 7. Hướng dẫn chạy cục bộ

Trên Windows PowerShell (dùng `npm.cmd`):

```powershell
npm.cmd install
npm.cmd run test          # Chạy toàn bộ test hồi quy + 10.000 đề
npm.cmd run verify:math   # Chạy riêng kiểm chứng độc lập 10.000 đề
npm.cmd run build         # Kiểm tra TypeScript và đóng gói production (dist/)
npm.cmd run dev           # Chạy server phát triển tại http://localhost:5173
```

---

## 8. Đợt hoàn thiện cuối (sau commit `45865b5`)

- **Parser whitespace (`src/math/parser.ts`):** Từ chối số tách rời mơ hồ (`"2 56"`, `"2 1/3"`, `"3 .5"`, `"3. 5"`) trước khi bỏ khoảng trắng, vẫn giữ khoảng trắng hợp lệ quanh toán tử/ký hiệu (`"2 + 3"`, `"1 / 3"`, `"2 pi"`, `"( 1 + 2 ) / 3"`, `"- 2 ^ 2"`, `"sqrt( 16 )"`).
- **Chuẩn hóa `variantHash` (`src/math/generators.ts`):**
  - Câu `thales` chỉ hỏi `MN` dùng `geom-thales:mn:${p}/${q}:${AB}` (bỏ qua `SA, SB` ẩn không liên quan); câu chu vi dùng `geom-thales:perim:${p}/${q}:${AB}:${min(SA,SB)}:${max(SA,SB)}`.
  - `cont-quad` sắp thứ tự `min(r1,r2):max(r1,r2)`; `geom-tf:theory` sắp theo key mệnh đề chuẩn hóa.
- **Ngẫu nhiên hóa Đúng/Sai hình học (`src/math/examExpansion.ts`):** Mở rộng 3 cấu hình cụ thể (`tetra`, `pyramid_rect`, `prism`), mỗi ý chọn độc lập mệnh đề Đúng/Sai và xáo trộn Fisher-Yates (không còn cố định `T, F, T, T`).
- **Mở rộng bao phủ đề thi (`src/math/examExpansion.ts`):**
  - **Câu 20 (10 chế độ tự luận):** `direct`, `removable_cont`, `removable_wrong_val`, `radical_cont`, `radical_discont`, `piecewise_equal`, `piecewise_unequal`, `param_lin`, `param_quad`, `discontinuity_cond` — đủ lời giải chuẩn thi và rubric.
  - **Câu 15:** `count_basic`, `count_neg`, `count_shifted`, `smallest_pos`, `largest_root`, `sum_roots`, `quadratic_sin_cos`.
  - **Câu 16:** `paramQuad_sum`, `paramQuad_intCount`, `interval_cont`, `radical_param`.
  - **Câu 17:** Ngẫu nhiên đủ 7 chế độ (`depreciation`, `double`, `floors`, `bounce`, `growth`, `affine`, `grouped_sum`).
  - **Câu 18:** `thales`, `centroid`, `cross_section`.
  - **Câu 1–3, 6–7:** Bổ sung tìm công thức sai, $\tan 2x$, tập xác định/chẵn lẻ/tập giá trị, góc biến đổi, giới hạn bậc tử < mẫu, mũ $q^n$, nhân liên hợp.
- **Kiểm chứng thực sự độc lập (`src/math/__tests__/independentVerify.test.ts`):**
  - **24/24 tests PASS** trên `10.000` đề biến thể:
    - Q13d: cộng vòng lặp trực tiếp (không dùng công thức).
    - Q15: quét lưới hữu tỉ trực tiếp bằng `Math.sin`/`Math.cos` (không gọi `solveTrigRoots`).
    - Q16 & Q20: thử nghiệm giới hạn số tại `a ± 1e-6`/`1e-7` và thế trực tiếp nghiệm vào phương trình gốc.
    - Q17: mô phỏng tuần tự từng bước thời gian cho cả 7 chế độ.
    - Q18: kiểm tra bất đẳng thức tam giác chặt, tỉ số trọng tâm `1/3`, chu vi thiết diện.
    - Q19: kiểm tra cận `d ± |a|` và điều kiện `min <= max`.
    - Q21: tự tính vector chỉ phương và vector pháp tuyến tích có hướng trực tiếp từ tọa độ điểm (không gọi `verifyTemplateGeometry`).
    - Đạt đủ số chế độ: Q15 ≥ 6 modes, Q16 = 4, Q17 = 7, Q18 = 3, Q20 = 10, Q21 = 8 templates, Q14 ≥ 10 truth patterns.
  - **Build:** `npm.cmd run build` thành công (**0 lỗi TypeScript**).
- **Giới hạn còn lại:** Chưa có 2 tệp gốc 210 câu (`.docx`/`.pdf`) nên không tự tạo đề gốc; kiểm chứng 10.000 đề là bằng chứng thực nghiệm độ tin cậy cao trong miền tham số đã thiết kế.

---

## 9. Bản vá tối thiểu cuối (BUG-17, BUG-18, BUG-19 — sau commit `80193d1`)

- **BUG-17 (`src/math/examExpansion.ts`, Câu 1):** Đổi câu hỏi sai lượng từ `"Công thức nào sau đây **SAI** với mọi góc xác định?"` thành `"Đẳng thức nào sau đây không phải là một hằng đẳng thức lượng giác?"` (vì $\cos 2x = 1 - 2\cos^2 x$ vẫn đúng tại $x = \pi/4$). Đã rà toàn bộ `src/math/*.ts` và `src/data/*.ts`: không còn câu hỏi dạng `"sai với mọi"`.
- **BUG-18 (`src/math/examExpansion.ts`, Câu 20 `radical_cont` / `radical_discont`):** Sửa `fValDen: denL` (`= 2*r`) để giá trị nội bộ `fValNum / fValDen = 2 / (2r) = 1/r` khớp tuyệt đối với biểu thức hiển thị `fValTex`. Hồi quy seed 15 xác nhận `f(4) = 1/4`, `lim = 1/8`, `continuous = false`, kết luận `"gián đoạn"`.
- **BUG-19 (`src/math/__tests__/independentVerify.test.ts`):** Mở rộng kiểm chứng độc lập cho **đủ cả 10/10 chế độ Câu 20** (tự ném lỗi nếu có chế độ chưa kiểm tra), đối chiếu miền xác định, `f(a)`, giới hạn trái/phải bằng sai phân số (`a ± 1e-6`/`1e-7`), kết luận liên tục/gián đoạn, nghiệm tham số và sự khớp nhau giữa đề bài hiển thị, metadata và lời giải. Không gọi lại hàm giải production.
- **Kết quả kiểm tra:**
  - `npm.cmd run test`: **26/26 tests PASS** (gồm regression BUG-17, BUG-18 seed 15, và kiểm chứng 10.000 đề biến thể).
  - `npm.cmd run build`: `tsc -b && vite build` thành công (**0 lỗi TypeScript**).
- **Phạm vi kiểm chứng thực tế:** Kiểm chứng độc lập bao phủ Q13d, Q15 (lưới hữu tỉ), Q16, Q17 (mô phỏng bước), Q18 (bất đẳng thức tam giác & tỉ số), Q19 (cận `linear`), Q20 (đủ 10 chế độ), Q21 (vectơ chỉ phương & pháp tuyến 3D) trên mẫu 10.000 đề sinh với seed `1..10000`; các câu lý thuyết MCQ cố định được kiểm tra cấu trúc 4 lựa chọn khác nhau + 1 đáp án đúng và đối chiếu thủ công. Không coi kiểm chứng mẫu hữu hạn là chứng minh hình thức cho mọi trường hợp ngoài miền tham số.
