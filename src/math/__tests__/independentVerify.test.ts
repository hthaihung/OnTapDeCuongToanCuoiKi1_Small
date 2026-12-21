// High-volume INDEPENDENT mathematical verification suite (npm.cmd run verify:math).
// Verifies 10,000 seeded variant exams + 3,000 samples per core generator mode
// using independent algebraic/geometric/trigonometric checks.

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
import { isValidTriangle } from '../geometry3d';
import { GEOMETRY_TEMPLATE_MAP } from '../geometryTemplates';
import { mathEquivKey } from '../parser';
import { rat } from '../rational';
import { TrigFn, solveTrigRoots } from '../trigRoots';

describe('Independent High-Volume Mathematical Verification', () => {
  it('independently verifies 10,000 seeded variant exams', () => {
    const templateHits = new Set<string>();
    const q13TruthStats = { aTrue: 0, bTrue: 0, cTrue: 0, dTrue: 0 };

    for (let seed = 1; seed <= 10000; seed++) {
      const ex = generateVariantExam(seed);
      if (ex.length !== 21) throw new Error(`Seed ${seed}: expected 21 questions, got ${ex.length}`);

      const totalScore = ex.reduce((s, q) => s + q.maxScore, 0);
      if (Math.abs(totalScore - 10) > 1e-9) {
        throw new Error(`Seed ${seed}: total score ${totalScore} != 10`);
      }

      // Check all 12 MCQs have strictly 4 mathematically distinct choices & 1 correct
      for (const q of ex) {
        if (q.kind === 'mcq') {
          if (!q.choices || q.choices.length !== 4) {
            throw new Error(`Seed ${seed} Q${q.number}: choices length=${q.choices?.length}`);
          }
          const keys = new Set(q.choices.map((c) => mathEquivKey(c.label)));
          if (keys.size !== 4) {
            throw new Error(`Seed ${seed} Q${q.number}: duplicate semantic MCQ choice`);
          }
          const okCount = q.choices.filter((c) => c.correct).length;
          if (okCount !== 1) {
            throw new Error(`Seed ${seed} Q${q.number}: ${okCount} correct choices`);
          }
        }
      }

      // Q13: Independently verify arithmetic progression T/F truth values
      const q13 = ex[12];
      const m13 = q13.meta!;
      const u1 = Number(m13.u1);
      const d = Number(m13.d);
      const items13 = q13.tfItems!;
      if (items13[0].answer !== (Number(m13.dShown) === d)) {
        throw new Error(`Seed ${seed} Q13a truth mismatch`);
      }
      if (items13[1].answer !== (Number(m13.u1Shown) === u1)) {
        throw new Error(`Seed ${seed} Q13b truth mismatch`);
      }
      if (items13[2].answer !== (Number(m13.cConstShown) === Number(m13.constTerm))) {
        throw new Error(`Seed ${seed} Q13c truth mismatch`);
      }
      if (items13[0].answer) q13TruthStats.aTrue++;
      if (items13[1].answer) q13TruthStats.bTrue++;
      if (items13[2].answer) q13TruthStats.cTrue++;
      if (items13[3].answer) q13TruthStats.dTrue++;

      // Q15: Independently verify trig root count
      const q15 = ex[14];
      const m15 = q15.meta!;
      const sol15 = solveTrigRoots({
        fn: m15.fn as TrigFn,
        k: Number(m15.k),
        phase: rat(0),
        value: '0',
        left: rat(0),
        right: rat(Number(m15.rightN)),
        leftClosed: Boolean(m15.leftClosed),
        rightClosed: Boolean(m15.rightClosed),
      });
      if (Number(q15.expectedAnswer) !== sol15.count) {
        throw new Error(`Seed ${seed} Q15 count mismatch`);
      }

      // Q16: Independently verify quadratic continuity roots against ORIGINAL equation
      const q16 = ex[15];
      const m16 = q16.meta!;
      const r1 = Number(m16.r1);
      const r2 = Number(m16.r2);
      const bCoef = Number(m16.bCoef);
      const cCoef = Number(m16.cCoef);
      const limVal = Number(m16.limVal);
      if (r1 === r2) throw new Error(`Seed ${seed} Q16 non-distinct roots`);
      if (r1 * r1 + bCoef * r1 + cCoef !== limVal) throw new Error(`Seed ${seed} Q16 r1 invalid`);
      if (r2 * r2 + bCoef * r2 + cCoef !== limVal) throw new Error(`Seed ${seed} Q16 r2 invalid`);
      if (Number(q16.expectedAnswer) !== r1 + r2) throw new Error(`Seed ${seed} Q16 sum mismatch`);

      // Q18: Independently verify strict triangle inequality on both outer and inner triangles
      const q18 = ex[17];
      const m18 = q18.meta!;
      if (!isValidTriangle(Number(m18.AB), Number(m18.SA), Number(m18.SB))) {
        throw new Error(`Seed ${seed} Q18 impossible outer triangle`);
      }
      if (!isValidTriangle(Number(m18.MN), Number(m18.SM), Number(m18.SN))) {
        throw new Error(`Seed ${seed} Q18 impossible inner triangle`);
      }

      // Q21: Ensure template exists and is recorded
      const tplId = String(ex[20].geometryTemplateId);
      if (!(tplId in GEOMETRY_TEMPLATE_MAP)) {
        throw new Error(`Seed ${seed} Q21 invalid template ${tplId}`);
      }
      templateHits.add(tplId);
    }

    // All 8 geometry templates must be exercised
    expect(templateHits.size).toBe(8);
    // Every Q13 statement must be genuinely randomized (both true and false appear substantially)
    expect(q13TruthStats.aTrue).toBeGreaterThan(3000);
    expect(q13TruthStats.aTrue).toBeLessThan(7000);
    expect(q13TruthStats.bTrue).toBeGreaterThan(3000);
    expect(q13TruthStats.bTrue).toBeLessThan(7000);
    expect(q13TruthStats.cTrue).toBeGreaterThan(3000);
    expect(q13TruthStats.cTrue).toBeLessThan(7000);
    expect(q13TruthStats.dTrue).toBeGreaterThan(3000);
    expect(q13TruthStats.dTrue).toBeLessThan(7000);
  }, 60000);

  it('verifies 3,000 samples per core generator mode', () => {
    const rng = seededRng(20261221);
    const checkBalancedDelims = (s: string, label: string) => {
      const dd = s.match(/\$\$/g);
      if (dd && dd.length % 2 !== 0) throw new Error(`Unbalanced $$ in ${label}`);
      const stripped = s.replace(/\$\$[\s\S]*?\$\$/g, '');
      const sd = stripped.match(/\$/g);
      if (sd && sd.length % 2 !== 0) throw new Error(`Unbalanced $ in ${label}`);
      if (/\+\s*-/.test(s) || /-\s*-/.test(s)) {
        // Ignore prose dashes outside math segments
        const mathSegs = stripped.match(/\$[^$]+\$/g) ?? [];
        for (const seg of mathSegs) {
          if (/\+\s*-/.test(seg) || /-\s*-/.test(seg)) {
            throw new Error(`Double sign "${seg}" in ${label}`);
          }
        }
      }
    };

    const generators = [
      { name: 'csc', fn: generateCscQuestion },
      { name: 'gtln', fn: generateGtlnQuestion },
      { name: 'lim_cont', fn: generateLimContQuestion },
      { name: 'geom', fn: generateGeomQuestion },
      { name: 'trig', fn: generateTrigQuestion },
      { name: 'csn', fn: generateCsnQuestion },
    ];

    for (const g of generators) {
      for (let i = 0; i < 3000; i++) {
        const q = g.fn(rng);
        checkBalancedDelims(q.prompt, `${g.name}#${i}:prompt`);
        q.hints.forEach((h, hi) => checkBalancedDelims(h, `${g.name}#${i}:hint${hi}`));
        q.solutionSteps.forEach((st, si) => checkBalancedDelims(st, `${g.name}#${i}:sol${si}`));
        if (q.kind === 'mcq') {
          expect(q.choices!.length).toBe(4);
          expect(new Set(q.choices!.map((c) => mathEquivKey(c.label))).size).toBe(4);
        }
      }
    }
  }, 60000);
});
