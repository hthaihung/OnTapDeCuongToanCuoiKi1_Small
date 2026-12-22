import fs from 'node:fs';
import path from 'node:path';
import { execSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const DIST_DIR = path.join(ROOT, 'dist');
const OUT_DIR = path.join(ROOT, 'dist-cloudflare');
const LOCAL_BANK = path.join(ROOT, '.local-bank');
const BANK_DATA_SRC = path.join(LOCAL_BANK, 'bank-data');
const BANK_MEDIA_SRC = path.join(LOCAL_BANK, 'bank-media');

const FORBIDDEN_EXTENSIONS = new Set(['.docx', '.doc', '.pdf', '.cmd', '.ps1', '.mjs', '.ts', '.tsx', '.map']);
const FORBIDDEN_NAMES = new Set([
  'verification-evidence.json',
  'agent-f-reconciliation.json',
  'audit-batches',
  'Toan11-OnThi.html',
  'Toan11-OnThi-v2.html',
  'Toan11-DoiChieu.md',
  'Toan11-DoiChieu-v2.md',
  'source-materials',
]);

function copyDirRecursive(src, dest) {
  fs.mkdirSync(dest, { recursive: true });
  for (const entry of fs.readdirSync(src, { withFileTypes: true })) {
    const srcPath = path.join(src, entry.name);
    const destPath = path.join(dest, entry.name);
    if (entry.isDirectory()) {
      copyDirRecursive(srcPath, destPath);
    } else if (entry.isFile()) {
      fs.copyFileSync(srcPath, destPath);
    }
  }
}

function listFilesRecursive(dir, base = dir) {
  const results = [];
  if (!fs.existsSync(dir)) return results;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      results.push(...listFilesRecursive(full, base));
    } else {
      results.push(path.relative(base, full).replace(/\\/g, '/'));
    }
  }
  return results;
}

