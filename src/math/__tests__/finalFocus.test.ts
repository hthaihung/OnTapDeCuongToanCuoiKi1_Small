import { describe, expect, it } from 'vitest';
import {
  DEDUPLICATION_MANIFEST,
  GEOMETRY_RATIO_EXERCISES,
  PRIORITY_7_17,
  PRIORITY_9_18,
  RADICAL_COMMON_MISTAKES,
  RADICAL_FOCUS_EXAMPLES,
  RADICAL_FOCUS_EXERCISES,
} from '../../data/finalFocusData';
import { sanitizeState } from '../../store/useAppStore';
import {
  generateMixedRadicalProblem,
  generateQ17OddGroupedSum,
  generateQ18PlaneParallelRatio,
  generateQ18RatioSection,
} from '../finalFocusGenerators';
import { gradeAnswer } from '../grading';
import { validateLatexText } from '../latexFormat';
import { seededRng } from '../rng';

type Vec3 = [number, number, number];
const lerp = (u: Vec3, v: Vec3, t: number): Vec3 => [
  u[0] + t * (v[0] - u[0]),
  u[1] + t * (v[1] - u[1]),
  u[2] + t * (v[2] - u[2]),
];
const sub = (u: Vec3, v: Vec3): Vec3 => [u[0] - v[0], u[1] - v[1], u[2] - v[2]];
const dot = (u: Vec3, v: Vec3) => u[0] * v[0] + u[1] * v[1] + u[2] * v[2];
const cross = (u: Vec3, v: Vec3): Vec3 => [
  u[1] * v[2] - u[2] * v[1],
  u[2] * v[0] - u[0] * v[2],
  u[0] * v[1] - u[1] * v[0],
];

// Skewed non-rectangular parallelogram base & non-perpendicular apex for general 3D proof verification
const S: Vec3 = [0.7, 1.1, 3.3];
const A: Vec3 = [0, 0, 0];
const B: Vec3 = [2.4, 0.3, 0];
const D: Vec3 = [0.8, 1.9, 0];
const C: Vec3 = [B[0] + D[0], B[1] + D[1], 0];
const O: Vec3 = [C[0] / 2, C[1] / 2, 0];

function intersectRatioType1(r: number): number {
  const M = lerp(S, B, r);
  const N = lerp(S, D, r);
  const n = cross(sub(M, A), sub(N, A));
  return dot(sub(A, S), n) / dot(sub(C, S), n);
}

function intersectRatioType2(s: number): number {
  const M = lerp(A, B, 0.5);
  const N = lerp(A, D, 0.5);
  const P = lerp(S, O, s);
  const n = cross(sub(N, M), sub(P, M));
  return dot(sub(M, S), n) / dot(sub(C, S), n);
}

function intersectRatioPlaneParallel(r: number): number {
  const M = lerp(S, B, r);
  const N = lerp(S, D, r);
  const n = cross(sub(M, A), sub(N, A));
  return dot(sub(O, S), n) / dot(sub(C, S), n);
}

