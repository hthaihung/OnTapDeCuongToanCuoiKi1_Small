# SOURCE_IMPORT_REPORT — Nhập dữ liệu ngân hàng đề gốc (v2)

- Thời gian tạo: 2026-12-21T15:32:06.811Z
- Pipeline: `scripts/ingest-sources.mjs` (bộ tách JSON tĩnh an toàn, không dùng `eval` hay `new Function`)
- Tệp nguồn HTML: `Toan11-OnThi-v2.html` (SHA-256: `337656c8f0fe743f44cbd6de9cfb634333ae32a41f2f62fcd4f796218830ab15`)
- Tệp nguồn MD: `Toan11-DoiChieu-v2.md` (SHA-256: `0d3a90659d522e53cb506dce966bd28c39f37a5723c81b4051fcabf32b188389`)
- Thư mục lưu cục bộ riêng tư: `.local-bank/` (KHÔNG nằm trong `public/`, KHÔNG được sao chép vào `dist/` khi `vite build`)

## 1. Thống kê số lượng nguồn

| Hạng mục | Số lượng |
| --- | ---: |
| Tổng bản ghi nguồn | **422** |
| Đề cương Word | 210 |
| Đề cương PDF (nhảy số 121–130, 151–180) | 170 |
| Đề 101 | 21 |
| Đề 102 | 21 |
| Cặp trùng `ref` (Word ↔ PDF) | 50 |
| **Bài toán duy nhất (unique)** | **372** |
| Câu có cờ cảnh báo (`flag`) | 34 |
| Câu `auto: true` trong nguồn v2 | 256 |
| Câu thuần văn bản | 154 |
| Câu có ảnh PNG công thức nội tuyến | 48 |
| Câu tham chiếu ảnh WebP (`M`) | 220 |

## 2. Khác biệt tự động phát hiện v1 → v2

- Tổng bản ghi: 422 → 422
- Câu `auto: true`: **257 → 256**
- Câu có cờ `flag`: 34 → 34
- Các ID thay đổi: `word-g04-q10` (a, flag, auto), `exam101-q21` (flag)

## 3. Khử trùng lặp media & toàn vẹn tham chiếu

| Hạng mục | Số lượng |
| --- | ---: |
| Khóa ảnh `M` | 170 |
| Tổng khung hình WebP | 173 |
| File WebP duy nhất (SHA-256) | 173 |
| Tổng ảnh công thức PNG nội tuyến | 245 |
| File PNG duy nhất (SHA-256) | 151 |
| Tham chiếu thiếu (`missingRefs`) | **0** |
| Khóa `M` mồ côi (`orphanMKeys`) | **0** |

## 4. An toàn dữ liệu công khai (Public GitHub & Build)

- Kho GitHub là **PUBLIC** → `source-materials/`, `.local-bank/`, `public/bank-data/`, `public/bank-media/` đều bị chặn bởi `.gitignore`.
- Vite dev/preview phục vụ `/bank-data/*` và `/bank-media/*` từ `.local-bank/` qua middleware cục bộ trong `vite.config.ts`; thư mục `dist/` sau `vite build` **không chứa** dữ liệu hay ảnh đề thi riêng tư.
