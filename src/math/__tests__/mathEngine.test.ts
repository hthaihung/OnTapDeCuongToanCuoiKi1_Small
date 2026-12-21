import { describe, expect, it } from 'vitest';
import { BANK_CORRECTIONS } from '../../data/bankCorrections';
import { EXAM_A_QUESTIONS } from '../../data/examA';
import { FLASHCARDS } from '../../data/flashcards';
import { LESSONS } from '../../data/lessons';
import { sanitizeState } from '../../store/useAppStore';
import { parseBankHtmlLocally } from '../../utils/htmlBankParser';
import {
  CHAPTER_WEIGHTS,
  EXAM_TIMELINE_90,
  FORMAT_MATRIX,
  QUESTION_MAP,
  SCHEDULE_240,
  SCHEDULE_480,
} from '../../data/matrix';
import { clampSelfScore, getQuestionCompletion, gradeExamSession } from '../examGrading';
import {
  formatAnswerCheck,
  generateCscQuestion,
  generateCsnQuestion,
  generateGeomQuestion,
  generateGtlnQuestion,
  generateLimContQuestion,
  generateTrigQuestion,
  generateVariantExam,
  seededRng,
} from '../generators';
import {
  buildScene121,
  buildSceneExamA21,
  buildSceneTetraRatio,
  isValidTriangle,
  vSub,
} from '../geometry3d';
import { GEOMETRY_TEMPLATES, verifyTemplateGeometry } from '../geometryTemplates';
import { gradeAnswer } from '../grading';
import { validateLatexText } from '../latexFormat';
import {
  answersEquivalent,
  mathEquivKey,
  parseExactRationalExpr,
  parseIndependentPair,
  parseNumericAnswer,
} from '../parser';
import { eqRat, rat } from '../rational';
import { computeAnalyticalTrigExtrema, evalTrigFunc } from '../trigExtrema';
import { solveTrigRoots, solveTrigRootUnion } from '../trigRoots';

describe('Matrix & Schedule Totals', () => {
  it('matches 21 questions, 28 commands, 10 points', () => {
    expect(FORMAT_MATRIX.reduce((s, r) => s + r.points, 0)).toBe(10);
    expect(FORMAT_MATRIX.reduce((s, r) => s + r.commands, 0)).toBe(28);
    expect(QUESTION_MAP.reduce((s, r) => s + r.points, 0)).toBeCloseTo(10, 6);
  });

  it('chapter weights and schedules sum to exact totals', () => {
    expect(CHAPTER_WEIGHTS.reduce((s, c) => s + c.points, 0)).toBeCloseTo(10, 6);
    expect(CHAPTER_WEIGHTS.reduce((s, c) => s + c.percent, 0)).toBeCloseTo(100, 6);
    expect(SCHEDULE_480.reduce((s, x) => s + x.minutes, 0)).toBe(480);
    expect(SCHEDULE_240.reduce((s, x) => s + x.minutes, 0)).toBe(240);
    expect(EXAM_TIMELINE_90.reduce((s, x) => s + x.duration, 0)).toBe(90);
  });
});

