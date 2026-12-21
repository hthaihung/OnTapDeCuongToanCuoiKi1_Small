import { BankRecord, BankOrigin, BankChapter, BankSection } from '../types/bank';

/**
 * Bộ tách JSON tĩnh an toàn dùng cho nhập file cục bộ phía trình duyệt.
 * TUYỆT ĐỐI KHÔNG dùng eval() hoặc new Function().
 */
function extractJsonAfter(src: string, marker: string, startAt = 0): { data: unknown; end: number } {
  const idx = src.indexOf(marker, startAt);
  if (idx === -1) throw new Error(`Không tìm thấy marker ${marker}`);
  let i = idx + marker.length;
  while (i < src.length && /\s/.test(src[i])) i++;
  const open = src[i];
  const close = open === '[' ? ']' : open === '{' ? '}' : null;
  if (!close) throw new Error(`Ký tự mở JSON không hợp lệ sau ${marker}`);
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
    if (ch === '"') inStr = true;
    else if (ch === open) depth++;
    else if (ch === close) {
      depth--;
      if (depth === 0) return { data: JSON.parse(src.slice(start, i + 1)), end: i + 1 };
    }
  }
  throw new Error(`Không tìm thấy dấu đóng cho ${marker}`);
}

function pad(n: number, w: number) {
  return String(n).padStart(w, '0');
}

function mapOrigin(src: string): BankOrigin {
  if (src === 'Word') return 'word';
  if (src === 'PDF') return 'pdf';
  if (src === '101') return 'exam101';
  return 'exam102';
}

function inferChapter(g: number): BankChapter {
  if ([1, 2, 3, 15, 19].includes(g)) return 'trig';
  if ([4, 5, 13, 17].includes(g)) return 'seq';
  if ([6, 7, 8, 16, 20].includes(g)) return 'lim';
  return 'geom';
}

function inferSection(g: number): BankSection {
  if (g <= 12) return 'I';
  if (g <= 14) return 'II';
  if (g <= 18) return 'III';
  return 'IV';
}

export function parseBankHtmlLocally(html: string): BankRecord[] {
  const dRes = extractJsonAfter(html, 'const D=');
  const rawD = Array.isArray(dRes.data) ? dRes.data : [];
  let mediaMap: Record<string, string[]> = {};
  try {
    const mRes = extractJsonAfter(html, 'M=', dRes.end);
    if (mRes.data && typeof mRes.data === 'object') {
      mediaMap = mRes.data as Record<string, string[]>;
    }
  } catch {
    mediaMap = {};
  }

  return rawD.map((item) => {
    const rec = item as Record<string, unknown>;
    const src = String(rec.src ?? 'Word');
    const g = Number(rec.g ?? 1);
    const i = Number(rec.i ?? 1);
    const origin = mapOrigin(src);
    const id =
      origin === 'word'
        ? `word-g${pad(g, 2)}-q${pad(i, 2)}`
        : origin === 'pdf'
        ? `pdf-q${pad(i, 3)}`
        : origin === 'exam101'
        ? `exam101-q${pad(i, 2)}`
        : `exam102-q${pad(i, 2)}`;
    const refVal = rec.ref != null ? Number(rec.ref) : null;
    const rawQ = typeof rec.q === 'string' ? rec.q : '';
    const refKey = refVal != null ? String(refVal) : null;
    const frames = refKey && Array.isArray(mediaMap[refKey])
      ? mediaMap[refKey].map((f) => (f.startsWith('data:') ? f : `data:image/webp;base64,${f}`))
      : [];

    // Safe text-only fallback if inline <img> exists in local import
    const sanitizedText = rawQ.replace(/<img\b[^>]*>/gi, '[Công thức ảnh]');
    const flagged = typeof rec.flag === 'string' && rec.flag.trim() ? rec.flag.trim() : null;

    return {
      id,
      origin,
      sourceLabel: src,
      group: g,
      originalNumber: i,
      name: String(rec.name ?? `${src} · ${i}`),
      topic: String(rec.topic ?? ''),
      chapter: inferChapter(g),
      section: inferSection(g),
      difficulty: g <= 6 ? 1 : g <= 14 ? 2 : 3,
      format: refVal != null ? 'webp' : rawQ.includes('<img') ? 'inline_png' : 'text',
      rawPromptText: sanitizedText,
      promptParts: [{ type: 'text', value: sanitizedText }],
      stemText: null,
      options: null,
      ref: refVal,
      mediaUrls: frames,
      originalAnswer: String(rec.a ?? ''),
      verifiedAnswer: String(rec.a ?? ''),
      reasoning: String(rec.r ?? ''),
      flag: flagged,
      autoOriginal: Boolean(rec.auto),
      // BUG-22 FIX: Browser-imported records without independent audit evidence
      // must ALWAYS remain needs_review, autoGradable: false, examEligible: false.
      autoGradable: false,
      verificationStatus: 'needs_review',
      verificationMethod: 'local_browser_import',
      correctionNote: null,
      correctedVersion: null,
      duplicateGroupId: refKey ? `ref-${refKey}` : null,
      relatedIds: [],
      generatorHint: null,
      examEligible: false,
      isFocusEssay: g >= 19 && g <= 21,
    };
  });
}
