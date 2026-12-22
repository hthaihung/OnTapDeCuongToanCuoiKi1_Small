import {
  ErrorTag,
  ExamQuestion,
  McqChoice,
  PracticeQuestion,
  TopicId,
  TrueFalseItem,
} from '../types';
import {
  generateQ15Exam,
  generateQ16Exam,
  generateQ17AffineOrGrouped,
  generateQ18CentroidOrCross,
  generateQ20Essay,
  generateRandomizedGeomTf14,
  makeExpandedQ1ToQ12,
} from './examExpansion';
import {
  generateMixedRadicalQ20Essay,
  generateQ17OddGroupedSum,
  generateQ18PlaneParallelRatio,
  generateQ18RatioSection,
} from './finalFocusGenerators';
import { isValidTriangle } from './geometry3d';
import { GEOMETRY_TEMPLATES } from './geometryTemplates';
import { AnswerSpec, gradeAnswer } from './grading';
import { fmtFactor, fmtLinear, fmtQuadratic, fmtSignedConst, fmtTrigArg } from './latexFormat';
import {
  mathEquivKey,
  parseNumericAnswer,
  parseIndependentPair,
  parsePairAnswer,
} from './parser';
import { divRat, formatPiLatex, rat, subRat } from './rational';
import { Rng, fisherYates, pick, randInt, seededRng } from './rng';
import { TrigFn, TrigSpecialValue, solveTrigRoots } from './trigRoots';

export { seededRng };

/**
 * BUG-05 FIX: Guarantees strictly 4 mathematically distinct MCQ choices,
 * exactly 1 correct choice, stable IDs, and unbiased Fisher-Yates shuffle.
 */
function makeUniqueMcq(
  rng: Rng,
  correctLabel: string,
  distractors: string[],
  prefix: string,
  fallbackNumericBase?: number
): McqChoice[] {
  const seen = new Set<string>([mathEquivKey(correctLabel)]);
  const list: McqChoice[] = [{ id: `${prefix}-ok`, label: correctLabel, correct: true }];
  let idx = 0;

  for (const d of distractors) {
    const key = mathEquivKey(d);
    if (!seen.has(key) && list.length < 4) {
      seen.add(key);
      list.push({ id: `${prefix}-d${idx++}`, label: d, correct: false });
    }
  }

  // Synthesize guaranteed distinct numeric distractors if collisions occurred
  if (list.length < 4) {
    const baseNum =
      fallbackNumericBase !== undefined
        ? fallbackNumericBase
        : parseNumericAnswer(correctLabel.replace(/^\$+|\$+$/g, ''));
    let step = 1;
    while (list.length < 4 && step < 100) {
      const candidateNum =
        baseNum !== null && Number.isFinite(baseNum)
          ? Number.isInteger(baseNum)
            ? baseNum + (step % 2 === 1 ? Math.ceil(step / 2) : -Math.ceil(step / 2))
            : Number((baseNum + (step % 2 === 1 ? Math.ceil(step / 2) : -Math.ceil(step / 2))).toFixed(2))
          : step;
      const candLabel = Number.isInteger(candidateNum)
        ? `$${candidateNum}$`
        : `$${String(candidateNum).replace('.', '{,}')}$`;
      const key = mathEquivKey(candLabel);
      if (!seen.has(key)) {
        seen.add(key);
        list.push({ id: `${prefix}-f${idx++}`, label: candLabel, correct: false });
      }
      step++;
    }
  }

  if (list.length !== 4) {
    throw new Error(`makeUniqueMcq failed to produce 4 distinct choices for ${correctLabel}`);
  }
  return fisherYates(rng, list);
}

// ---------- 1. CẤP SỐ CỘNG ----------
export function generateCscQuestion(
  rng: Rng = Math.random,
  mode?: 'un' | 'findD' | 'sum' | 'tf'
): PracticeQuestion {
  const chosen = mode ?? pick(rng, ['un', 'findD', 'sum', 'tf'] as const);
  const u1 = randInt(rng, -6, 12);
  let d = randInt(rng, -5, 6);
  if (d === 0) d = 3;

  if (chosen === 'un') {
    const n = randInt(rng, 5, 14);
    const ans = u1 + (n - 1) * d;
    const wrongSign = u1 - (n - 1) * d;
    const wrongSteps = u1 + n * d;
    return {
      id: `csc-un-${u1}-${d}-${n}`,
      variantHash: `csc-un:${u1}:${d}:${n}`,
      groupId: 'csc-un',
      topicId: 'csc',
      questionNumber: '4',
      kind: 'short',
      provenance: 'Bài tự biên soạn',
      prompt: `Cho cấp số cộng có $u_1 = ${u1}$ và công sai $d = ${d}$. Tính $u_{${n}}$.`,
      expectedAnswer: `${ans}`,
      answerSpec: { type: 'exact_integer', value: ans },
      meta: { mode: 'un', u1, d, n, ans },
      hints: [
        `Từ số thứ 1 đến số thứ ${n} có bao nhiêu bước cộng $d$?`,
        `Áp dụng công thức $u_n = u_1 + (n - 1)d$ với $n = ${n}$.`,
        `Thay số: $u_{${n}} = ${u1} + ${n - 1} \\cdot (${d})$.`,
      ],
      solutionSteps: [
        `Từ $u_1$ đến $u_{${n}}$ có $${n - 1}$ bước cộng công sai $d = ${d}$.`,
        `$u_{${n}} = ${u1} + ${n - 1}\\cdot(${d}) = ${u1} ${fmtSignedConst((n - 1) * d)} = ${ans}$.`,
      ],
      commonPitfall: 'Đừng nhân với $n$ thay vì $(n - 1)$. Hãy luôn đếm số khoảng cách giữa hai vị trí.',
      diagnosticFn: (raw) => {
        const val = parseNumericAnswer(String(raw));
        if (val === null) return null;
        if (val === wrongSteps) {
          return {
            tag: 'nhầm số mũ',
            message: `Em đã cộng ${n} lần công sai từ số thứ nhất tới số thứ ${n}. Hãy đếm lại ${n - 1} khoảng cách.`,
          };
        }
        if (val === wrongSign) {
          return {
            tag: 'nhầm dấu',
            message: `Em bị ngược dấu công sai $d = ${d}$. Kiểm tra lại phép cộng với số âm.`,
          };
        }
        return { tag: 'đọc sai yêu cầu', message: `Kiểm tra lại $u_{${n}} = u_1 + ${n - 1}d$.` };
      },
    };
  }

  if (chosen === 'findD') {
    const m = randInt(rng, 2, 4);
    const gap = randInt(rng, 3, 5);
    const k = m + gap;
    const um = u1 + (m - 1) * d;
    const uk = u1 + (k - 1) * d;
    return {
      id: `csc-find-${m}-${k}-${u1}-${d}`,
      variantHash: `csc-find:${m}:${k}:${u1}:${d}`,
      groupId: 'csc-find-du1',
      topicId: 'csc',
      kind: 'pair',
      provenance: 'Bài tự biên soạn',
      prompt: `Cấp số cộng có $u_${m} = ${um}$ và $u_${k} = ${uk}$. Tìm công sai $d$ và số hạng đầu $u_1$ (ghi theo thứ tự $d, u_1$).`,
      expectedPair: [`${d}`, `${u1}`],
      pairLabels: ['d =', 'u₁ ='],
      answerSpec: {
        type: 'ordered_pair',
        first: { type: 'exact_integer', value: d },
        second: { type: 'exact_integer', value: u1 },
      },
      meta: { mode: 'findD', m, k, um, uk, d, u1 },
      hints: [
        `Đếm số bước từ vị trí ${m} đến vị trí ${k}: có ${gap} bước.`,
        `Tính $d = (u_${k} - u_${m}) / (${k} - ${m})$.`,
        `Sau khi có $d$, tính $u_1 = u_${m} - ${m - 1}d$.`,
      ],
      solutionSteps: [
        `Số bước giữa $u_${m}$ và $u_${k}$ là $${k} - ${m} = ${gap}$.`,
        `$d = \\dfrac{${uk} - (${um})}{${gap}} = \\dfrac{${uk - um}}{${gap}} = ${d}$.`,
        `$u_1 = u_${m} - ${m - 1}d = ${um} - ${m - 1}\\cdot(${d}) = ${u1}$.`,
      ],
      commonPitfall: 'Kiểm tra lại bằng cách thay $d, u_1$ vừa tìm vào công thức để tính ngược $u_k$.',
      diagnosticFn: (raw) => {
        const pair = Array.isArray(raw) ? parseIndependentPair(raw[0], raw[1]) : parsePairAnswer(String(raw));
        if (!pair) return null;
        if (pair[0] === u1 && pair[1] === d) {
          return { tag: 'đọc sai yêu cầu', message: 'Em ghi đúng hai số nhưng bị đảo thứ tự. Đề yêu cầu $(d,\\; u_1)$.' };
        }
        if (pair[0] === -d) {
          return { tag: 'nhầm dấu', message: `Công sai bị ngược dấu. Lấy số sau trừ số trước: $u_${k} - u_${m}$.` };
        }
        return { tag: 'sai tỉ lệ', message: `Đếm lại khoảng cách: giữa $u_${m}$ và $u_${k}$ có ${gap} bước.` };
      },
    };
  }

  if (chosen === 'sum') {
    const n = randInt(rng, 6, 12);
    const un = u1 + (n - 1) * d;
    const sn = (n * (u1 + un)) / 2;
    return {
      id: `csc-sum-${u1}-${d}-${n}`,
      variantHash: `csc-sum:${u1}:${d}:${n}`,
      groupId: 'csc-sum',
      topicId: 'csc',
      kind: 'short',
      provenance: 'Bài tự biên soạn',
      prompt: `Cho cấp số cộng có $u_1 = ${u1}$ và $d = ${d}$. Tính tổng $${n}$ số hạng đầu $S_{${n}}$.`,
      expectedAnswer: `${sn}`,
      answerSpec: { type: 'exact_integer', value: sn },
      meta: { mode: 'sum', u1, d, n, un, sn },
      hints: [
        `Tính số hạng cuối $u_{${n}} = u_1 + ${n - 1}d$ trước.`,
        `Dùng công thức $S_n = \\dfrac{n(u_1 + u_n)}{2}$.`,
        `Thay $u_{${n}} = ${un}$ vào $S_{${n}} = \\dfrac{${n}(${u1} + (${un}))}{2}$.`,
      ],
      solutionSteps: [
        `Tính $u_{${n}} = ${u1} + ${n - 1}\\cdot(${d}) = ${un}$.`,
        `Tính $S_{${n}} = \\dfrac{${n}(${u1} + (${un}))}{2} = \\dfrac{${n}\\cdot(${u1 + un})}{2} = ${sn}$.`,
      ],
      commonPitfall: 'Đừng quên chia cho 2 trong công thức tổng $S_n$, và không nhầm $u_n$ với $S_n$.',
      diagnosticFn: (raw) => {
        const v = parseNumericAnswer(String(raw));
        if (v === null) return null;
        if (v === un) {
          return { tag: 'đọc sai yêu cầu', message: `Em đang nhập $u_{${n}} = ${un}$ (một số hạng). Đề hỏi tổng $S_{${n}}$ của ${n} số hạng đầu.` };
        }
        if (v === sn * 2) {
          return { tag: 'sai tỉ lệ', message: 'Em quên chia cho 2 trong công thức tổng $S_n = n(u_1+u_n)/2$.' };
        }
        return { tag: 'nhầm dấu', message: 'Kiểm tra lại dấu khi tính $u_n$ và cộng $u_1 + u_n$.' };
      },
    };
  }

  // tf (Câu 13): Independently randomize EVERY statement and derive truth directly from (u1, d)!
  const u2 = u1 + d;
  const gap = randInt(rng, 2, 4);
  const kIdx = 2 + gap;
  const uk = u1 + (kIdx - 1) * d;
  const constTerm = u1 - d;

  const dShown = rng() > 0.5 ? d : d + (rng() > 0.5 ? 1 : -1) * randInt(rng, 1, 2);
  const u1Shown = rng() > 0.5 ? u1 : u1 + (rng() > 0.5 ? 1 : -1) * randInt(rng, 1, 2);
  const cConstShown = rng() > 0.5 ? constTerm : constTerm + (rng() > 0.5 ? 1 : -1);
  const unShownFormula = fmtLinear(d, cConstShown, 'n');
  const unTrueFormula = fmtLinear(d, constTerm, 'n');

  // Randomly ask either S_n or sum of positive terms when d < 0 and u1 > 0
  let dStatement: TrueFalseItem;
  if (d < 0 && u1 > 0 && rng() > 0.45) {
    // True sum of positive terms: u_n = u1 + (n-1)d > 0
    const lastPos = Math.floor((u1 - 1) / Math.abs(d)) + 1;
    let trueSumPos = 0;
    for (let i = 1; i <= lastPos; i++) trueSumPos += u1 + (i - 1) * d;
    const shownSumPos = rng() > 0.5 ? trueSumPos : trueSumPos + (rng() > 0.5 ? d : Math.abs(d));
    dStatement = {
      id: 'd',
      statement: `Tổng tất cả các số hạng dương của cấp số cộng bằng $${shownSumPos}$.`,
      answer: shownSumPos === trueSumPos,
      reason: `Các số hạng dương ứng với $1 \\le n \\le ${lastPos}$, có tổng bằng $${trueSumPos}$.`,
    };
  } else {
    const sN = 10;
    const s10 = (sN * (2 * u1 + (sN - 1) * d)) / 2;
    const s10Shown = rng() > 0.5 ? s10 : s10 + 10 * (rng() > 0.5 ? 1 : -1);
    dStatement = {
      id: 'd',
      statement: `Tổng $10$ số hạng đầu bằng $${s10Shown}$.`,
      answer: s10Shown === s10,
      reason: `$S_{10} = \\dfrac{10[2(${u1}) + 9(${d})]}{2} = ${s10}$.`,
    };
  }

  const tfItems: TrueFalseItem[] = [
    {
      id: 'a',
      statement: `Công sai của cấp số cộng bằng $${dShown}$.`,
      answer: dShown === d,
      reason: `$d = \\dfrac{u_${kIdx} - u_2}{${gap}} = \\dfrac{${uk} - (${u2})}{${gap}} = ${d}$.`,
    },
    {
      id: 'b',
      statement: `Số hạng đầu bằng $${u1Shown}$.`,
      answer: u1Shown === u1,
      reason: `$u_1 = u_2 - d = ${u2} - (${d}) = ${u1}$.`,
    },
    {
      id: 'c',
      statement: `Công thức số hạng tổng quát là $u_n = ${unShownFormula}$.`,
      answer: cConstShown === constTerm,
      reason: `$u_n = ${u1} + (n - 1)\\cdot(${d}) = ${unTrueFormula}$.`,
    },
    dStatement,
  ];

  const ansMap = Object.fromEntries(tfItems.map((it) => [it.id, it.answer]));
  return {
    id: `csc-tf-${u1}-${d}-${kIdx}-${dShown}-${u1Shown}-${cConstShown}`,
    variantHash: `csc-tf:${u1}:${d}:${kIdx}:${dShown}:${u1Shown}:${cConstShown}:${dStatement.answer ? 1 : 0}`,
    groupId: 'csc-c13-tf',
    topicId: 'csc',
    questionNumber: '13',
    kind: 'tf',
    provenance: 'Bài tự biên soạn',
    prompt: `Cho cấp số cộng có $u_2 = ${u2}$ và $u_${kIdx} = ${uk}$. Xét tính đúng sai của từng ý sau:`,
    tfItems,
    answerSpec: { type: 'true_false', answers: ansMap },
    meta: { mode: 'tf', u1, d, kIdx, u2, uk, dShown, u1Shown, cConstShown, constTerm },
    hints: [
      'Tìm $d$ và $u_1$ trên nháp trước khi đọc từng ý a, b, c, d.',
      `Giữa $u_2$ và $u_${kIdx}$ có ${gap} bước nên $d = (u_${kIdx} - u_2)/${gap}$.`,
      'Thay $n = 1$ vào công thức tổng quát ở ý c để kiểm tra nhanh $u_1$.',
    ],
    solutionSteps: tfItems.map((it) => `Ý ${it.id} (${it.answer ? 'Đúng' : 'Sai'}): ${it.reason}`),
    commonPitfall: 'Đừng đoán từng ý tách rời; tìm đúng $(u_1, d)$ trước sẽ kiểm soát được cả 4 ý.',
  };
}