describe('BUG-04: Expression Parser Precedence & Safety (Zero eval)', () => {
  it('enforces exact mathematical operator precedence and associativity', () => {
    expect(parseNumericAnswer('-2^2')).toBe(-4);
    expect(parseNumericAnswer('(-2)^2')).toBe(4);
    expect(parseNumericAnswer('-3^2')).toBe(-9);
    expect(parseNumericAnswer('(-3)^2')).toBe(9);
    expect(parseNumericAnswer('2^-2')).toBeCloseTo(0.25, 12);
    expect(parseNumericAnswer('2^3^2')).toBe(512);
    expect(parseNumericAnswer('-(2+3)^2')).toBe(-25);
    expect(parseNumericAnswer('-(-3)^2')).toBe(-9);
    expect(parseNumericAnswer('2pi')).toBeCloseTo(2 * Math.PI, 12);
    expect(parseNumericAnswer('2(pi/3)')).toBeCloseTo((2 * Math.PI) / 3, 12);
    expect(parseNumericAnswer('sqrt(16)')).toBe(4);
    expect(parseNumericAnswer('√16')).toBe(4);
    expect(parseNumericAnswer('0,5')).toBe(0.5);
    expect(parseNumericAnswer('−5/2')).toBe(-2.5);
    const oneThird = parseExactRationalExpr('1/3');
    expect(oneThird).not.toBeNull();
    expect(eqRat(oneThird!, rat(1, 3))).toBe(true);
  });

  it('rejects invalid arithmetic, ambiguous whitespace numbers, complex roots, and JS injection', () => {
    expect(parseNumericAnswer('2 56')).toBeNull();
    expect(parseNumericAnswer('2 1/3')).toBeNull();
    expect(parseNumericAnswer('3 .5')).toBeNull();
    expect(parseNumericAnswer('3. 5')).toBeNull();
    // Valid whitespace around operators and symbols stays accepted
    expect(parseNumericAnswer('2 + 3')).toBe(5);
    expect(parseNumericAnswer('1 / 3')).toBeCloseTo(1 / 3, 12);
    expect(parseNumericAnswer('2 pi')).toBeCloseTo(2 * Math.PI, 12);
    expect(parseNumericAnswer('( 1 + 2 ) / 3')).toBe(1);
    expect(parseNumericAnswer('- 2 ^ 2')).toBe(-4);
    expect(parseNumericAnswer('sqrt( 16 )')).toBe(4);
    expect(parseNumericAnswer('1/0')).toBeNull();
    expect(parseNumericAnswer('sqrt(-1)')).toBeNull();
    expect(parseNumericAnswer('(-2)^0.5')).toBeNull();
    expect(parseNumericAnswer('0^0')).toBeNull();
    expect(parseNumericAnswer('process.exit(1)')).toBeNull();
    expect(parseNumericAnswer('alert(1)')).toBeNull();
  });

  it('produces canonical variantHash for MN-only Thales vs perimeter and diverse Q14 patterns', () => {
    // Find two MN-only problems with same (p/q, AB) -> must share identical variantHash
    const mnHashes = new Map<string, Set<string>>();
    const perimHashes = new Map<string, Set<string>>();
    const q14Patterns = new Set<string>();

    for (let s = 1; s <= 400; s++) {
      const g = generateGeomQuestion(seededRng(s), 'thales');
      const m = g.meta!;
      if (!m.askPerim) {
        const key = `${m.p}/${m.q}:${m.AB}`;
        if (!mnHashes.has(key)) mnHashes.set(key, new Set());
        mnHashes.get(key)!.add(g.variantHash);
      } else {
        const key = `${m.p}/${m.q}:${m.AB}:${Math.min(Number(m.SA), Number(m.SB))}:${Math.max(Number(m.SA), Number(m.SB))}`;
        if (!perimHashes.has(key)) perimHashes.set(key, new Set());
        perimHashes.get(key)!.add(g.variantHash);
      }

      const tf = generateGeomQuestion(seededRng(s * 17), 'tf14');
      q14Patterns.add(String(tf.meta!.truths));
    }

    for (const [k, set] of mnHashes) {
      expect(set.size, `MN-only hash varied for ${k}`).toBe(1);
    }
    for (const [k, set] of perimHashes) {
      expect(set.size, `Perimeter hash varied for ${k}`).toBe(1);
    }
    // Concrete Q14 geometry T/F must no longer be stuck on a single T,F,T,T pattern
    expect(q14Patterns.size).toBeGreaterThanOrEqual(8);
  });

  it('BUG-17: Q1 uses valid identity wording instead of universal-false quantifier', () => {
    let sawIdentityPrompt = false;
    for (let s = 1; s <= 100; s++) {
      const q1 = generateVariantExam(s)[0];
      expect(q1.prompt).not.toMatch(/SAI.*với mọi|sai với mọi/i);
      if (q1.prompt.includes('không phải là một hằng đẳng thức lượng giác')) {
        sawIdentityPrompt = true;
      }
    }
    expect(sawIdentityPrompt).toBe(true);
  });

  it('BUG-18: Q20 radical_discont seed 15 metadata agrees with rendered f(4)=1/4 and limit=1/8', () => {
    const q20 = generateVariantExam(15)[19];
    const m = q20.meta!;
    expect(m.q20Mode).toBe('radical_discont');
    expect(m.a).toBe(4);
    expect(Number(m.fValNum) / Number(m.fValDen)).toBeCloseTo(0.25, 12);
    expect(Number(m.limNum) / Number(m.limDen)).toBeCloseTo(0.125, 12);
    expect(m.continuous).toBe(false);
    expect(q20.prompt).toContain('\\frac{1}{4}');
    expect(q20.solution).toContain('gián đoạn');
  });
});

