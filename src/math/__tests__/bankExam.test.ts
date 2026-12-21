import { describe, expect, it } from 'vitest';
import {
  buildAuthenticExam,
  buildBankMatrixExam,
  bankRecordToExamQuestion,
} from '../bankExamAdapter';
import {
  canPenalizeBankRecord,
  classifyBankProblemType,
  isAutoGradableBankRecord,
  isEligibleForScoredExam,
  matchesTeacherEssayConstraint,
} from '../bankEligibility';
import { gradeExamSession } from '../examGrading';
import { sanitizeState } from '../../store/useAppStore';
import { parseBankHtmlLocally } from '../../utils/htmlBankParser';
import { BankRecord } from '../../types/bank';

function makeSyntheticRecord(overrides: Partial<BankRecord>): BankRecord {
  const g = overrides.group ?? 1;
  return {
    id: overrides.id ?? `syn-g${g}`,
    origin: overrides.origin ?? 'word',
    sourceLabel: 'Word',
    group: g,
    originalNumber: overrides.originalNumber ?? g,
    name: overrides.name ?? `Synthetic g${g}`,
    topic: 'Test',
    chapter: g <= 3 || g === 15 || g === 19 ? 'trig' : g <= 5 || g === 13 || g === 17 ? 'seq' : g <= 8 || g === 16 || g === 20 ? 'lim' : 'geom',
    section: g <= 12 ? 'I' : g <= 14 ? 'II' : g <= 18 ? 'III' : 'IV',
    difficulty: 1,
    format: overrides.format ?? 'text',
    rawPromptText: overrides.rawPromptText ?? (g <= 12 ? 'Câu hỏi?\nA. 1\nB. 2\nC. 3\nD. 4' : g <= 14 ? 'Cho dãy số.\na) Ý 1.\nb) Ý 2.\nc) Ý 3.\nd) Ý 4.' : 'Tìm x.'),
    promptParts: overrides.promptParts ?? [{ type: 'text', value: 'Câu hỏi' }],
    stemText: overrides.stemText ?? (g <= 12 ? 'Câu hỏi?' : null),
    options: overrides.options ?? (g <= 12 ? [
      { label: 'A', text: '1' },
      { label: 'B', text: '2' },
      { label: 'C', text: '3' },
      { label: 'D', text: '4' },
    ] : null),
    ref: overrides.ref ?? null,
    mediaUrls: overrides.mediaUrls ?? [],
    originalAnswer: overrides.originalAnswer ?? (g <= 12 ? 'A' : g <= 14 ? 'ĐĐSĐ' : g <= 18 ? '5' : g === 19 ? 'Max 3, min −1' : 'Liên tục'),
    verifiedAnswer: overrides.verifiedAnswer ?? (g <= 12 ? 'A' : g <= 14 ? 'ĐĐSĐ' : g <= 18 ? '5' : g === 19 ? 'Max 3, min −1' : 'Liên tục'),
    reasoning: overrides.reasoning ?? 'Lời giải đã kiểm chứng.',
    flag: null,
    autoOriginal: g <= 12,
    autoGradable: g <= 12,
    verificationStatus: overrides.verificationStatus ?? 'verified',
    verificationMethod: 'synthetic_test',
    correctionNote: null,
    correctedVersion: overrides.correctedVersion ?? null,
    duplicateGroupId: overrides.duplicateGroupId ?? null,
    relatedIds: [],
    generatorHint: null,
    examEligible: overrides.examEligible ?? true,
    isFocusEssay: g >= 19,
  };
}

function makeFullSyntheticExam(prefix: 'exam101' | 'exam102'): BankRecord[] {
  return Array.from({ length: 21 }, (_, idx) => {
    const n = idx + 1;
    // Match real Q16 (CSN=17) / Q17 (Continuity=16) swap
    const g = n === 16 ? 17 : n === 17 ? 16 : n;
    return makeSyntheticRecord({
      id: `${prefix}-q${String(n).padStart(2, '0')}`,
      origin: prefix,
      group: g,
      originalNumber: n,
      correctedVersion: prefix === 'exam101' && n === 21
        ? {
            prompt: 'Bản hiệu chỉnh Q21 (N trung điểm SA).',
            answer: 'a, b đúng',
            reasoning: 'Chứng minh (BMN) ∥ (SCD).',
            note: 'Thay thế ý b gốc lỗi.',
            verified: true,
          }
        : null,
      verificationStatus: prefix === 'exam101' && n === 21 ? 'invalid' : n === 19 ? 'corrected' : 'verified',
      examEligible: !(prefix === 'exam101' && n === 21),
    });
  });
}