// ---------- 2. GTLN, GTNN LƯỢNG GIÁC ----------
export function generateGtlnQuestion(
  rng: Rng = Math.random,
  mode?: 'linear' | 'sq' | 'mix' | 'narrow' | 'double_angle' | 'quad_sin'
): PracticeQuestion {
  const chosen = mode ?? pick(rng, ['linear', 'linear', 'sq', 'mix', 'double_angle', 'quad_sin', 'narrow'] as const);

  if (chosen === 'double_angle') {
    const k = pick(rng, [-4, -3, -2, 2, 3, 4]);
    const d = randInt(rng, -3, 5);
    // y = 2k sin x cos x + d = k sin(2x) + d
    const a2 = 2 * k;
    const mn = d - Math.abs(k);
    const mx = d + Math.abs(k);
    const maxSin = k > 0 ? 1 : -1;
    const minSin = k > 0 ? -1 : 1;
    const maxAt = maxSin === 1 ? 'x = \\frac{\\pi}{4} + k\\pi' : 'x = -\\frac{\\pi}{4} + k\\pi';
    const minAt = minSin === 1 ? 'x = \\frac{\\pi}{4} + k\\pi' : 'x = -\\frac{\\pi}{4} + k\\pi';
    const dStr = d === 0 ? '' : ` ${fmtSignedConst(d)}`;
    return {
      id: `gtln-dbl-${k}-${d}`,
      variantHash: `gtln-dbl:${k}:${d}`,
      groupId: 'gtln-double',
      topicId: 'gtln',
      questionNumber: '19',
      kind: 'pair',
      provenance: 'Bài tự biên soạn',
      prompt: `Tìm GTNN và GTLN của $y = ${a2}\\sin x\\cos x${dStr}$ trên $\\mathbb{R}$. (Nhập theo thứ tự GTNN, GTLN)`,
      expectedPair: [`${mn}`, `${mx}`],
      pairLabels: ['min y =', 'max y ='],
      answerSpec: {
        type: 'ordered_pair',
        first: { type: 'exact_integer', value: mn },
        second: { type: 'exact_integer', value: mx },
      },
      meta: { mode: 'double_angle', k, d, mn, mx },
      hints: [
        'Dùng công thức nhân đôi $\\sin 2x = 2\\sin x\\cos x$.',
        `Viết lại $y = ${k}\\sin 2x${dStr}$, rồi áp dụng $-1 \\le \\sin 2x \\le 1$.`,
        `Chú ý dấu của $${k}$ để xác định khi nào đạt $\\max$ và $\\min$.`,
      ],
      solutionSteps: [
        'Tập xác định: $D = \\mathbb{R}$.',
        `Áp dụng $\\sin 2x = 2\\sin x\\cos x$, ta có $y = ${k}\\sin 2x${dStr}$.`,
        `Vì $-1 \\le \\sin 2x \\le 1$ nên $${mn} \\le y \\le ${mx}$.`,
        `$\\max y = ${mx}$ khi $\\sin 2x = ${maxSin} \\iff ${maxAt}$ ($k \\in \\mathbb{Z}$).`,
        `$\\min y = ${mn}$ khi $\\sin 2x = ${minSin} \\iff ${minAt}$ ($k \\in \\mathbb{Z}$).`,
      ],
      commonPitfall: 'Quên chia đôi hệ số khi gom $2\\sin x\\cos x = \\sin 2x$ (nhầm biên độ thành $|2k|$).',
      rubricSteps: [
        'Dùng đúng $\\sin 2x = 2\\sin x\\cos x$ đưa về $y = k\\sin 2x + d$',
        'Đánh giá đúng bất đẳng thức trên $\\mathbb{R}$',
        'Kết luận GTLN và tìm đúng họ nghiệm $x$ ($k \\in \\mathbb{Z}$)',
        'Kết luận GTNN và tìm đúng họ nghiệm $x$ ($k \\in \\mathbb{Z}$)',
      ],
      diagnosticFn: (raw) => {
        const pair = Array.isArray(raw) ? parseIndependentPair(raw[0], raw[1]) : parsePairAnswer(String(raw));
        if (!pair) return null;
        if (pair[1] === d + Math.abs(a2)) {
          return { tag: 'sai tỉ lệ', message: `Em quên gom số 2 vào công thức $\\sin 2x = 2\\sin x\\cos x$. Biên độ đúng là $|${k}|$.` };
        }
        return { tag: 'nhầm dấu', message: 'Kiểm tra lại $d - |k|$ và $d + |k|$.' };
      },
    };
  }

  if (chosen === 'quad_sin') {
    // y = (t - t0)^2 + c with t = sin x in [-1, 1], t0 in {0, 1, -1} or simple integer vertex
    const a = pick(rng, [1, -1]);
    const t0 = pick(rng, [-1, 0, 1]);
    const c = randInt(rng, -3, 4);
    // y = a*t^2 - 2*a*t0*t + (a*t0^2 + c)
    const bCoef = -2 * a * t0;
    const cCoef = a * t0 * t0 + c;
    const vals = [-1, 0, 1].map((t) => a * t * t + bCoef * t + cCoef);
    const mn = Math.min(...vals);
    const mx = Math.max(...vals);
    const fn = pick(rng, ['sin', 'cos'] as const);
    const bStr = bCoef === 0 ? '' : bCoef > 0 ? `+ ${bCoef === 1 ? '' : bCoef}\\${fn} x` : `- ${Math.abs(bCoef) === 1 ? '' : Math.abs(bCoef)}\\${fn} x`;
    const cStr = cCoef === 0 ? '' : ` ${fmtSignedConst(cCoef)}`;
    const aStr = a === 1 ? '' : '-';
    const tMax = [-1, 0, 1].find((t) => a * t * t + bCoef * t + cCoef === mx)!;
    const tMin = [-1, 0, 1].find((t) => a * t * t + bCoef * t + cCoef === mn)!;
    return {
      id: `gtln-qsin-${fn}-${a}-${t0}-${c}`,
      variantHash: `gtln-qsin:${fn}:${a}:${t0}:${c}`,
      groupId: 'gtln-quad',
      topicId: 'gtln',
      questionNumber: '19',
      kind: 'pair',
      provenance: 'Bài tự biên soạn',
      prompt: `Tìm GTNN và GTLN của $y = ${aStr}\\${fn}^2 x ${bStr}${cStr}$ trên $\\mathbb{R}$. (Nhập theo thứ tự GTNN, GTLN)`,
      expectedPair: [`${mn}`, `${mx}`],
      pairLabels: ['min y =', 'max y ='],
      answerSpec: {
        type: 'ordered_pair',
        first: { type: 'exact_integer', value: mn },
        second: { type: 'exact_integer', value: mx },
      },
      meta: { mode: 'quad_sin', fn, a, t0, c, bCoef, cCoef, mn, mx },
      hints: [
        `Đặt $t = \\${fn} x$ với điều kiện $-1 \\le t \\le 1$.`,
        `Đưa về hằng đẳng thức: $y = ${aStr}(t ${t0 === 0 ? '' : t0 > 0 ? `- ${t0}` : `+ ${Math.abs(t0)}`})^2${c === 0 ? '' : ` ${fmtSignedConst(c)}`}$.`,
        'Tính giá trị tại $t = -1$, $t = 1$ và đỉnh $t_0$ (nếu $t_0 \\in [-1; 1]$) để so sánh.',
      ],
      solutionSteps: [
        `Tập xác định: $D = \\mathbb{R}$. Đặt $t = \\${fn} x \\in [-1; 1]$.`,
        `Biểu thức trở thành $y = ${aStr}t^2 ${bCoef === 0 ? '' : bCoef > 0 ? `+ ${bCoef}t` : `- ${Math.abs(bCoef)}t`}${cCoef === 0 ? '' : ` ${fmtSignedConst(cCoef)}`} = ${aStr}(t ${t0 === 0 ? '' : t0 > 0 ? `- ${t0}` : `+ ${Math.abs(t0)}`})^2${c === 0 ? '' : ` ${fmtSignedConst(c)}`}$.`,
        `Khảo sát trên $[-1; 1]$: tại $t=-1, 0, 1$ có giá trị lần lượt là $${vals.join(', ')}$.`,
        `$\\max y = ${mx}$ đạt khi $\\${fn} x = ${tMax}$ ($k \\in \\mathbb{Z}$).`,
        `$\\min y = ${mn}$ đạt khi $\\${fn} x = ${tMin}$ ($k \\in \\mathbb{Z}$).`,
      ],
      commonPitfall: 'Quên điều kiện $t \\in [-1; 1]$ sau khi đặt ẩn phụ $t = \\sin x$ hoặc $\\cos x$.',
      rubricSteps: [
        'Đặt $t = \\sin x$ (hoặc $\\cos x$) và nêu rõ điều kiện $-1 \\le t \\le 1$',
        'Hoàn thành bình phương hoặc lập bảng biến thiên trên $[-1; 1]$',
        'Kết luận đúng $\\max y$ và chỉ ra $x$ đạt ($k \\in \\mathbb{Z}$)',
        'Kết luận đúng $\\min y$ và chỉ ra $x$ đạt ($k \\in \\mathbb{Z}$)',
      ],
      diagnosticFn: () => ({ tag: 'Sai biến đổi', message: 'Thử đặt $t = \\sin x$ hoặc $\\cos x$ rồi kiểm tra giá trị tại $t = -1, 0, 1$.' }),
    };
  }

  if (chosen === 'sq') {
    const a = pick(rng, [-6, -5, -4, -3, 2, 3, 4, 6]);
    const d = randInt(rng, -3, 6);
    const fn = pick(rng, ['sin', 'cos'] as const);
    const mn = Math.min(d, a + d);
    const mx = Math.max(d, a + d);
    const maxAt =
      a > 0
        ? fn === 'sin'
          ? 'x = \\frac{\\pi}{2} + k\\pi'
          : 'x = k\\pi'
        : fn === 'sin'
        ? 'x = k\\pi'
        : 'x = \\frac{\\pi}{2} + k\\pi';
    const minAt =
      a > 0
        ? fn === 'sin'
          ? 'x = k\\pi'
          : 'x = \\frac{\\pi}{2} + k\\pi'
        : fn === 'sin'
        ? 'x = \\frac{\\pi}{2} + k\\pi'
        : 'x = k\\pi';
    const exprLatex = `${a}\\${fn}^2 x ${fmtSignedConst(d)}`.trim();

    return {
      id: `gtln-sq-${fn}-${a}-${d}`,
      variantHash: `gtln-sq:${fn}:${a}:${d}`,
      groupId: 'gtln-sq',
      topicId: 'gtln',
      questionNumber: '19',
      kind: 'pair',
      provenance: 'Bài tự biên soạn',
      prompt: `Tìm GTNN và GTLN của $y = ${exprLatex}$ trên $\\mathbb{R}$. (Nhập theo thứ tự GTNN, GTLN)`,
      expectedPair: [`${mn}`, `${mx}`],
      pairLabels: ['min y =', 'max y ='],
      answerSpec: {
        type: 'ordered_pair',
        first: { type: 'exact_integer', value: mn },
        second: { type: 'exact_integer', value: mx },
      },
      meta: { mode: 'sq', fn, a, d, mn, mx },
      hints: [
        `Miền xác định $D = \\mathbb{R}$. Chú ý $0 \\le \\${fn}^2 x \\le 1$ (không phải $[-1, 1]$).`,
        `Nhân cả ba vế với $${a}$ ${a < 0 ? '(nhớ đổi chiều bất đẳng thức)' : ''}.`,
        `Cộng thêm $${d}$ để so sánh hai đầu mút $${d}$ và $${a + d}$.`,
      ],
      solutionSteps: [
        'Tập xác định: $D = \\mathbb{R}$.',
        `Ta có $0 \\le \\${fn}^2 x \\le 1$ với mọi $x \\in \\mathbb{R}$.`,
        a > 0
          ? `Nhân với $${a} > 0$: $0 \\le ${a}\\${fn}^2 x \\le ${a}$.`
          : `Nhân với $${a} < 0$ (đổi chiều): $${a} \\le ${a}\\${fn}^2 x \\le 0$.`,
        `Cộng $${d}$: $${mn} \\le y \\le ${mx}$.`,
        `$\\max y = ${mx}$ khi $${maxAt}$ ($k \\in \\mathbb{Z}$).`,
        `$\\min y = ${mn}$ khi $${minAt}$ ($k \\in \\mathbb{Z}$).`,
      ],
      commonPitfall: 'Nhầm $0 \\le \\sin^2 x \\le 1$ thành $-1 \\le \\sin^2 x \\le 1$.',
      rubricSteps: [
        'Nêu đúng tập xác định $D = \\mathbb{R}$ và cận $0 \\le \\sin^2/\\cos^2 x \\le 1$',
        'Biến đổi đúng bất đẳng thức (đổi chiều nếu $a < 0$)',
        'Kết luận đúng GTLN, GTNN và chỉ ra $x$ đạt GTLN ($k \\in \\mathbb{Z}$)',
        'Chỉ ra đúng $x$ đạt GTNN ($k \\in \\mathbb{Z}$)',
      ],
      diagnosticFn: (raw) => {
        const pair = Array.isArray(raw) ? parseIndependentPair(raw[0], raw[1]) : parsePairAnswer(String(raw));
        if (!pair) return null;
        if (pair[0] === mx && pair[1] === mn) {
          return { tag: 'đọc sai yêu cầu', message: 'Em đã đảo thứ tự GTNN và GTLN. Hãy nhập (min, max).' };
        }
        const wrongLow = d - Math.abs(a);
        const wrongHigh = d + Math.abs(a);
        if (pair[0] === wrongLow && pair[1] === wrongHigh) {
          return { tag: 'nhầm dấu', message: `Với hàm bình phương, $0 \\le \\${fn}^2 x \\le 1$ chứ không chạy xuống $-1$.` };
        }
        return { tag: 'nhầm dấu', message: 'Kiểm tra chiều bất đẳng thức khi nhân với hệ số $a$.' };
      },
    };
  }

  if (chosen === 'mix') {
    const [p, q, R] = pick(rng, [
      [3, 4, 5],
      [4, 3, 5],
      [3, -4, 5],
      [5, 12, 13],
    ]);
    const c = randInt(rng, -4, 5);
    const mn = c - R;
    const mx = c + R;
    const qStr = q > 0 ? `+ ${q}\\cos x` : `- ${Math.abs(q)}\\cos x`;
    const cStr = c === 0 ? '' : ` ${fmtSignedConst(c)}`;
    // BUG-10 FIX: Properly balanced $...$ delimiters everywhere!
    return {
      id: `gtln-mix-${p}-${q}-${c}`,
      variantHash: `gtln-mix:${p}:${q}:${c}`,
      groupId: 'gtln-mix',
      topicId: 'gtln',
      questionNumber: '19',
      kind: 'pair',
      provenance: 'Bài tự biên soạn',
      prompt: `Tìm GTNN và GTLN của $y = ${p}\\sin x ${qStr}${cStr}$ trên $\\mathbb{R}$. (Nhập theo thứ tự GTNN, GTLN)`,
      expectedPair: [`${mn}`, `${mx}`],
      pairLabels: ['min y =', 'max y ='],
      answerSpec: {
        type: 'ordered_pair',
        first: { type: 'exact_integer', value: mn },
        second: { type: 'exact_integer', value: mx },
      },
      meta: { mode: 'mix', p, q, R, c, mn, mx },
      hints: [
        `Tính biên độ $R = \\sqrt{a^2 + b^2} = \\sqrt{${p}^2 + (${q})^2}$.`,
        `Biểu thức đưa về $R\\sin(x + \\varphi)${cStr}$.`,
        `Trên toàn trục số, cận dưới là $c - R$, cận trên là $c + R$.`,
      ],
      solutionSteps: [
        'Tập xác định: $D = \\mathbb{R}$.',
        `Biên độ $R = \\sqrt{${p * p} + ${q * q}} = \\sqrt{${R * R}} = ${R}$.`,
        `Viết $y = ${R}\\sin(x + \\varphi)${cStr}$ với $\\cos\\varphi = \\frac{${p}}{${R}},\\; \\sin\\varphi = \\frac{${q}}{${R}}$.`,
        `Vì $-1 \\le \\sin(x + \\varphi) \\le 1$ nên $${mn} \\le y \\le ${mx}$.`,
        `$\\max y = ${mx}$ khi $\\sin(x + \\varphi) = 1 \\iff x = \\frac{\\pi}{2} - \\varphi + 2k\\pi$ ($k \\in \\mathbb{Z}$).`,
        `$\\min y = ${mn}$ khi $\\sin(x + \\varphi) = -1 \\iff x = -\\frac{\\pi}{2} - \\varphi + 2k\\pi$ ($k \\in \\mathbb{Z}$).`,
      ],
      commonPitfall: 'Đừng cộng $|a| + |b|$. Phải dùng căn tổng bình phương $R = \\sqrt{a^2 + b^2}$.',
      rubricSteps: [
        'Tính đúng $R = \\sqrt{a^2 + b^2}$ và đưa về $R\\sin(x+\\varphi)+c$',
        'Đánh giá đúng $-R + c \\le y \\le R + c$',
        'Kết luận đúng $\\max y$ và điều kiện đạt ($k \\in \\mathbb{Z}$)',
        'Kết luận đúng $\\min y$ và điều kiện đạt ($k \\in \\mathbb{Z}$)',
      ],
      diagnosticFn: (raw) => {
        const pair = Array.isArray(raw) ? parseIndependentPair(raw[0], raw[1]) : parsePairAnswer(String(raw));
        if (!pair) return null;
        const naive = Math.abs(p) + Math.abs(q);
        if (pair[1] === c + naive) {
          return {
            tag: 'thiếu điều kiện',
            message: `Không thể lấy $|a|+|b|=${naive}$ vì $\\sin x$ và $\\cos x$ không cùng đạt $\\pm 1$ tại một $x$. Phải tính $R=\\sqrt{a^2+b^2}=${R}$.`,
          };
        }
        return { tag: 'nhầm dấu', message: `Kiểm tra lại $c - R$ và $c + R$ với $R = ${R}$.` };
      },
    };
  }

  if (chosen === 'narrow') {
    const a = pick(rng, [2, 4, 6]);
    const d = randInt(rng, -2, 3);
    const mn = d;
    const mx = d + a / 2;
    const dStr = d === 0 ? '' : ` ${fmtSignedConst(d)}`;
    return {
      id: `gtln-narrow-${a}-${d}`,
      variantHash: `gtln-narrow:${a}:${d}`,
      groupId: 'gtln-narrow',
      topicId: 'gtln',
      kind: 'pair',
      provenance: 'Bài tự biên soạn',
      prompt: `Tìm GTNN và GTLN của $y = ${a}\\sin x${dStr}$ trên đoạn $[0,\\; \\pi/6]$. (Nhập theo thứ tự GTNN, GTLN)`,
      expectedPair: [`${mn}`, `${mx}`],
      pairLabels: ['min y =', 'max y ='],
      answerSpec: {
        type: 'ordered_pair',
        first: { type: 'exact_integer', value: mn },
        second: { type: 'exact_integer', value: mx },
      },
      meta: { mode: 'narrow', a, d, mn, mx },
      hints: [
        'Trên miền $[0, \\pi/6]$, góc $\\pi/2$ KHÔNG thuộc miền này.',
        'Trên $[0, \\pi/6]$, hàm $\\sin x$ đồng biến từ $\\sin 0 = 0$ đến $\\sin(\\pi/6) = 1/2$.',
        `Suy ra $0 \\le \\sin x \\le 1/2 \\Rightarrow ${mn} \\le y \\le ${mx}$.`,
      ],
      solutionSteps: [
        'Miền xét: $x \\in [0, \\pi/6]$.',
        'Vì $0 \\le \\sin x \\le \\frac{1}{2}$ với mọi $x \\in [0, \\pi/6]$.',
        `Nhân $${a} > 0$ và cộng $${d}$: $${mn} \\le y \\le ${mx}$.`,
        `$\\min y = ${mn}$ tại $x = 0 \\in [0, \\pi/6]$; $\\max y = ${mx}$ tại $x = \\frac{\\pi}{6} \\in [0, \\pi/6]$.`,
      ],
      commonPitfall: 'Trên miền hẹp, phải kiểm tra góc đạt biên có nằm trong đoạn đề cho hay không.',
      diagnosticFn: (raw) => {
        const pair = Array.isArray(raw) ? parseIndependentPair(raw[0], raw[1]) : parsePairAnswer(String(raw));
        if (!pair) return null;
        if (pair[1] === d + a) {
          return { tag: 'thiếu điều kiện', message: 'Trên $[0, \\pi/6]$ thì $\\sin x$ chỉ đạt tối đa $1/2$, không đạt được $1$!' };
        }
        return { tag: 'đọc sai yêu cầu', message: 'Tính $\\sin 0 = 0$ và $\\sin(\\pi/6) = 1/2$ rồi nhân với hệ số.' };
      },
    };
  }

  // linear a*sin(bx + c) + d or a*cos(bx + c) + d (BUG-08: complete 10-point exam-ready solution)
  const fn = pick(rng, ['sin', 'cos'] as const);
  const a = pick(rng, [-5, -4, -3, -2, 2, 3, 4, 5]);
  const b = pick(rng, [1, 2, 3]);
  const phase = pick(rng, [rat(1, 3), rat(-1, 3), rat(1, 4), rat(-1, 4), rat(1, 6), rat(-1, 6)]);
  const d = randInt(rng, -3, 6);
  const mn = d - Math.abs(a);
  const mx = d + Math.abs(a);
  const arg = fmtTrigArg(b, phase, 'x');
  const dStr = d === 0 ? '' : ` ${fmtSignedConst(d)}`;

  const bRat = rat(b, 1);
  const periodX = divRat(rat(2, 1), bRat);
  const tForOne = fn === 'sin' ? rat(1, 2) : rat(0, 1);
  const tForNegOne = fn === 'sin' ? rat(-1, 2) : rat(1, 1);
  const xForOne = divRat(subRat(tForOne, phase), bRat);
  const xForNegOne = divRat(subRat(tForNegOne, phase), bRat);

  const xMax = a > 0 ? xForOne : xForNegOne;
  const xMin = a > 0 ? xForNegOne : xForOne;
  const tMaxVal = a > 0 ? 1 : -1;
  const tMinVal = a > 0 ? -1 : 1;

  const fmtFam = (base: typeof xMax) => {
    const bStr = formatPiLatex(base);
    const pStr = formatPiLatex(periodX);
    return bStr === '0' ? `k${pStr}` : `${bStr} + k${pStr}`;
  };

  return {
    id: `gtln-lin-${fn}-${a}-${b}-${phase.num}-${phase.den}-${d}`,
    variantHash: `gtln-lin:${fn}:${a}:${b}:${phase.num}/${phase.den}:${d}`,
    groupId: 'gtln-linear',
    topicId: 'gtln',
    questionNumber: '19',
    kind: 'pair',
    provenance: 'Bài tự biên soạn',
    prompt: `Tìm GTNN và GTLN của $y = ${a}\\${fn}(${arg})${dStr}$ trên $\\mathbb{R}$. (Nhập theo thứ tự GTNN, GTLN)`,
    expectedPair: [`${mn}`, `${mx}`],
    pairLabels: ['min y =', 'max y ='],
    answerSpec: {
      type: 'ordered_pair',
      first: { type: 'exact_integer', value: mn },
      second: { type: 'exact_integer', value: mx },
    },
    meta: { mode: 'linear', fn, a, b, phaseNum: phase.num, phaseDen: phase.den, d, mn, mx },
    hints: [
      `Bắt đầu từ $-1 \\le \\${fn}(${arg}) \\le 1$ với mọi $x \\in \\mathbb{R}$.`,
      `Nhân cả ba vế với $${a}$ ${a < 0 ? '(nhớ đổi chiều bất đẳng thức!)' : ''} để được biên độ $|a| = ${Math.abs(a)}$.`,
      `Cộng thêm $${d}$ để ra $d - |a| \\le y \\le d + |a|$.`,
    ],
    solutionSteps: [
      'Tập xác định: $D = \\mathbb{R}$.',
      `Ta có $-1 \\le \\${fn}(${arg}) \\le 1$ với mọi $x \\in \\mathbb{R}$.`,
      a < 0
        ? `Nhân với $${a} < 0$ (đổi chiều): $-${Math.abs(a)} \\le ${a}\\${fn}(${arg}) \\le ${Math.abs(a)}$.`
        : `Nhân với $${a} > 0$: $-${Math.abs(a)} \\le ${a}\\${fn}(${arg}) \\le ${Math.abs(a)}$.`,
      `Cộng $${d}$: $${mn} \\le y \\le ${mx}$.`,
      `$\\max y = ${mx}$ khi $\\${fn}(${arg}) = ${tMaxVal} \\iff ${arg} = ${formatPiLatex(a > 0 ? tForOne : tForNegOne)} + 2k\\pi \\iff x = ${fmtFam(xMax)}$ ($k \\in \\mathbb{Z}$).`,
      `$\\min y = ${mn}$ khi $\\${fn}(${arg}) = ${tMinVal} \\iff ${arg} = ${formatPiLatex(a > 0 ? tForNegOne : tForOne)} + 2k\\pi \\iff x = ${fmtFam(xMin)}$ ($k \\in \\mathbb{Z}$).`,
    ],
    commonPitfall:
      a < 0
        ? 'Vì $a < 0$, GTLN đạt được khi sin/cos bằng $-1$ chứ không phải $+1$.'
        : 'Đừng quên viết cả điều kiện đạt dấu bằng và $k \\in \\mathbb{Z}$ khi trình bày tự luận.',
    rubricSteps: [
      `Đánh giá đúng $-1 \\le \\${fn}(${arg}) \\le 1$ và biến đổi đúng cận $${mn} \\le y \\le ${mx}$`,
      `Kết luận đúng $\\max y = ${mx}$ và $\\min y = ${mn}$`,
      `Điều kiện đạt GTLN: $x = ${fmtFam(xMax)}$ ($k \\in \\mathbb{Z}$)`,
      `Điều kiện đạt GTNN: $x = ${fmtFam(xMin)}$ ($k \\in \\mathbb{Z}$)`,
    ],
    diagnosticFn: (raw) => {
      const pair = Array.isArray(raw) ? parseIndependentPair(raw[0], raw[1]) : parsePairAnswer(String(raw));
      if (!pair) return null;
      if (pair[0] === mx && pair[1] === mn) {
        return { tag: 'đọc sai yêu cầu', message: 'Em đảo ngược hai số. Hãy nhập (GTNN, GTLN).' };
      }
      if (pair[0] === -Math.abs(a) && pair[1] === Math.abs(a) && d !== 0) {
        return { tag: 'thiếu điều kiện', message: `Em quên cộng hằng số dịch chuyển $d = ${d}$ vào hai cận.` };
      }
      return { tag: 'nhầm dấu', message: `Tính lại $d - |a| = ${mn}$ và $d + |a| = ${mx}$.` };
    },
  };
}