describe('BUG-03 & BUG-09: Strict Typed Grading & Independent Pair Parsing', () => {
  it('rejects 6.009, 3.009, 256.009, 30.009 on Exam A short answers', () => {
    const q15 = EXAM_A_QUESTIONS.find((q) => q.number === '15')!;
    const q16 = EXAM_A_QUESTIONS.find((q) => q.number === '16')!;
    const q17 = EXAM_A_QUESTIONS.find((q) => q.number === '17')!;
    const q18 = EXAM_A_QUESTIONS.find((q) => q.number === '18')!;

    expect(gradeAnswer('6.009', q15.answerSpec!).correct).toBe(false);
    expect(gradeAnswer('6', q15.answerSpec!).correct).toBe(true);
    expect(gradeAnswer('3.009', q16.answerSpec!).correct).toBe(false);
    expect(gradeAnswer('3', q16.answerSpec!).correct).toBe(true);
    expect(gradeAnswer('256.009', q17.answerSpec!).correct).toBe(false);
    expect(gradeAnswer('256', q17.answerSpec!).correct).toBe(true);
    expect(gradeAnswer('256 triệu đồng', q17.answerSpec!).correct).toBe(true);
    expect(gradeAnswer('30.009', q18.answerSpec!).correct).toBe(false);
    expect(gradeAnswer('30 cm', q18.answerSpec!).correct).toBe(true);
    expect(gradeAnswer('30 m', q18.answerSpec!).correct).toBe(false);
  });

  it('supports equivalent fractions, pi multiples, rounded decimals, and rejects approximations for exact pi', () => {
    expect(gradeAnswer('2/4', { type: 'exact_rational', value: '1/2' }).correct).toBe(true);
    expect(gradeAnswer('0,5', { type: 'exact_rational', value: '1/2' }).correct).toBe(true);
    expect(gradeAnswer('0.501', { type: 'exact_rational', value: '1/2' }).correct).toBe(false);
    expect(gradeAnswer('pi/2', { type: 'exact_pi_multiple', coeff: rat(1, 2) }).correct).toBe(true);
    expect(gradeAnswer('π/2', { type: 'exact_pi_multiple', coeff: rat(1, 2) }).correct).toBe(true);
    expect(gradeAnswer('1.57', { type: 'exact_pi_multiple', coeff: rat(1, 2) }).correct).toBe(false);
    expect(gradeAnswer('285', { type: 'rounded_decimal', exactValue: 284.765625, decimals: 0 }).correct).toBe(true);
    expect(gradeAnswer('285.009', { type: 'rounded_decimal', exactValue: 284.765625, decimals: 0 }).correct).toBe(false);
    expect(answersEquivalent('1/4', '0,25')).toBe(true);
  });

  it('parses independent pair inputs safely with Vietnamese commas & expressions (BUG-09)', () => {
    expect(parseIndependentPair('3,0', '2,0')).toEqual([3, 2]);
    expect(parseIndependentPair('(1+2)', '(3-1)')).toEqual([3, 2]);
    expect(parseIndependentPair('-0,5', '1/2')).toEqual([-0.5, 0.5]);
    const piPair = parseIndependentPair('pi/2', '3pi/2')!;
    expect(piPair[0]).toBeCloseTo(Math.PI / 2, 12);
    expect(piPair[1]).toBeCloseTo((3 * Math.PI) / 2, 12);
    expect(
      gradeAnswer(['3,0', '2,0'], {
        type: 'ordered_pair',
        first: { type: 'exact_integer', value: 3 },
        second: { type: 'exact_integer', value: 2 },
      }).correct
    ).toBe(true);
  });
});

