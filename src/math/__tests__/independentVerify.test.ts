// TRULY INDEPENDENT high-volume mathematical verification suite (npm.cmd run verify:math).
// Does NOT call production solvers (solveTrigRoots, verifyTemplateGeometry, trigExtrema)
// to check generated answers — uses separate direct enumeration, step-by-step simulation,
// numerical limit probes, and raw 3D cross-product/normal vector math.

import { describe, expect, it } from 'vitest';
import {
  generateCscQuestion,
  generateCsnQuestion,
  generateGeomQuestion,
  generateGtlnQuestion,
  generateLimContQuestion,
  generateTrigQuestion,
  generateVariantExam,
  seededRng,
} from '../generators';
import { GEOMETRY_TEMPLATE_MAP } from '../geometryTemplates';
import { validateLatexText } from '../latexFormat';
import { mathEquivKey } from '../parser';

function triValid(a: number, b: number, c: number): boolean {
  return a > 0 && b > 0 && c > 0 && a + b > c && a + c > b && b + c > a;
}

function evalTrigVal(fn: string, angleRad: number): number {
  if (fn === 'sin') return Math.sin(angleRad);
  if (fn === 'cos') return Math.cos(angleRad);
  if (fn === 'tan') return Math.tan(angleRad);
  return 1 / Math.tan(angleRad);
}

function targetToFloat(val: string): number {
  switch (val) {
    case '0': return 0;
    case '1': return 1;
    case '-1': return -1;
    case '1/2': return 0.5;
    case '-1/2': return -0.5;
    case 'sqrt2/2': return Math.SQRT2 / 2;
    case '-sqrt2/2': return -Math.SQRT2 / 2;
    case 'sqrt3/2': return Math.sqrt(3) / 2;
    case '-sqrt3/2': return -Math.sqrt(3) / 2;
    default: throw new Error(`Unhandled target ${val}`);
  }
}

/** Independent rational-grid root finder on [left*pi, right*pi] with grid step pi / (12 * |k|). */
function independentTrigRoots(
  fn: string,
  k: number,
  phasePi: number,
  targetVal: number,
  leftPi: number,
  rightPi: number,
  leftClosed: boolean,
  rightClosed: boolean
): number[] {
  const stepDen = 12 * Math.abs(k);
  const loIdx = Math.round(leftPi * stepDen);
  const hiIdx = Math.round(rightPi * stepDen);
  const roots: number[] = [];
  for (let i = loIdx; i <= hiIdx; i++) {
    if (i === loIdx && !leftClosed) continue;
    if (i === hiIdx && !rightClosed) continue;
    const xPi = i / stepDen;
    const t = (k * xPi + phasePi) * Math.PI;
    if (Math.abs(evalTrigVal(fn, t) - targetVal) < 1e-9) {
      roots.push(xPi);
    }
  }
  return roots;
}