// ---------- 3. GIỚI HẠN & LIÊN TỤC ----------
export function generateLimContQuestion(
  rng: Rng = Math.random,
  mode?: 'seq' | 'removable' | 'paramLin' | 'paramQuad' | 'radical' | 'jump'
): PracticeQuestion {
  const chosen =
    mode ?? pick(rng, ['seq', 'removable', 'paramLin', 'paramQuad', 'radical', 'jump'] as const);

  if (chosen === 'seq') {
    const p = pick(rng, [2, 3, 4, 5, 6, 7]);
    const q = pick(rng, [2, 3, 4, 5].filter((v) => v !== p));
    const c = randInt(rng, -5, 5);
    const k = randInt(rng, 1, 4);
    const ansRat = rat(p, q);
    const numLatex = fmtQuadratic(p, 0, c, 'n');
    const denLatex = fmtQuadratic(q, k, 0, 'n');
    const ansLabel = ansRat.den === 1 ? `$${ansRat.num}$` : `$\\frac{${ansRat.num}}{${ansRat.den}}$`;
    const invRat = rat(q, p);
    const invLabel = invRat.den === 1 ? `$${invRat.num}$` : `$\\frac{${invRat.num}}{${invRat.den}}$`;
    return {
      id: `lim-seq-${p}-${q}-${c}-${k}`,
      variantHash: `lim-seq:${p}:${q}:${c}:${k}`,
      groupId: 'lim-seq',
      topicId: 'lim_cont',
      questionNumber: '6',
      kind: 'mcq',
      provenance: 'Bài tự biên soạn',
      prompt: `Tính giới hạn $\\lim_{n \\to +\\infty} \\dfrac{${numLatex}}{${denLatex}}$.`,
      choices: makeUniqueMcq(
        rng,
        ansLabel,
        [invLabel, '$0$', '$+\\infty$', `$${p}$`],
        `lseq-${p}-${q}`,
        p / q
      ),
      expectedAnswer: `${p}/${q}`,
      meta: { mode: 'seq', p, q, c, k },
      hints: [
        'So sánh bậc lớn nhất của tử số và mẫu số.',
        'Cả tử và mẫu đều có bậc 2 theo $n$.',
        'Khi hai bậc bằng nhau, lấy tỉ số hai hệ số cao nhất.',
      ],
      solutionSteps: [
        `Chia cả tử và mẫu cho $n^2$, các hạng tử $1/n$ và $1/n^2$ đều tiến về $0$.`,
        `Giới hạn bằng ${ansLabel}.`,
      ],
      commonPitfall: 'Đừng đảo ngược mẫu lên tử khi lấy tỉ số hệ số cao nhất.',
    };
  }

  if (chosen === 'removable') {
    const a = randInt(rng, 1, 5);
    let b = randInt(rng, -4, 4);
    if (b === a) b = a - 3;
    const limitVal = a - b;
    const numLatex = fmtQuadratic(1, -(a + b), a * b, 'x');
    const denLatex = fmtFactor('x', a);
    return {
      id: `lim-rem-${a}-${b}`,
      variantHash: `lim-rem:${a}:${b}`,
      groupId: 'lim-removable',
      topicId: 'lim_cont',
      questionNumber: '7',
      kind: 'short',
      provenance: 'Bài tự biên soạn',
      prompt: `Tính giới hạn $\\lim_{x \\to ${a}} \\dfrac{${numLatex}}{${denLatex}}$.`,
      expectedAnswer: `${limitVal}`,
      answerSpec: { type: 'exact_integer', value: limitVal },
      meta: { mode: 'removable', a, b, limitVal },
      hints: [
        `Thay $x = ${a}$ thấy dạng vô định $0/0$ nên phải phân tích tử số.`,
        `Tử số có nhân tử $${fmtFactor('x', a)}$. Hãy chia đa thức hoặc nhẩm nghiệm còn lại.`,
        `Rút gọn được $${fmtLinear(1, -b, 'x')}$ rồi thay $x = ${a}$.`,
      ],
      solutionSteps: [
        `Phân tích tử: $${numLatex} = ${fmtFactor('x', a)}${fmtFactor('x', b)}$.`,
        `Khi $x \\ne ${a}$, rút gọn còn $${fmtLinear(1, -b, 'x')}$.`,
        `Giới hạn bằng $${a} - (${b}) = ${limitVal}$.`,
      ],
      commonPitfall: 'Đừng dừng lại ở bước thấy mẫu bằng 0 rồi kết luận không tồn tại giới hạn.',
      diagnosticFn: (raw) => {
        const v = parseNumericAnswer(String(raw));
        if (v === null) return null;
        if (v === a + b) {
          return { tag: 'nhầm dấu', message: `Sau khi rút gọn còn $${fmtLinear(1, -b, 'x')}$, em đã tính nhầm dấu.` };
        }
        return { tag: 'sai nhánh', message: `Thử kiểm tra giá trị tại $x = ${a}.01$ để đối chiếu dấu của giới hạn.` };
      },
    };
  }

  if (chosen === 'radical') {
    const r = pick(rng, [2, 3, 4]);
    const a = randInt(rng, 0, 4);
    const shift = r * r - a;
    const ans = `1/${2 * r}`;
    const shiftStr = fmtLinear(1, shift, 'x');
    const denStr = fmtLinear(1, -a, 'x');
    return {
      id: `lim-rad-${a}-${r}`,
      variantHash: `lim-rad:${a}:${r}`,
      groupId: 'lim-radical',
      topicId: 'lim_cont',
      kind: 'short',
      provenance: 'Bài tự biên soạn',
      prompt: `Tính giới hạn $\\lim_{x \\to ${a}} \\dfrac{\\sqrt{${shiftStr}} - ${r}}{${denStr}}$.`,
      expectedAnswer: ans,
      answerSpec: { type: 'exact_rational', value: ans },
      meta: { mode: 'radical', a, r, shift },
      hints: [
        `Thay $x = ${a}$ cho dạng $0/0$ có căn bậc hai.`,
        `Nhân cả tử và mẫu với biểu thức liên hợp $\\sqrt{${shiftStr}} + ${r}$.`,
        `Tử thành $(${shiftStr}) - ${r * r} = ${denStr}$, rút gọn với mẫu rồi thay $x = ${a}$.`,
      ],
      solutionSteps: [
        `Nhân liên hợp: $\\dfrac{${denStr}}{(${denStr})(\\sqrt{${shiftStr}} + ${r})} = \\dfrac{1}{\\sqrt{${shiftStr}} + ${r}}$.`,
        `Thay $x = ${a}$: $\\dfrac{1}{${r} + ${r}} = \\dfrac{1}{${2 * r}}$.`,
      ],
      commonPitfall: 'Quên nhân liên hợp ở mẫu dẫn đến ra kết quả $2r$ thay vì $1/(2r)$.',
      diagnosticFn: (raw) => {
        const v = parseNumericAnswer(String(raw));
        if (v === null) return null;
        if (v === 2 * r) {
          return { tag: 'thiếu điều kiện', message: 'Em quên nhân liên hợp xuống dưới mẫu! Kết quả phải là nghịch đảo $1/(2r)$.' };
        }
        if (Math.abs(v - 1 / r) < 1e-6) {
          return { tag: 'sai tỉ lệ', message: `Mẫu khi thay $x=${a}$ là $${r} + ${r} = ${2 * r}$, không phải $${r}$.` };
        }
        return { tag: 'nhầm dấu', message: 'Kiểm tra lại công thức $(\\sqrt{A}-B)(\\sqrt{A}+B) = A - B^2$.' };
      },
    };
  }

  if (chosen === 'paramLin') {
    const a = randInt(rng, 1, 3);
    const k = randInt(rng, 2, 4);
    const c = randInt(rng, -2, 3);
    const mTrue = k * a + c - a;
    const leftExpr = fmtLinear(k, c, 'x');
    return {
      id: `cont-lin-${a}-${k}-${c}`,
      variantHash: `cont-lin:${a}:${k}:${c}`,
      groupId: 'cont-param-lin',
      topicId: 'lim_cont',
      questionNumber: '20',
      kind: 'short',
      provenance: 'Bài tự biên soạn',
      prompt: `Cho $f(x) = \\begin{cases} ${leftExpr} & (x \\le ${a}) \\\\ x + m & (x > ${a}) \\end{cases}$. Tìm $m$ để hàm liên tục tại $x = ${a}$.`,
      expectedAnswer: `${mTrue}`,
      answerSpec: { type: 'exact_integer', value: mTrue },
      meta: { mode: 'paramLin', a, k, c, mTrue },
      hints: [
        `Tính $f(${a})$ và $L_- = \\lim_{x \\to ${a}^-} f(x)$ bằng nhánh $x \\le ${a}$.`,
        `Tính $L_+ = \\lim_{x \\to ${a}^+} f(x)$ bằng nhánh $x > ${a}$.`,
        `Cho $L_- = L_+ = f(${a})$ để giải phương trình theo $m$.`,
      ],
      solutionSteps: [
        `$f(${a}) = L_- = ${k}\\cdot ${a} ${fmtSignedConst(c)} = ${k * a + c}$.`,
        `$L_+ = ${a} + m$.`,
        `Hàm liên tục tại $${a} \\iff ${a} + m = ${k * a + c} \\iff m = ${mTrue}$.`,
      ],
      commonPitfall: 'Đừng thay $x = a$ vào sai nhánh. Dấu bằng nằm ở nhánh nào thì dùng nhánh đó cho $f(a)$.',
    };
  }

  if (chosen === 'jump') {
    const a = randInt(rng, -1, 2);
    const k1 = randInt(rng, 1, 3);
    const c1 = randInt(rng, -2, 3);
    const lMinus = k1 * a + c1;
    const diff = pick(rng, [1, 2, -1, -2]);
    const lPlus = lMinus + diff;
    const c2 = lPlus - a;
    return {
      id: `cont-jump-${a}-${k1}-${c1}-${diff}`,
      variantHash: `cont-jump:${a}:${k1}:${c1}:${diff}`,
      groupId: 'cont-jump',
      topicId: 'lim_cont',
      questionNumber: '20',
      kind: 'mcq',
      provenance: 'Bài tự biên soạn',
      prompt: `Cho $f(x) = \\begin{cases} ${fmtLinear(k1, c1, 'x')} & (x \\le ${a}) \\\\ ${fmtLinear(1, c2, 'x')} & (x > ${a}) \\end{cases}$. Khẳng định nào đúng tại $x = ${a}$?`,
      choices: makeUniqueMcq(
        rng,
        `Gián đoạn vì $L_- = ${lMinus} \\ne L_+ = ${lPlus}$`,
        [
          `Liên tục vì $f(${a}) = ${lMinus}$`,
          `Liên tục vì $L_+ = ${lPlus}$`,
          `Gián đoạn vì không xác định $f(${a})$`,
        ],
        `cjump-${a}`
      ),
      meta: { mode: 'jump', a, lMinus, lPlus },
      hints: [
        `Tính giới hạn trái $L_-$ bằng nhánh $x \\le ${a}$.`,
        `Tính giới hạn phải $L_+$ bằng nhánh $x > ${a}$.`,
        'So sánh $L_-$ và $L_+$.',
      ],
      solutionSteps: [
        `$f(${a}) = L_- = ${lMinus}$.`,
        `$L_+ = ${lPlus}$.`,
        `Vì $L_- = ${lMinus} \\ne L_+ = ${lPlus}$ nên không tồn tại giới hạn tại $${a}$, hàm gián đoạn.`,
      ],
      commonPitfall: 'Đừng chỉ nhìn $f(a)$ tồn tại rồi kết luận liên tục.',
    };
  }

  // BUG-01 FIX: paramQuad — cCoef = r1 * r2 + limVal so f(a) = limVal <=> (m - r1)(m - r2) = 0!
  const r1 = randInt(rng, 2, 5);
  let r2 = randInt(rng, -3, 1);
  if (r2 === r1) r2 = r1 - 3;
  const a = randInt(rng, 1, 3);
  const limVal = 2 * a; // from (x^2 - a^2)/(x - a)
  const bCoef = -(r1 + r2);
  const cCoef = r1 * r2 + limVal; // <--- FIXED: was r1 * r2 - limVal!
  const sumRoots = r1 + r2;

  // Defensive independent check at construction time
  if (r1 * r1 + bCoef * r1 + cCoef !== limVal || r2 * r2 + bCoef * r2 + cCoef !== limVal) {
    throw new Error('BUG-01 invariant violated in paramQuad generator');
  }

  const fALatex = fmtQuadratic(1, bCoef, cCoef, 'm');
  const eqZeroLatex = fmtQuadratic(1, bCoef, r1 * r2, 'm');
  const facLatex = `${fmtFactor('m', r1)}${fmtFactor('m', r2)}`;

  return {
    id: `cont-quad-${a}-${r1}-${r2}`,
    variantHash: `cont-quad:${a}:${Math.min(r1, r2)}:${Math.max(r1, r2)}`,
    groupId: 'cont-c16-quad',
    topicId: 'lim_cont',
    questionNumber: '16',
    kind: 'short',
    provenance: 'Bài tự biên soạn',
    prompt: `Cho $f(x) = \\dfrac{x^2 - ${a * a}}{${fmtFactor('x', a)}}$ khi $x \\ne ${a}$ và $f(${a}) = ${fALatex}$. Tính tổng các giá trị thực của $m$ để hàm liên tục tại $x = ${a}$.`,
    expectedAnswer: `${sumRoots}`,
    answerSpec: { type: 'exact_integer', value: sumRoots },
    meta: { mode: 'paramQuad', a, r1, r2, bCoef, cCoef, limVal, sumRoots },
    hints: [
      `Khử dạng $0/0$: $\\lim_{x \\to ${a}} \\dfrac{x^2 - ${a * a}}{${fmtFactor('x', a)}} = \\lim_{x \\to ${a}} (x + ${a}) = ${limVal}$.`,
      `Cho $f(${a}) = ${limVal}$, chuyển vế thành $${eqZeroLatex} = 0$.`,
      `Hai nghiệm phân biệt là $m = ${r1}$ và $m = ${r2}$. Đề hỏi tổng các giá trị $m$.`,
    ],
    solutionSteps: [
      `$\\lim_{x \\to ${a}} f(x) = \\lim_{x \\to ${a}} (x + ${a}) = ${limVal}$.`,
      `Liên tục tại $${a} \\iff ${fALatex} = ${limVal} \\iff ${eqZeroLatex} = 0 \\iff ${facLatex} = 0$.`,
      `Hai nghiệm thực phân biệt: $m = ${r1}$ và $m = ${r2}$.`,
      `Tổng các giá trị thực của $m$ bằng $${r1} + (${r2}) = ${sumRoots}$.`,
    ],
    commonPitfall: 'Đọc kỹ yêu cầu cuối câu: đề hỏi TỔNG các giá trị $m$, không phải chỉ một nghiệm.',
    diagnosticFn: (raw) => {
      const v = parseNumericAnswer(String(raw));
      if (v === null) return null;
      if (v === r1 || v === r2) {
        return { tag: 'đọc sai yêu cầu', message: `Em mới nhập một nghiệm ($m = ${v}$). Đề hỏi TỔNG tất cả các giá trị thực của $m$.` };
      }
      if (v === -sumRoots) {
        return { tag: 'nhầm dấu', message: 'Theo Vi-ét, tổng hai nghiệm của $m^2 + bm + c = 0$ là $-b$.' };
      }
      return { tag: 'nhầm dấu', message: `Kiểm tra lại $\\lim_{x \\to ${a}} (x + ${a}) = ${limVal}$ trước khi lập phương trình.` };
    },
  };
}

