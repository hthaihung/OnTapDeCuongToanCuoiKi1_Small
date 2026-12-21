import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');

const V2_HTML = path.join(ROOT, 'source-materials', 'Toan11-OnThi-v2.html');
const V1_HTML = path.join(ROOT, 'source-materials', 'Toan11-OnThi.html');
const V2_MD = path.join(ROOT, 'source-materials', 'Toan11-DoiChieu-v2.md');
const V1_MD = path.join(ROOT, 'source-materials', 'Toan11-DoiChieu.md');

const SOURCE_HTML = fs.existsSync(V2_HTML) ? V2_HTML : V1_HTML;
const SOURCE_MD = fs.existsSync(V2_MD) ? V2_MD : V1_MD;
const SOURCE_VERSION = fs.existsSync(V2_HTML) ? 'v2' : 'v1';

// Private local bank directory (NEVER inside public/ so vite build will NEVER copy private assets into dist/)
const LOCAL_BANK = path.join(ROOT, '.local-bank');
const OUT_DATA = path.join(LOCAL_BANK, 'bank-data');
const OUT_WEBP = path.join(LOCAL_BANK, 'bank-media', 'webp');
const OUT_EQ = path.join(LOCAL_BANK, 'bank-media', 'eq');

function extractJsonAfter(src, marker, startAt = 0) {
  const idx = src.indexOf(marker, startAt);
  if (idx === -1) throw new Error(`Không tìm thấy marker: ${marker}`);
  let i = idx + marker.length;
  while (i < src.length && /\s/.test(src[i])) i++;
  const open = src[i];
  const close = open === '[' ? ']' : open === '{' ? '}' : null;
  if (!close) throw new Error(`Ký tự mở JSON không hợp lệ sau ${marker}: ${open}`);
  let depth = 0;
  let inStr = false;
  let esc = false;
  const start = i;
  for (; i < src.length; i++) {
    const ch = src[i];
    if (inStr) {
      if (esc) esc = false;
      else if (ch === '\\') esc = true;
      else if (ch === '"') inStr = false;
      continue;
    }
    if (ch === '"') {
      inStr = true;
      continue;
    }
    if (ch === open) depth++;
    else if (ch === close) {
      depth--;
      if (depth === 0) {
        return { data: JSON.parse(src.slice(start, i + 1)), end: i + 1 };
      }
    }
  }
  throw new Error(`Không tìm thấy dấu đóng cho ${marker}`);
}

function sha256(buf) {
  return crypto.createHash('sha256').update(buf).digest('hex');
}

function pad(n, width) {
  return String(n).padStart(width, '0');
}

function makeStableId(rec) {
  if (rec.src === 'Word') return `word-g${pad(rec.g, 2)}-q${pad(rec.i, 2)}`;
  if (rec.src === 'PDF') return `pdf-q${pad(rec.i, 3)}`;
  if (rec.src === '101') return `exam101-q${pad(rec.i, 2)}`;
  if (rec.src === '102') return `exam102-q${pad(rec.i, 2)}`;
  throw new Error(`Nguồn không xác định: ${rec.src}`);
}

function mapOrigin(src) {
  if (src === 'Word') return 'word';
  if (src === 'PDF') return 'pdf';
  if (src === '101') return 'exam101';
  if (src === '102') return 'exam102';
  throw new Error(`Origin không hợp lệ: ${src}`);
}

function inferChapter(g, topic) {
  if (g >= 1 && g <= 3) return 'trig';
  if (g >= 4 && g <= 5) return 'seq';
  if (g >= 6 && g <= 8) return 'lim';
  if (g >= 9 && g <= 12) return 'geom';
  if (g === 13) return 'seq';
  if (g === 14) return 'geom';
  if (g === 15) return 'trig';
  if (g === 16) return 'lim';
  if (g === 17) return 'seq';
  if (g === 18) return 'geom';
  if (g === 19) return 'trig';
  if (g === 20) return 'lim';
  if (g === 21) return 'geom';
  const t = (topic || '').toLowerCase();
  if (t.includes('lượng giác') || t.includes('gtln')) return 'trig';
  if (t.includes('cấp số')) return 'seq';
  if (t.includes('giới hạn') || t.includes('liên tục')) return 'lim';
  if (t.includes('hình') || t.includes('song song') || t.includes('mặt phẳng')) return 'geom';
  return 'trig';
}