describe('Truly Independent Verification (10,000 Exams)', () => {
  it('independently verifies Q1..Q21 across 10,000 seeded variant exams', () => {
    const q15Modes = new Set<string>();
    const q16Modes = new Set<string>();
    const q17Modes = new Set<string>();
    const q18Modes = new Set<string>();
    const q20Modes = new Set<string>();
    const q21Templates = new Set<string>();
    const q14Patterns = new Set<string>();
    const q13TruthStats = { a: 0, b: 0, c: 0, d: 0 };

    for (let seed = 1; seed <= 10000; seed++) {
      const ex = generateVariantExam(seed);
      if (ex.length !== 21) throw new Error(`Seed ${seed}: expected 21 questions`);
      const totalPts = ex.reduce((s, q) => s + q.maxScore, 0);
      if (Math.abs(totalPts - 10) > 1e-9) throw new Error(`Seed ${seed}: total points ${totalPts}`);

      // MCQs (Q1–Q12): strictly 4 semantically distinct choices, 1 correct
      for (const q of ex) {
        if (q.kind === 'mcq') {
          if (!q.choices || q.choices.length !== 4) {
            throw new Error(`Seed ${seed} Q${q.number}: choices=${q.choices?.length}`);
          }
          if (new Set(q.choices.map((c) => mathEquivKey(c.label))).size !== 4) {
            throw new Error(`Seed ${seed} Q${q.number}: duplicate semantic MCQ choice`);
          }
          if (q.choices.filter((c) => c.correct).length !== 1) {
            throw new Error(`Seed ${seed} Q${q.number}: invalid correct count`);
          }
        }
      }

      // Q13: Independently sum sequence elements for d-statement
      const q13 = ex[12];
      const m13 = q13.meta!;
      const u1 = Number(m13.u1);
      const d = Number(m13.d);
      const items13 = q13.tfItems!;
      if (items13[0].answer !== (Number(m13.dShown) === d)) throw new Error(`Seed ${seed} Q13a`);
      if (items13[1].answer !== (Number(m13.u1Shown) === u1)) throw new Error(`Seed ${seed} Q13b`);
      if (items13[2].answer !== (Number(m13.cConstShown) === u1 - d)) throw new Error(`Seed ${seed} Q13c`);
      // Independent loop sum for Q13d (take the LAST numeric token = shown sum value)
      const dText = items13[3].statement;
      const numMatches = [...dText.matchAll(/\$(-?\d+)\$/g)];
      if (numMatches.length > 0) {
        const shownSum = Number(numMatches[numMatches.length - 1][1]);
        let trueSum = 0;
        if (dText.includes('dương')) {
          for (let i = 1; i <= 200; i++) {
            const term = u1 + (i - 1) * d;
            if (term > 0) trueSum += term;
            else break;
          }
        } else {
          for (let i = 1; i <= 10; i++) trueSum += u1 + (i - 1) * d;
        }
        if (items13[3].answer !== (shownSum === trueSum)) {
          throw new Error(`Seed ${seed} Q13d independent sum mismatch (${shownSum} vs ${trueSum})`);
        }
      }
      if (items13[0].answer) q13TruthStats.a++;
      if (items13[1].answer) q13TruthStats.b++;
      if (items13[2].answer) q13TruthStats.c++;
      if (items13[3].answer) q13TruthStats.d++;

      // Q14: Record truth pattern diversity
      q14Patterns.add(ex[13].tfItems!.map((i) => (i.answer ? 'T' : 'F')).join(''));

      // Q15: Independent rational-grid root enumeration (NO solveTrigRoots call!)
      const q15 = ex[14];
      const m15 = q15.meta!;
      const mode15 = String(m15.q15Mode);
      q15Modes.add(mode15);
      if (mode15 === 'quadratic_sin_cos') {
        const vals = String(m15.vals).split(',').map(targetToFloat);
        const set = new Set<string>();
        for (const v of vals) {
          for (const r of independentTrigRoots(String(m15.fn), 1, 0, v, 0, Number(m15.rightN), true, true)) {
            set.add(r.toFixed(6));
          }
        }
        if (Number(q15.expectedAnswer) !== set.size) {
          throw new Error(`Seed ${seed} Q15 quadratic count ${q15.expectedAnswer} != ${set.size}`);
        }
      } else {
        const roots = independentTrigRoots(
          String(m15.fn),
          Number(m15.k),
          Number(m15.phaseNum) / Number(m15.phaseDen),
          targetToFloat(String(m15.value)),
          Number(m15.leftNum) / Number(m15.leftDen),
          Number(m15.rightNum) / Number(m15.rightDen),
          Boolean(m15.leftClosed),
          Boolean(m15.rightClosed)
        );
        if (mode15 === 'smallest_pos') {
          const sp = roots.find((r) => r > 1e-9)!;
          if (Math.abs(sp - Number(m15.ansNum) / Number(m15.ansDen)) > 1e-9) {
            throw new Error(`Seed ${seed} Q15 smallest_pos mismatch`);
          }
        } else if (mode15 === 'largest_root') {
          const lr = roots[roots.length - 1];
          if (Math.abs(lr - Number(m15.ansNum) / Number(m15.ansDen)) > 1e-9) {
            throw new Error(`Seed ${seed} Q15 largest_root mismatch`);
          }
        } else if (mode15 === 'sum_roots') {
          const sr = roots.reduce((s, r) => s + r, 0);
          if (Math.abs(sr - Number(m15.ansNum) / Number(m15.ansDen)) > 1e-9) {
            throw new Error(`Seed ${seed} Q15 sum_roots mismatch`);
          }
        } else if (Number(q15.expectedAnswer) !== roots.length) {
          throw new Error(`Seed ${seed} Q15 count mismatch (${q15.expectedAnswer} vs ${roots.length})`);
        }
      }

      // Q16: Independent root substitution & numerical limit probe
      const q16 = ex[15];
      const m16 = q16.meta!;
      const mode16 = String(m16.q16Mode);
      q16Modes.add(mode16);
      if (mode16 === 'paramQuad_sum') {
        const a = Number(m16.a);
        const r1 = Number(m16.r1);
        const r2 = Number(m16.r2);
        const bCoef = Number(m16.bCoef);
        const cCoef = Number(m16.cCoef);
        const xProbe = a + 1e-6;
        const numLim = (xProbe * xProbe - a * a) / (xProbe - a);
        if (Math.abs(r1 * r1 + bCoef * r1 + cCoef - numLim) > 1e-4) throw new Error(`Seed ${seed} Q16 r1`);
        if (Math.abs(r2 * r2 + bCoef * r2 + cCoef - numLim) > 1e-4) throw new Error(`Seed ${seed} Q16 r2`);
        if (Number(q16.expectedAnswer) !== r1 + r2) throw new Error(`Seed ${seed} Q16 sum`);
      } else if (mode16 === 'paramQuad_intCount') {
        const a = Number(m16.a);
        const limVal = 2 * a;
        const cShift = Number(m16.cShift);
        let cnt = 0;
        for (let mv = -20; mv <= 20; mv++) {
          if (mv * mv + cShift <= limVal) cnt++;
        }
        if (Number(q16.expectedAnswer) !== cnt) throw new Error(`Seed ${seed} Q16 intCount`);
      } else if (mode16 === 'interval_cont') {
        const a = Number(m16.a);
        const mVal = Number(m16.mVal);
        if (Number(m16.k) * a + Number(m16.c) !== a + mVal) throw new Error(`Seed ${seed} Q16 interval`);
      } else if (mode16 === 'radical_param') {
        const a = Number(m16.a);
        const r = Number(m16.r);
        const shift = Number(m16.shift);
        const xProbe = a + 1e-6;
        const numLim = (Math.sqrt(xProbe + shift) - r) / (xProbe - a);
        const fA = (Number(m16.mTrue) + Number(m16.p)) / (2 * r);
        if (Math.abs(numLim - fA) > 1e-4) throw new Error(`Seed ${seed} Q16 radical`);
      }

      // Q17: Independently simulate every time step!
      const q17 = ex[16];
      const m17 = q17.meta!;
      const mode17 = String(m17.mode);
      q17Modes.add(mode17);
      if (mode17 === 'depreciation') {
        let val = Number(m17.start);
        const factor = 1 - Number(m17.pct) / 100;
        for (let yr = 0; yr < Number(m17.years); yr++) val *= factor;
        if (Math.abs(val - Number(q17.expectedAnswer)) > 0.01) throw new Error(`Seed ${seed} Q17 dep`);
      } else if (mode17 === 'double') {
        let val = Number(m17.init);
        const steps = (Number(m17.hours) * 60) / Number(m17.mins);
        for (let s = 0; s < steps; s++) val *= 2;
        if (val !== Number(q17.expectedAnswer)) throw new Error(`Seed ${seed} Q17 double`);
      } else if (mode17 === 'floors') {
        let sum = 0;
        let cur = Number(m17.f1);
        for (let f = 0; f < Number(m17.floors); f++) { sum += cur; cur /= 2; }
        if (sum !== Number(q17.expectedAnswer)) throw new Error(`Seed ${seed} Q17 floors`);
      } else if (mode17 === 'bounce') {
        const h = Number(m17.h);
        const ratio = Number(m17.p) / Number(m17.q);
        let dist = h;
        let curH = h * ratio;
        for (let b = 0; b < 200; b++) { dist += 2 * curH; curH *= ratio; }
        if (Math.abs(dist - Number(q17.expectedAnswer)) > 1e-6) throw new Error(`Seed ${seed} Q17 bounce`);
      } else if (mode17 === 'growth') {
        let cur = Number(m17.a0);
        let n = 0;
        while (cur < Number(m17.target)) { cur *= Number(m17.mult); n++; }
        if (n !== Number(q17.expectedAnswer)) throw new Error(`Seed ${seed} Q17 growth`);
      } else if (mode17 === 'affine') {
        let cur = Number(m17.u0);
        for (let i = 0; i < Number(m17.n); i++) cur = Number(m17.q) * cur + Number(m17.b);
        if (cur !== Number(q17.expectedAnswer)) throw new Error(`Seed ${seed} Q17 affine`);
      } else if (mode17 === 'grouped_sum') {
        const t1 = Number(m17.t1);
        const t2 = Number(m17.t2);
        const ratio = t2 / t1;
        if (Math.abs(t2 * ratio - Number(q17.expectedAnswer)) > 1e-9) throw new Error(`Seed ${seed} Q17 grouped`);
      } else if (mode17 === 'odd_grouped_sum') {
        const sFirst3 = Number(m17.sFirst3);
        const sLast3 = Number(m17.sLast3);
        const q = Math.cbrt(sLast3 / sFirst3);
        const u1 = sFirst3 / (1 + q + q * q);
        const expectedOdd = u1 + u1 * q * q + u1 * Math.pow(q, 4);
        if (Math.abs(expectedOdd - Number(q17.expectedAnswer)) > 1e-6) {
          throw new Error(`Seed ${seed} Q17 odd_grouped_sum mismatch`);
        }
      }

      // Q18: Independent triangle & ratio check
      const q18 = ex[17];
      const m18 = q18.meta!;
      const mode18 = String(m18.mode);
      q18Modes.add(mode18);
      if (mode18 === 'thales') {
        if (!triValid(Number(m18.AB), Number(m18.SA), Number(m18.SB))) throw new Error(`Seed ${seed} Q18 outer tri`);
        if (!triValid(Number(m18.MN), Number(m18.SM), Number(m18.SN))) throw new Error(`Seed ${seed} Q18 inner tri`);
      } else if (mode18 === 'centroid') {
        if (Number(q18.expectedAnswer) * 3 !== Number(m18.BC)) throw new Error(`Seed ${seed} Q18 centroid`);
      } else if (mode18 === 'cross_section') {
        if (!triValid(Number(m18.AB), Number(m18.BC), Number(m18.CA))) throw new Error(`Seed ${seed} Q18 cross tri`);
        const expected = ((Number(m18.AB) + Number(m18.BC) + Number(m18.CA)) * Number(m18.p)) / Number(m18.q);
        if (Math.abs(expected - Number(q18.expectedAnswer)) > 1e-9) throw new Error(`Seed ${seed} Q18 cross perim`);
      } else if (mode18 === 'plane_parallel_ratio' || mode18 === 'ratio_type1') {
        // Raw 3D plane-line intersection on skewed parallelogram base & non-perpendicular apex
        const r = Number(m18.p) / Number(m18.q);
        const S: [number, number, number] = [0.7, 1.1, 3.3];
        const A: [number, number, number] = [0, 0, 0];
        const B: [number, number, number] = [2.4, 0.3, 0];
        const D: [number, number, number] = [0.8, 1.9, 0];
        const C: [number, number, number] = [B[0] + D[0], B[1] + D[1], 0];
        const O: [number, number, number] = [C[0] / 2, C[1] / 2, 0];
        const lerp = (u: [number, number, number], v: [number, number, number], t: number): [number, number, number] =>
          [u[0] + t * (v[0] - u[0]), u[1] + t * (v[1] - u[1]), u[2] + t * (v[2] - u[2])];
        const sub = (u: [number, number, number], v: [number, number, number]): [number, number, number] =>
          [u[0] - v[0], u[1] - v[1], u[2] - v[2]];
        const dot = (u: [number, number, number], v: [number, number, number]) => u[0] * v[0] + u[1] * v[1] + u[2] * v[2];
        const cross3 = (u: [number, number, number], v: [number, number, number]): [number, number, number] =>
          [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
        const M = lerp(S, B, r);
        const N = lerp(S, D, r);
        const n = cross3(sub(M, A), sub(N, A));
        const basePt = mode18 === 'plane_parallel_ratio' ? O : A;
        const dSC = sub(C, S);
        const tHit = dot(sub(basePt, S), n) / dot(dSC, n);
        const expected = Number(m18.ansN) / Number(m18.ansD);
        if (Math.abs(tHit - expected) > 1e-9) {
          throw new Error(`Seed ${seed} Q18 ${mode18} 3D mismatch (${tHit} vs ${expected})`);
        }
      } else if (mode18 === 'ratio_type2') {
        const s = Number(m18.p) / Number(m18.q);
        const S: [number, number, number] = [0.7, 1.1, 3.3];
        const A: [number, number, number] = [0, 0, 0];
        const B: [number, number, number] = [2.4, 0.3, 0];
        const D: [number, number, number] = [0.8, 1.9, 0];
        const C: [number, number, number] = [B[0] + D[0], B[1] + D[1], 0];
        const O: [number, number, number] = [C[0] / 2, C[1] / 2, 0];
        const lerp = (u: [number, number, number], v: [number, number, number], t: number): [number, number, number] =>
          [u[0] + t * (v[0] - u[0]), u[1] + t * (v[1] - u[1]), u[2] + t * (v[2] - u[2])];
        const sub = (u: [number, number, number], v: [number, number, number]): [number, number, number] =>
          [u[0] - v[0], u[1] - v[1], u[2] - v[2]];
        const dot = (u: [number, number, number], v: [number, number, number]) => u[0] * v[0] + u[1] * v[1] + u[2] * v[2];
        const cross3 = (u: [number, number, number], v: [number, number, number]): [number, number, number] =>
          [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
        const M = lerp(A, B, 0.5);
        const N = lerp(A, D, 0.5);
        const P = lerp(S, O, s);
        const n = cross3(sub(N, M), sub(P, M));
        const dSC = sub(C, S);
        const tHit = dot(sub(M, S), n) / dot(dSC, n);
        const expected = Number(m18.ansN) / Number(m18.ansD);
        if (Math.abs(tHit - expected) > 1e-9) {
          throw new Error(`Seed ${seed} Q18 ratio_type2 3D mismatch (${tHit} vs ${expected})`);
        }
      }

      // Q19: Independent extrema verification
      const q19 = ex[18];
      const m19 = q19.meta!;
      const mn19 = Number(m19.mn);
      const mx19 = Number(m19.mx);
      if (mn19 > mx19) throw new Error(`Seed ${seed} Q19 mn > mx`);
      if (String(m19.mode) === 'linear') {
        const a = Number(m19.a);
        const d19 = Number(m19.d);
        if (mn19 !== d19 - Math.abs(a) || mx19 !== d19 + Math.abs(a)) throw new Error(`Seed ${seed} Q19 linear bounds`);
      }

      // Q20: Exhaustive independent verification of ALL 10 Q20 modes (BUG-19)
      const q20 = ex[19];
      const m20 = q20.meta!;
      const mode20 = String(m20.q20Mode);
      q20Modes.add(mode20);
      if (mode20 === 'direct') {
        const a = Number(m20.a);
        const p = Number(m20.p);
        const c = Number(m20.c);
        const q = Number(m20.q);
        if (a + q === 0) throw new Error(`Seed ${seed} Q20 direct domain violation`);
        const fA = (p * a + c) / (a + q);
        const lM = (p * (a - 1e-6) + c) / (a - 1e-6 + q);
        const lP = (p * (a + 1e-6) + c) / (a + 1e-6 + q);
        if (Math.abs(lM - fA) > 1e-4 || Math.abs(lP - fA) > 1e-4) {
          throw new Error(`Seed ${seed} Q20 direct limit mismatch`);
        }
        if (!Boolean(m20.continuous) || !q20.solution.includes('liên tục tại')) {
          throw new Error(`Seed ${seed} Q20 direct verdict mismatch`);
        }
      } else if (mode20 === 'removable_cont' || mode20 === 'removable_wrong_val') {
        const a = Number(m20.a);
        const b = Number(m20.b);
        const fVal = Number(m20.fVal);
        const xM = a - 1e-6;
        const xP = a + 1e-6;
        const lM = (xM * xM - (a + b) * xM + a * b) / (xM - a);
        const lP = (xP * xP - (a + b) * xP + a * b) / (xP - a);
        const isCont = Math.abs(lM - lP) < 1e-4 && Math.abs(lM - fVal) < 1e-4;
        if (isCont !== Boolean(m20.continuous)) {
          throw new Error(`Seed ${seed} Q20 removable verdict mismatch`);
        }
        if (!q20.prompt.includes(`${fVal}`)) {
          throw new Error(`Seed ${seed} Q20 removable prompt missing fVal=${fVal}`);
        }
        const expectedWord = isCont ? 'liên tục tại' : 'gián đoạn tại';
        if (!q20.solution.includes(expectedWord)) {
          throw new Error(`Seed ${seed} Q20 removable solution conclusion mismatch`);
        }
      } else if (mode20 === 'radical_cont' || mode20 === 'radical_discont') {
        const a = Number(m20.a);
        const r = Number(m20.r);
        const shift = Number(m20.shift);
        if (a + shift <= 0) throw new Error(`Seed ${seed} Q20 radical domain violation`);
        const xM = a - 1e-6;
        const xP = a + 1e-6;
        if (xM + shift < 0 || xP + shift < 0) throw new Error(`Seed ${seed} Q20 radical probe outside domain`);
        const lM = (Math.sqrt(xM + shift) - r) / (xM - a);
        const lP = (Math.sqrt(xP + shift) - r) / (xP - a);
        const limMeta = Number(m20.limNum) / Number(m20.limDen);
        const fMeta = Number(m20.fValNum) / Number(m20.fValDen);
        if (Math.abs(lM - limMeta) > 1e-4 || Math.abs(lP - limMeta) > 1e-4) {
          throw new Error(`Seed ${seed} Q20 radical limit meta mismatch`);
        }
        // Check rendered f(a) fraction in prompt matches metadata value exactly
        const fBranchMatch = q20.prompt.match(/\\\\\s*\\frac\{(\d+)\}\{(\d+)\}\s*&\s*x\s*=/);
        if (!fBranchMatch) {
          throw new Error(`Seed ${seed} Q20 radical prompt missing f(a) fraction`);
        }
        const fRendered = Number(fBranchMatch[1]) / Number(fBranchMatch[2]);
        if (Math.abs(fRendered - fMeta) > 1e-12) {
          throw new Error(`Seed ${seed} Q20 radical metadata ${fMeta} != rendered ${fRendered}`);
        }
        const isCont = Math.abs(lM - lP) < 1e-4 && Math.abs(lM - fMeta) < 1e-4;
        if (isCont !== Boolean(m20.continuous)) {
          throw new Error(`Seed ${seed} Q20 radical verdict mismatch`);
        }
        const expectedWord = isCont ? 'liên tục tại' : 'gián đoạn tại';
        if (!q20.solution.includes(expectedWord)) {
          throw new Error(`Seed ${seed} Q20 radical solution conclusion mismatch`);
        }
      } else if (mode20 === 'piecewise_equal' || mode20 === 'piecewise_unequal') {
        const a = Number(m20.a);
        const fA = Number(m20.k1) * a + Number(m20.c1);
        const lM = Number(m20.k1) * (a - 1e-7) + Number(m20.c1);
        const lP = Number(m20.k2) * (a + 1e-7) + Number(m20.c2);
        if (fA !== Number(m20.fVal)) throw new Error(`Seed ${seed} Q20 piecewise f(a) mismatch`);
        const isCont = Math.abs(lM - lP) < 1e-4 && Math.abs(lM - fA) < 1e-4;
        if (isCont !== Boolean(m20.continuous)) throw new Error(`Seed ${seed} Q20 piecewise verdict`);
        const expectedWord = isCont ? 'liên tục tại' : 'gián đoạn tại';
        if (!q20.solution.includes(expectedWord)) {
          throw new Error(`Seed ${seed} Q20 piecewise solution conclusion mismatch`);
        }
      } else if (mode20 === 'param_lin') {
        const a = Number(m20.a);
        const k = Number(m20.k);
        const c = Number(m20.c);
        const mTrue = Number(m20.mTrue);
        const fA = k * a + c;
        const lM = k * (a - 1e-7) + c;
        const lP = (a + 1e-7) + mTrue;
        if (Math.abs(lM - fA) > 1e-4 || Math.abs(lP - fA) > 1e-4) {
          throw new Error(`Seed ${seed} Q20 param_lin limit mismatch`);
        }
        if (Math.abs((a + (mTrue + 1)) - fA) < 1e-4) {
          throw new Error(`Seed ${seed} Q20 param_lin non-unique solution`);
        }
        if (!q20.solution.includes(`m = ${mTrue}`)) {
          throw new Error(`Seed ${seed} Q20 param_lin solution missing m = ${mTrue}`);
        }
      } else if (mode20 === 'param_quad') {
        const a = Number(m20.a);
        const r1 = Number(m20.r1);
        const r2 = Number(m20.r2);
        const bCoef = Number(m20.bCoef);
        const cCoef = Number(m20.cCoef);
        if (r1 === r2) throw new Error(`Seed ${seed} Q20 param_quad non-distinct roots`);
        const xM = a - 1e-6;
        const xP = a + 1e-6;
        const lM = (xM * xM - a * a) / (xM - a);
        const lP = (xP * xP - a * a) / (xP - a);
        if (Math.abs(lM - lP) > 1e-4) throw new Error(`Seed ${seed} Q20 param_quad limits disagree`);
        if (Math.abs(r1 * r1 + bCoef * r1 + cCoef - lM) > 1e-4) {
          throw new Error(`Seed ${seed} Q20 param_quad r1 does not satisfy equation`);
        }
        if (Math.abs(r2 * r2 + bCoef * r2 + cCoef - lM) > 1e-4) {
          throw new Error(`Seed ${seed} Q20 param_quad r2 does not satisfy equation`);
        }
        if (!q20.solution.includes(`m = ${r1}`) || !q20.solution.includes(`m = ${r2}`)) {
          throw new Error(`Seed ${seed} Q20 param_quad solution missing roots`);
        }
      } else if (mode20 === 'discontinuity_cond') {
        const a = Number(m20.a);
        const k = Number(m20.k);
        const c = Number(m20.c);
        const shift = Number(m20.shift);
        const m0 = Number(m20.m0);
        const lM = k * (a - 1e-7) + c;
        const lP = k * (a + 1e-7) + c;
        if (Math.abs(lM - (m0 + shift)) > 1e-4 || Math.abs(lP - (m0 + shift)) > 1e-4) {
          throw new Error(`Seed ${seed} Q20 discontinuity_cond m0 wrong`);
        }
        if (Math.abs(((m0 + 1) + shift) - lM) < 1e-4) {
          throw new Error(`Seed ${seed} Q20 discontinuity_cond non-unique m0`);
        }
        if (!q20.solution.includes(`m \\ne ${m0}`)) {
          throw new Error(`Seed ${seed} Q20 discontinuity_cond solution missing m \\ne ${m0}`);
        }
      } else if (
        mode20 === 'mixed_radical_cont' ||
        mode20 === 'mixed_radical_discont' ||
        mode20 === 'mixed_radical_param' ||
        mode20 === 'mixed_radical_reversed'
      ) {
        const x0 = Number(m20.x0);
        const k = Number(m20.k);
        const a = Number(m20.a);
        const b = Number(m20.b);
        const c = Number(m20.c);
        const d = Number(m20.d);
        const ord = String(m20.order);
        const evalRad = (x: number) => {
          const t1 = ord === 'sq_cu' ? Math.sqrt(a * x + b) : Math.cbrt(a * x + b);
          const t2 = ord === 'sq_cu' ? Math.cbrt(c * x + d) : Math.sqrt(c * x + d);
          return (t1 - t2) / (x - x0);
        };
        const r1AtX0 = ord === 'sq_cu' ? Math.sqrt(a * x0 + b) : Math.cbrt(a * x0 + b);
        const r2AtX0 = ord === 'sq_cu' ? Math.cbrt(c * x0 + d) : Math.sqrt(c * x0 + d);
        if (Math.abs(r1AtX0 - k) > 1e-9 || Math.abs(r2AtX0 - k) > 1e-9) {
          throw new Error(`Seed ${seed} Q20 ${mode20} missing constant k mismatch`);
        }
        const limMeta = Number(m20.limNum) / Number(m20.limDen);
        const probeM = evalRad(x0 - 1e-6);
        const probeP = evalRad(x0 + 1e-6);
        if (Math.abs(probeM - limMeta) > 1e-4 || Math.abs(probeP - limMeta) > 1e-4) {
          throw new Error(`Seed ${seed} Q20 ${mode20} numeric probe mismatch (${probeM}, ${probeP} vs ${limMeta})`);
        }
        if (String(m20.taskType) === 'param') {
          const p = Number(m20.paramCoef);
          const q = Number(m20.paramConst);
          const mAns = Number(m20.paramAnsNum) / Number(m20.paramAnsDen);
          if (Math.abs(p * mAns + q - limMeta) > 1e-9) {
            throw new Error(`Seed ${seed} Q20 ${mode20} param root wrong`);
          }
        } else {
          const fMeta = Number(m20.fValNum) / Number(m20.fValDen);
          const isCont = Math.abs(fMeta - limMeta) < 1e-9;
          if (isCont !== Boolean(m20.continuous)) {
            throw new Error(`Seed ${seed} Q20 ${mode20} continuity verdict mismatch`);
          }
        }
      } else {
        throw new Error(`Seed ${seed} Q20 unhandled mode: ${mode20}`);
      }

      // Q21: Raw independent 3D line-direction & plane-normal cross-product check
      const tpl = GEOMETRY_TEMPLATE_MAP[ex[20].geometryTemplateId!];
      q21Templates.add(tpl.id);
      const pts = tpl.buildScene('partB').points;
      const vec = (u: string, v: string) => ({ x: pts[v].x - pts[u].x, y: pts[v].y - pts[u].y, z: pts[v].z - pts[u].z });
      const cross = (u: { x: number; y: number; z: number }, v: { x: number; y: number; z: number }) => ({
        x: u.y * v.z - u.z * v.y,
        y: u.z * v.x - u.x * v.z,
        z: u.x * v.y - u.y * v.x,
      });
      const len = (u: { x: number; y: number; z: number }) => Math.hypot(u.x, u.y, u.z);
      const pa = tpl.verify.partAParallel;
      const d1 = vec(pa.a1, pa.a2);
      const d2 = vec(pa.b1, pa.b2);
      if (len(cross(d1, d2)) / (len(d1) * len(d2)) > 1e-9) throw new Error(`Seed ${seed} Q21a not parallel`);
      const p1 = tpl.verify.partBPlane1;
      const p2 = tpl.verify.partBPlane2;
      const n1 = cross(vec(p1[0], p1[1]), vec(p1[0], p1[2]));
      const n2 = cross(vec(p2[0], p2[1]), vec(p2[0], p2[2]));
      if (len(cross(n1, n2)) / (len(n1) * len(n2)) > 1e-9) throw new Error(`Seed ${seed} Q21b normals not parallel`);
    }

    // Assert full coverage of all expanded modes
    expect(q15Modes.size).toBeGreaterThanOrEqual(6);
    expect(q16Modes.size).toBe(4);
    expect(q17Modes.size).toBe(8);
    expect(q18Modes.size).toBe(6);
    expect(q20Modes.size).toBe(14);
    expect(q21Templates.size).toBe(10);
    expect(q14Patterns.size).toBeGreaterThanOrEqual(10);
    expect(q13TruthStats.a).toBeGreaterThan(3000);
    expect(q13TruthStats.b).toBeGreaterThan(3000);
    expect(q13TruthStats.c).toBeGreaterThan(3000);
    expect(q13TruthStats.d).toBeGreaterThan(3000);
  }, 60000);

  it('validates LaTeX strictly on sample of all 6 practice generators and expanded exam Q20/Q15/Q16/Q17/Q18', () => {
    const rng = seededRng(99991);
    const gens = [generateCscQuestion, generateGtlnQuestion, generateLimContQuestion, generateGeomQuestion, generateTrigQuestion, generateCsnQuestion];
    for (const g of gens) {
      for (let i = 0; i < 200; i++) {
        const q = g(rng);
        expect(validateLatexText(q.prompt).ok, `Bad prompt LaTeX: ${q.prompt}`).toBe(true);
        q.hints.forEach((h) => expect(validateLatexText(h).ok, `Bad hint LaTeX: ${h}`).toBe(true));
        q.solutionSteps.forEach((s) => expect(validateLatexText(s).ok, `Bad sol LaTeX: ${s}`).toBe(true));
      }
    }
    for (let s = 1; s <= 150; s++) {
      const ex = generateVariantExam(s);
      for (const q of ex) {
        expect(validateLatexText(q.prompt).ok, `Seed ${s} Q${q.number} prompt`).toBe(true);
        expect(validateLatexText(q.solution).ok, `Seed ${s} Q${q.number} sol`).toBe(true);
      }
    }
  }, 60000);
});