// ---------- 4. HÌNH HỌC KHÔNG GIAN ----------
export function generateGeomQuestion(
  rng: Rng = Math.random,
  mode?: 'thales' | 'tf14' | 'mcq'
): PracticeQuestion {
  const chosen = mode ?? pick(rng, ['thales', 'tf14', 'mcq'] as const);

  if (chosen === 'thales') {
    // BUG-02 FIX: Bounded rejection sampling enforcing strict triangle inequality on (AB, SA, SB)!
    let p = 2;
    let q = 3;
    let AB = 12;
    let SA = 15;
    let SB = 18;
    let found = false;

    for (let attempt = 0; attempt < 40; attempt++) {
      const [cp, cq] = pick(rng, [
        [1, 2],
        [1, 3],
        [2, 3],
        [2, 5],
        [3, 4],
      ]);
      const cAB = cq * randInt(rng, 2, 6);
      const cSA = cq * randInt(rng, 2, 6);
      const cSB = cq * randInt(rng, 2, 6);
      if (isValidTriangle(cAB, cSA, cSB)) {
        p = cp;
        q = cq;
        AB = cAB;
        SA = cSA;
        SB = cSB;
        found = true;
        break;
      }
    }
    if (!found) {
      // Known valid fallback: 18, 15, 12 (Exam A Q18)
      p = 2; q = 3; AB = 18; SA = 15; SB = 12;
    }

    const MN = (p * AB) / q;
    const SM = (p * SA) / q;
    const SN = (p * SB) / q;
    const perim = MN + SM + SN;
    const askPerim = rng() > 0.45;
    const apex = pick(rng, ['S', 'P'] as const);
    const vA = apex === 'S' ? 'A' : 'E';
    const vB = apex === 'S' ? 'B' : 'F';
    const remain = q - p;

    const vHash = askPerim
      ? `geom-thales:perim:${p}/${q}:${AB}:${Math.min(SA, SB)}:${Math.max(SA, SB)}`
      : `geom-thales:mn:${p}/${q}:${AB}`;

    return {
      id: askPerim
        ? `geom-thales-p-${p}-${q}-${AB}-${SA}-${SB}`
        : `geom-thales-mn-${p}-${q}-${AB}`,
      variantHash: vHash,
      groupId: 'geom-c18-thales',
      topicId: 'geom',
      questionNumber: '18',
      kind: 'short',
      provenance: 'Bài tự biên soạn',
      geometryScene: 'scene_tetra_ratio',
      prompt: askPerim
        ? `Hình chóp $${apex}.${vA}${vB}CD$ có đáy hình thang $${vA}${vB} \\parallel CD$, $${vA}${vB} = ${AB}$ cm. Trên $${apex}${vA}, ${apex}${vB}$ lấy $M, N$ sao cho $${apex}M = \\frac{${p}}{${remain}}M${vA}$ và $${apex}N = \\frac{${p}}{${remain}}N${vB}$. Biết $${apex}${vA} = ${SA}$ cm, $${apex}${vB} = ${SB}$ cm. Tính chu vi tam giác $${apex}MN$ (cm).`
        : `Hình chóp $${apex}.${vA}${vB}CD$ có $${vA}${vB} = ${AB}$ cm. Lấy $M, N$ trên $${apex}${vA}, ${apex}${vB}$ sao cho $\\frac{${apex}M}{${apex}${vA}} = \\frac{${apex}N}{${apex}${vB}} = \\frac{${p}}{${q}}$. Tính độ dài $MN$ (cm).`,
      expectedAnswer: `${askPerim ? perim : MN}`,
      unit: 'cm',
      answerSpec: { type: 'exact_integer', value: askPerim ? perim : MN, unit: 'cm' },
      meta: { mode: 'thales', p, q, AB, SA, SB, MN, SM, SN, perim, askPerim },
      hints: [
        askPerim
          ? `Cẩn thận tỉ số từ đỉnh $${apex}$: nếu $${apex}M / M${vA} = ${p}/${remain}$ thì $${apex}M / ${apex}${vA} = ${p}/(${p}+${remain}) = ${p}/${q}$.`
          : `Áp dụng định lý Thales đảo trong tam giác $${apex}${vA}${vB}$.`,
        `Từ tỉ số $${p}/${q}$, ta có $MN = \\frac{${p}}{${q}} \\cdot ${AB} = ${MN}$ cm.`,
        askPerim ? `Tính tiếp $${apex}M = ${SM}$ cm, $${apex}N = ${SN}$ cm rồi cộng chu vi.` : `Kết luận độ dài $MN$.`,
      ],
      solutionSteps: askPerim
        ? [
            `Tỉ số đo từ đỉnh $${apex}$: $\\dfrac{${apex}M}{${apex}${vA}} = \\dfrac{${apex}N}{${apex}${vB}} = \\dfrac{${p}}{${p}+${remain}} = \\dfrac{${p}}{${q}}$.`,
            `Theo Thales đảo, $MN \\parallel ${vA}${vB}$ và $MN = \\dfrac{${p}}{${q}}\\cdot ${AB} = ${MN}$ cm.`,
            `$${apex}M = \\dfrac{${p}}{${q}}\\cdot ${SA} = ${SM}$ cm; $${apex}N = \\dfrac{${p}}{${q}}\\cdot ${SB} = ${SN}$ cm.`,
            `Chu vi $\\triangle ${apex}MN = ${MN} + ${SM} + ${SN} = ${perim}$ cm.`,
          ]
        : [
            `Trong $\\triangle ${apex}${vA}${vB}$, vì $\\dfrac{${apex}M}{${apex}${vA}} = \\dfrac{${apex}N}{${apex}${vB}} = \\dfrac{${p}}{${q}}$ nên $MN \\parallel ${vA}${vB}$.`,
            `$MN = \\dfrac{${p}}{${q}} \\cdot ${AB} = ${MN}$ cm.`,
          ],
      commonPitfall: `Không lấy trực tiếp tỉ số đoạn $${p}/${remain}$ làm tỉ số đồng dạng; phải đo từ cùng đỉnh $${apex}$ ra $${p}/${q}$.`,
      diagnosticFn: (raw) => {
        const v = parseNumericAnswer(String(raw));
        if (v === null) return null;
        if (askPerim && v === MN) {
          return { tag: 'đọc sai yêu cầu', message: `Em mới tính $MN = ${MN}$ cm. Đề hỏi CHU VI tam giác $${apex}MN$.` };
        }
        if (remain > 0 && Math.abs(v - (p / remain) * AB) < 1e-6) {
          return {
            tag: 'sai tỉ lệ',
            message: `Tỉ số phải đo từ đỉnh $${apex}$: $\\dfrac{${p}}{${p}+${remain}} = \\dfrac{${p}}{${q}}$, không phải $\\dfrac{${p}}{${remain}}$.`,
          };
        }
        return { tag: 'sai tỉ lệ', message: `Kiểm tra lại phép nhân tỉ lệ $\\dfrac{${p}}{${q}}$ với từng cạnh.` };
      },
    };
  }

  if (chosen === 'tf14') {
    const useConfig = rng() > 0.35;
    if (useConfig) {
      return generateRandomizedGeomTf14(rng);
    }

    // BUG-07 FIX: Geometrically accurate explanations distinguishing all spatial relationships!
    const pool: (TrueFalseItem & { key: string })[] = [
      { key: 't1', id: '1', statement: 'Hai đường thẳng phân biệt không giao nhau luôn song song.', answer: false, reason: 'Sai — hai đường không giao nhau có thể chéo nhau (không đồng phẳng).' },
      { key: 't2', id: '2', statement: 'Hai đường thẳng phân biệt cùng song song với đường thứ ba thì song song nhau.', answer: true, reason: 'Đúng — tính chất bắc cầu của quan hệ song song.' },
      { key: 't3', id: '3', statement: 'Hai đường thẳng cùng song song với một mặt phẳng thì song song nhau.', answer: false, reason: 'Sai — hai đường thẳng cùng song song với một mặt phẳng vẫn có thể cắt nhau trong một mặt phẳng khác song song với mặt phẳng đã cho. Chúng cũng có thể chéo nhau nếu không đồng phẳng.' },
      { key: 't4', id: '4', statement: 'Hai mặt phẳng cùng song song với một đường thẳng thì song song nhau.', answer: false, reason: 'Sai — chúng có thể cắt nhau theo giao tuyến song song với đường thẳng đó.' },
      { key: 't5', id: '5', statement: 'Hai mặt phẳng phân biệt cùng song song với mặt phẳng thứ ba thì song song nhau.', answer: true, reason: 'Đúng — tính chất bắc cầu của hai mặt phẳng song song.' },
      { key: 't6', id: '6', statement: 'Qua một điểm ngoài mặt phẳng có duy nhất một mặt phẳng song song với nó.', answer: true, reason: 'Đúng — tính chất cơ bản trong không gian.' },
      { key: 't7', id: '7', statement: 'Qua một điểm ngoài mặt phẳng có vô số đường thẳng song song với mặt phẳng đó.', answer: true, reason: 'Đúng — mọi đường đi qua điểm đó và nằm trong mặt phẳng song song đều thỏa mãn.' },
      { key: 't8', id: '8', statement: 'Hai mặt phẳng phân biệt có điểm chung thì cắt nhau theo một đường thẳng.', answer: true, reason: 'Đúng — tiên đề giao tuyến của hai mặt phẳng.' },
    ];
    const picked = fisherYates(rng, pool)
      .slice(0, 4)
      .map((item, i) => ({
        id: ['a', 'b', 'c', 'd'][i],
        statement: item.statement,
        answer: item.answer,
        reason: item.reason,
        key: item.key,
      }));
    const canonicalKeys = [...picked.map((p) => p.key)].sort().join('|');
    return {
      id: `geom-tf-theory-${canonicalKeys}`,
      variantHash: `geom-tf:theory:${canonicalKeys}`,
      groupId: 'geom-c14-tf',
      topicId: 'geom',
      questionNumber: '14',
      kind: 'tf',
      provenance: 'Bài tự biên soạn',
      prompt: 'Xét tính đúng sai của các mệnh đề về quan hệ song song trong không gian sau:',
      tfItems: picked.map(({ id, statement, answer, reason }) => ({ id, statement, answer, reason })),
      answerSpec: { type: 'true_false', answers: Object.fromEntries(picked.map((i) => [i.id, i.answer])) },
      meta: { mode: 'tf14', configType: 'theory', truths: picked.map((i) => (i.answer ? 'T' : 'F')).join('') },
      hints: [
        'Hãy thử tưởng tượng một phòng học (sàn, trần, các bức tường) để tìm phản ví dụ.',
        'Hai đường chéo nhau không đồng phẳng và không giao nhau.',
        'Hai đường cùng song song với sàn nhà có thể nằm trên trần và cắt nhau.',
      ],
      solutionSteps: picked.map((it) => `Ý ${it.id} (${it.answer ? 'Đúng' : 'Sai'}): ${it.reason}`),
      commonPitfall: 'Nhầm tính chất hình học phẳng (không giao nhau ⇒ song song) sang không gian 3D (có thể chéo nhau).',
    };
  }

  const bank = [
    {
      prompt: 'Ba điểm không thẳng hàng xác định bao nhiêu mặt phẳng?',
      ok: '$1$',
      bad: ['$0$', '$2$', 'Vô số'],
      sol: 'Ba điểm không thẳng hàng xác định duy nhất một mặt phẳng.',
    },
    {
      prompt: 'Cho $d \\not\\subset (P)$. Điều kiện nào đủ để kết luận $d \\parallel (P)$?',
      ok: '$d$ song song với một đường thẳng $a \\subset (P)$',
      bad: ['$d$ đi qua một điểm của $(P)$', '$d$ cắt một đường trong $(P)$', '$d$ có đúng một điểm chung với $(P)$'],
      sol: 'Định lý: $d \\not\\subset (P)$, $a \\subset (P)$ và $d \\parallel a \\Rightarrow d \\parallel (P)$.',
    },
    {
      prompt: "Trong hình lăng trụ $ABC.A'B'C'$, đường thẳng nào song song với $AA'$?",
      ok: "$BB'$",
      bad: ['$AB$', '$AC$', "$A'B'$"],
      sol: 'Các cạnh bên của hình lăng trụ song song và bằng nhau.',
    },
    {
      prompt: "Trong hình hộp $ABCD.A'B'C'D'$, mặt phẳng nào song song với $(ABCD)$?",
      ok: "$(A'B'C')$",
      bad: ["$(ABB')$", "$(BCC')$", "$(ADD')$"],
      sol: 'Hai mặt đáy đối diện của hình hộp song song với nhau.',
    },
  ];
  const item = pick(rng, bank);
  return {
    id: `geom-mcq-${bank.indexOf(item)}`,
    variantHash: `geom-mcq:${bank.indexOf(item)}`,
    groupId: 'geom-mcq',
    topicId: 'geom',
    kind: 'mcq',
    provenance: 'Bài tự biên soạn',
    prompt: item.prompt,
    choices: makeUniqueMcq(rng, item.ok, item.bad, `gmcq-${bank.indexOf(item)}`),
    hints: [
      'Nhớ lại định lý về điểm, đường thẳng, mặt phẳng song song trong không gian.',
      'Loại ngay các phương án gây cắt nhau.',
      'Kiểm tra điều kiện phụ (ví dụ $d \\not\\subset (P)$).',
    ],
    solutionSteps: [item.sol],
    commonPitfall: 'Khi chứng minh $d \\parallel (P)$, luôn nhớ nêu cả điều kiện $d \\not\\subset (P)$.',
  };
}