function inferSection(g) {
  if (g >= 1 && g <= 12) return 'I';
  if (g >= 13 && g <= 14) return 'II';
  if (g >= 15 && g <= 18) return 'III';
  if (g >= 19 && g <= 21) return 'IV';
  return 'I';
}

function inferFormat(rec, hasInlinePng) {
  if (rec.ref != null) return 'webp';
  if (hasInlinePng) return 'inline_png';
  return 'text';
}

function inferDifficulty(g) {
  if (g <= 12) return g <= 6 ? 1 : 2;
  if (g <= 14) return 2;
  if (g <= 18) return 3;
  return 3;
}

function decodeDataUri(uri, defaultExt = 'webp') {
  if (typeof uri !== 'string' || !uri.length) return null;
  const m = /^data:image\/([a-zA-Z0-9+.-]+);base64,(.+)$/s.exec(uri);
  if (m) {
    return { ext: m[1].toLowerCase() === 'jpeg' ? 'jpg' : m[1].toLowerCase(), buf: Buffer.from(m[2], 'base64') };
  }
  if (/^[A-Za-z0-9+/=\s]+$/.test(uri.slice(0, 64))) {
    const buf = Buffer.from(uri, 'base64');
    if (buf.length >= 12 && buf.toString('ascii', 0, 4) === 'RIFF' && buf.toString('ascii', 8, 12) === 'WEBP') {
      return { ext: 'webp', buf };
    }
    return { ext: defaultExt, buf };
  }
  return null;
}

function parsePromptToParts(rawQ, eqWriter) {
  const parts = [];
  let hasInlinePng = false;
  const imgRegex = /<img\b[^>]*>/gi;
  let lastIndex = 0;
  let match;
  while ((match = imgRegex.exec(rawQ)) !== null) {
    if (match.index > lastIndex) {
      parts.push({ type: 'text', value: rawQ.slice(lastIndex, match.index) });
    }
    const tag = match[0];
    const srcMatch = /\bsrc="([^"]+)"/i.exec(tag);
    const widthMatch = /\bwidth\s*:\s*(\d+)px/i.exec(tag);
    if (srcMatch && srcMatch[1].startsWith('data:image/')) {
      const url = eqWriter(srcMatch[1]);
      if (url) {
        hasInlinePng = true;
        const part = { type: 'img', value: url };
        if (widthMatch) part.width = Number(widthMatch[1]);
        parts.push(part);
      }
    }
    lastIndex = match.index + tag.length;
  }
  if (lastIndex < rawQ.length) {
    parts.push({ type: 'text', value: rawQ.slice(lastIndex) });
  }
  return { parts, hasInlinePng };
}

function extractTextOptions(rawQ) {
  if (rawQ.includes('<img')) return null;
  const lines = rawQ.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
  const optStart = lines.findIndex((l) => /^A\.\s*/.test(l));
  if (optStart === -1) return null;
  const opts = [];
  const letters = ['A', 'B', 'C', 'D'];
  for (let idx = 0; idx < 4; idx++) {
    const line = lines[optStart + idx];
    if (!line) return null;
    const re = new RegExp(`^${letters[idx]}\\.\\s*(.+)$`);
    const m = re.exec(line);
    if (!m) return null;
    opts.push({ label: letters[idx], text: m[1].trim() });
  }
  const stem = lines.slice(0, optStart).join('\n').trim();
  return { stem, options: opts };
}

