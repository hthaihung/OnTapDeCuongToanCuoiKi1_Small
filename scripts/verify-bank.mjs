import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const LOCAL_BANK = path.join(ROOT, '.local-bank');
const DATA_DIR = path.join(LOCAL_BANK, 'bank-data');
const EVIDENCE_PATH = path.join(LOCAL_BANK, 'verification-evidence.json');
const CORRECTIONS_PATH = path.join(ROOT, 'src', 'data', 'bankCorrections.ts');

async function loadCorrections() {
  const mod = await import(`file://${CORRECTIONS_PATH.replace(/\\/g, '/')}`);
  return mod.BANK_CORRECTIONS;
}

function classifyProblemType(rec) {
  const ans = String(rec.verifiedAnswer ?? '').toLowerCase();
  const prompt = String(rec.rawPromptText ?? '').toLowerCase();
  if (rec.group === 19) {
    if (/(max|min|gtln|gtnn|giá trị lớn nhất|giá trị nhỏ nhất)/.test(ans) || /(giá trị lớn nhất|giá trị nhỏ nhất|gtln|gtnn)/.test(prompt)) {
      return 'trig_extrema';
    }
    if (/^(lẻ|chẵn|không chẵn|hàm chẵn|hàm lẻ)/.test(ans.trim()) || /chẵn lẻ/.test(prompt)) {
      return 'trig_parity';
    }
    if (/^\[/.test(ans.trim()) || /tập giá trị/.test(prompt)) {
      return 'trig_range';
    }
    if (/ℝ|\\setminus|∖/.test(ans) || /tập xác định/.test(prompt)) {
      return 'trig_domain';
    }
    return 'other';
  }
  if (rec.group === 20) return 'continuity_at_point';
  if (rec.group === 21) return 'geom_line_and_plane_parallel';
  return 'other';
}

function normalizeOptionsArray(opts) {
  if (!Array.isArray(opts)) return undefined;
  const labels = ['A', 'B', 'C', 'D'];
  return opts.map((o, idx) =>
    typeof o === 'string'
      ? { label: labels[idx] || String(idx + 1), text: o }
      : { label: o.label || labels[idx], text: String(o.text ?? '') }
  );
}

const GENERATOR_COVERAGE = [
  ['1', 'Công thức lượng giác', 'Fully parameterized', 'trig_identity (cộng, nhân đôi, hằng đẳng thức cơ bản, nhận diện công thức sai)', 'Biến thể tích-thành-tổng nâng cao'],
  ['2', 'Hàm số lượng giác', 'Fully parameterized', 'trig_func (TXĐ, chu kỳ, chẵn/lẻ, tập giá trị, điều kiện mẫu)', 'Hợp căn + phân thức phức tạp'],
  ['3', 'Phương trình lượng giác cơ bản', 'Fully parameterized', 'trig_eq_basic (sin, cos, tan, cot, giá trị đặc biệt, đổi đối số)', 'PT chứa tham số m'],
  ['4', 'Cấp số cộng (CSC)', 'Fully parameterized', 'csc (u_n, công sai d, số hạng ẩn, tổng S_n)', 'Hệ 2 PT bậc 2 về CSC'],
  ['5', 'Cấp số nhân (CSN)', 'Fully parameterized', 'csn (u_n, q âm/dương, số hạng ẩn, S_n hữu hạn)', 'Tích n số hạng đầu'],
  ['6', 'Giới hạn dãy số', 'Fully parameterized', 'lim_seq (phân thức, khác bậc, mũ, căn thức)', 'Dãy truy hồi đặc biệt'],
  ['7', 'Giới hạn hàm số', 'Fully parameterized', 'lim_func (thay trực tiếp, nhân tử, liên hợp, ±∞, một phía)', 'Giới hạn lượng giác mở rộng'],
  ['8', 'Hàm số liên tục cơ bản', 'Fully parameterized', 'cont_basic (định nghĩa, TXĐ, gián đoạn, hàm sơ cấp)', 'Liên tục hàm hợp nâng cao'],
  ['9', 'Đại cương hình không gian', 'Partially parameterized', 'geom_basic (xác định mp, giao tuyến, chéo nhau)', 'Một số câu lý thuyết cố định (Fixed only)'],
  ['10', 'Hai đường thẳng song song / chéo nhau', 'Partially parameterized', 'geom_lines (//, chéo, cắt, trùng)', 'Một số câu nhận định cố định'],
  ['11', 'Đường thẳng song song mặt phẳng', 'Partially parameterized', 'geom_line_plane (điều kiện //, lăng trụ, hình hộp)', 'Giao tuyến theo tính chất // nâng cao'],
  ['12', 'Hai mặt phẳng song song', 'Partially parameterized', 'geom_plane_plane (điều kiện //, lăng trụ, hình hộp)', 'Thiết diện song song phức hợp'],
  ['13', 'Đúng/Sai CSC (4 ý)', 'Fully parameterized', 'tf_csc (độc lập ngẫu nhiên Đ/S từng ý: u1, d, u_k, S_n, số hạng dương)', 'Kết hợp điều kiện tham số'],
  ['14', 'Đúng/Sai Hình học không gian (4 ý)', 'Partially parameterized', 'tf_geom (tứ diện, chóp HCN, lăng trụ; đảo thứ tự & Đ/S độc lập)', 'Hình hộp & 2 HBH cụ thể kiểu đề PDF'],
  ['15', 'Trả lời ngắn: PT lượng giác', 'Fully parameterized', 'short_trig (7 modes: đếm nghiệm, nghiệm dương nhỏ nhất/lớn nhất, tổng nghiệm, bậc 2, khoảng mở/đóng)', 'PT bậc 2 hỗn hợp nâng cao'],
  ['16', 'Trả lời ngắn: Liên tục / tham số', 'Fully parameterized', 'short_cont (4 modes: paramLin, paramQuad, đếm m nguyên, khoảng/căn)', 'Đoạn lớn nhất chứa tham số'],
  ['17', 'Trả lời ngắn: CSN ứng dụng', 'Fully parameterized', 'short_csn (7 modes: khấu hao, tăng trưởng, diện tích, bóng nảy, truy hồi tuyến tính, tổng nhóm)', 'Bài toán lãi kép đổi lãi suất theo kỳ'],
  ['18', 'Trả lời ngắn: Thales / trọng tâm', 'Fully parameterized', 'short_thales (thales, trọng tâm, thiết diện chóp)', 'Bài giao tuyến Menelaus kiểu g18-q07'],
  ['19', 'Tự luận: GTLN / GTNN lượng giác (1đ)', 'Fully parameterized', 'essay_gtln (6 modes: linear, sq, mix, double_angle, quad_sin, narrow)', 'Hàm phân thức lượng giác (ngoài trọng tâm)'],
  ['20', 'Tự luận: Liên tục tại điểm (1đ)', 'Fully parameterized', 'essay_cont (10 modes: direct, removable, factor, radical, piecewise, paramLin/Quad, discontinuity_cond)', 'Liên tục trên toàn khoảng với tham số'],
  ['21', 'Tự luận: Chứng minh song song (1đ)', 'Fully parameterized', 'essay_geom (10 mẫu 3D có kiểm chứng tọa độ: HBH, HCN, hình thang, tứ diện trung điểm/Thales, trọng tâm, 2 HBH, tâm đáy, lăng trụ tam giác, hình hộp)', 'Các tỉ số lệch tổng quát có dựng điểm phụ'],
];

async function main() {
  const manifestPath = path.join(DATA_DIR, 'manifest.json');
  if (!fs.existsSync(manifestPath)) {
    throw new Error('Chưa chạy ingest:bank! Không tìm thấy .local-bank/bank-data/manifest.json');
  }
  const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
  const corrections = await loadCorrections();

  const evMap = new Map();
  let evSummary = null;
  if (fs.existsSync(EVIDENCE_PATH)) {
    const evData = JSON.parse(fs.readFileSync(EVIDENCE_PATH, 'utf8'));
    evSummary = evData.summary;
    for (const item of evData.records || []) {
      evMap.set(item.id, item);
    }
  }

  const shards = ['word', 'pdf', 'exam101', 'exam102'];
  const allRecords = [];
  const shardData = {};
  for (const s of shards) {
    const data = JSON.parse(fs.readFileSync(path.join(DATA_DIR, `${s}.json`), 'utf8'));
    shardData[s] = data;
    allRecords.push(...data);
  }

  const results = [];
  const statusCounts = { verified: 0, corrected: 0, ambiguous: 0, invalid: 0, needs_review: 0 };

  for (const rec of allRecords) {
    const ev = evMap.get(rec.id);
    const corr = corrections[rec.id];

    if (ev) {
      rec.verificationStatus = ev.status || 'needs_review';
      rec.verificationMethod = ev.verificationMethod || 'independent_audit';
      if (ev.correction && typeof ev.correction === 'object') {
        rec.verifiedAnswer = ev.correction.verifiedAnswer ?? ev.derivedAnswer ?? rec.originalAnswer;
        rec.correctionNote = ev.correction.note ?? ev.remainingUncertainty ?? null;
        if (ev.correction.correctedVersion) {
          rec.correctedVersion = {
            ...ev.correction.correctedVersion,
            options: normalizeOptionsArray(ev.correction.correctedVersion.options),
          };
        } else if (corr?.correctedVersion) {
          rec.correctedVersion = corr.correctedVersion;
        }
      } else {
        rec.verifiedAnswer = ev.derivedAnswer ?? rec.originalAnswer;
        rec.correctionNote = ev.remainingUncertainty ?? corr?.note ?? null;
        if (corr?.correctedVersion) rec.correctedVersion = corr.correctedVersion;
      }
    } else if (corr) {
      rec.verificationStatus = corr.status;
      rec.verifiedAnswer = corr.verifiedAnswer;
      rec.verificationMethod = corr.method;
      rec.correctionNote = corr.note;
      if (corr.correctedVersion) rec.correctedVersion = corr.correctedVersion;
    } else {
      rec.verificationStatus = 'needs_review';
      rec.verificationMethod = 'unverified';
    }

    // Section 8 strict grading eligibility:
    // ONLY verified and corrected records may be examEligible or autoGradable.
    const isSafe = rec.verificationStatus === 'verified' || rec.verificationStatus === 'corrected';
    rec.problemType = classifyProblemType(rec);
    if (rec.correctedVersion && typeof rec.correctedVersion === 'object') {
      rec.correctedVersion.verified = Boolean(rec.correctedVersion.reasoning && rec.correctedVersion.reasoning.trim().length > 0);
    }
    rec.examEligible = isSafe;
    rec.autoGradable =
      isSafe &&
      rec.autoOriginal === true &&
      /^[ABCD]$/.test(String(rec.verifiedAnswer || '').trim().toUpperCase());

    statusCounts[rec.verificationStatus]++;

    // Sanitized public-safe verification record (NO raw copyrighted source prompts or images)
    results.push({
      id: rec.id,
      origin: rec.origin,
      group: rec.group,
      originalNumber: rec.originalNumber,
      format: rec.format,
      duplicateGroupId: rec.duplicateGroupId,
      sourceRead: Boolean(ev?.sourceRead),
      imageInspected: Boolean(ev?.imageInspected),
      originalAnswer: rec.originalAnswer,
      verifiedAnswer: rec.verifiedAnswer,
      verificationStatus: rec.verificationStatus,
      verificationMethod: rec.verificationMethod,
      autoGradable: rec.autoGradable,
      examEligible: rec.examEligible,
      hasFlag: Boolean(rec.flag),
      note: rec.correctionNote || '',
    });
  }

  // Write enriched private shards back to .local-bank/bank-data/
  for (const s of shards) {
    fs.writeFileSync(path.join(DATA_DIR, `${s}.json`), JSON.stringify(shardData[s], null, 2), 'utf8');
  }

  manifest.verification = {
    updatedAt: new Date().toISOString(),
    ...statusCounts,
    sourceReadCount: results.filter((r) => r.sourceRead).length,
    imageInspectedCount: results.filter((r) => r.imageInspected).length,
    autoGradableAfterAudit: results.filter((r) => r.autoGradable).length,
    examEligibleCount: results.filter((r) => r.examEligible).length,
  };
  fs.writeFileSync(manifestPath, JSON.stringify(manifest, null, 2), 'utf8');

  const ids = new Set(allRecords.map((r) => r.id));
  if (allRecords.length !== 422 || ids.size !== 422) {
    throw new Error(`Số bản ghi hoặc ID duy nhất không hợp lệ: total=${allRecords.length}, uniqueIds=${ids.size}`);
  }
  const sumStatus = Object.values(statusCounts).reduce((a, b) => a + b, 0);
  if (sumStatus !== 422) {
    throw new Error(`Tổng trạng thái không khớp 422: ${sumStatus}`);
  }

  // Report 3: QUESTION_VERIFICATION_RESULTS.json (public-safe, no raw prompts/images)
  fs.writeFileSync(
    path.join(ROOT, 'QUESTION_VERIFICATION_RESULTS.json'),
    JSON.stringify(
      {
        generatedAt: manifest.verification.updatedAt,
        sourceVersion: manifest.sourceVersion,
        privacyNote: 'File báo cáo công khai chỉ chứa mã ID, siêu dữ liệu trạng thái, phương pháp và ghi chú kiểm chứng. Đề gốc đầy đủ, ảnh trích xuất và bằng chứng chi tiết được lưu riêng trong .local-bank/ (đã gitignore).',
        summary: {
          totalRecords: allRecords.length,
          uniqueProblems: manifest.counts.uniqueProblems,
          ...statusCounts,
          sourceReadCount: manifest.verification.sourceReadCount,
          imageInspectedCount: manifest.verification.imageInspectedCount,
          autoGradableAfterAudit: manifest.verification.autoGradableAfterAudit,
          examEligibleCount: manifest.verification.examEligibleCount,
        },
        records: results,
      },
      null,
      2
    ),
    'utf8'
  );

  // Report 1: SOURCE_IMPORT_REPORT.md
  const c = manifest.counts;
  const vDiff = manifest.v1v2Comparison;
  fs.writeFileSync(
    path.join(ROOT, 'SOURCE_IMPORT_REPORT.md'),
    `# SOURCE_IMPORT_REPORT — Nhập dữ liệu ngân hàng đề gốc (${manifest.sourceVersion})

- Thời gian tạo: ${manifest.generatedAt}
- Pipeline: \`scripts/ingest-sources.mjs\` (bộ tách JSON tĩnh an toàn, không dùng \`eval\` hay \`new Function\`)
- Tệp nguồn HTML: \`${manifest.sources.htmlFile}\` (SHA-256: \`${manifest.sources.htmlSha256}\`)
- Tệp nguồn MD: \`${manifest.sources.mdFile || 'không có'}\` (SHA-256: \`${manifest.sources.mdSha256 || 'không có'}\`)
- Thư mục lưu cục bộ riêng tư: \`.local-bank/\` (KHÔNG nằm trong \`public/\`, KHÔNG được sao chép vào \`dist/\` khi \`vite build\`)

## 1. Thống kê số lượng nguồn

| Hạng mục | Số lượng |
| --- | ---: |
| Tổng bản ghi nguồn | **${c.totalRecords}** |
| Đề cương Word | ${c.word} |
| Đề cương PDF (nhảy số 121–130, 151–180) | ${c.pdf} |
| Đề 101 | ${c.exam101} |
| Đề 102 | ${c.exam102} |
| Cặp trùng \`ref\` (Word ↔ PDF) | ${c.sharedRefPairs} |
| **Bài toán duy nhất (unique)** | **${c.uniqueProblems}** |
| Câu có cờ cảnh báo (\`flag\`) | ${c.flagged} |
| Câu \`auto: true\` trong nguồn ${manifest.sourceVersion} | ${c.autoOriginal} |
| Câu thuần văn bản | ${c.pureText} |
| Câu có ảnh PNG công thức nội tuyến | ${c.inlinePng} |
| Câu tham chiếu ảnh WebP (\`M\`) | ${c.webpRef} |

## 2. Khác biệt tự động phát hiện v1 → v2

${vDiff ? `- Tổng bản ghi: ${vDiff.v1Count} → ${vDiff.v2Count}
- Câu \`auto: true\`: **${vDiff.v1Auto} → ${vDiff.v2Auto}**
- Câu có cờ \`flag\`: ${vDiff.v1Flagged} → ${vDiff.v2Flagged}
- Các ID thay đổi: ${vDiff.diffIds.map((d) => `\`${d.id}\` (${d.changedFields.join(', ')})`).join(', ')}` : '- Không có tệp v1 để so sánh.'}

## 3. Khử trùng lặp media & toàn vẹn tham chiếu

| Hạng mục | Số lượng |
| --- | ---: |
| Khóa ảnh \`M\` | ${c.mKeys} |
| Tổng khung hình WebP | ${c.webpTotalFrames} |
| File WebP duy nhất (SHA-256) | ${c.webpUniqueFiles} |
| Tổng ảnh công thức PNG nội tuyến | ${c.eqTotalImages} |
| File PNG duy nhất (SHA-256) | ${c.eqUniqueFiles} |
| Tham chiếu thiếu (\`missingRefs\`) | **${c.missingRefs}** |
| Khóa \`M\` mồ côi (\`orphanMKeys\`) | **${c.orphanMKeys}** |

## 4. An toàn dữ liệu công khai (Public GitHub & Build)

- Kho GitHub là **PUBLIC** → \`source-materials/\`, \`.local-bank/\`, \`public/bank-data/\`, \`public/bank-media/\` đều bị chặn bởi \`.gitignore\`.
- Vite dev/preview phục vụ \`/bank-data/*\` và \`/bank-media/*\` từ \`.local-bank/\` qua middleware cục bộ trong \`vite.config.ts\`; thư mục \`dist/\` sau \`vite build\` **không chứa** dữ liệu hay ảnh đề thi riêng tư.
`,
    'utf8'
  );

  // Report 2: QUESTION_VERIFICATION_REPORT.md
  const nonVerified = results.filter((r) => r.verificationStatus !== 'verified');
  const remainingUnverified = results.filter((r) => r.verificationStatus === 'needs_review').map((r) => r.id);
  fs.writeFileSync(
    path.join(ROOT, 'QUESTION_VERIFICATION_REPORT.md'),
    `# QUESTION_VERIFICATION_REPORT — Kiểm chứng toán học độc lập 422/422 bản ghi

- Thời gian cập nhật: ${manifest.verification.updatedAt}
- Nguồn: \`${manifest.sources.htmlFile}\` (${manifest.sourceVersion})
- Quy trình: 7 subagent kiểm toán chuyên biệt theo chuyên đề (A1, A2, B, C, D1, D2, E) + 1 subagent phản biện đối soát độc lập (**Agent F**).
- Bằng chứng tính toán chi tiết từng câu (nội dung riêng tư) được lưu tại \`.local-bank/verification-evidence.json\`.

## 1. Tổng hợp trạng thái (đối chiếu chính xác = 422)

| Trạng thái | Số bản ghi | Ý nghĩa | Đủ ĐK thi tính điểm |
| --- | ---: | --- | :---: |
| \`verified\` | **${statusCounts.verified}** | Đã đọc, kiểm tra ảnh (nếu có) & giải độc lập, đáp án gốc chính xác | Có |
| \`corrected\` | **${statusCounts.corrected}** | Đáp án bảng tham khảo hoặc đáp án ngắn gốc bị sai/thiếu, đã hiệu chỉnh & kiểm chứng | Có |
| \`ambiguous\` | **${statusCounts.ambiguous}** | Thiếu giả thiết, nhiều đáp án đúng, lệch ngoặc/đơn vị, thiếu điều kiện | **Không** |
| \`invalid\` | **${statusCounts.invalid}** | Không có phương án đúng hoặc giả thiết làm kết luận sai | **Không** |
| \`needs_review\` | **${statusCounts.needs_review}** | Chưa kiểm chứng độc lập hoàn toàn | **Không** |
| **Tổng cộng** | **${allRecords.length}** | **${manifest.counts.uniqueProblems} bài toán duy nhất** | — |

- Tổng bản ghi đã đọc nguồn: **${manifest.verification.sourceReadCount}/422**
- Tổng bản ghi có ảnh đã xem trực quan: **${manifest.verification.imageInspectedCount}/268** (48 PNG nội tuyến + 220 WebP)
- Đủ điều kiện chấm tự động MCQ sau kiểm chứng: **${manifest.verification.autoGradableAfterAudit}**
- Đủ điều kiện đưa vào đề thi có tính điểm: **${manifest.verification.examEligibleCount}**

## 2. Phát hiện mới quan trọng trong đợt kiểm chứng toàn diện

1. **\`exam101-q19\` (\`corrected\`)**: Đề hỏi cả **TXĐ và GTLN, GTNN** của hàm số nhưng đáp án gốc chỉ ghi \`Max 5, min −1\` (bỏ sót \`TXĐ: D = ℝ\`).
2. **\`exam102-q19\` (\`corrected\`)**: Tương tự, đáp án gốc chỉ ghi \`Max 3, min −5\` (bỏ sót \`TXĐ: D = ℝ\`).
3. **\`word-g04-q10\` (\`ambiguous\`, khớp bản v2)**: Đọc 4 ảnh PNG của \`uₙ = −3n + 1\` xác nhận cả **A (\`d = −3\`)** và **B (\`u₁ = −2\`)** đều đúng (đã loại khỏi \`autoGradable\`, giảm từ 257 xuống 256).
4. **\`exam101-q21b\` (bản thay thế v2)**: Đã kiểm chứng độc lập bằng tọa độ \`fractions.Fraction\` (\`b ∈ {0, 1/3, 2/5, 7/3}\`) — thay bằng \`N\` trung điểm \`SA\`, chứng minh \`(BMN) ∥ (SCD)\` là **hoàn toàn đúng**; bản gốc giữ \`invalid\`.
5. **Lỗi trình bày nhỏ (không làm sai toán, giữ \`verified\`)**: \`word-g02-q10\` (phương án D thiếu \`y=\`), \`word-g21-q10\`/\`pdf-q210\` (ảnh in \`(AB \\\\ CD)\` thay vì \`(AB // CD)\`), \`word-g14-q07\`/\`pdf-q137\` (ý d thừa cụm từ), \`word-g01-q03\` (bảng nguồn in lặp mã \`2.1\`).

## 3. Toàn bộ ${nonVerified.length} bản ghi \`corrected\`, \`ambiguous\`, \`invalid\`

| ID | Trạng thái | Đáp án gốc | Đáp án kiểm chứng | Tự chấm | Đủ ĐK thi |
| --- | --- | --- | --- | :---: | :---: |
${nonVerified.map((r) => `| \`${r.id}\` | \`${r.verificationStatus}\` | ${String(r.originalAnswer).replace(/\|/g, '/')} | ${String(r.verifiedAnswer).replace(/\|/g, '/')} | ${r.autoGradable ? 'Có' : 'Không'} | ${r.examEligible ? 'Có' : 'Không'} |`).join('\n')}