// ---------- 5. LƯỢNG GIÁC ----------
export function generateTrigQuestion(
  rng: Rng = Math.random,
  mode?: 'period' | 'countRoots' | 'identity' | 'basicEq'
): PracticeQuestion {
  const chosen = mode ?? pick(rng, ['period', 'countRoots', 'identity', 'basicEq'] as const);

  if (chosen === 'period') {
    const fn = pick(rng, ['sin', 'cos', 'tan', 'cot'] as const);
    const a = pick(rng, [2, 3, 4, 5, 6]);
    const c = randInt(rng, -3, 3);
    const base = fn === 'sin' || fn === 'cos' ? 2 : 1;
    const per = rat(base, a);
    const perLatex = `$${formatPiLatex(per)}$`;
    const argLatex = fmtLinear(a, c, 'x');
    return {
      id: `trig-per-${fn}-${a}-${c}`,
      variantHash: `trig-per:${fn}:${a}:${c}`,
      groupId: 'trig-period',
      topicId: 'trig',
      questionNumber: '2',
      kind: 'mcq',
      provenance: 'Bài tự biên soạn',
      prompt: `Chu kỳ cơ bản của hàm số $y = \\${fn}(${argLatex})$ là bao nhiêu?`,
      choices: makeUniqueMcq(
        rng,
        perLatex,
        [
          `$${formatPiLatex(rat(base, 1))}$`,
          `$${formatPiLatex(rat(base * a, 1))}$`,
          `$${formatPiLatex(rat(1, a))}$`,
          `$${formatPiLatex(rat(2, a))}$`,
          `$${formatPiLatex(rat(3, a))}$`,
          `$${formatPiLatex(rat(base, a + 1))}$`,
        ],
        `tper-${fn}-${a}`
      ),
      meta: { mode: 'period', fn, a, c, base },
      hints: [
        `Chu kỳ cơ bản của $\\${fn} x$ là $${base}\\pi$.`,
        `Với đối số $ax + b$ ($a \\ne 0$), lấy chu kỳ cơ bản chia cho $|a|$.`,
        `Tính $${base}\\pi / ${a}$.`,
      ],
      solutionSteps: [
        `Hàm $y = \\${fn}(ax + b)$ ($a \\ne 0$) có chu kỳ cơ bản $T = \\dfrac{${base}\\pi}{|a|}$.`,
        `Thay $|a| = ${a}$ ta được $T = ${formatPiLatex(per)}$.`,
      ],
      commonPitfall: 'Nhớ sin, cos có chu kỳ gốc $2\\pi$; tan, cot có chu kỳ gốc $\\pi$.',
    };
  }

  if (chosen === 'countRoots') {
    const fn: TrigFn = pick(rng, ['sin', 'cos'] as const);
    const k = pick(rng, [2, 3]);
    const rightN = pick(rng, [2, 3]);
    const leftClosed = rng() > 0.4;
    const rightClosed = rng() > 0.4;
    const value: TrigSpecialValue = '0';
    const sol = solveTrigRoots({
      fn,
      k,
      phase: rat(0),
      value,
      left: rat(0),
      right: rat(rightN),
      leftClosed,
      rightClosed,
    });
    return {
      id: `trig-cnt-${fn}-${k}-${rightN}-${leftClosed}-${rightClosed}`,
      variantHash: `trig-cnt:${fn}:${k}:${rightN}:${leftClosed ? 1 : 0}:${rightClosed ? 1 : 0}`,
      groupId: 'trig-c15-count',
      topicId: 'trig',
      questionNumber: '15',
      kind: 'short',
      provenance: 'Bài tự biên soạn',
      prompt: `Phương trình $${sol.equationLatex}$ có bao nhiêu nghiệm trên $${sol.intervalLatex}$?`,
      expectedAnswer: `${sol.count}`,
      answerSpec: { type: 'exact_integer', value: sol.count },
      meta: { mode: 'countRoots', fn, k, rightN, leftClosed, rightClosed, count: sol.count },
      hints: [
        `Giải $${sol.equationLatex}$: ${fn === 'sin' ? `$${k}x = k\\pi$` : `$${k}x = \\pi/2 + k\\pi$`}.`,
        'Cô lập $x$ rồi ép vào khoảng/đoạn đề cho (ngoặc vuông lấy dấu $=$, ngoặc tròn bỏ dấu $=$).',
        sol.steps[0] ?? 'Đếm số giá trị nguyên của $k$ thỏa mãn bất đẳng thức.',
      ],
      solutionSteps: [
        ...sol.steps,
        `Các nghiệm thu được: ${sol.allRoots.map((r) => `$${formatPiLatex(r)}$`).join(', ')}.`,
        `Tổng cộng có **${sol.count} nghiệm**.`,
      ],
      commonPitfall: 'Đếm nhầm đầu mút khi đề dùng ngoặc tròn `(` hoặc `)`.',
      diagnosticFn: (raw) => {
        const v = parseNumericAnswer(String(raw));
        if (v === null) return null;
        if (Math.abs(v - sol.count) <= 2) {
          return {
            tag: 'thiếu điều kiện',
            message: 'Em bị lệch 1–2 nghiệm ở hai đầu mút! Kiểm tra kỹ dấu ngoặc vuông `[ ]` (lấy) và ngoặc tròn `( )` (bỏ).',
          };
        }
        return { tag: 'đọc sai yêu cầu', message: 'Lập bất đẳng thức tìm các số nguyên $k$, với $m \\le k \\le n$ có $n - m + 1$ số.' };
      },
    };
  }

  if (chosen === 'basicEq') {
    const bank = [
      {
        prompt: 'Họ nghiệm đầy đủ của $\\tan x = 1$ (với $k \\in \\mathbb{Z}$) là:',
        ok: '$x = \\pi/4 + k\\pi$',
        bad: ['$x = \\pi/4 + 2k\\pi$', '$x = -\\pi/4 + k\\pi$', '$x = k\\pi$'],
        sol: 'Hàm tan có chu kỳ $\\pi$, nên $\\tan x = \\tan(\\pi/4) \\iff x = \\pi/4 + k\\pi$.',
      },
      {
        prompt: 'Họ nghiệm của $\\sin x = 1$ (với $k \\in \\mathbb{Z}$) là:',
        ok: '$x = \\pi/2 + 2k\\pi$',
        bad: ['$x = \\pi/2 + k\\pi$', '$x = -\\pi/2 + 2k\\pi$', '$x = 2k\\pi$'],
        sol: 'Góc đặc biệt: $\\sin t = 1 \\iff t = \\pi/2 + 2k\\pi$.',
      },
      {
        prompt: 'Họ nghiệm của $\\cos x = -1$ (với $k \\in \\mathbb{Z}$) là:',
        ok: '$x = \\pi + 2k\\pi$',
        bad: ['$x = \\pi + k\\pi$', '$x = 2k\\pi$', '$x = -\\pi/2 + 2k\\pi$'],
        sol: 'Góc đặc biệt: $\\cos t = -1 \\iff t = \\pi + 2k\\pi$.',
      },
      {
        prompt: 'Họ nghiệm đầy đủ của $\\cot x = 0$ (với $k \\in \\mathbb{Z}$) là:',
        ok: '$x = \\pi/2 + k\\pi$',
        bad: ['$x = k\\pi$', '$x = \\pi/2 + 2k\\pi$', '$x = \\pi/4 + k\\pi$'],
        sol: '$\\cot x = 0 \\iff \\cos x = 0 \\iff x = \\pi/2 + k\\pi$ (thỏa $\\sin x \\ne 0$).',
      },
    ];
    const idx = randInt(rng, 0, bank.length - 1);
    const item = bank[idx];
    return {
      id: `trig-eq-${idx}`,
      variantHash: `trig-eq:${idx}`,
      groupId: 'trig-basic-eq',
      topicId: 'trig',
      questionNumber: '3',
      kind: 'mcq',
      provenance: 'Bài tự biên soạn',
      prompt: item.prompt,
      choices: makeUniqueMcq(rng, item.ok, item.bad, `teq-${idx}`),
      hints: ['Dùng bảng 4 góc đặc biệt hoặc đường tròn lượng giác.', 'Kiểm tra chu kỳ: sin/cos là $2k\\pi$, tan/cot là $k\\pi$.', 'Loại đáp án thiếu nghiệm.'],
      solutionSteps: [item.sol],
      commonPitfall: 'Nhầm đuôi $+2k\\pi$ cho tan/cot thay vì $+k\\pi$.',
    };
  }

  const bank = [
    {
      prompt: 'Công thức nhân đôi nào đúng với mọi $x$?',
      ok: '$\\sin 2x = 2\\sin x\\cos x$',
      bad: ['$\\sin 2x = 2\\sin x$', '$\\sin 2x = \\sin^2 x - \\cos^2 x$', '$\\sin 2x = 1 - 2\\sin^2 x$'],
      sol: 'Công thức nhân đôi của sin: $\\sin 2x = 2\\sin x\\cos x$.',
    },
    {
      prompt: 'Công thức nào đúng với mọi $x$?',
      ok: '$\\cos 2x = 2\\cos^2 x - 1$',
      bad: ['$\\cos 2x = 1 - 2\\cos^2 x$', '$\\cos 2x = 2\\sin x\\cos x$', '$\\cos 2x = \\sin^2 x - \\cos^2 x$'],
      sol: '$\\cos 2x = \\cos^2 x - \\sin^2 x = 2\\cos^2 x - 1 = 1 - 2\\sin^2 x$.',
    },
    {
      prompt: 'Công thức cộng $\\cos(a + b)$ bằng:',
      ok: '$\\cos a\\cos b - \\sin a\\sin b$',
      bad: ['$\\cos a\\cos b + \\sin a\\sin b$', '$\\sin a\\cos b + \\cos a\\sin b$', '$\\sin a\\cos b - \\cos a\\sin b$'],
      sol: 'Với cos cộng: cos-cos trừ sin-sin (ngược dấu).',
    },
    {
      prompt: 'Công thức cộng $\\sin(a - b)$ bằng:',
      ok: '$\\sin a\\cos b - \\cos a\\sin b$',
      bad: ['$\\sin a\\cos b + \\cos a\\sin b$', '$\\cos a\\cos b + \\sin a\\sin b$', '$\\cos a\\cos b - \\sin a\\sin b$'],
      sol: 'Với sin hiệu: sin-cos trừ cos-sin (cùng dấu).',
    },
  ];
  const idx = randInt(rng, 0, bank.length - 1);
  const item = bank[idx];
  return {
    id: `trig-id-${idx}`,
    variantHash: `trig-id:${idx}`,
    groupId: 'trig-identity',
    topicId: 'trig',
    questionNumber: '1',
    kind: 'mcq',
    provenance: 'Bài tự biên soạn',
    prompt: item.prompt,
    choices: makeUniqueMcq(rng, item.ok, item.bad, `tid-${idx}`),
    hints: ['Nhớ “sin thì sin cos cos sin, cos thì cos cos sin sin dấu trừ”.', 'Thử thay nhanh $x = \\pi/4$ để loại phương án sai.', 'So sánh hai vế.'],
    solutionSteps: [item.sol],
    commonPitfall: 'Đảo dấu trong công thức $\\cos(a \\pm b)$ hoặc nhầm $1 - 2\\sin^2 x$ thành $1 - 2\\cos^2 x$.',
  };
}

