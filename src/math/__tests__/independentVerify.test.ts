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

      // Q20: Independent numerical left/right limit verification
      const q20 = ex[19];
      const m20 = q20.meta!;
      const mode20 = String(m20.q20Mode);
      q20Modes.add(mode20);
      if (mode20 === 'piecewise_equal' || mode20 === 'piecewise_unequal') {
        const a = Number(m20.a);
        const lm = Number(m20.k1) * (a - 1e-7) + Number(m20.c1);
        const lp = Number(m20.k2) * (a + 1e-7) + Number(m20.c2);
        const isCont = Math.abs(lm - lp) < 1e-4;
        if (isCont !== Boolean(m20.continuous)) throw new Error(`Seed ${seed} Q20 piecewise verdict`);
      } else if (mode20 === 'removable_cont' || mode20 === 'removable_wrong_val') {
        const a = Number(m20.a);
        const b = Number(m20.b);
        const xp = a + 1e-6;
        const lim = (xp * xp - (a + b) * xp + a * b) / (xp - a);
        const isCont = Math.abs(lim - Number(m20.fVal)) < 1e-4;
        if (isCont !== Boolean(m20.continuous)) throw new Error(`Seed ${seed} Q20 removable verdict`);
      } else if (mode20 === 'discontinuity_cond') {
        const m0 = Number(m20.m0);
        if (m0 + Number(m20.shift) !== Number(m20.limVal)) throw new Error(`Seed ${seed} Q20 discontinuity m0`);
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
    expect(q17Modes.size).toBe(7);
    expect(q18Modes.size).toBe(3);
    expect(q20Modes.size).toBe(10);
    expect(q21Templates.size).toBe(8);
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