## 4. Danh sách ID còn \`needs_review\`

${remainingUnverified.length === 0 ? '**Không còn ID nào ở trạng thái `needs_review` (0/422).**' : `\`\`\`text\n${remainingUnverified.join(', ')}\n\`\`\``}
`,
    'utf8'
  );

  // Report 4: GENERATOR_COVERAGE_MATRIX.md
  fs.writeFileSync(
    path.join(ROOT, 'GENERATOR_COVERAGE_MATRIX.md'),
    `# GENERATOR_COVERAGE_MATRIX — Ma trận bao phủ bộ sinh biến thể (21 nhóm câu)

Phân loại thực tế sau khi đối chiếu với toàn bộ **372 bài toán duy nhất (422 bản ghi)** đã kiểm chứng:

| Câu | Nhóm kiến thức | Phân loại bao phủ | Chế độ sinh biến thể hiện có | Dạng còn thiếu / ghi chú |
| :---: | --- | --- | --- | --- |
${GENERATOR_COVERAGE.map(([q, name, cls, modes, missing]) => `| ${q} | ${name} | \`${cls}\` | ${modes} | ${missing} |`).join('\n')}

## Ghi chú riêng về nguồn đã kiểm chứng

- Các câu \`invalid\`/\`ambiguous\` (\`word-g03-q03/q07/q08/q10\`, \`word-g04-q10\`, \`word-g06-q01\`, \`word-g14-q05/pdf-q135\`, \`word-g14-q10/pdf-q140\`, \`word-g16-q08\`, \`word-g21-q08/pdf-q208\`, \`exam101-q21\`) **không** được dùng để chấm điểm gốc; bộ sinh biến thể luôn tạo câu hợp lệ tương đương.
- Trọng tâm 3 điểm tự luận (Câu 19, 20, 21a/b) đều đạt mức **Fully parameterized**.
`,
    'utf8'
  );

  // Report 5: SOURCE_CORRECTIONS.md
  fs.writeFileSync(
    path.join(ROOT, 'SOURCE_CORRECTIONS.md'),
    `# SOURCE_CORRECTIONS — Nhật ký hiệu chỉnh & phân loại lỗi nguồn (${manifest.sourceVersion})

Tổng số bản ghi khác \`verified\`: **${nonVerified.length}** (\`corrected\`: ${statusCounts.corrected}, \`ambiguous\`: ${statusCounts.ambiguous}, \`invalid\`: ${statusCounts.invalid}). Mọi đề gốc và đáp án tham khảo gốc đều được giữ nguyên tách biệt.

| ID | Trạng thái | Đáp án kiểm chứng | Đủ ĐK thi | Tóm tắt nguyên nhân / hiệu chỉnh |
| --- | --- | --- | :---: | --- |
${nonVerified.map((r) => `| \`${r.id}\` | \`${r.verificationStatus}\` | ${String(r.verifiedAnswer).replace(/\|/g, '/')} | ${r.examEligible ? 'Có' : 'Không'} | ${String(r.note || '').replace(/\|/g, '/')} |`).join('\n')}
`,
    'utf8'
  );

  // Report 6: FINAL_EXAM_READINESS_REPORT.md
  fs.writeFileSync(
    path.join(ROOT, 'FINAL_EXAM_READINESS_REPORT.md'),
    `# FINAL_EXAM_READINESS_REPORT — Báo cáo sẵn sàng ôn thi cuối kỳ 1 Toán 11