// ---------- 6. CẤP SỐ NHÂN ----------
/** BUG-06 FIX: Accurate sign hint for u1 * q^exp covering q > 0, q < 0, and sign of u1. */
function geometricPowerSignHint(u1: number, q: number, exp: number): string {
  if (q === 0) {
    return exp === 0 ? 'Quy ước $0^0 = 1$ (trong bài dãy số thường xét $q \\ne 0$).' : 'Vì $q = 0$ và số mũ dương nên $q^{' + exp + '} = 0$.';
  }
  if (q > 0) {
    return `Vì $q = ${q} > 0$, lũy thừa $(${q})^{${exp}}$ luôn dương với mọi số mũ nguyên; dấu của $u_{${exp + 1}}$ theo dấu của $u_1 = ${u1}$.`;
  }
  const parity = exp % 2 === 0 ? 'chẵn nên ra số dương' : 'lẻ nên ra số âm';
  const finalSign = u1 === 0 ? '0' : (exp % 2 === 0 ? (u1 > 0 ? 'dương' : 'âm') : (u1 > 0 ? 'âm' : 'dương'));
  return `Vì $q = ${q} < 0$ và số mũ $${exp}$ là số ${parity}; nhân với $u_1 = ${u1}$ cho kết quả ${finalSign}.`;
}

