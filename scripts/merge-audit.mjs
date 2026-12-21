import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const LOCAL_BANK = path.join(ROOT, '.local-bank');
const BATCH_DIR = path.join(LOCAL_BANK, 'audit-batches');
const DATA_DIR = path.join(LOCAL_BANK, 'bank-data');
const OUT_FILE = path.join(LOCAL_BANK, 'verification-evidence.json');

function loadExpectedIds() {
  const map = new Map();
  for (const s of ['word', 'pdf', 'exam101', 'exam102']) {
    const arr = JSON.parse(fs.readFileSync(path.join(DATA_DIR, `${s}.json`), 'utf8'));
    for (const r of arr) map.set(r.id, r);
  }
  return map;
}

function main() {
  const expected = loadExpectedIds();
  if (!fs.existsSync(BATCH_DIR)) {
    throw new Error(`Không tìm thấy thư mục batch: ${BATCH_DIR}`);
  }
  const files = fs.readdirSync(BATCH_DIR).filter((f) => f.endsWith('.json')).sort();
  const byId = new Map();
  const duplicates = [];

  for (const f of files) {
    const full = path.join(BATCH_DIR, f);
    const data = JSON.parse(fs.readFileSync(full, 'utf8'));
    const list = Array.isArray(data) ? data : (data.records || []);
    for (const item of list) {
      if (!item || !item.id) throw new Error(`Bản ghi thiếu id trong ${f}`);
      if (byId.has(item.id)) {
        duplicates.push({ id: item.id, file: f });
      }
      byId.set(item.id, { ...item, _batchFile: f });
    }
  }

  const missing = [];
  const extra = [];
  for (const id of expected.keys()) {
    if (!byId.has(id)) missing.push(id);
  }
  for (const id of byId.keys()) {
    if (!expected.has(id)) extra.push(id);
  }

  const records = [...expected.keys()].filter((id) => byId.has(id)).map((id) => byId.get(id));

  // Apply Agent F adversarial reconciliation overrides if present
  const reconPath = path.join(LOCAL_BANK, 'agent-f-reconciliation.json');
  let appliedOverrides = 0;
  if (fs.existsSync(reconPath)) {
    const recon = JSON.parse(fs.readFileSync(reconPath, 'utf8'));
    const ovMap = new Map((recon.overrides || []).map((o) => [o.id, o]));
    for (let i = 0; i < records.length; i++) {
      const ov = ovMap.get(records[i].id);
      if (ov) {
        appliedOverrides++;
        records[i] = {
          ...records[i],
          status: ov.status,
          examEligible: ov.examEligible,
          derivedAnswer: ov.verifiedAnswer ?? records[i].derivedAnswer,
          correction: {
            verifiedAnswer: ov.verifiedAnswer,
            note: ov.note,
            examEligible: ov.examEligible,
            correctedVersion: ov.correctedVersion ?? null,
          },
          adversarialReviewed: true,
        };
      }
    }
  }

  const statusCounts = { verified: 0, corrected: 0, ambiguous: 0, invalid: 0, needs_review: 0 };
  const weakEvidence = [];
  const missingImageInspection = [];

  for (const rec of records) {
    const src = expected.get(rec.id);
    const st = statusCounts[rec.status] !== undefined ? rec.status : 'needs_review';
    statusCounts[st]++;
    const ev = String(rec.calculationEvidence || '').trim();
    if (ev.length < 10 || /^(checked|ok|looks correct|matches)$/i.test(ev)) {
      weakEvidence.push(rec.id);
    }
    if ((src.format === 'inline_png' || src.format === 'webp') && rec.imageInspected !== true) {
      missingImageInspection.push(rec.id);
    }
  }

  const summary = {
    generatedAt: new Date().toISOString(),
    batchFiles: files.length,
    expectedTotal: expected.size,
    mergedTotal: records.length,
    appliedAdversarialOverrides: appliedOverrides,
    duplicateIds: duplicates,
    missingIds: missing,
    extraIds: extra,
    weakEvidenceIds: weakEvidence,
    missingImageInspectionIds: missingImageInspection,
    statusCounts,
    imageInspectedCount: records.filter((r) => r.imageInspected === true).length,
    sourceReadCount: records.filter((r) => r.sourceRead === true).length,
  };

  fs.writeFileSync(OUT_FILE, JSON.stringify({ summary, records }, null, 2), 'utf8');
  console.log('MERGE-AUDIT SUMMARY:', JSON.stringify(summary, null, 2));
}

main();