describe('BUG-01, BUG-02, BUG-05, BUG-06, BUG-10 Regression Tests', () => {
  it('BUG-01: paramQuad roots strictly satisfy the original equation', () => {
    const rng = seededRng(1);
    for (let i = 0; i < 100; i++) {
      const q = generateLimContQuestion(rng, 'paramQuad');
      const m = q.meta!;
      const r1 = Number(m.r1);
      const r2 = Number(m.r2);
      const bCoef = Number(m.bCoef);
      const cCoef = Number(m.cCoef);
      const limVal = Number(m.limVal);
      expect(r1).not.toBe(r2);
      expect(r1 * r1 + bCoef * r1 + cCoef).toBe(limVal);
      expect(r2 * r2 + bCoef * r2 + cCoef).toBe(limVal);
      expect(r1 + r2).toBe(Number(m.sumRoots));
      // Verify discriminant > 0 for the reduced equation m^2 + b*m + (c - limVal) = 0
      const disc = bCoef * bCoef - 4 * (cCoef - limVal);
      expect(disc).toBeGreaterThan(0);
    }
  });

  it('BUG-02: rejects degenerate/impossible triangles (12, 20, 8) and (12, 6, 4)', () => {
    expect(isValidTriangle(12, 20, 8)).toBe(false);
    expect(isValidTriangle(12, 6, 4)).toBe(false);
    expect(isValidTriangle(18, 15, 12)).toBe(true);
    const rng = seededRng(2);
    for (let i = 0; i < 100; i++) {
      const q = generateGeomQuestion(rng, 'thales');
      const m = q.meta!;
      expect(isValidTriangle(Number(m.AB), Number(m.SA), Number(m.SB))).toBe(true);
      expect(isValidTriangle(Number(m.MN), Number(m.SM), Number(m.SN))).toBe(true);
    }
  });

  it('BUG-05: semantic MCQ deduplication catches 1/2 = 2/4 = 0.5 = 0,5 and regression seeds 13, 257 have 4 options', () => {
    expect(mathEquivKey('$1/2$')).toBe(mathEquivKey('$2/4$'));
    expect(mathEquivKey('$0.5$')).toBe(mathEquivKey('$0,5$'));
    expect(mathEquivKey('$1/2$')).toBe(mathEquivKey('$0,5$'));
    for (const seed of [1, 2, 3, 13, 257]) {
      const ex = generateVariantExam(seed);
      for (const q of ex.filter((x) => x.kind === 'mcq')) {
        expect(q.choices?.length).toBe(4);
        const keys = new Set(q.choices!.map((c) => mathEquivKey(c.label)));
        expect(keys.size).toBe(4);
        expect(q.choices!.filter((c) => c.correct).length).toBe(1);
      }
    }
  });

  it('BUG-06: CSN hint never claims odd exponent yields negative when q > 0', () => {
    for (let s = 1; s <= 40; s++) {
      const q = generateCsnQuestion(seededRng(s), 'un');
      const qVal = Number(q.meta!.q);
      if (qVal > 0) {
        expect(q.hints[2]).toContain('luôn dương');
      }
    }
  });

  it('BUG-10: GTLN mix mode has balanced valid LaTeX', () => {
    for (let s = 1; s <= 20; s++) {
      const q = generateGtlnQuestion(seededRng(s), 'mix');
      for (const text of [q.prompt, ...q.hints, ...q.solutionSteps]) {
        expect(validateLatexText(text).ok).toBe(true);
      }
    }
  });
});

describe('BUG-11: Analytical Trig Extrema Solver', () => {
  it('finds exact extrema matching f(x) to machine precision', () => {
    const input = {
      fn: 'sin' as const,
      a: -3,
      b: 2,
      c: Math.PI / 3,
      d: 5,
      squared: false,
      domainStart: 0,
      domainEnd: 2 * Math.PI,
    };
    const res = computeAnalyticalTrigExtrema(input);
    expect(res.minVal).toBeCloseTo(2, 10);
    expect(res.maxVal).toBeCloseTo(8, 10);
    for (const p of res.minPoints) {
      expect(evalTrigFunc(input, p.x)).toBeCloseTo(res.minVal, 10);
    }
    for (const p of res.maxPoints) {
      expect(evalTrigFunc(input, p.x)).toBeCloseTo(res.maxVal, 10);
    }
  });

  it('handles narrow domain [0, pi/6] and constant b = 0 accurately', () => {
    const narrow = computeAnalyticalTrigExtrema({
      fn: 'sin', a: 4, b: 1, c: 0, d: -1, squared: false, domainStart: 0, domainEnd: Math.PI / 6,
    });
    expect(narrow.minVal).toBeCloseTo(-1, 10);
    expect(narrow.maxVal).toBeCloseTo(1, 10);

    const constant = computeAnalyticalTrigExtrema({
      fn: 'sin', a: -3, b: 0, c: Math.PI / 3, d: 5, squared: false, domainStart: 0, domainEnd: 2 * Math.PI,
    });
    expect(constant.isConstant).toBe(true);
    expect(constant.minVal).toBeCloseTo(constant.maxVal, 10);
  });
});

