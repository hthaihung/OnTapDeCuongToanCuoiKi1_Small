import { describe, expect, it } from 'vitest';
import { EXAM_A_QUESTIONS } from '../../data/examA';
import {
  CHAPTER_WEIGHTS,
  EXAM_TIMELINE_90,
  FORMAT_MATRIX,
  QUESTION_MAP,
  SCHEDULE_240,
  SCHEDULE_480,
} from '../../data/matrix';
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
import { buildScene121, buildSceneExamA21, buildSceneTetraRatio, vSub } from '../geometry3d';
import { answersEquivalent, parseNumericAnswer, parsePairAnswer } from '../parser';
import { rat } from '../rational';
import { solveTrigRoots } from '../trigRoots';

describe('Matrix & Schedule Totals', () => {
  it('matches 21 questions, 28 commands, 10 points', () => {
    const totalPoints = FORMAT_MATRIX.reduce((s, r) => s + r.points, 0);
    const totalCommands = FORMAT_MATRIX.reduce((s, r) => s + r.commands, 0);
    expect(totalPoints).toBe(10);
    expect(totalCommands).toBe(28);
    expect(QUESTION_MAP.reduce((s, r) => s + r.points, 0)).toBeCloseTo(10, 6);
  });

  it('chapter weights sum to 10 points and 100%', () => {
    expect(CHAPTER_WEIGHTS.reduce((s, c) => s + c.points, 0)).toBeCloseTo(10, 6);
    expect(CHAPTER_WEIGHTS.reduce((s, c) => s + c.percent, 0)).toBeCloseTo(100, 6);
  });

  it('schedules sum to 480, 240, and 90 minutes', () => {
    expect(SCHEDULE_480.reduce((s, x) => s + x.minutes, 0)).toBe(480);
    expect(SCHEDULE_240.reduce((s, x) => s + x.minutes, 0)).toBe(240);
    expect(EXAM_TIMELINE_90.reduce((s, x) => s + x.duration, 0)).toBe(90);
  });
});

describe('Exam A Answer Key Verification (Section 10)', () => {
  it('contains exactly 21 questions summing to 10 points', () => {
    expect(EXAM_A_QUESTIONS.length).toBe(21);
    expect(EXAM_A_QUESTIONS.reduce((s, q) => s + q.maxScore, 0)).toBeCloseTo(10, 6);
  });

  it('matches Section 10 key for Phần I, II, III', () => {
    const p1Expected: Record<string, string> = {
      '1': 'B', '2': 'C', '3': 'A', '4': 'D', '5': 'B', '6': 'A',
      '7': 'C', '8': 'D', '9': 'B', '10': 'C', '11': 'A', '12': 'D',
    };
    for (const [num, key] of Object.entries(p1Expected)) {
      const q = EXAM_A_QUESTIONS.find((x) => x.number === num)!;
      const correct = q.choices!.filter((c) => c.correct);
      expect(correct.length).toBe(1);
      expect(correct[0].id).toBe(key);
    }

    const q13 = EXAM_A_QUESTIONS.find((x) => x.number === '13')!;
    expect(q13.tfItems!.map((i) => i.answer)).toEqual([true, false, true, false]);

    const q14 = EXAM_A_QUESTIONS.find((x) => x.number === '14')!;
    expect(q14.tfItems!.map((i) => i.answer)).toEqual([true, false, true, false]);

    expect(EXAM_A_QUESTIONS.find((x) => x.number === '15')!.expectedAnswer).toBe('6');
    expect(EXAM_A_QUESTIONS.find((x) => x.number === '16')!.expectedAnswer).toBe('3');
    expect(EXAM_A_QUESTIONS.find((x) => x.number === '17')!.expectedAnswer).toBe('256');
    expect(EXAM_A_QUESTIONS.find((x) => x.number === '18')!.expectedAnswer).toBe('30');
  });
});

describe('Safe Parser (Zero eval)', () => {
  it('handles Vietnamese commas, dots, fractions, unicode minus, pi, sqrt', () => {
    expect(parseNumericAnswer('2,5')).toBeCloseTo(2.5, 6);
    expect(parseNumericAnswer('2.5')).toBeCloseTo(2.5, 6);
    expect(parseNumericAnswer('−5/2')).toBeCloseTo(-2.5, 6);
    expect(parseNumericAnswer('pi/8')).toBeCloseTo(Math.PI / 8, 6);
    expect(parseNumericAnswer('−5π/12')).toBeCloseTo((-5 * Math.PI) / 12, 6);
    expect(parseNumericAnswer('sqrt(9)/2')).toBeCloseTo(1.5, 6);
    expect(answersEquivalent('1/4', '0,25')).toBe(true);
    expect(answersEquivalent('pi/2', 'π/2')).toBe(true);
    expect(parsePairAnswer('-3; 7')).toEqual([-3, 7]);
    expect(parsePairAnswer('(-3, 1)')).toEqual([-3, 1]);
  });

  it('rejects arbitrary JS payloads safely', () => {
    expect(parseNumericAnswer('process.exit(1)')).toBeNull();
    expect(parseNumericAnswer('alert(1)')).toBeNull();
    expect(parseNumericAnswer('1/0')).toBeNull();
  });
});

