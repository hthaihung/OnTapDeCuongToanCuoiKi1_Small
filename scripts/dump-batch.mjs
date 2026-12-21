import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const DATA_DIR = path.join(ROOT, '.local-bank', 'bank-data');

function loadAll() {
  const out = [];
  for (const s of ['word', 'pdf', 'exam101', 'exam102']) {
    out.push(...JSON.parse(fs.readFileSync(path.join(DATA_DIR, `${s}.json`), 'utf8')));
  }
  return out;
}

const args = process.argv.slice(2);
if (args.length === 0) {
  console.log('Usage: node scripts/dump-batch.mjs <id1,id2,... | origin:gStart-gEnd | pdf:iStart-iEnd>');
  process.exit(1);
}

const all = loadAll();
const picked = [];
for (const spec of args) {
  if (spec.startsWith('pdf:')) {
    const [a, b] = spec.slice(4).split('-').map(Number);
    picked.push(...all.filter((r) => r.origin === 'pdf' && r.originalNumber >= a && r.originalNumber <= (b ?? a)));
  } else if (spec.startsWith('word:g')) {
    const [a, b] = spec.slice(6).split('-').map(Number);
    picked.push(...all.filter((r) => r.origin === 'word' && r.group >= a && r.group <= (b ?? a)));
  } else if (spec.includes(',')) {
    const set = new Set(spec.split(',').map((s) => s.trim()));
    picked.push(...all.filter((r) => set.has(r.id)));
  } else {
    picked.push(...all.filter((r) => r.id === spec));
  }
}

const formatted = picked.map((r) => {
  const imgs = [];
  for (const p of r.promptParts || []) {
    if (p.type === 'img') imgs.push(path.join(ROOT, '.local-bank', p.value.replace(/^\/+/, '')));
  }
  for (const u of r.mediaUrls || []) {
    imgs.push(path.join(ROOT, '.local-bank', u.replace(/^\/+/, '')));
  }
  return {
    id: r.id,
    origin: r.origin,
    group: r.group,
    i: r.originalNumber,
    format: r.format,
    relatedIds: r.relatedIds,
    duplicateGroupId: r.duplicateGroupId,
    rawPromptText: r.rawPromptText,
    options: r.options,
    originalAnswer: r.originalAnswer,
    reasoning: r.reasoning,
    flag: r.flag,
    autoOriginal: r.autoOriginal,
    images: imgs,
  };
});

console.log(JSON.stringify(formatted, null, 2));