describe('BUG-13 & BUG-15: Exam Completion & Clamped Scoring', () => {
  it('distinguishes unanswered, partial, and completed True/False questions', () => {
    const q13 = EXAM_A_QUESTIONS.find((q) => q.number === '13')!;
    expect(getQuestionCompletion(q13, undefined)).toBe('unanswered');
    expect(getQuestionCompletion(q13, { a: true })).toBe('partial');
    expect(getQuestionCompletion(q13, { a: true, b: false, c: true, d: false })).toBe('completed');
  });

  it('clamps self-scores and leaves total null until essays are graded', () => {
    expect(clampSelfScore('q19', 2)).toBe(1);
    expect(clampSelfScore('q21a', 1)).toBe(0.5);
    expect(clampSelfScore('q20', -0.5)).toBe(0);

    const graded = gradeExamSession({
      examId: 't1',
      title: 'Test',
      sourceKind: 'examA',
      startedAt: 0,
      deadlineAt: 1000,
      submittedAt: 500,
      questions: EXAM_A_QUESTIONS,
      answers: { 'ea-1': 'B', 'ea-15': '6' },
      flags: {},
      part2ScoringMode: 'linear',
      part4SelfScores: { q19: null, q20: null, q21a: null, q21b: null },
    });
    expect(graded.autoScore).toBe(0.75);
    expect(graded.selfScore).toBeNull();
    expect(graded.totalScore).toBeNull();
    expect(graded.allEssaysGraded).toBe(false);
  });
});

describe('All 10 Q21 Geometry Templates & Legacy Scenes', () => {
  it('verifies all 10 templates pass 3D vector parallelism and distinct-plane checks', () => {
    expect(GEOMETRY_TEMPLATES.length).toBe(10);
    for (const tpl of GEOMETRY_TEMPLATES) {
      const check = verifyTemplateGeometry(tpl);
      expect(check.errors, `Template ${tpl.id} failed`).toEqual([]);
      expect(validateLatexText(tpl.prompt).ok).toBe(true);
      expect(validateLatexText(tpl.partASolution).ok).toBe(true);
      expect(validateLatexText(tpl.partBSolution).ok).toBe(true);
    }
  });

  it('keeps Bài 1.21 and Đề A Câu 21 distinct and supports tetrahedron 8.21 trap', () => {
    const s121 = buildScene121('partA');
    const sEA = buildSceneExamA21('partA');
    expect(s121.points.D.x).toBe(1);
    expect(sEA.points.D.x).toBe(0);
    const mn = vSub(s121.points.N, s121.points.M);
    const ad = vSub(s121.points.D, s121.points.A);
    expect(mn.x / ad.x).toBeCloseTo(0.5, 6);
    expect(buildSceneTetraRatio(1 / 3, true).caption).toContain('KHÔNG song song');
  });
});

describe('Trig Solver & Static Content LaTeX Audit (KaTeX throwOnError)', () => {
  it('solves trig roots exactly and rejects unsupported values', () => {
    expect(
      solveTrigRoots({ fn: 'sin', k: 2, phase: rat(0), value: '0', left: rat(0), right: rat(3), leftClosed: true, rightClosed: true }).count
    ).toBe(7);
    expect(
      solveTrigRoots({ fn: 'sin', k: 2, phase: rat(0), value: '0', left: rat(0), right: rat(3), leftClosed: false, rightClosed: false }).count
    ).toBe(5);
    expect(
      solveTrigRoots({ fn: 'sin', k: 3, phase: rat(0), value: '0', left: rat(0), right: rat(2), leftClosed: true, rightClosed: false }).count
    ).toBe(6);
    expect(
      solveTrigRootUnion([
        { fn: 'sin', k: 1, phase: rat(0), value: '1', left: rat(0), right: rat(2), leftClosed: true, rightClosed: true },
        { fn: 'sin', k: 1, phase: rat(0), value: '1/2', left: rat(0), right: rat(2), leftClosed: true, rightClosed: true },
      ]).count
    ).toBe(3);
    expect(() =>
      solveTrigRoots({ fn: 'sin', k: 1, phase: rat(0), value: 'sqrt3', left: rat(0), right: rat(2), leftClosed: true, rightClosed: true })
    ).toThrow();
  });

  it('validates all Exam A questions, lessons, drills, and flashcards with strict KaTeX', () => {
    const failures: string[] = [];
    const check = (label: string, text: string) => {
      const r = validateLatexText(text);
      if (!r.ok) failures.push(`${label}: ${r.errors.join(' | ')}`);
    };

    for (const q of EXAM_A_QUESTIONS) {
      check(`examA-${q.number}-prompt`, q.prompt);
      check(`examA-${q.number}-sol`, q.solution);
      q.choices?.forEach((c) => check(`examA-${q.number}-c-${c.id}`, c.label));
      q.tfItems?.forEach((t) => {
        check(`examA-${q.number}-tf-${t.id}`, t.statement);
        check(`examA-${q.number}-tfr-${t.id}`, t.reason);
      });
    }
    for (const fc of FLASHCARDS) {
      check(`fc-${fc.id}-front`, fc.front);
      check(`fc-${fc.id}-back`, fc.back);
      if (fc.tip) check(`fc-${fc.id}-tip`, fc.tip);
    }
    for (const l of LESSONS) {
      check(`lesson-${l.id}-goal`, l.goal);
      l.fixedDrills.forEach((d) => {
        check(`drill-${d.id}-prompt`, d.prompt);
        check(`drill-${d.id}-sol`, d.solution);
        // Verify every fixed drill accepts its own canonical answer
        const input = d.kind === 'pair' && d.expectedPair ? d.expectedPair : d.expected;
        expect(gradeAnswer(input, d.answerSpec).correct, `Drill ${d.id} failed self-grade`).toBe(true);
      });
    }
    expect(failures).toEqual([]);
  });
});