function validateAuditedBank() {
  const manifestPath = path.join(BANK_DATA_SRC, 'manifest.json');
  if (!fs.existsSync(manifestPath)) {
    throw new Error(
      'Không tìm thấy .local-bank/bank-data/manifest.json. Hãy đảm bảo dữ liệu đã kiểm chứng còn tồn tại trên máy.'
    );
  }
  const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
  if (!Array.isArray(manifest.shards) || manifest.shards.length === 0) {
    throw new Error('manifest.json thiếu danh sách shards hợp lệ.');
  }

  let totalRecords = 0;
  const referencedMedia = new Set();
  for (const shard of manifest.shards) {
    const filename = path.basename(shard.file);
    const shardPath = path.join(BANK_DATA_SRC, filename);
    if (!fs.existsSync(shardPath)) {
      throw new Error(`Thiếu tệp shard đã kiểm chứng: ${shardPath}`);
    }
    const records = JSON.parse(fs.readFileSync(shardPath, 'utf8'));
    if (!Array.isArray(records)) {
      throw new Error(`Shard ${filename} không phải mảng JSON.`);
    }
    if (records.length !== shard.count) {
      throw new Error(`Shard ${filename} lệch số lượng: thực tế=${records.length}, manifest=${shard.count}`);
    }
    totalRecords += records.length;

    for (const rec of records) {
      for (const part of rec.promptParts || []) {
        if (part.type === 'img' && typeof part.value === 'string' && part.value.startsWith('/bank-media/')) {
          referencedMedia.add(part.value);
        }
      }
      for (const u of rec.mediaUrls || []) {
        if (typeof u === 'string' && u.startsWith('/bank-media/')) {
          referencedMedia.add(u);
        }
      }
    }
  }

  if (totalRecords !== 422) {
    throw new Error(`Số lượng bản ghi đã kiểm chứng không khớp 422: thực tế=${totalRecords}`);
  }

  const missingMedia = [];
  for (const urlPath of referencedMedia) {
    const rel = urlPath.replace(/^\/bank-media\//, '');
    const full = path.join(BANK_MEDIA_SRC, rel);
    if (!fs.existsSync(full)) {
      missingMedia.push(urlPath);
    }
  }
  if (missingMedia.length > 0) {
    throw new Error(`Thiếu ${missingMedia.length} tệp ảnh trong .local-bank/bank-media/: ${missingMedia.slice(0, 5).join(', ')}`);
  }

  return { manifest, totalRecords, referencedMediaCount: referencedMedia.size };
}

function writeHeadersFile() {
  const headersContent = [
    '/bank-data/*',
    '  Content-Type: application/json; charset=utf-8',
    '  X-Robots-Tag: noindex, nofollow, noarchive',
    '  Cache-Control: private, max-age=300',
    '',
    '/bank-media/*',
    '  X-Robots-Tag: noindex, nofollow, noarchive',
    '  Cache-Control: private, max-age=604800',
    '',
    '/*',
    '  X-Content-Type-Options: nosniff',
    '  X-Robots-Tag: noindex, nofollow',
    '',
  ].join('\n');
  fs.writeFileSync(path.join(OUT_DIR, '_headers'), headersContent, 'utf8');
}

function auditOutputDirectories() {
  // 1. Standard public dist/ must remain FREE of private bank data
  const distLeak = listFilesRecursive(DIST_DIR).filter(
    (rel) => rel.startsWith('bank-data/') || rel.startsWith('bank-media/')
  );
  if (distLeak.length > 0) {
    throw new Error(`PHÁT HIỆN RÒ RỈ trong dist/: ${distLeak.slice(0, 5).join(', ')}`);
  }

  // 2. dist-cloudflare/ must contain index.html, assets/, bank-data/, bank-media/
  for (const req of ['index.html', 'assets', 'bank-data', 'bank-media']) {
    if (!fs.existsSync(path.join(OUT_DIR, req))) {
      throw new Error(`Thiếu thành phần bắt buộc trong dist-cloudflare/: ${req}`);
    }
  }

  // 3. dist-cloudflare/ must NOT contain original source documents or detailed audit evidence
  const outFiles = listFilesRecursive(OUT_DIR);
  for (const rel of outFiles) {
    const parts = rel.split('/');
    const base = parts[parts.length - 1];
    const ext = path.extname(base).toLowerCase();
    if (parts.some((p) => FORBIDDEN_NAMES.has(p))) {
      throw new Error(`Tệp riêng tư bị cấm xuất hiện trong dist-cloudflare/: ${rel}`);
    }
    if (FORBIDDEN_EXTENSIONS.has(ext)) {
      throw new Error(`Định dạng tệp bị cấm xuất hiện trong dist-cloudflare/: ${rel}`);
    }
    if (ext === '.html' && rel !== 'index.html') {
      throw new Error(`Tệp HTML ngoài dự kiến trong dist-cloudflare/: ${rel}`);
    }
  }

  return outFiles;
}

function main() {
  console.log('[1/4] Kiểm tra dữ liệu đã kiểm chứng trong .local-bank/ (không re-ingest)...');
  const { totalRecords, referencedMediaCount } = validateAuditedBank();
  console.log(`      OK: ${totalRecords} bản ghi, ${referencedMediaCount} ảnh được tham chiếu.`);

  console.log('[2/4] Build ứng dụng Vite (dist/)...');
  const buildCmd = process.platform === 'win32' ? 'npm.cmd run build' : 'npm run build';
  execSync(buildCmd, { cwd: ROOT, stdio: 'inherit' });

  console.log('[3/4] Đóng gói thư mục triển khai Cloudflare Pages (dist-cloudflare/)...');
  if (fs.existsSync(OUT_DIR)) {
    fs.rmSync(OUT_DIR, { recursive: true, force: true });
  }
  fs.mkdirSync(OUT_DIR, { recursive: true });

  // Copy only built frontend (index.html + assets/)
  fs.copyFileSync(path.join(DIST_DIR, 'index.html'), path.join(OUT_DIR, 'index.html'));
  copyDirRecursive(path.join(DIST_DIR, 'assets'), path.join(OUT_DIR, 'assets'));

  // Copy only audited bank-data/ and bank-media/ (no audit-batches, no verification-evidence.json, no source-materials)
  copyDirRecursive(BANK_DATA_SRC, path.join(OUT_DIR, 'bank-data'));
  copyDirRecursive(BANK_MEDIA_SRC, path.join(OUT_DIR, 'bank-media'));

  writeHeadersFile();

  console.log('[4/4] Kiểm tra an toàn nội dung dist/ và dist-cloudflare/...');
  const outFiles = auditOutputDirectories();
  const dataFiles = outFiles.filter((f) => f.startsWith('bank-data/')).length;
  const mediaFiles = outFiles.filter((f) => f.startsWith('bank-media/')).length;

  console.log('BUILD CLOUDFLARE HOÀN TẤT:');
  console.log(`  - Thư mục đầu ra : dist-cloudflare/`);
  console.log(`  - Tổng số tệp    : ${outFiles.length} (gồm ${dataFiles} JSON bank-data, ${mediaFiles} ảnh bank-media, _headers)`);
  console.log(`  - Bản ghi nguồn  : ${totalRecords}/422 (giữ nguyên toàn bộ trạng thái kiểm chứng)`);
  console.log(`  - dist/ sạch     : OK (không chứa bank-data/ hay bank-media/)`);
}

main();