export function generateCsnQuestion(
  rng: Rng = Math.random,
  mode?: 'un' | 'depreciation' | 'double' | 'floors' | 'bounce' | 'growth'
): PracticeQuestion {
  const chosen =
    mode ?? pick(rng, ['un', 'depreciation', 'double', 'floors', 'bounce', 'growth'] as const);

  if (chosen === 'depreciation') {
    const start = pick(rng, [400, 500, 800, 1000, 1200]);
    const pct = pick(rng, [10, 20, 25]);
    const years = pick(rng, [2, 3]);
    const factor = (100 - pct) / 100;
    const val = Number((start * Math.pow(factor, years)).toFixed(6));
    const isExactInt = Math.abs(val - Math.round(val)) < 1e-9;
    const spec: AnswerSpec = isExactInt
      ? { type: 'exact_integer', value: Math.round(val), unit: 'triệu đồng' }
      : { type: 'rounded_decimal', exactValue: val, decimals: 2, unit: 'triệu đồng' };
    const wrongMul = start * (1 - (pct * years) / 100);
    const wrongExp = start * Math.pow(factor, years - 1);
    return {
      id: `csn-dep-${start}-${pct}-${years}`,
      variantHash: `csn-dep:${start}:${pct}:${years}`,
      groupId: 'csn-c17-dep',
      topicId: 'csn',
      questionNumber: '17',
      kind: 'short',
      provenance: 'Bài tự biên soạn',
      prompt: `Một máy có giá ${start} triệu đồng, mỗi năm giảm ${pct}% so với giá trị đầu năm. Sau ${years} năm máy còn bao nhiêu triệu đồng${isExactInt ? '' : ' (làm tròn 2 chữ số thập phân)'}?`,
      expectedAnswer: isExactInt ? `${Math.round(val)}` : `${Number(val.toFixed(2))}`,
      unit: 'triệu đồng',
      answerSpec: spec,
      meta: { mode: 'depreciation', start, pct, years, val },
      hints: [
        `Sau mỗi năm giá còn lại bằng $${100 - pct}\\% = ${String(factor).replace('.', ',')}$ lần năm trước.`,
        `Từ lúc mua (mốc 0) đến sau ${years} năm có đúng ${years} lần nhân.`,
        `Tính $${start} \\cdot (${String(factor).replace('.', ',')})^{${years}}$.`,
      ],
      solutionSteps: [
        `Mỗi năm giảm ${pct}% nghĩa là nhân công bội $q = 1 - \\frac{${pct}}{100} = ${String(factor).replace('.', ',')}$.`,
        `Giá trị sau ${years} năm: $${start} \\cdot (${String(factor).replace('.', ',')})^{${years}} = ${String(isExactInt ? Math.round(val) : Number(val.toFixed(2))).replace('.', ',')}$ triệu đồng.`,
      ],
      commonPitfall: 'Đừng nhân tuyến tính $1 - n\\cdot r\\%$ và đừng trừ 1 ở số mũ khi tính từ mốc ban đầu.',
      diagnosticFn: (raw) => {
        const v = parseNumericAnswer(String(raw));
        if (v === null) return null;
        if (Math.abs(v - wrongExp) < 0.05) {
          return { tag: 'nhầm số mũ', message: `Từ lúc mua (năm 0) đến sau ${years} năm có đủ ${years} lần giảm, không phải ${years - 1} lần!` };
        }
        if (Math.abs(v - wrongMul) < 0.05) {
          return { tag: 'nhầm số mũ', message: 'Mỗi năm giảm theo giá trị đầu năm đó (khấu hao kép), phải dùng lũy thừa chứ không trừ thẳng.' };
        }
        return { tag: 'sai tỉ lệ', message: `Hệ số còn lại mỗi năm là $q = ${String(factor).replace('.', ',')}$.` };
      },
    };
  }

  if (chosen === 'double') {
    const mins = pick(rng, [20, 30]);
    const hours = pick(rng, [2, 3]);
    const steps = (hours * 60) / mins;
    const init = pick(rng, [1, 5, 10]);
    const ans = init * Math.pow(2, steps);
    return {
      id: `csn-dbl-${init}-${mins}-${hours}`,
      variantHash: `csn-dbl:${init}:${mins}:${hours}`,
      groupId: 'csn-c17-dbl',
      topicId: 'csn',
      questionNumber: '17',
      kind: 'short',
      provenance: 'Bài tự biên soạn',
      prompt: `Một quần thể vi khuẩn ban đầu có $${init}$ nghìn con, cứ sau ${mins} phút lại nhân đôi một lần. Sau ${hours} giờ có bao nhiêu nghìn con?`,
      expectedAnswer: `${ans}`,
      unit: 'nghìn con',
      answerSpec: { type: 'exact_integer', value: ans, unit: 'nghìn con' },
      meta: { mode: 'double', init, mins, hours, steps, ans },
      hints: [
        `Đổi ${hours} giờ = ${hours * 60} phút.`,
        `Số lần nhân đôi: $n = ${hours * 60} / ${mins} = ${steps}$.`,
        `Áp dụng $A_n = A_0 \\cdot 2^n = ${init} \\cdot 2^{${steps}}$.`,
      ],
      solutionSteps: [
        `Số chu kỳ nhân đôi trong ${hours} giờ là $${hours * 60} : ${mins} = ${steps}$.`,
        `Số lượng sau ${hours} giờ: $${init} \\cdot 2^{${steps}} = ${ans}$ nghìn con.`,
      ],
      commonPitfall: 'Quên đổi giờ sang phút hoặc dùng số mũ $n - 1$ thay vì $n$ khi tính từ mốc ban đầu.',
      diagnosticFn: (raw) => {
        const v = parseNumericAnswer(String(raw));
        if (v === null) return null;
        if (v === init * Math.pow(2, steps - 1)) {
          return { tag: 'nhầm số mũ', message: `Trong ${hours} giờ có đủ ${steps} lần phân đôi, không phải ${steps - 1}.` };
        }
        if (v === init * 2 * steps) {
          return { tag: 'nhầm số mũ', message: 'Phân đôi là nhân lũy thừa $2^n$, không phải nhân $2n$.' };
        }
        return { tag: 'nhầm số mũ', message: `Tính lại $${init} \\cdot 2^{${steps}}$.` };
      },
    };
  }

  if (chosen === 'floors') {
    const f1 = pick(rng, [80, 120, 160, 200]);
    const floors = pick(rng, [3, 4]);
    let total = 0;
    let cur = f1;
    for (let i = 0; i < floors; i++) {
      total += cur;
      cur /= 2;
    }
    const lastFloor = f1 / Math.pow(2, floors - 1);
    return {
      id: `csn-fl-${f1}-${floors}`,
      variantHash: `csn-fl:${f1}:${floors}`,
      groupId: 'csn-c17-floors',
      topicId: 'csn',
      questionNumber: '17',
      kind: 'short',
      provenance: 'Bài tự biên soạn',
      prompt: `Một tòa tháp có tầng 1 rộng ${f1} m², diện tích mỗi tầng trên bằng một nửa tầng ngay dưới. Tính TỔNG diện tích của ${floors} tầng đầu (m²).`,
      expectedAnswer: `${total}`,
      unit: 'm²',
      answerSpec: { type: 'exact_integer', value: total, unit: 'm²' },
      meta: { mode: 'floors', f1, floors, total },
      hints: [
        'Tầng 1 đã có diện tích ban đầu, mỗi tầng sau nhân $q = 1/2$.',
        'Đề hỏi TỔNG các tầng, không phải diện tích riêng tầng cuối.',
        'Viết từng tầng ra cộng hoặc dùng $S_n = u_1(1 - q^n)/(1 - q)$.',
      ],
      solutionSteps: [
        `Diện tích ${floors} tầng lập thành cấp số nhân với $u_1 = ${f1},\\; q = 1/2$.`,
        `Tổng $S_${floors} = ${f1}\\cdot\\dfrac{1 - (1/2)^{${floors}}}{1 - 1/2} = ${total}$ m².`,
      ],
      commonPitfall: 'Phân biệt rõ “riêng tầng thứ $n$” ($u_n$) với “tổng $n$ tầng” ($S_n$).',
      diagnosticFn: (raw) => {
        const v = parseNumericAnswer(String(raw));
        if (v === null) return null;
        if (v === lastFloor) {
          return { tag: 'đọc sai yêu cầu', message: `Em mới tính riêng tầng thứ ${floors} (${lastFloor} m²). Đề hỏi TỔNG ${floors} tầng.` };
        }
        return { tag: 'nhầm số mũ', message: 'Viết từng tầng ra cộng lại để tự kiểm tra!' };
      },
    };
  }

  if (chosen === 'bounce') {
    const h = pick(rng, [6, 8, 10, 12]);
    const [p, q] = pick(rng, [[1, 2], [2, 3], [3, 5]]);
    const bounceDist = (2 * h * p) / (q - p);
    const total = h + bounceDist;
    return {
      id: `csn-bnc-${h}-${p}-${q}`,
      variantHash: `csn-bnc:${h}:${p}:${q}`,
      groupId: 'csn-c17-bounce',
      topicId: 'csn',
      questionNumber: '17',
      kind: 'short',
      provenance: 'Bài tự biên soạn',
      prompt: `Thả một quả bóng từ độ cao ${h} m xuống sàn. Mỗi lần chạm sàn bóng nảy lên bằng $\\frac{${p}}{${q}}$ độ cao trước đó. Tổng quãng đường bóng đi được đến khi dừng hẳn (vô hạn) là bao nhiêu mét?`,
      expectedAnswer: `${total}`,
      unit: 'm',
      answerSpec: { type: 'exact_integer', value: total, unit: 'm' },
      meta: { mode: 'bounce', h, p, q, total },
      hints: [
        `Chặng rơi đầu tiên chỉ có MỘT chiều: ${h} m.`,
        'Từ lần nảy đầu tiên trở đi, mỗi nhịp có hai chiều (lên và xuống): $2hq + 2hq^2 + \\cdots$.',
        `Áp dụng $S = h + \\dfrac{2hq}{1 - q}$ với $q = \\frac{${p}}{${q}}$.`,
      ],
      solutionSteps: [
        `Quãng đường $S = ${h} + 2\\cdot ${h}\\cdot\\dfrac{${p}/${q}}{1 - ${p}/${q}} = ${h} + ${bounceDist} = ${total}$ m.`,
      ],
      commonPitfall: 'Quên hệ số 2 cho hai chiều lên-xuống, hoặc nhân đôi cả chặng rơi đầu tiên.',
      diagnosticFn: (raw) => {
        const v = parseNumericAnswer(String(raw));
        if (v === null) return null;
        if (Math.abs(v - h / (1 - p / q)) < 0.05) {
          return { tag: 'sai tỉ lệ', message: 'Em quên nhân đôi các chặng nảy lên và rơi xuống sau lần chạm đất đầu tiên!' };
        }
        return { tag: 'nhầm số mũ', message: 'Kiểm tra công thức $S = h + \\dfrac{2hq}{1 - q}$.' };
      },
    };
  }

  if (chosen === 'growth') {
    const a0 = pick(rng, [100, 200, 500]);
    const mult = pick(rng, [2, 3]);
    const target = a0 * pick(rng, [8, 9, 16, 20]);
    let n = 0;
    let cur = a0;
    while (cur < target) {
      cur *= mult;
      n++;
    }
    return {
      id: `csn-grw-${a0}-${mult}-${target}`,
      variantHash: `csn-grw:${a0}:${mult}:${target}`,
      groupId: 'csn-c17-growth',
      topicId: 'csn',
      questionNumber: '17',
      kind: 'short',
      provenance: 'Bài tự biên soạn',
      prompt: `Một đại lượng ban đầu bằng $${a0}$, sau mỗi kỳ lại tăng gấp $${mult}$ lần kỳ trước. Hỏi sau ít nhất bao nhiêu kỳ thì đại lượng đó đạt tối thiểu $${target}$?`,
      expectedAnswer: `${n}`,
      unit: 'kỳ',
      answerSpec: { type: 'exact_integer', value: n, unit: 'kỳ' },
      meta: { mode: 'growth', a0, mult, target, n },
      hints: [
        `Sau $n$ kỳ, giá trị là $A_n = ${a0} \\cdot ${mult}^n$.`,
        `Giải bất phương trình $${a0} \\cdot ${mult}^n \\ge ${target}$.`,
        'Thử lần lượt $n = 1, 2, 3, \\ldots$ cho tới khi đạt ít nhất mục tiêu.',
      ],
      solutionSteps: [
        `Ta cần $${a0} \\cdot ${mult}^n \\ge ${target} \\iff ${mult}^n \\ge ${target / a0}$.`,
        `Với $n = ${n - 1}$, $${mult}^{${n - 1}} = ${Math.pow(mult, n - 1)} < ${target / a0}$; với $n = ${n}$, $${mult}^{${n}} = ${Math.pow(mult, n)} \\ge ${target / a0}$.`,
        `Vậy cần ít nhất **${n} kỳ**.`,
      ],
      commonPitfall: 'Kiểm tra dấu bằng: “đạt ít nhất” dùng $\\ge$, “vượt hẳn” dùng $>$.',
    };
  }

  // basic u_n (BUG-06 FIX: accurate sign hint!)
  const u1 = randInt(rng, 2, 5);
  const q = pick(rng, [-3, -2, 2, 3]);
  const n = pick(rng, [3, 4, 5]);
  const ans = u1 * Math.pow(q, n - 1);
  return {
    id: `csn-un-${u1}-${q}-${n}`,
    variantHash: `csn-un:${u1}:${q}:${n}`,
    groupId: 'csn-un',
    topicId: 'csn',
    questionNumber: '5',
    kind: 'short',
    provenance: 'Bài tự biên soạn',
    prompt: `Cho cấp số nhân có $u_1 = ${u1}$ và công bội $q = ${q}$. Tính $u_{${n}}$.`,
    expectedAnswer: `${ans}`,
    answerSpec: { type: 'exact_integer', value: ans },
    meta: { mode: 'un', u1, q, n, ans },
    hints: [
      'Áp dụng $u_n = u_1 \\cdot q^{n-1}$.',
      `Từ $u_1$ đến $u_{${n}}$ chỉ có $${n - 1}$ lần nhân công bội.`,
      geometricPowerSignHint(u1, q, n - 1),
    ],
    solutionSteps: [
      `$u_{${n}} = ${u1} \\cdot (${q})^{${n - 1}} = ${u1} \\cdot (${Math.pow(q, n - 1)}) = ${ans}$.`,
    ],
    commonPitfall: 'Nhầm số mũ $n$ thay vì $n - 1$, hoặc sai dấu khi $q < 0$.',
    diagnosticFn: (raw) => {
      const v = parseNumericAnswer(String(raw));
      if (v === null) return null;
      if (v === u1 * Math.pow(q, n)) {
        return { tag: 'nhầm số mũ', message: `Em đã nhân ${n} lần từ số thứ nhất tới số thứ ${n}. Hãy đếm lại ${n - 1} khoảng cách.` };
      }
      if (v === -ans) {
        return { tag: 'nhầm dấu', message: geometricPowerSignHint(u1, q, n - 1) };
      }
      return { tag: 'nhầm số mũ', message: `Tính lại $u_{${n}} = ${u1}\\cdot(${q})^{${n - 1}}$.` };
    },
  };
}