describe('Exam A Answer Key (Section 10)', () => {
  it('preserves exact verified answer key for all 21 questions', () => {
    const p1: Record<string, string> = {
      '1': 'B', '2': 'C', '3': 'A', '4': 'D', '5': 'B', '6': 'A',
      '7': 'C', '8': 'D', '9': 'B', '10': 'C', '11': 'A', '12': 'D',
    };
    for (const [num, key] of Object.entries(p1)) {
      const q = EXAM_A_QUESTIONS.find((x) => x.number === num)!;
      expect(q.choices!.filter((c) => c.correct).map((c) => c.id)).toEqual([key]);
    }
    expect(EXAM_A_QUESTIONS.find((x) => x.number === '13')!.tfItems!.map((i) => i.answer)).toEqual([true, false, true, false]);
    expect(EXAM_A_QUESTIONS.find((x) => x.number === '14')!.tfItems!.map((i) => i.answer)).toEqual([true, false, true, false]);
    expect(EXAM_A_QUESTIONS.find((x) => x.number === '15')!.expectedAnswer).toBe('6');
    expect(EXAM_A_QUESTIONS.find((x) => x.number === '16')!.expectedAnswer).toBe('3');
    expect(EXAM_A_QUESTIONS.find((x) => x.number === '17')!.expectedAnswer).toBe('256');
    expect(EXAM_A_QUESTIONS.find((x) => x.number === '18')!.expectedAnswer).toBe('30');
    expect(formatAnswerCheck(generateCscQuestion(seededRng(1), 'un'), '999999').correct).toBe(false);
    expect(formatAnswerCheck(generateTrigQuestion(seededRng(1), 'period'), 'bad').correct).toBe(false);
  });
});