async function loadLocalBankIfPresent(): Promise<BankRecord[] | null> {
  try {
    const fsMod = 'node:fs';
    const pathMod = 'node:path';
    const fs = await import(/* @vite-ignore */ fsMod);
    const path = await import(/* @vite-ignore */ pathMod);
    const proc = (globalThis as unknown as { process?: { cwd: () => string } }).process;
    if (!proc) return null;
    const dir = path.resolve(proc.cwd(), '.local-bank', 'bank-data');
    if (!fs.existsSync(path.join(dir, 'manifest.json'))) return null;
    const out: BankRecord[] = [];
    for (const s of ['word', 'pdf', 'exam101', 'exam102']) {
      out.push(...JSON.parse(fs.readFileSync(path.join(dir, `${s}.json`), 'utf8')));
    }
    return out;
  } catch {
    return null;
  }
}

describe('BUG-20, BUG-21 & BUG-22 Regression Suite', () => {
  it('1 & 3. Exam 101 loads authentic exam101-q01..q21 records (never renamed variants)', async () => {
    const local = await loadLocalBankIfPresent();
    const records = local ? local.filter((r) => r.origin === 'exam101') : makeFullSyntheticExam('exam101');
    const built = buildAuthenticExam(records, 'exam101');
    expect(built.ok).toBe(true);
    if (!built.ok) return;
    expect(built.sourceIds).toEqual(Array.from({ length: 21 }, (_, i) => `exam101-q${String(i + 1).padStart(2, '0')}`));
    expect(built.questions.every((q) => !q.id.startsWith('e101-'))).toBe(true);
    // Preserves Q16 CSN & Q17 Continuity ordering
    expect(built.questions[15].topicId).toBe('csn');
    expect(built.questions[16].topicId).toBe('lim_cont');
    // Uses verified corrected version for Exam 101 Q21b
    expect(built.questions[20].correctedNotice).toBeTruthy();
    expect(built.questions[20].subParts?.[1].label).toContain('BMN');
  });

  it('2 & 3. Exam 102 loads authentic exam102-q01..q21 records (never renamed variants)', async () => {
    const local = await loadLocalBankIfPresent();
    const records = local ? local.filter((r) => r.origin === 'exam102') : makeFullSyntheticExam('exam102');
    const built = buildAuthenticExam(records, 'exam102');
    expect(built.ok).toBe(true);
    if (!built.ok) return;
    expect(built.sourceIds).toEqual(Array.from({ length: 21 }, (_, i) => `exam102-q${String(i + 1).padStart(2, '0')}`));
    expect(built.questions.every((q) => !q.id.startsWith('e102-'))).toBe(true);
    // Preserves Q16 CSN & Q17 Continuity ordering
    expect(built.questions[15].topicId).toBe('csn');
    expect(built.questions[16].topicId).toBe('lim_cont');
    // Clarifies Q2 as smallest positive period
    expect(built.questions[1].prompt.toLowerCase()).toContain('dương nhỏ nhất');
  });

  it('4, 5 & 7. Bank exam uses real bank source IDs, only eligible records, and zero mathematical duplicates', async () => {
    const local = await loadLocalBankIfPresent();
    const pool = local ?? [
      ...Array.from({ length: 21 }, (_, i) => makeSyntheticRecord({ id: `word-g${String(i + 1).padStart(2, '0')}-q01`, group: i + 1, duplicateGroupId: i >= 12 ? `ref-${i}` : null })),
      makeSyntheticRecord({ id: 'pdf-dup-13', origin: 'pdf', group: 13, duplicateGroupId: 'ref-12' }),
      makeSyntheticRecord({ id: 'bad-inv', group: 1, verificationStatus: 'invalid', examEligible: false }),
      makeSyntheticRecord({ id: 'bad-amb', group: 4, verificationStatus: 'ambiguous', examEligible: false }),
      makeSyntheticRecord({ id: 'bad-nr', group: 6, verificationStatus: 'needs_review', examEligible: false }),
    ];
    const byId = new Map(pool.map((r) => [r.id, r]));

    for (const seed of [101, 2026, 20261221, 99999]) {
      const built = buildBankMatrixExam(pool, seed);
      expect(built.ok).toBe(true);
      if (!built.ok) continue;
      expect(built.questions.length).toBe(21);
      const dupKeys = new Set<string>();
      for (const q of built.questions) {
        const src = byId.get(q.sourceId!)!;
        expect(src, `Missing source ${q.sourceId}`).toBeTruthy();
        expect(isEligibleForScoredExam(src)).toBe(true);
        expect(['verified', 'corrected']).toContain(src.verificationStatus);
        const key = src.duplicateGroupId || src.id;
        expect(dupKeys.has(key), `Duplicate math key ${key}`).toBe(false);
        dupKeys.add(key);
      }
      if (seed === 20261221 && local) {
        console.log('SAMPLE_BANK_EXAM_IDS:', built.sourceIds.join(', '));
      }
    }
  });

  it('5b. BUG-22: browser-imported HTML records are ALWAYS needs_review, autoGradable: false, examEligible: false', () => {
    const html = '<script>const D=[{"src":"Word","g":1,"i":1,"q":"Test","a":"A","r":"","flag":"","name":"W1","topic":"LG","auto":true}], M={};</script>';
    const parsed = parseBankHtmlLocally(html);
    expect(parsed.length).toBe(1);
    expect(parsed[0].verificationStatus).toBe('needs_review');
    expect(parsed[0].autoGradable).toBe(false);
    expect(parsed[0].examEligible).toBe(false);
    expect(isEligibleForScoredExam(parsed[0])).toBe(false);
    expect(isAutoGradableBankRecord(parsed[0])).toBe(false);
    expect(canPenalizeBankRecord(parsed[0])).toBe(false);
  });

  it('6. Invalid original questions cannot deduct points or fail exam grading', () => {
    const invalidRec = makeSyntheticRecord({
      id: 'word-g03-q03',
      group: 3,
      verificationStatus: 'invalid',
      examEligible: false,
      correctedVersion: null,
    });
    const q = bankRecordToExamQuestion(invalidRec, 3);
    expect(q.isUnscoredOriginal).toBe(true);
    const graded = gradeExamSession({
      examId: 't-inv',
      title: 'Test',
      sourceKind: 'exam101',
      startedAt: 0,
      deadlineAt: 1000,
      submittedAt: 500,
      questions: [q],
      answers: { [q.id]: 'B' },
      flags: {},
      part2ScoringMode: 'linear',
      part4SelfScores: { q19: null, q20: null, q21a: null, q21b: null },
    });
    expect(graded.details[q.id].score).toBe(0);
    expect(graded.details[q.id].correct).toBe(true);
  });

  it('8. Adapter preserves inline PNG promptParts and multi-frame WebP mediaUrls', () => {
    const pngRec = makeSyntheticRecord({
      id: 'word-g04-q01',
      group: 4,
      format: 'inline_png',
      promptParts: [
        { type: 'text', value: 'Tính ' },
        { type: 'img', value: '/bank-media/eq/sample.png', width: 80 },
      ],
    });
    const pngQ = bankRecordToExamQuestion(pngRec, 4);
    expect(pngQ.promptParts?.some((p) => p.type === 'img' && p.value.endsWith('sample.png'))).toBe(true);

    const webpRec = makeSyntheticRecord({
      id: 'pdf-q137',
      origin: 'pdf',
      group: 14,
      format: 'webp',
      mediaUrls: ['/bank-media/webp/frame1.webp', '/bank-media/webp/frame2.webp'],
      verifiedAnswer: 'SĐĐĐ',
    });
    const webpQ = bankRecordToExamQuestion(webpRec, 14);
    expect(webpQ.mediaUrls).toEqual(['/bank-media/webp/frame1.webp', '/bank-media/webp/frame2.webp']);
    expect(webpQ.tfItems?.map((it) => it.answer)).toEqual([false, true, true, true]);
  });

  it('9. Existing localStorage progress survives migration cleanly', () => {
    const migrated = sanitizeState({
      version: 2,
      onboardingDone: true,
      theme: 'dark',
      lastVisited: { tab: 'thi-thu', topicId: 'lim_cont' },
      topicStats: {
        lim_cont: { attempts: 7, correct: 6, streakNoHint: 3, distinctCorrectHashes: ['a', 'b', 'c'], rollingQualifyingHashes: ['a', 'b', 'c'], mastered: true, needsReview: false, completedDrillIds: ['d1'], subTypeStats: {} },
      },
      examHistory: [{ examId: 'old-1', title: 'Đề A', submittedAt: 10, autoScore: 6.5, selfScore: 2.5, allEssaysGraded: true, totalScore: 9, part2ScoringMode: 'linear' }],
    });
    expect(migrated.version).toBe(3);
    expect(migrated.topicStats.lim_cont.mastered).toBe(true);
    expect(migrated.topicStats.lim_cont.correct).toBe(6);
    expect(migrated.examHistory[0].totalScore).toBe(9);
  });

  it('10. Missing bank data produces an honest error message instead of fake generated questions', () => {
    const missing101 = buildAuthenticExam([], 'exam101');
    expect(missing101.ok).toBe(false);
    if (!missing101.ok) expect(missing101.message).toContain('101');

    const missingBank = buildBankMatrixExam([], 123);
    expect(missingBank.ok).toBe(false);
    if (!missingBank.ok) expect(missingBank.message).toContain('ngân hàng');
  });

  it('BUG-23: Exam 102 notice and pre-submission notices do NOT leak Q2 answer', async () => {
    const local = await loadLocalBankIfPresent();
    const records = local ? local.filter((r) => r.origin === 'exam102') : makeFullSyntheticExam('exam102');
    const built = buildAuthenticExam(records, 'exam102');
    expect(built.ok).toBe(true);
    if (!built.ok) return;
    expect(built.notice).toContain('Câu 2 được hiểu là tìm chu kỳ dương nhỏ nhất.');
    expect(built.notice).not.toContain('2π');
    expect(built.notice).not.toContain('T =');
    const q2 = built.questions[1];
    expect(q2.correctedNotice).toBe('Câu 2 được hiểu là tìm chu kỳ dương nhỏ nhất.');
    expect(q2.correctedNotice).not.toContain('2π');
    expect(q2.correctedNotice).not.toContain('T =');
    // Pre-submission notices on corrected Q19 must not leak Max/min/TXĐ answers
    const q19 = built.questions[18];
    expect(q19.correctedNotice ?? '').not.toMatch(/Max|min|TXĐ/i);
  });

  it('BUG-24: 1,000 generated bank exams satisfy Q19 extrema, Q20 continuity, Q21 parallel constraints & dynamic eligible count', async () => {
    const local = await loadLocalBankIfPresent();
    const pool = local ?? [
      ...Array.from({ length: 18 }, (_, i) => makeSyntheticRecord({ id: `word-g${String(i + 1).padStart(2, '0')}-q01`, group: i + 1 })),
      makeSyntheticRecord({ id: 'word-g19-q01', group: 19, verifiedAnswer: 'ℝ ∖ {kπ}', rawPromptText: 'Tìm tập xác định' }),
      makeSyntheticRecord({ id: 'word-g19-q07', group: 19, verifiedAnswer: 'Lẻ', rawPromptText: 'Xét tính chẵn lẻ' }),
      makeSyntheticRecord({ id: 'word-g19-q05', group: 19, verifiedAnswer: '[−3, 1]', rawPromptText: 'Tìm tập giá trị' }),
      makeSyntheticRecord({ id: 'word-g19-q09', group: 19, verifiedAnswer: 'Max 3, min −1', rawPromptText: 'Tìm giá trị lớn nhất, nhỏ nhất' }),
      makeSyntheticRecord({ id: 'word-g20-q01', group: 20, verifiedAnswer: 'Liên tục', rawPromptText: 'Xét tính liên tục tại điểm' }),
      makeSyntheticRecord({ id: 'word-g21-q01', group: 21, verifiedAnswer: 'a, b đúng', rawPromptText: 'a) Chứng minh đường // mp b) Chứng minh 2 mp //' }),
    ];
    const byId = new Map(pool.map((r) => [r.id, r]));
    const expectedEligibleCount = pool.filter((r) => isEligibleForScoredExam(r, { allowVerifiedCorrectedVersion: false })).length;

    const q19Seen = new Set<string>();
    for (let seed = 1; seed <= 1000; seed++) {
      const built = buildBankMatrixExam(pool, seed);
      expect(built.ok).toBe(true);
      if (!built.ok) break;
      expect(built.notice).toContain(`từ ${expectedEligibleCount} bản ghi`);

      const q19 = byId.get(built.questions[18].sourceId!)!;
      const q20 = byId.get(built.questions[19].sourceId!)!;
      const q21 = byId.get(built.questions[20].sourceId!)!;
      expect(classifyBankProblemType(q19), `Seed ${seed} Q19 ${q19.id}`).toBe('trig_extrema');
      expect(matchesTeacherEssayConstraint(q19, 19)).toBe(true);
      expect(classifyBankProblemType(q20), `Seed ${seed} Q20 ${q20.id}`).toBe('continuity_at_point');
      expect(matchesTeacherEssayConstraint(q20, 20)).toBe(true);
      expect(classifyBankProblemType(q21), `Seed ${seed} Q21 ${q21.id}`).toBe('geom_line_and_plane_parallel');
      expect(matchesTeacherEssayConstraint(q21, 21)).toBe(true);
      q19Seen.add(q19.id);
    }

    if (local) {
      // Every selected Q19 from the real audited bank must come from the verified extrema set
      const allowedExtrema = new Set(['word-g19-q09', 'word-g19-q10', 'pdf-q189', 'pdf-q190', 'exam101-q19', 'exam102-q19']);
      for (const id of q19Seen) {
        expect(allowedExtrema.has(id), `Unexpected Q19 ${id}`).toBe(true);
      }
      expect(q19Seen.size).toBeGreaterThanOrEqual(4);
    }

    // Prove eligible count is truly dynamic (not hardcoded)
    const removableIdx = pool.findIndex((r) => r.group === 1 && isEligibleForScoredExam(r));
    if (removableIdx >= 0) {
      const poolMinusOne = pool.filter((_, idx) => idx !== removableIdx);
      const shrunk = buildBankMatrixExam(poolMinusOne, 42);
      expect(shrunk.ok).toBe(true);
      if (shrunk.ok) {
        expect(shrunk.notice).toContain(`từ ${expectedEligibleCount - 1} bản ghi`);
      }
    }
  });

  it('BUG-24 safeguard: unverified correctedVersion and needs_review records cannot enter scored exams', () => {
    const unverifiedCorr = makeSyntheticRecord({
      id: 'bad-corr',
      group: 19,
      verificationStatus: 'invalid',
      examEligible: false,
      correctedVersion: {
        prompt: 'Chưa kiểm chứng',
        answer: 'Max 1, min -1',
        reasoning: 'Chưa kiểm tra độc lập',
        note: 'Draft',
        verified: false,
      },
    });
    expect(isEligibleForScoredExam(unverifiedCorr, { allowVerifiedCorrectedVersion: true })).toBe(false);

    const verifiedCorr = makeSyntheticRecord({
      id: 'ok-corr',
      group: 21,
      verificationStatus: 'invalid',
      examEligible: false,
      correctedVersion: {
        prompt: 'Đã kiểm chứng',
        answer: 'a, b đúng',
        reasoning: 'Chứng minh đầy đủ bằng tọa độ và hình tổng hợp.',
        note: 'Đã xác minh',
        verified: true,
      },
    });
    expect(isEligibleForScoredExam(verifiedCorr, { allowVerifiedCorrectedVersion: false })).toBe(false);
    expect(isEligibleForScoredExam(verifiedCorr, { allowVerifiedCorrectedVersion: true })).toBe(true);

    // Authentic Exam 101 must also reject unverified correctedVersion for q21
    const syn101 = makeFullSyntheticExam('exam101').map((r) =>
      r.id === 'exam101-q21' && r.correctedVersion
        ? { ...r, correctedVersion: { ...r.correctedVersion, verified: false } }
        : r
    );
    const builtUnverified = buildAuthenticExam(syn101, 'exam101');
    expect(builtUnverified.ok).toBe(true);
    if (builtUnverified.ok) {
      expect(builtUnverified.questions[20].isUnscoredOriginal).toBe(true);
      expect(builtUnverified.questions[20].correctedNotice).toBeUndefined();
    }
  });
});