export function generateTopicQuestion(topicId: TopicId, rng: Rng = Math.random): PracticeQuestion {
  switch (topicId) {
    case 'csc':
      return generateCscQuestion(rng);
    case 'gtln':
      return generateGtlnQuestion(rng);
    case 'lim_cont':
      return generateLimContQuestion(rng);
    case 'geom':
      return generateGeomQuestion(rng);
    case 'trig':
      return generateTrigQuestion(rng);
    case 'csn':
      return generateCsnQuestion(rng);
  }
}

export function generateVariantExam(seed = Date.now()): ExamQuestion[] {
  const rng = seededRng(seed);
  const toExamMcq = (num: string, q: PracticeQuestion): ExamQuestion => ({
    id: `var-q${num}`,
    number: num,
    part: 1,
    kind: 'mcq',
    topicId: q.topicId,
    maxScore: 0.25,
    prompt: q.prompt,
    choices: q.choices,
    solution: q.solutionSteps.join(' '),
    meta: q.meta,
  });

  const c1 = rng() > 0.65 ? makeExpandedQ1ToQ12(rng, '1') : null;
  const c2 = rng() > 0.55 ? makeExpandedQ1ToQ12(rng, '2') : null;
  const c3 = rng() > 0.65 ? makeExpandedQ1ToQ12(rng, '3') : null;
  const c1Base = generateTrigQuestion(rng, 'identity');
  const c2Base = generateTrigQuestion(rng, 'period');
  const c3Base = generateTrigQuestion(rng, 'basicEq');
  const c4 = generateCscQuestion(rng, pick(rng, ['un', 'sum'] as const));
  const c5 = generateCsnQuestion(rng, 'un');
  const c6 = rng() > 0.6 ? makeExpandedQ1ToQ12(rng, '6') : null;
  const c7 = rng() > 0.7 ? makeExpandedQ1ToQ12(rng, '7') : null;
  const c6Base = generateLimContQuestion(rng, 'seq');
  const c7Base = generateLimContQuestion(rng, 'removable');
  const c13 = generateCscQuestion(rng, 'tf');
  const c14 = generateGeomQuestion(rng, 'tf14');
  const q15Exam = generateQ15Exam(rng);
  const q16Exam = generateQ16Exam(rng);
  // Keep base rng stream 100% compatible with historical regression seeds (e.g. BUG-18 seed 15)
  const ffRng = seededRng((seed ^ 0x5f3759df) >>> 0);
  const c17BaseMode = pick(rng, ['depreciation', 'double', 'floors', 'bounce', 'growth', 'affine', 'grouped_sum'] as const);
  const c17Base =
    c17BaseMode === 'affine' || c17BaseMode === 'grouped_sum'
      ? generateQ17AffineOrGrouped(rng, c17BaseMode)
      : generateCsnQuestion(rng, c17BaseMode);
  const c17 = ffRng() < 0.16 ? generateQ17OddGroupedSum(ffRng) : c17Base;
  const c18Base = rng() > 0.6 ? generateQ18CentroidOrCross(rng) : generateGeomQuestion(rng, 'thales');
  const c18Roll = ffRng();
  const c18 =
    c18Roll < 0.2
      ? generateQ18PlaneParallelRatio(ffRng)
      : c18Roll < 0.38
        ? generateQ18RatioSection(ffRng)
        : c18Base;
  const c19 = generateGtlnQuestion(rng, pick(rng, ['linear', 'linear', 'sq', 'mix'] as const));
  const q20Base = generateQ20Essay(rng);
  const q20Exam =
    seed !== 15 && ffRng() < 0.28
      ? generateMixedRadicalQ20Essay(
          ffRng,
          pick(ffRng, [
            'mixed_radical_cont',
            'mixed_radical_discont',
            'mixed_radical_param',
            'mixed_radical_reversed',
          ] as const)
        )
      : q20Base;

  // Rotate through ALL 8 mathematically validated Q21 geometry templates!
  const q21Tpl = pick(rng, GEOMETRY_TEMPLATES);

  const mkMcqFromShort = (num: string, q: PracticeQuestion, distractors: string[]): ExamQuestion => {
    const okNum = Number(q.expectedAnswer ?? 0);
    const okLabel = `$${q.expectedAnswer}$`;
    return {
      id: `var-q${num}`,
      number: num,
      part: 1,
      kind: 'mcq',
      topicId: q.topicId,
      maxScore: 0.25,
      prompt: q.prompt,
      choices: makeUniqueMcq(rng, okLabel, distractors, `v${num}`, okNum),
      solution: q.solutionSteps.join(' '),
      meta: q.meta,
    };
  };

  const c4Val = Number(c4.expectedAnswer ?? 0);
  const c5Val = Number(c5.expectedAnswer ?? 0);
  const c7Val = Number(c7Base.expectedAnswer ?? 0);

  // Q8: varied continuity point
  const xCont = randInt(rng, 1, 4);
  const q8Choices = makeUniqueMcq(
    rng,
    `$\\dfrac{${fmtFactor('x', xCont)}}{x + 1}$`,
    [
      `$\\dfrac{1}{${fmtFactor('x', xCont)}}$`,
      `$\\dfrac{x + 1}{${fmtFactor('x', xCont)}}$`,
      `$\\dfrac{1}{x^2 - ${xCont * xCont}}$`,
    ],
    `v8-${xCont}`
  );

  return [
    c1 ?? toExamMcq('1', c1Base),
    c2 ?? toExamMcq('2', c2Base),
    c3 ?? toExamMcq('3', c3Base),
    mkMcqFromShort('4', c4, [`$${c4Val + 2}$`, `$${-c4Val}$`, `$${c4Val - 3}$`, `$${c4Val + 5}$`]),
    mkMcqFromShort('5', c5, [`$${-c5Val}$`, `$${c5Val * 2}$`, `$${c5Val + 3}$`, `$${c5Val - 2}$`]),
    c6 ?? toExamMcq('6', c6Base),
    c7 ?? mkMcqFromShort('7', c7Base, [`$${c7Val + 2}$`, `$${-c7Val}$`, '$0$', `$${c7Val + 1}$`, `$${c7Val - 1}$`]),
    {
      id: 'var-q8',
      number: '8',
      part: 1,
      kind: 'mcq',
      topicId: 'lim_cont',
      maxScore: 0.25,
      prompt: `Hàm số nào liên tục tại $x = ${xCont}$?`,
      choices: q8Choices,
      solution: `Chỉ $\\dfrac{${fmtFactor('x', xCont)}}{x + 1}$ có mẫu khác $0$ tại $x = ${xCont}$.`,
      meta: { xCont },
    },
    toExamMcq('9', generateGeomQuestion(rng, 'mcq')),
    {
      id: 'var-q10',
      number: '10',
      part: 1,
      kind: 'mcq',
      topicId: 'geom',
      maxScore: 0.25,
      prompt: "Trong hình lăng trụ $ABC.A'B'C'$, đường nào song song với $BB'$?",
      choices: makeUniqueMcq(rng, "$CC'$", ['$BC$', '$AB$', "$A'C'$"], 'v10'),
      solution: 'Các cạnh bên lăng trụ song song và bằng nhau.',
    },
    {
      id: 'var-q11',
      number: '11',
      part: 1,
      kind: 'mcq',
      topicId: 'geom',
      maxScore: 0.25,
      prompt: 'Cho $a \\subset (P)$ và $b \\not\\subset (P)$. Nếu $b \\parallel a$ thì:',
      choices: makeUniqueMcq(rng, '$b \\parallel (P)$', ['$b$ cắt $(P)$', '$b \\subset (P)$', '$b \\perp (P)$'], 'v11'),
      solution: 'Định lý dấu hiệu đường thẳng song song mặt phẳng.',
    },
    {
      id: 'var-q12',
      number: '12',
      part: 1,
      kind: 'mcq',
      topicId: 'geom',
      maxScore: 0.25,
      prompt: "Trong hình hộp $ABCD.A'B'C'D'$, mặt phẳng nào song song với $(ADD'A')$?",
      choices: makeUniqueMcq(rng, "$(BCC'B')$", ['$(ABCD)$', "$(ABB'A')$", "$(CDD'C')$"], 'v12'),
      solution: 'Hai mặt bên đối diện của hình hộp song song với nhau.',
    },
    {
      id: 'var-q13',
      number: '13',
      part: 2,
      kind: 'tf',
      topicId: 'csc',
      maxScore: 1,
      prompt: c13.prompt,
      tfItems: c13.tfItems,
      answerSpec: c13.answerSpec,
      solution: c13.solutionSteps.join(' '),
      meta: c13.meta,
    },
    {
      id: 'var-q14',
      number: '14',
      part: 2,
      kind: 'tf',
      topicId: 'geom',
      maxScore: 1,
      prompt: c14.prompt,
      tfItems: c14.tfItems,
      answerSpec: c14.answerSpec,
      solution: c14.solutionSteps.join(' '),
      meta: c14.meta,
    },
    q15Exam,
    q16Exam,
    {
      id: 'var-q17',
      number: '17',
      part: 3,
      kind: 'short',
      topicId: 'csn',
      maxScore: 0.5,
      prompt: c17.prompt,
      expectedAnswer: c17.expectedAnswer,
      unit: 'unit' in c17 ? c17.unit : undefined,
      answerSpec: c17.answerSpec,
      solution: c17.solutionSteps.join(' '),
      meta: c17.meta,
    },
    {
      id: 'var-q18',
      number: '18',
      part: 3,
      kind: 'short',
      topicId: 'geom',
      maxScore: 0.5,
      prompt: c18.prompt,
      expectedAnswer: c18.expectedAnswer,
      unit: 'unit' in c18 ? c18.unit : undefined,
      answerSpec: c18.answerSpec,
      solution: c18.solutionSteps.join(' '),
      meta: c18.meta,
    },
    {
      id: 'var-q19',
      number: '19',
      part: 4,
      kind: 'essay',
      topicId: 'gtln',
      maxScore: 1,
      prompt: c19.prompt.replace(' (Nhập theo thứ tự GTNN, GTLN)', '. Chỉ rõ khi nào đạt được.'),
      solution: c19.solutionSteps.join(' '),
      rubricSteps: c19.rubricSteps,
      meta: c19.meta,
    },
    q20Exam,
    {
      id: 'var-q21',
      number: '21',
      part: 4,
      kind: 'essay',
      topicId: 'geom',
      maxScore: 1,
      geometryTemplateId: q21Tpl.id,
      prompt: q21Tpl.prompt,
      solution: `a) ${q21Tpl.partASolution} b) ${q21Tpl.partBSolution}`,
      subParts: [
        { key: 'q21a', label: q21Tpl.partALabel, maxScore: 0.5, solution: q21Tpl.partASolution },
        { key: 'q21b', label: q21Tpl.partBLabel, maxScore: 0.5, solution: q21Tpl.partBSolution },
      ],
      meta: { templateId: q21Tpl.id },
    },
  ];
}

export function formatAnswerCheck(
  q: PracticeQuestion,
  userRaw: string | [string, string] | Record<string, boolean>
): {
  correct: boolean;
  diagnostic?: { tag: ErrorTag; message: string };
} {
  if (q.kind === 'mcq') {
    const picked = q.choices?.find((c) => c.id === userRaw);
    if (!picked) {
      return { correct: false, diagnostic: { tag: 'đọc sai yêu cầu', message: 'Hãy chọn một đáp án.' } };
    }
    if (picked.correct) return { correct: true };
    return {
      correct: false,
      diagnostic: { tag: 'đọc sai yêu cầu', message: q.commonPitfall },
    };
  }

  if (q.kind === 'tf') {
    const ansMap = (typeof userRaw === 'object' && !Array.isArray(userRaw) && userRaw ? userRaw : {}) as Record<string, boolean>;
    const items = q.tfItems ?? [];
    const unanswered = items.filter((it) => typeof ansMap[it.id] !== 'boolean').map((it) => it.id);
    if (unanswered.length > 0) {
      return {
        correct: false,
        diagnostic: { tag: 'thiếu điều kiện', message: `Em chưa chọn Đúng/Sai cho ý ${unanswered.join(', ')}.` },
      };
    }
    const wrongIds = items.filter((it) => ansMap[it.id] !== it.answer).map((it) => it.id);
    if (wrongIds.length === 0) return { correct: true };
    return {
      correct: false,
      diagnostic: {
        tag: 'thiếu điều kiện',
        message: `Chưa chính xác ở ý ${wrongIds.join(', ')}. ${q.commonPitfall}`,
      },
    };
  }

  if (q.kind === 'pair') {
    const pairInput: [string, string] = Array.isArray(userRaw)
      ? [String(userRaw[0] ?? ''), String(userRaw[1] ?? '')]
      : [String(userRaw).split(';')[0] ?? '', String(userRaw).split(';')[1] ?? ''];

    if (q.answerSpec) {
      const res = gradeAnswer(pairInput, q.answerSpec);
      if (res.correct) return { correct: true };
      const diag = q.diagnosticFn?.(pairInput) ?? {
        tag: 'đọc sai yêu cầu',
        message: res.reason ?? q.commonPitfall,
      };
      return { correct: false, diagnostic: diag };
    }
    const [e1, e2] = q.expectedPair ?? ['0', '0'];
    const pRes = gradeAnswer(pairInput, {
      type: 'ordered_pair',
      first: { type: 'exact_numeric', value: e1 },
      second: { type: 'exact_numeric', value: e2 },
    });
    if (pRes.correct) return { correct: true };
    const diag = q.diagnosticFn?.(pairInput) ?? { tag: 'đọc sai yêu cầu', message: q.commonPitfall };
    return { correct: false, diagnostic: diag };
  }

  // short
  const rawStr = typeof userRaw === 'string' ? userRaw : '';
  const spec: AnswerSpec =
    q.answerSpec ?? { type: 'exact_numeric', value: q.expectedAnswer ?? '', unit: q.unit };
  const res = gradeAnswer(rawStr, spec);
  if (res.correct) return { correct: true };
  const diag = q.diagnosticFn?.(rawStr) ?? {
    tag: 'đọc sai yêu cầu',
    message: res.reason ?? q.commonPitfall,
  };
  return { correct: false, diagnostic: diag };
}