- Thời gian cập nhật: ${manifest.verification.updatedAt}
- Phiên bản nguồn: **${manifest.sourceVersion}** (\`${manifest.sources.htmlFile}\`)
- Tổng bản ghi nguồn đã nhập & đối soát: **422/422** (**${manifest.counts.uniqueProblems} bài toán duy nhất**)
- Tổng bản ghi có ảnh đã xem trực quan: **${manifest.verification.imageInspectedCount}/268**

## 1. Phân loại kiểm chứng (tổng = 422)

- \`verified\`: **${statusCounts.verified}**
- \`corrected\`: **${statusCounts.corrected}**
- \`ambiguous\`: **${statusCounts.ambiguous}**
- \`invalid\`: **${statusCounts.invalid}**
- \`needs_review\`: **${statusCounts.needs_review}**
- Đủ điều kiện thi tính điểm: **${manifest.verification.examEligibleCount}**
- Tự chấm được (MCQ hợp lệ 1 đáp án): **${manifest.verification.autoGradableAfterAudit}**

## 2. An toàn chấm điểm & quyền riêng tư

- Chỉ câu \`verified\` và \`corrected\` mới được chấm điểm tự động / đưa vào đề thi tính điểm.
- Câu \`invalid\`, \`ambiguous\`, \`needs_review\` bị khóa khỏi trừ điểm ở cả \`BankView\` và chế độ thi.
- Dữ liệu gốc & ảnh trích xuất nằm trong \`.local-bank/\` (đã gitignore, ngoài \`public/\`), phục vụ cục bộ qua middleware Vite trong \`dev\`/\`preview\` — **không** được đóng gói vào \`dist/\`.

## 3. Trọng tâm 3 điểm tự luận

- **Câu 19 (1,0 điểm)**: GTLN/GTNN lượng giác (6 dạng giải tích, có đồ thị tương tác). Đã bổ sung \`TXĐ: D = ℝ\` cho \`exam101-q19\` và \`exam102-q19\`.
- **Câu 20 (1,0 điểm)**: Liên tục tại một điểm (10 dạng). Xác nhận \`word-g20-q10\`/\`pdf-q200\` là \`m ≠ (−15 ± √237)/6\`.
- **Câu 21a/b (1,0 điểm)**: Chứng minh song song 3D (10 mẫu hình có kiểm chứng tọa độ). Đã kiểm chứng bản thay thế \`exam101-q21b\` v2 (\`N\` trung điểm \`SA\`, \`(BMN) ∥ (SCD)\`).
`,
    'utf8'
  );

  console.log('VERIFY-BANK COMPLETE (from full audit evidence):', {
    ...statusCounts,
    sourceReadCount: manifest.verification.sourceReadCount,
    imageInspectedCount: manifest.verification.imageInspectedCount,
    autoGradableAfterAudit: manifest.verification.autoGradableAfterAudit,
    examEligibleCount: manifest.verification.examEligibleCount,
  });
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