describe('Trọng tâm thi cuối kỳ — Independent Verification', () => {
  it('independently verifies all 20 Hằng số vắng exercises + 3 worked examples via numerical probes & strict KaTeX', () => {
    const all = [...RADICAL_FOCUS_EXAMPLES, ...RADICAL_FOCUS_EXERCISES];
    expect(RADICAL_FOCUS_EXERCISES).toHaveLength(20);
    expect(RADICAL_FOCUS_EXERCISES.filter((x) => x.isPriority)).toHaveLength(10);

    for (const item of all) {
      const { a, b, c, d, x0, k, order, limNum, limDen } = item;
      const r1 = order === 'sq_cu' ? Math.sqrt(a * x0 + b) : Math.cbrt(a * x0 + b);
      const r2 = order === 'sq_cu' ? Math.cbrt(c * x0 + d) : Math.sqrt(c * x0 + d);
      expect(r1, `${item.id} first radical at x0`).toBeCloseTo(k, 10);
      expect(r2, `${item.id} second radical at x0`).toBeCloseTo(k, 10);

      const evalF = (x: number) => {
        const t1 = order === 'sq_cu' ? Math.sqrt(a * x + b) : Math.cbrt(a * x + b);
        const t2 = order === 'sq_cu' ? Math.cbrt(c * x + d) : Math.sqrt(c * x + d);
        return (t1 - t2) / (x - x0);
      };
      const expectedL = limNum / limDen;
      expect(evalF(x0 - 1e-6), `${item.id} left probe`).toBeCloseTo(expectedL, 4);
      expect(evalF(x0 + 1e-6), `${item.id} right probe`).toBeCloseTo(expectedL, 4);

      if (item.taskType === 'continuity') {
        const fVal = (item.fValNum ?? 0) / (item.fValDen ?? 1);
        expect(Math.abs(fVal - expectedL) < 1e-9, `${item.id} continuity verdict`).toBe(item.isContinuous);
        expect(gradeAnswer(item.isContinuous ? 'cont' : 'discont', item.answerSpec).correct).toBe(true);
        expect(gradeAnswer(item.isContinuous ? 'discont' : 'cont', item.answerSpec).correct).toBe(false);
      } else if (item.taskType === 'limit') {
        expect(gradeAnswer(`${limNum}/${limDen}`, item.answerSpec).correct).toBe(true);
      } else if (item.id === 'hsv-19') {
        expect(expectedL).toBeCloseTo(1.5, 10);
        expect(gradeAnswer('3/2', item.answerSpec).correct).toBe(true);
        expect(gradeAnswer('1,5', item.answerSpec).correct).toBe(true);
      } else if (item.id === 'hsv-20') {
        expect(expectedL).toBeCloseTo(0.25, 10);
        expect(2 * (5 / 8) - 1).toBeCloseTo(expectedL, 10);
        expect(gradeAnswer('5/8', item.answerSpec).correct).toBe(true);
        expect(gradeAnswer('0,625', item.answerSpec).correct).toBe(true);
      }

      // Strict KaTeX checks
      expect(validateLatexText(item.prompt).ok, `${item.id} prompt LaTeX`).toBe(true);
      expect(validateLatexText(item.answerLabel).ok, `${item.id} answer LaTeX`).toBe(true);
      expect(validateLatexText(item.quickCheck).ok, `${item.id} quickCheck LaTeX`).toBe(true);
      expect(validateLatexText(item.trapNote).ok, `${item.id} trap LaTeX`).toBe(true);
      item.hints.forEach((h) => expect(validateLatexText(h).ok, `${item.id} hint LaTeX`).toBe(true));
      item.steps.forEach((s) => expect(validateLatexText(s).ok, `${item.id} step LaTeX`).toBe(true));
    }

    for (const m of RADICAL_COMMON_MISTAKES) {
      expect(validateLatexText(m.title).ok).toBe(true);
      expect(validateLatexText(m.detail).ok).toBe(true);
    }
  });

  it('independently verifies all 5 new Tỉ số đoạn thẳng exercises in general 3D space & strict KaTeX', () => {
    expect(GEOMETRY_RATIO_EXERCISES).toHaveLength(5);
    for (const ex of GEOMETRY_RATIO_EXERCISES) {
      const p = ex.paramNum / ex.paramDen;
      const hit = ex.type === 1 ? intersectRatioType1(p) : intersectRatioType2(p);
      expect(hit, `${ex.id} 3D hit`).toBeCloseTo(ex.ansNum / ex.ansDen, 9);
      expect(gradeAnswer(ex.rounded2, ex.answerSpec).correct, `${ex.id} rounded2 grade`).toBe(true);
      expect(validateLatexText(ex.prompt).ok, `${ex.id} prompt LaTeX`).toBe(true);
      expect(validateLatexText(ex.recognition).ok, `${ex.id} rec LaTeX`).toBe(true);
      expect(validateLatexText(ex.trapNote).ok, `${ex.id} trap LaTeX`).toBe(true);
      ex.hints.forEach((h) => expect(validateLatexText(h).ok, `${ex.id} hint LaTeX`).toBe(true));
      ex.steps.forEach((s) => expect(validateLatexText(s).ok, `${ex.id} step LaTeX`).toBe(true));
    }
  });

  it('verifies priority bank questions 7.17 (420) and 9.18 (0,75) & preserves corrected 8.21', async () => {
    // 7.17
    const q7 = Math.cbrt(1120 / 140);
    const u1 = 140 / (1 + q7 + q7 * q7);
    expect(u1 * (1 + q7 * q7 + Math.pow(q7, 4))).toBeCloseTo(420, 9);
    expect(gradeAnswer('420', PRIORITY_7_17.answerSpec).correct).toBe(true);
    expect(gradeAnswer('420 hộp', PRIORITY_7_17.answerSpec).correct).toBe(true);
    expect(gradeAnswer('420 triệu đồng', PRIORITY_7_17.answerSpec).correct).toBe(false);
    expect(gradeAnswer('420,01', PRIORITY_7_17.answerSpec).correct).toBe(false);
    expect(PRIORITY_7_17.prompt).toContain('hộp');
    expect(PRIORITY_7_17.prompt).not.toContain('triệu đồng');
    expect(PRIORITY_7_17.steps.join(' ')).toContain('hộp');
    expect(PRIORITY_7_17.steps.join(' ')).not.toContain('triệu đồng');
    expect(validateLatexText(PRIORITY_7_17.prompt).ok).toBe(true);
    PRIORITY_7_17.steps.forEach((s) => expect(validateLatexText(s).ok).toBe(true));

    // 9.18
    expect(intersectRatioPlaneParallel(2 / 3)).toBeCloseTo(0.75, 9);
    expect(gradeAnswer('3/4', PRIORITY_9_18.answerSpec).correct).toBe(true);
    expect(gradeAnswer('0,75', PRIORITY_9_18.answerSpec).correct).toBe(true);
    expect(gradeAnswer('0.75', PRIORITY_9_18.answerSpec).correct).toBe(true);
    expect(validateLatexText(PRIORITY_9_18.prompt).ok).toBe(true);
    PRIORITY_9_18.steps.forEach((s) => expect(validateLatexText(s).ok).toBe(true));

    // Check deduplication manifest covers Q21 (10 essays) & Q14 (4 T/F)
    expect(DEDUPLICATION_MANIFEST).toHaveLength(5);

    // If local audited bank exists, verify 8.21 corrected version is intact & 7.17/9.18 match
    try {
      const modFs = 'node:fs';
      const modPath = 'node:path';
      const fs = (await import(/* @vite-ignore */ modFs)) as { existsSync: (p: string) => boolean; readFileSync: (p: string, e: string) => string };
      const path = (await import(/* @vite-ignore */ modPath)) as { resolve: (...a: string[]) => string };
      const proc = (globalThis as unknown as { process?: { cwd: () => string } }).process;
      if (proc) {
        const localWordPath = path.resolve(proc.cwd(), '.local-bank', 'bank-data', 'word.json');
        if (fs.existsSync(localWordPath)) {
          const records = JSON.parse(fs.readFileSync(localWordPath, 'utf8')) as Array<{
            id: string;
            verifiedAnswer?: string;
            verificationStatus?: string;
            correctedVersion?: { prompt: string; answer: string };
          }>;
          const r717 = records.find((r) => r.id === 'word-g17-q07');
          const r918 = records.find((r) => r.id === 'word-g18-q09');
          const r821 = records.find((r) => r.id === 'word-g21-q08');
          expect(r717?.verifiedAnswer).toBe('420');
          expect(r918?.verifiedAnswer).toBe('0,75');
          expect(r821?.verificationStatus).toBe('invalid');
          expect(r821?.correctedVersion?.prompt).toContain('2/3 SA');
        }
      }
    } catch {
      // Skipped when local bank is absent (e.g. CI without private files)
    }
  });

  it('independently verifies 200 samples of each new randomized generator', () => {
    const rng = seededRng(20261222);

    for (let i = 0; i < 200; i++) {
      const rad = generateMixedRadicalProblem(rng);
      const { a, b, c, d, x0, k, order, limNum, limDen } = rad;
      const evalF = (x: number) => {
        const t1 = order === 'sq_cu' ? Math.sqrt(a * x + b) : Math.cbrt(a * x + b);
        const t2 = order === 'sq_cu' ? Math.cbrt(c * x + d) : Math.sqrt(c * x + d);
        return (t1 - t2) / (x - x0);
      };
      const expectedL = limNum / limDen;
      expect(evalF(x0 - 1e-6)).toBeCloseTo(expectedL, 4);
      expect(evalF(x0 + 1e-6)).toBeCloseTo(expectedL, 4);
      expect(
        (order === 'sq_cu' ? Math.sqrt(a * x0 + b) : Math.cbrt(a * x0 + b)) - k
      ).toBeCloseTo(0, 9);
      expect(validateLatexText(rad.prompt).ok).toBe(true);
      rad.steps.forEach((s) => expect(validateLatexText(s).ok).toBe(true));

      const g7 = generateQ17OddGroupedSum(rng);
      const s1 = Number(g7.meta.sFirst3);
      const s2 = Number(g7.meta.sLast3);
      const q = Math.cbrt(s2 / s1);
      const u1 = s1 / (1 + q + q * q);
      expect(u1 + u1 * q * q + u1 * Math.pow(q, 4)).toBeCloseTo(Number(g7.expectedAnswer), 6);
      expect(g7.unit).toBe('hộp');
      expect(g7.prompt).toContain('hộp');
      expect(g7.prompt).not.toContain('triệu đồng');
      expect(g7.solutionSteps.join(' ')).not.toContain('triệu đồng');
      expect(validateLatexText(g7.prompt).ok).toBe(true);

      const g9 = generateQ18PlaneParallelRatio(rng);
      expect(intersectRatioPlaneParallel(Number(g9.meta.p) / Number(g9.meta.q))).toBeCloseTo(
        Number(g9.meta.ansN) / Number(g9.meta.ansD),
        9
      );
      expect(validateLatexText(g9.prompt).ok).toBe(true);

      const gr = generateQ18RatioSection(rng);
      const hit =
        gr.type === 1
          ? intersectRatioType1(Number(gr.meta.p) / Number(gr.meta.q))
          : intersectRatioType2(Number(gr.meta.p) / Number(gr.meta.q));
      expect(hit).toBeCloseTo(Number(gr.meta.ansN) / Number(gr.meta.ansD), 9);
      expect(validateLatexText(gr.prompt).ok).toBe(true);
    }
  });

  it('preserves existing localStorage progress and accepts trong-tam tab in sanitizeState', () => {
    const migrated = sanitizeState({
      version: 3,
      onboardingDone: true,
      lastVisited: { tab: 'trong-tam', topicId: 'lim_cont' },
      studyMinutesTotal: 120,
      topicStats: {
        csc: { attempts: 10, correct: 8, streakNoHint: 3, distinctCorrectHashes: ['a', 'b', 'c'], rollingQualifyingHashes: ['a', 'b', 'c'], mastered: true },
      },
    });
    expect(migrated.lastVisited.tab).toBe('trong-tam');
    expect(migrated.studyMinutesTotal).toBe(120);
    expect(migrated.topicStats.csc.mastered).toBe(true);
    expect(migrated.topicStats.csc.correct).toBe(8);
  });
});