function mapGeneratorHint(g) {
  const map = {
    1: 'trig_identity',
    2: 'trig_func',
    3: 'trig_eq_basic',
    4: 'csc',
    5: 'csn',
    6: 'lim_seq',
    7: 'lim_func',
    8: 'cont_basic',
    9: 'geom_basic',
    10: 'geom_lines',
    11: 'geom_line_plane',
    12: 'geom_plane_plane',
    13: 'tf_csc',
    14: 'tf_geom',
    15: 'short_trig',
    16: 'short_cont',
    17: 'short_csn',
    18: 'short_thales',
    19: 'essay_gtln',
    20: 'essay_cont',
    21: 'essay_geom',
  };
  return map[g] || null;
}

function compareV1V2(v1Path, v2Path) {
  if (!fs.existsSync(v1Path) || !fs.existsSync(v2Path)) return null;
  const h1 = fs.readFileSync(v1Path, 'utf8');
  const h2 = fs.readFileSync(v2Path, 'utf8');
  const d1 = extractJsonAfter(h1, 'const D=').data;
  const d2 = extractJsonAfter(h2, 'const D=').data;
  const key = (r) => makeStableId(r);
  const map1 = new Map(d1.map((r) => [key(r), r]));
  const diffs = [];
  for (const r2 of d2) {
    const id = key(r2);
    const r1 = map1.get(id);
    if (!r1) {
      diffs.push({ id, type: 'added' });
      continue;
    }
    const fields = {};
    for (const f of ['q', 'a', 'r', 'flag', 'auto', 'ref', 'name', 'topic']) {
      if (JSON.stringify(r1[f]) !== JSON.stringify(r2[f])) {
        fields[f] = { v1: r1[f], v2: r2[f] };
      }
    }
    if (Object.keys(fields).length > 0) diffs.push({ id, changedFields: Object.keys(fields), fields });
  }
  return {
    v1Count: d1.length,
    v2Count: d2.length,
    v1Auto: d1.filter((r) => r.auto).length,
    v2Auto: d2.filter((r) => r.auto).length,
    v1Flagged: d1.filter((r) => Boolean(r.flag && r.flag.trim())).length,
    v2Flagged: d2.filter((r) => Boolean(r.flag && r.flag.trim())).length,
    diffs,
  };
}