describe('Upgrade Pass: Bank, v2->v3 Migration, Q19 & 10 Geometry Templates', () => {
  it('migrates v2 state safely to v3 without losing student progress', () => {
    const v2 = {
      version: 2,
      onboardingDone: true,
      selectedTrack: 'on-gap',
      warmupCompleted: true,
      theme: 'dark',
      lastVisited: { tab: 'chuyen-de', topicId: 'geom' },
      topicStats: {
        csc: {
          attempts: 5,
          correct: 4,
          streakNoHint: 2,
          distinctCorrectHashes: ['h1', 'h2'],
          rollingQualifyingHashes: ['h1', 'h2'],
          mastered: false,
          needsReview: false,
          completedDrillIds: ['d1'],
          subTypeStats: {},
        },
      },
      examHistory: [{ examId: 'e1', title: 'Đề A', submittedAt: 1000, autoScore: 6, selfScore: 2, allEssaysGraded: true, totalScore: 8, part2ScoringMode: 'linear' }],
    };
    const migrated = sanitizeState(v2);
    expect(migrated.version).toBe(3);
    expect(migrated.theme).toBe('dark');
    expect(migrated.topicStats.csc.correct).toBe(4);
    expect(migrated.topicStats.csc.completedDrillIds).toEqual(['d1']);
    expect(migrated.examHistory.length).toBe(1);
    expect(migrated.bankProgress).toEqual({});
    expect(migrated.lastBankQuestionId).toBeNull();
    expect(migrated.studyMinutesTotal).toBe(0);
    expect(migrated.guidedStepByTopic).toEqual({});
  });

  it('verifies all 10 3D geometry templates including triangular_prism and parallelepiped', () => {
    expect(GEOMETRY_TEMPLATES.length).toBe(10);
    const ids = GEOMETRY_TEMPLATES.map((t) => t.id);
    expect(ids).toContain('triangular_prism');
    expect(ids).toContain('parallelepiped');
    for (const tpl of GEOMETRY_TEMPLATES) {
      expect(verifyTemplateGeometry(tpl).ok, `Template ${tpl.id} failed geometry check`).toBe(true);
    }
  });

  it('verifies new Q19 double_angle and quad_sin modes independently with valid LaTeX', () => {
    const rng = seededRng(2026);
    for (let i = 0; i < 60; i++) {
      const qDbl = generateGtlnQuestion(rng, 'double_angle');
      const k = Number(qDbl.meta!.k);
      const d = Number(qDbl.meta!.d);
      let empMin = Infinity;
      let empMax = -Infinity;
      for (let s = 0; s <= 1000; s++) {
        const x = (s / 1000) * 2 * Math.PI;
        const y = 2 * k * Math.sin(x) * Math.cos(x) + d;
        if (y < empMin) empMin = y;
        if (y > empMax) empMax = y;
      }
      expect(Math.abs(Number(qDbl.expectedPair![0]) - empMin)).toBeLessThan(1e-2);
      expect(Math.abs(Number(qDbl.expectedPair![1]) - empMax)).toBeLessThan(1e-2);
      expect(validateLatexText(qDbl.prompt).errors).toEqual([]);
      for (const step of qDbl.solutionSteps) expect(validateLatexText(step).errors).toEqual([]);

      const qQuad = generateGtlnQuestion(rng, 'quad_sin');
      const a = Number(qQuad.meta!.a);
      const bCoef = Number(qQuad.meta!.bCoef);
      const cCoef = Number(qQuad.meta!.cCoef);
      const fn = String(qQuad.meta!.fn);
      let qMin = Infinity;
      let qMax = -Infinity;
      for (let s = 0; s <= 1000; s++) {
        const x = (s / 1000) * 2 * Math.PI;
        const t = fn === 'sin' ? Math.sin(x) : Math.cos(x);
        const y = a * t * t + bCoef * t + cCoef;
        if (y < qMin) qMin = y;
        if (y > qMax) qMax = y;
      }
      expect(Math.abs(Number(qQuad.expectedPair![0]) - qMin)).toBeLessThan(1e-2);
      expect(Math.abs(Number(qQuad.expectedPair![1]) - qMax)).toBeLessThan(1e-2);
      expect(validateLatexText(qQuad.prompt).errors).toEqual([]);
      for (const step of qQuad.solutionSteps) expect(validateLatexText(step).errors).toEqual([]);
    }
  });

  it('safely parses HTML bank fixture without eval and checks BANK_CORRECTIONS invariants', () => {
    const sampleHtml = '<script>const D=[{"src":"Word","g":2,"i":1,"q":"Tập xác định của cos x","a":"D","r":"ℝ","flag":"","name":"Word · 2 · 1","topic":"Hàm lượng giác","auto":true}], M={};</script>';
    const parsed = parseBankHtmlLocally(sampleHtml);
    expect(parsed.length).toBe(1);
    expect(parsed[0].id).toBe('word-g02-q01');
    expect(parsed[0].verificationStatus).toBe('needs_review');

    // Invalid records must never be exam-eligible
    for (const entry of Object.values(BANK_CORRECTIONS)) {
      if (entry.status === 'invalid') {
        expect(entry.examEligible, `${entry.id} is invalid so must not be examEligible`).toBe(false);
      }
    }
    expect(BANK_CORRECTIONS['word-g04-q10'].status).toBe('ambiguous');
    expect(BANK_CORRECTIONS['word-g04-q10'].examEligible).toBe(false);
    expect(BANK_CORRECTIONS['exam101-q21'].status).toBe('invalid');
    expect(BANK_CORRECTIONS['pdf-q200'].verifiedAnswer).toContain('237');
  });
});