describe('Exact Rational Trigonometric Root Counting', () => {
  it('matches Section 6 examples: 7 roots on [0, 3pi] and 5 roots on (0, 3pi)', () => {
    const closed = solveTrigRoots({
      fn: 'sin', k: 2, phase: rat(0), value: '0',
      left: rat(0), right: rat(3), leftClosed: true, rightClosed: true,
    });
    expect(closed.count).toBe(7);

    const open = solveTrigRoots({
      fn: 'sin', k: 2, phase: rat(0), value: '0',
      left: rat(0), right: rat(3), leftClosed: false, rightClosed: false,
    });
    expect(open.count).toBe(5);
  });

  it('matches Exam A Câu 15: sin(3x)=0 on [0, 2pi) has 6 roots', () => {
    const ea15 = solveTrigRoots({
      fn: 'sin', k: 3, phase: rat(0), value: '0',
      left: rat(0), right: rat(2), leftClosed: true, rightClosed: false,
    });
    expect(ea15.count).toBe(6);
  });

  it('handles cos x = 0 on [0, 2pi] -> 2 roots', () => {
    const c = solveTrigRoots({
      fn: 'cos', k: 1, phase: rat(0), value: '0',
      left: rat(0), right: rat(2), leftClosed: true, rightClosed: true,
    });
    expect(c.count).toBe(2);
  });
});

describe('3D Geometry Distinctness & Vector Math', () => {
  it('keeps Bài 1.21 and Đề A Câu 21 distinct', () => {
    const s121 = buildScene121('partA');
    const sEA = buildSceneExamA21('partA');
    // Parallelogram D=(1,3,0) vs Rectangle D=(0,3,0)
    expect(s121.points.D.x).toBe(1);
    expect(sEA.points.D.x).toBe(0);
    // M midpoint of SA in 1.21 vs SC in Exam A
    expect(s121.points.M.x).toBeCloseTo((1 + 0) / 2, 6);
    expect(sEA.points.M.x).toBeCloseTo((1 + 4) / 2, 6);
    // Verify MN parallel AD in 1.21
    const mn = vSub(s121.points.N, s121.points.M);
    const ad = vSub(s121.points.D, s121.points.A);
    expect(mn.x / ad.x).toBeCloseTo(0.5, 6);
    expect(mn.y / ad.y).toBeCloseTo(0.5, 6);
  });

  it('supports tetrahedron ratios 1/3, 2/3 and flags 8.21 mismatch trap', () => {
    const ok = buildSceneTetraRatio(2 / 3, false);
    expect(ok.caption).toContain('2/3');
    const trap = buildSceneTetraRatio(1 / 3, true);
    expect(trap.caption).toContain('8.21');
    expect(trap.caption).toContain('KHÔNG song song');
  });
});

describe('Controlled Parametric Generators (50 seeds)', () => {
  it('produces valid, deduplicated questions whose own answers pass the parser', () => {
    const gens = [
      generateCscQuestion,
      generateGtlnQuestion,
      generateLimContQuestion,
      generateGeomQuestion,
      generateTrigQuestion,
      generateCsnQuestion,
    ];

    for (let seed = 1; seed <= 50; seed++) {
      const rng = seededRng(seed * 7919);
      for (const gen of gens) {
        const q = gen(rng);
        expect(q.prompt).toBeTruthy();
        expect(q.hints.length).toBe(3);
        expect(q.solutionSteps.length).toBeGreaterThanOrEqual(1);
        expect(q.prompt).not.toContain('NaN');
        expect(q.prompt).not.toContain('undefined');

        if (q.kind === 'mcq') {
          expect(q.choices?.length).toBe(4);
          const labels = new Set(q.choices!.map((c) => c.label));
          expect(labels.size).toBe(4);
          const ok = q.choices!.filter((c) => c.correct);
          expect(ok.length).toBe(1);
          expect(formatAnswerCheck(q, ok[0].id).correct).toBe(true);
        } else if (q.kind === 'tf') {
          expect(q.tfItems?.length).toBe(4);
          const allOk = Object.fromEntries(q.tfItems!.map((i) => [i.id, i.answer]));
          expect(formatAnswerCheck(q, allOk).correct).toBe(true);
        } else if (q.kind === 'pair') {
          expect(q.expectedPair?.length).toBe(2);
          expect(formatAnswerCheck(q, q.expectedPair!.join(', ')).correct).toBe(true);
        } else if (q.kind === 'short') {
          expect(q.expectedAnswer).toBeTruthy();
          expect(formatAnswerCheck(q, q.expectedAnswer!).correct).toBe(true);
        }
      }
    }
  });

  it('generates a complete 21-question variant exam summing to 10 points', () => {
    const ex = generateVariantExam(42);
    expect(ex.length).toBe(21);
    expect(ex.reduce((s, q) => s + q.maxScore, 0)).toBeCloseTo(10, 6);
  });
});