function main() {
  if (!fs.existsSync(SOURCE_HTML)) {
    throw new Error(`Không tìm thấy file nguồn: ${SOURCE_HTML}`);
  }
  fs.mkdirSync(OUT_DATA, { recursive: true });
  fs.mkdirSync(OUT_WEBP, { recursive: true });
  fs.mkdirSync(OUT_EQ, { recursive: true });

  const html = fs.readFileSync(SOURCE_HTML, 'utf8');
  const htmlHash = sha256(html);
  const mdHash = fs.existsSync(SOURCE_MD) ? sha256(fs.readFileSync(SOURCE_MD)) : null;
  const v1v2Comparison = compareV1V2(V1_HTML, V2_HTML);

  const dRes = extractJsonAfter(html, 'const D=');
  const mRes = extractJsonAfter(html, 'M=', dRes.end);
  const D = dRes.data;
  const M = mRes.data;

  const webpMap = new Map();
  let webpTotalFrames = 0;
  function writeWebp(dataUri) {
    const parsed = decodeDataUri(dataUri, 'webp');
    if (!parsed) return null;
    webpTotalFrames++;
    const h = sha256(parsed.buf).slice(0, 12);
    const filename = `${h}.${parsed.ext}`;
    if (!webpMap.has(h)) {
      fs.writeFileSync(path.join(OUT_WEBP, filename), parsed.buf);
      webpMap.set(h, `/bank-media/webp/${filename}`);
    }
    return webpMap.get(h);
  }

  const eqMap = new Map();
  let eqTotalCount = 0;
  function writeEq(dataUri) {
    const parsed = decodeDataUri(dataUri, 'png');
    if (!parsed) return null;
    eqTotalCount++;
    const h = sha256(parsed.buf).slice(0, 12);
    const filename = `${h}.${parsed.ext}`;
    if (!eqMap.has(h)) {
      fs.writeFileSync(path.join(OUT_EQ, filename), parsed.buf);
      eqMap.set(h, `/bank-media/eq/${filename}`);
    }
    return eqMap.get(h);
  }

  const refUrls = {};
  const referencedKeys = new Set();
  for (const [k, frames] of Object.entries(M)) {
    const arr = Array.isArray(frames) ? frames : [frames];
    refUrls[k] = arr.map((uri) => writeWebp(uri)).filter(Boolean);
  }

  const records = [];
  const seenIds = new Set();
  let missingRefs = 0;
  const duplicateGroups = new Map();

  for (const rec of D) {
    const id = makeStableId(rec);
    if (seenIds.has(id)) throw new Error(`Trùng stable ID: ${id}`);
    seenIds.add(id);

    const origin = mapOrigin(rec.src);
    const hasRef = rec.ref != null;
    const refKey = hasRef ? String(rec.ref) : null;
    if (refKey && !(refKey in refUrls)) missingRefs++;
    if (refKey) {
      referencedKeys.add(refKey);
      if (!duplicateGroups.has(refKey)) duplicateGroups.set(refKey, []);
      duplicateGroups.get(refKey).push(id);
    }

    const rawQ = typeof rec.q === 'string' ? rec.q : '';
    const { parts, hasInlinePng } = parsePromptToParts(rawQ, writeEq);
    const textOpt = !hasRef ? extractTextOptions(rawQ) : null;
    const format = inferFormat(rec, hasInlinePng);

    records.push({
      id,
      origin,
      sourceLabel: rec.src,
      group: rec.g,
      originalNumber: rec.i,
      name: rec.name || `${rec.src} · ${rec.i}`,
      topic: rec.topic || '',
      chapter: inferChapter(rec.g, rec.topic),
      section: inferSection(rec.g),
      difficulty: inferDifficulty(rec.g),
      format,
      rawPromptText: hasInlinePng ? rawQ.replace(/<img\b[^>]*>/gi, '[CT]') : rawQ,
      promptParts: hasRef ? [{ type: 'text', value: rawQ }] : parts,
      stemText: textOpt ? textOpt.stem : null,
      options: textOpt ? textOpt.options : null,
      ref: hasRef ? rec.ref : null,
      mediaUrls: refKey && refUrls[refKey] ? refUrls[refKey] : [],
      originalAnswer: typeof rec.a === 'string' ? rec.a : String(rec.a ?? ''),
      verifiedAnswer: typeof rec.a === 'string' ? rec.a : String(rec.a ?? ''),
      reasoning: typeof rec.r === 'string' ? rec.r : '',
      flag: typeof rec.flag === 'string' && rec.flag.trim() ? rec.flag.trim() : null,
      autoOriginal: Boolean(rec.auto),
      // Section 8: never auto-grade until independently verified
      autoGradable: false,
      verificationStatus: 'needs_review',
      verificationMethod: 'pending',
      correctionNote: null,
      correctedVersion: null,
      duplicateGroupId: refKey ? `ref-${refKey}` : null,
      relatedIds: [],
      generatorHint: mapGeneratorHint(rec.g),
      // Section 8: never exam-eligible until independently verified
      examEligible: false,
      isFocusEssay: rec.g >= 19 && rec.g <= 21,
    });
  }

  const byId = new Map(records.map((r) => [r.id, r]));
  for (const [, ids] of duplicateGroups.entries()) {
    if (ids.length > 1) {
      for (const id of ids) {
        byId.get(id).relatedIds = ids.filter((x) => x !== id);
      }
    }
  }

  const orphanMKeys = Object.keys(M).filter((k) => !referencedKeys.has(k));
  const uniqueGroups = new Set(records.map((r) => r.duplicateGroupId || r.id));

  const shards = {
    word: records.filter((r) => r.origin === 'word'),
    pdf: records.filter((r) => r.origin === 'pdf'),
    exam101: records.filter((r) => r.origin === 'exam101'),
    exam102: records.filter((r) => r.origin === 'exam102'),
  };

  for (const [name, list] of Object.entries(shards)) {
    fs.writeFileSync(path.join(OUT_DATA, `${name}.json`), JSON.stringify(list, null, 2), 'utf8');
  }

  const manifest = {
    schemaVersion: 2,
    sourceVersion: SOURCE_VERSION,
    generatedAt: new Date().toISOString(),
    storageDir: '.local-bank',
    sources: {
      htmlFile: path.basename(SOURCE_HTML),
      htmlSha256: htmlHash,
      mdFile: fs.existsSync(SOURCE_MD) ? path.basename(SOURCE_MD) : null,
      mdSha256: mdHash,
    },
    v1v2Comparison: v1v2Comparison
      ? {
          v1Count: v1v2Comparison.v1Count,
          v2Count: v1v2Comparison.v2Count,
          v1Auto: v1v2Comparison.v1Auto,
          v2Auto: v1v2Comparison.v2Auto,
          v1Flagged: v1v2Comparison.v1Flagged,
          v2Flagged: v1v2Comparison.v2Flagged,
          diffIds: v1v2Comparison.diffs.map((d) => ({ id: d.id, changedFields: d.changedFields })),
        }
      : null,
    counts: {
      totalRecords: records.length,
      word: shards.word.length,
      pdf: shards.pdf.length,
      exam101: shards.exam101.length,
      exam102: shards.exam102.length,
      uniqueProblems: uniqueGroups.size,
      sharedRefPairs: [...duplicateGroups.values()].filter((v) => v.length > 1).length,
      autoOriginal: records.filter((r) => r.autoOriginal).length,
      flagged: records.filter((r) => Boolean(r.flag)).length,
      pureText: records.filter((r) => r.format === 'text').length,
      inlinePng: records.filter((r) => r.format === 'inline_png').length,
      webpRef: records.filter((r) => r.format === 'webp').length,
      mKeys: Object.keys(M).length,
      webpTotalFrames,
      webpUniqueFiles: webpMap.size,
      eqTotalImages: eqTotalCount,
      eqUniqueFiles: eqMap.size,
      missingRefs,
      orphanMKeys: orphanMKeys.length,
    },
    shards: [
      { id: 'word', label: 'Đề cương Word', file: '/bank-data/word.json', count: shards.word.length },
      { id: 'pdf', label: 'Đề cương PDF', file: '/bank-data/pdf.json', count: shards.pdf.length },
      { id: 'exam101', label: 'Đề 101', file: '/bank-data/exam101.json', count: shards.exam101.length },
      { id: 'exam102', label: 'Đề 102', file: '/bank-data/exam102.json', count: shards.exam102.length },
    ],
  };

  fs.writeFileSync(path.join(OUT_DATA, 'manifest.json'), JSON.stringify(manifest, null, 2), 'utf8');
  console.log(`INGEST COMPLETE (${SOURCE_VERSION} → .local-bank):`, JSON.stringify(manifest.counts, null, 2));
  if (v1v2Comparison) {
    console.log('V1 -> V2 DIFFS:', JSON.stringify(manifest.v1v2Comparison, null, 2));
  }

  if (records.length !== 422) {
    throw new Error(`Số lượng bản ghi không khớp 422: ${records.length}`);
  }
  if (missingRefs > 0 || orphanMKeys.length > 0) {
    throw new Error(`Lỗi tham chiếu ảnh: missing=${missingRefs}, orphan=${orphanMKeys.length}`);
  }
}

main();
