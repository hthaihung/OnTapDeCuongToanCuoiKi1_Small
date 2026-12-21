// Focused exam-coverage generators for Q20 (all 10+ modes), Q15, Q16, Q17 (affine & grouped_sum),
// Q18 (centroid & cross_section), and concrete geometry T/F (Q14).
// Every generated item carries structured `meta` for truly independent verification.

import { ExamQuestion, McqChoice, PracticeQuestion, TrueFalseItem } from '../types';
import { isValidTriangle } from './geometry3d';
import { fmtFactor, fmtLinear, fmtQuadratic, fmtSignedConst, fmtTrigArg } from './latexFormat';
import { mathEquivKey, parseNumericAnswer } from './parser';
import { Rational, addRat, cmpRat, divRat, formatPiLatex, mulRat, rat, sortAndDedupeRat, subRat } from './rational';
import { Rng, fisherYates, pick, randInt } from './rng';
import { solveTrigRoots, TrigFn, TrigSpecialValue } from './trigRoots';

function makeMcq4(rng: Rng, okLabel: string, distractors: string[], prefix: string, baseNum?: number): McqChoice[] {
  const seen = new Set<string>([mathEquivKey(okLabel)]);
  const list: McqChoice[] = [{ id: `${prefix}-ok`, label: okLabel, correct: true }];
  let idx = 0;
  for (const d of distractors) {
    const k = mathEquivKey(d);
    if (!seen.has(k) && list.length < 4) {
      seen.add(k);
      list.push({ id: `${prefix}-d${idx++}`, label: d, correct: false });
    }
  }
  let step = 1;
  const fallback = baseNum ?? parseNumericAnswer(okLabel.replace(/^\$+|\$+$/g, ''));
  while (list.length < 4 && step < 100) {
    const n = fallback !== null && Number.isFinite(fallback)
      ? Math.round(fallback) + (step % 2 === 1 ? Math.ceil(step / 2) : -Math.ceil(step / 2))
      : step;
    const lbl = `$${n}$`;
    const k = mathEquivKey(lbl);
    if (!seen.has(k)) {
      seen.add(k);
      list.push({ id: `${prefix}-f${idx++}`, label: lbl, correct: false });
    }
    step++;
  }
  return fisherYates(rng, list);
}

// ============================================================
// Q14: Randomized concrete geometry True/False configurations
// ============================================================
export function generateRandomizedGeomTf14(rng: Rng): PracticeQuestion {
  const cfgType = pick(rng, ['tetra', 'pyramid_rect', 'prism'] as const);

  type SlotPair = { t: Omit<TrueFalseItem, 'id'>; f: Omit<TrueFalseItem, 'id'>; key: string };
  let prompt = '';
  let slots: SlotPair[] = [];

  if (cfgType === 'tetra') {
    prompt = 'Cho tứ diện $ABCD$. Gọi $M, N, P$ lần lượt là trung điểm các cạnh $AB, AC, AD$. Xét tính đúng sai:';
    slots = [
      {
        key: 'mem',
        t: { statement: '$M$ thuộc mặt phẳng $(ABC)$.', answer: true, reason: 'Vì $M \\in AB \\subset (ABC)$.' },
        f: { statement: '$M$ thuộc mặt phẳng $(BCD)$.', answer: false, reason: 'Vì $M$ là trung điểm $AB$ và $A \\notin (BCD)$ nên $M \\notin (BCD)$.' },
      },
      {
        key: 'mn',
        t: { statement: '$MN \\parallel BC$.', answer: true, reason: '$MN$ là đường trung bình của $\\triangle ABC$ nên $MN \\parallel BC$.' },
        f: { statement: '$MN \\parallel BD$.', answer: false, reason: '$MN \\parallel BC$, mà $BC$ cắt $BD$ nên $MN$ không song song $BD$.' },
      },
      {
        key: 'mp',
        t: { statement: '$MP \\parallel (BCD)$.', answer: true, reason: '$MP \\parallel BD \\subset (BCD)$ và $M \\notin (BCD)$.' },
        f: { statement: '$MP$ cắt mặt phẳng $(BCD)$.', answer: false, reason: '$MP \\parallel BD \\subset (BCD)$ và $M \\notin (BCD)$ nên $MP \\parallel (BCD)$.' },
      },
      {
        key: 'pln',
        t: { statement: '$(MNP) \\parallel (BCD)$.', answer: true, reason: 'Hai đường $MN, MP$ cắt nhau tại $M$, lần lượt song song $BC, BD$.' },
        f: { statement: '$(MNP)$ cắt $(BCD)$.', answer: false, reason: 'Hai mặt phẳng song song vì $MN \\parallel BC$, $MP \\parallel BD$ cắt nhau tại $M$.' },
      },
    ];
  } else if (cfgType === 'pyramid_rect') {
    prompt = 'Cho hình chóp $S.ABCD$ đáy hình chữ nhật tâm $O$. Gọi $M$ là trung điểm $SC$. Xét tính đúng sai:';
    slots = [
      {
        key: 'int',
        t: { statement: 'Giao tuyến của $(SAC)$ và $(SBD)$ là $SO$.', answer: true, reason: 'Hai mặt phẳng có hai điểm chung phân biệt $S$ và $O$.' },
        f: { statement: 'Giao tuyến của $(SAC)$ và $(SBD)$ là $SC$.', answer: false, reason: '$C \\notin (SBD)$ nên giao tuyến là $SO$, không phải $SC$.' },
      },
      {
        key: 'base',
        t: { statement: 'Hai đường thẳng $AB$ và $CD$ song song nhau.', answer: true, reason: '$ABCD$ là hình chữ nhật nên $AB \\parallel CD$.' },
        f: { statement: 'Đường thẳng $AB$ và $CD$ chéo nhau.', answer: false, reason: '$ABCD$ là hình chữ nhật nên $AB \\parallel CD$ (đồng phẳng).' },
      },
      {
        key: 'skew',
        t: { statement: 'Đường thẳng $SA$ và $CD$ chéo nhau.', answer: true, reason: '$S \\notin (ABCD)$ và $A \\notin CD$, nên $SA, CD$ không đồng phẳng.' },
        f: { statement: 'Đường thẳng $SA$ và $CD$ song song nhau.', answer: false, reason: '$SA$ và $CD$ không đồng phẳng nên chúng chéo nhau.' },
      },
      {
        key: 'mid',
        t: { statement: '$OM \\parallel (SAD)$.', answer: true, reason: '$OM$ là đường trung bình $\\triangle SAC \\Rightarrow OM \\parallel SA \\subset (SAD)$ và $O \\notin (SAD)$.' },
        f: { statement: '$OM$ cắt $(SAD)$ tại $A$.', answer: false, reason: '$OM \\parallel SA \\subset (SAD)$ và $O \\notin (SAD)$ nên $OM \\parallel (SAD)$.' },
      },
    ];
  } else {
    prompt = "Cho hình lăng trụ $ABC.A'B'C'$. Gọi $I$ là trung điểm $BC$. Xét tính đúng sai:";
    slots = [
      {
        key: 'edge',
        t: { statement: "$AA' \\parallel BB'$.", answer: true, reason: 'Các cạnh bên của hình lăng trụ song song và bằng nhau.' },
        f: { statement: "$AA'$ cắt $BB'$.", answer: false, reason: 'Hai cạnh bên của hình lăng trụ luôn song song nhau.' },
      },
      {
        key: 'base',
        t: { statement: "$(ABC) \\parallel (A'B'C')$.", answer: true, reason: 'Hai mặt đáy của hình lăng trụ song song với nhau.' },
        f: { statement: "$(ABC)$ cắt $(A'B'C')$ theo giao tuyến $BC$.", answer: false, reason: 'Hai mặt đáy của hình lăng trụ song song, không có điểm chung.' },
      },
      {
        key: 'skew',
        t: { statement: "$A'B$ và $B'C'$ chéo nhau.", answer: true, reason: "$A' \\notin (BCC'B')$ và $B \\notin B'C'$, nên hai đường không đồng phẳng." },
        f: { statement: "$A'B \\parallel B'C'$.", answer: false, reason: "$A'B$ và $B'C'$ không đồng phẳng (chéo nhau)." },
      },
      {
        key: 'lp',
        t: { statement: "$BC \\parallel (A'B'C')$.", answer: true, reason: "$BC \\subset (ABC) \\parallel (A'B'C')$ nên $BC \\parallel (A'B'C')$." },
        f: { statement: "$AI$ cắt $(A'B'C')$.", answer: false, reason: "$AI \\subset (ABC) \\parallel (A'B'C')$ nên $AI \\parallel (A'B'C')$." },
      },
    ];
  }

  const chosen = slots.map((s) => ({ key: s.key, useTrue: rng() > 0.5, item: s }));
  const ordered = fisherYates(rng, chosen);
  const tfItems: TrueFalseItem[] = ordered.map((c, idx) => ({
    id: ['a', 'b', 'c', 'd'][idx],
    ...(c.useTrue ? c.item.t : c.item.f),
  }));
  const canonicalBits = chosen.map((c) => `${c.key}:${c.useTrue ? 1 : 0}`).join(',');
  const truths = tfItems.map((it) => (it.answer ? 'T' : 'F')).join('');

  return {
    id: `geom-tf-${cfgType}-${canonicalBits}`,
    variantHash: `geom-tf:${cfgType}:${canonicalBits}`,
    groupId: 'geom-c14-tf',
    topicId: 'geom',
    questionNumber: '14',
    kind: 'tf',
    provenance: 'Bài tự biên soạn',
    prompt,
    tfItems,
    answerSpec: { type: 'true_false', answers: Object.fromEntries(tfItems.map((i) => [i.id, i.answer])) },
    meta: { mode: 'tf14', configType: cfgType, truths },
    hints: [
      'Phác hình nhanh ra nháp để phân biệt đồng phẳng và chéo nhau.',
      'Dùng đường trung bình trong tam giác và tính chất song song của đáy.',
      'Hai mặt phẳng song song thì mọi đường trong mặt này đều song song với mặt kia.',
    ],
    solutionSteps: tfItems.map((it) => `Ý ${it.id} (${it.answer ? 'Đúng' : 'Sai'}): ${it.reason}`),
    commonPitfall: 'Đừng nhầm hai đường chéo nhau với hai đường song song hoặc cắt nhau.',
  };
}

// ============================================================
// Q20: Complete essay coverage (11 modes)
// ============================================================
export function generateQ20Essay(rng: Rng): ExamQuestion {
  const mode = pick(rng, [
    'direct',
    'removable_cont',
    'removable_wrong_val',
    'radical_cont',
    'radical_discont',
    'piecewise_equal',
    'piecewise_unequal',
    'param_lin',
    'param_quad',
    'discontinuity_cond',
  ] as const);

  const mkEssay = (prompt: string, solution: string, rubricSteps: string[], meta: Record<string, number | string | boolean>): ExamQuestion => ({
    id: `var-q20`,
    number: '20',
    part: 4,
    kind: 'essay',
    topicId: 'lim_cont',
    maxScore: 1,
    prompt,
    solution,
    rubricSteps,
    meta,
  });

  if (mode === 'direct') {
    const a = randInt(rng, 1, 4);
    const p = randInt(rng, 1, 3);
    const c = randInt(rng, -3, 5);
    const q = randInt(rng, 1, 3);
    const numVal = p * a + c;
    const denVal = a + q;
    return mkEssay(
      `Xét tính liên tục của hàm số $f(x) = \\dfrac{${fmtLinear(p, c, 'x')}}{${fmtLinear(1, q, 'x')}}$ tại $x = ${a}$.`,
      `Tập xác định: $D = \\mathbb{R} \\setminus \\{${-q}\\}$. Vì $${a} \\in D$ nên hàm số xác định tại $x = ${a}$ và $f(${a}) = \\dfrac{${numVal}}{${denVal}}$. Mặt khác $\\lim_{x \\to ${a}} f(x) = \\dfrac{${numVal}}{${denVal}} = f(${a})$. Vậy hàm số liên tục tại $x = ${a}$.`,
      [
        `Kiểm tra $x = ${a}$ thuộc tập xác định (mẫu khác $0$)`,
        `Tính đúng $f(${a})$`,
        `Tính đúng $\\lim_{x \\to ${a}} f(x) = f(${a})$`,
        `Kết luận hàm số liên tục tại $x = ${a}$`,
      ],
      { q20Mode: 'direct', a, p, c, q, continuous: true }
    );
  }

  if (mode === 'removable_cont' || mode === 'removable_wrong_val') {
    const a = randInt(rng, 1, 5);
    let b = randInt(rng, -4, 4);
    if (b === a) b = a - 3;
    const limVal = a - b;
    const isCont = mode === 'removable_cont';
    const fVal = isCont ? limVal : limVal + pick(rng, [1, 2, -1, -2]);
    const numLatex = fmtQuadratic(1, -(a + b), a * b, 'x');
    const denLatex = fmtFactor('x', a);
    return mkEssay(
      `Xét tính liên tục tại $x = ${a}$ của hàm số $$f(x) = \\begin{cases} \\dfrac{${numLatex}}{${denLatex}} & x \\ne ${a} \\\\ ${fVal} & x = ${a}. \\end{cases}$$`,
      `Ta có $f(${a}) = ${fVal}$ (1). Khi $x \\ne ${a}$: $f(x) = \\dfrac{${fmtFactor('x', a)}${fmtFactor('x', b)}}{${denLatex}} = ${fmtLinear(1, -b, 'x')}$. Do đó $\\lim_{x \\to ${a}} f(x) = ${a} - (${b}) = ${limVal}$ (2). ${isCont ? `Từ (1) và (2), $\\lim_{x \\to ${a}} f(x) = f(${a}) = ${limVal}$. Vậy hàm số liên tục tại $x = ${a}$.` : `Từ (1) và (2), $\\lim_{x \\to ${a}} f(x) = ${limVal} \\ne f(${a}) = ${fVal}$. Vậy hàm số gián đoạn tại $x = ${a}$.`}`,
      [
        `Tính đúng giá trị $f(${a}) = ${fVal}$`,
        `Phân tích nhân tử và rút gọn đúng biểu thức khi $x \\ne ${a}$`,
        `Tính đúng giới hạn $\\lim_{x \\to ${a}} f(x) = ${limVal}$`,
        `So sánh và kết luận đúng (${isCont ? 'liên tục' : 'gián đoạn'})`,
      ],
      { q20Mode: mode, a, b, limVal, fVal, continuous: isCont }
    );
  }

  if (mode === 'radical_cont' || mode === 'radical_discont') {
    const r = pick(rng, [2, 3, 4]);
    const a = randInt(rng, 0, 4);
    const shift = r * r - a;
    const isCont = mode === 'radical_cont';
    const denL = 2 * r;
    const fValNum = isCont ? 1 : 2;
    const shiftStr = fmtLinear(1, shift, 'x');
    const denStr = fmtLinear(1, -a, 'x');
    const fValTex = fValNum === 1 ? `\\frac{1}{${denL}}` : `\\frac{1}{${r}}`;
    return mkEssay(
      `Xét tính liên tục tại $x = ${a}$ của hàm số $$f(x) = \\begin{cases} \\dfrac{\\sqrt{${shiftStr}} - ${r}}{${denStr}} & x \\ne ${a} \\\\ ${fValTex} & x = ${a}. \\end{cases}$$`,
      `Ta có $f(${a}) = ${fValTex}$ (1). Khi $x \\ne ${a}$, nhân cả tử và mẫu với biểu thức liên hợp $\\sqrt{${shiftStr}} + ${r}$: $f(x) = \\dfrac{${denStr}}{(${denStr})(\\sqrt{${shiftStr}} + ${r})} = \\dfrac{1}{\\sqrt{${shiftStr}} + ${r}}$. Do đó $\\lim_{x \\to ${a}} f(x) = \\dfrac{1}{${r} + ${r}} = \\dfrac{1}{${denL}}$ (2). ${isCont ? `Từ (1) và (2), $\\lim_{x \\to ${a}} f(x) = f(${a})$. Vậy hàm số liên tục tại $x = ${a}$.` : `Từ (1) và (2), $\\lim_{x \\to ${a}} f(x) = \\frac{1}{${denL}} \\ne f(${a}) = ${fValTex}$. Vậy hàm số gián đoạn tại $x = ${a}$.`}`,
      [
        `Tính đúng $f(${a})$`,
        `Nhân liên hợp đúng cả tử và mẫu`,
        `Tính đúng giới hạn $\\dfrac{1}{${denL}}$`,
        `So sánh và kết luận đúng (${isCont ? 'liên tục' : 'gián đoạn'})`,
      ],
      { q20Mode: mode, a, r, shift, limNum: 1, limDen: denL, fValNum, fValDen: denL, continuous: isCont }
    );
  }

  if (mode === 'piecewise_equal' || mode === 'piecewise_unequal') {
    const a = randInt(rng, -1, 3);
    const k1 = randInt(rng, 1, 3);
    const c1 = randInt(rng, -2, 3);
    const lMinus = k1 * a + c1;
    const isCont = mode === 'piecewise_equal';
    const lPlus = isCont ? lMinus : lMinus + pick(rng, [1, 2, -1, -2]);
    const k2 = randInt(rng, 1, 2);
    const c2 = lPlus - k2 * a;
    return mkEssay(
      `Xét tính liên tục tại $x = ${a}$ của hàm số $$f(x) = \\begin{cases} ${fmtLinear(k1, c1, 'x')} & x \\le ${a} \\\\ ${fmtLinear(k2, c2, 'x')} & x > ${a}. \\end{cases}$$`,
      `Ta có $f(${a}) = ${lMinus}$ (1). Giới hạn trái: $L_- = \\lim_{x \\to ${a}^-} (${fmtLinear(k1, c1, 'x')}) = ${lMinus}$ (2). Giới hạn phải: $L_+ = \\lim_{x \\to ${a}^+} (${fmtLinear(k2, c2, 'x')}) = ${lPlus}$ (3). ${isCont ? `Từ (1), (2), (3), $L_- = L_+ = f(${a}) = ${lMinus}$. Vậy hàm số liên tục tại $x = ${a}$.` : `Từ (2) và (3), $L_- = ${lMinus} \\ne L_+ = ${lPlus}$ nên không tồn tại giới hạn tại $${a}$. Vậy hàm số gián đoạn tại $x = ${a}$.`}`,
      [
        `Tính đúng giá trị tại điểm $f(${a}) = ${lMinus}$`,
        `Tính đúng giới hạn trái $L_- = ${lMinus}$`,
        `Tính đúng giới hạn phải $L_+ = ${lPlus}$`,
        `Kết luận đúng (${isCont ? 'liên tục' : 'gián đoạn'})`,
      ],
      { q20Mode: mode, a, k1, c1, k2, c2, lMinus, lPlus, fVal: lMinus, continuous: isCont }
    );
  }

  if (mode === 'param_quad') {
    const r1 = randInt(rng, 2, 5);
    let r2 = randInt(rng, -3, 1);
    if (r2 === r1) r2 = r1 - 3;
    const a = randInt(rng, 1, 3);
    const limVal = 2 * a;
    const bCoef = -(r1 + r2);
    const cCoef = r1 * r2 + limVal;
    const fALatex = fmtQuadratic(1, bCoef, cCoef, 'm');
    const eqZeroLatex = fmtQuadratic(1, bCoef, r1 * r2, 'm');
    return mkEssay(
      `Tìm tham số thực $m$ để hàm số $$f(x) = \\begin{cases} \\dfrac{x^2 - ${a * a}}{${fmtFactor('x', a)}} & x \\ne ${a} \\\\ ${fALatex} & x = ${a} \\end{cases}$$ liên tục tại $x = ${a}$.`,
      `Ta có $f(${a}) = ${fALatex}$ (1). Khi $x \\ne ${a}$: $f(x) = x + ${a} \\Rightarrow \\lim_{x \\to ${a}} f(x) = ${limVal}$ (2). Hàm số liên tục tại $${a} \\iff ${fALatex} = ${limVal} \\iff ${eqZeroLatex} = 0 \\iff ${fmtFactor('m', r1)}${fmtFactor('m', r2)} = 0 \\iff m = ${r1}$ hoặc $m = ${r2}$.`,
      [
        `Tính đúng $f(${a}) = ${fALatex}$`,
        `Khử $0/0$ và tính đúng giới hạn bằng $${limVal}$`,
        `Lập đúng phương trình $${eqZeroLatex} = 0$`,
        `Giải đúng $m = ${r1}$ hoặc $m = ${r2}$`,
      ],
      { q20Mode: 'param_quad', a, r1, r2, bCoef, cCoef, limVal }
    );
  }

  if (mode === 'discontinuity_cond') {
    const a = randInt(rng, 1, 3);
    const k = randInt(rng, 2, 4);
    const c = randInt(rng, -2, 3);
    const limVal = k * a + c;
    const shift = randInt(rng, -3, 3);
    const m0 = limVal - shift;
    const fALatex = fmtLinear(1, shift, 'm');
    return mkEssay(
      `Tìm điều kiện của tham số thực $m$ để hàm số $$f(x) = \\begin{cases} ${fmtLinear(k, c, 'x')} & x < ${a} \\\\ ${fALatex} & x = ${a} \\\\ ${fmtLinear(k, c, 'x')} & x > ${a} \\end{cases}$$ GIÁN ĐOẠN tại $x = ${a}$.`,
      `Ta có $f(${a}) = ${fALatex}$ (1) và $\\lim_{x \\to ${a}} f(x) = ${limVal}$ (2). Hàm liên tục tại $${a} \\iff ${fALatex} = ${limVal} \\iff m = ${m0}$. Do đó hàm số gián đoạn tại $x = ${a} \\iff m \\ne ${m0}$.`,
      [
        `Tính đúng $f(${a}) = ${fALatex}$`,
        `Tính đúng giới hạn hai phía bằng $${limVal}$`,
        `Tìm được điều kiện liên tục $m = ${m0}$`,
        `Lấy phần còn lại để kết luận gián đoạn khi $m \\ne ${m0}$`,
      ],
      { q20Mode: 'discontinuity_cond', a, k, c, limVal, shift, m0 }
    );
  }

  // param_lin
  const a = randInt(rng, 1, 3);
  const k = randInt(rng, 2, 4);
  const c = randInt(rng, -2, 3);
  const mTrue = k * a + c - a;
  return mkEssay(
    `Tìm $m$ để hàm số $$f(x) = \\begin{cases} ${fmtLinear(k, c, 'x')} & x \\le ${a} \\\\ x + m & x > ${a} \\end{cases}$$ liên tục tại $x = ${a}$.`,
    `Ta có $f(${a}) = L_- = ${k * a + c}$ và $L_+ = ${a} + m$. Hàm liên tục tại $${a} \\iff ${a} + m = ${k * a + c} \\iff m = ${mTrue}$.`,
    [
      `Tính đúng giá trị tại điểm $f(${a})$`,
      `Tính đúng giới hạn trái $L_-$`,
      `Tính đúng giới hạn phải $L_+$`,
      `Cho $L_- = L_+ = f(${a})$ và giải đúng $m = ${mTrue}$`,
    ],
    { q20Mode: 'param_lin', a, k, c, mTrue }
  );
}

// ============================================================
// Q15: Expanded trig root problems
// ============================================================
export function generateQ15Exam(rng: Rng): ExamQuestion {
  const mode = pick(rng, [
    'count_basic',
    'count_neg',
    'count_shifted',
    'smallest_pos',
    'largest_root',
    'sum_roots',
    'quadratic_sin_cos',
  ] as const);

  if (mode === 'quadratic_sin_cos') {
    const fn: TrigFn = pick(rng, ['sin', 'cos'] as const);
    // 2t^2 - 3t + 1 = 0 => t = 1 or t = 1/2
    const variant = pick(rng, [
      { eq: `2\\${fn}^2 x - 3\\${fn} x + 1 = 0`, vals: ['1', '1/2'] as TrigSpecialValue[], desc: '$t = 1$ hoặc $t = \\frac{1}{2}$' },
      { eq: `2\\${fn}^2 x - \\${fn} x - 1 = 0`, vals: ['1', '-1/2'] as TrigSpecialValue[], desc: '$t = 1$ hoặc $t = -\\frac{1}{2}$' },
    ]);
    const rightN = 2;
    const allRootsRaw: Rational[] = [];
    for (const v of variant.vals) {
      allRootsRaw.push(...solveTrigRoots({ fn, k: 1, phase: rat(0), value: v, left: rat(0), right: rat(rightN), leftClosed: true, rightClosed: true }).allRoots);
    }
    const uniqueRoots = sortAndDedupeRat(allRootsRaw);
    return {
      id: 'var-q15',
      number: '15',
      part: 3,
      kind: 'short',
      topicId: 'trig',
      maxScore: 0.5,
      prompt: `Phương trình $${variant.eq}$ có bao nhiêu nghiệm trên $[0,\\; 2\\pi]$?`,
      expectedAnswer: `${uniqueRoots.length}`,
      answerSpec: { type: 'exact_integer', value: uniqueRoots.length },
      solution: `Đặt $t = \\${fn} x$ ($-1 \\le t \\le 1$), giải được ${variant.desc}. Các nghiệm trên $[0, 2\\pi]$ là ${uniqueRoots.map((r) => `$${formatPiLatex(r)}$`).join(', ')} (${uniqueRoots.length} nghiệm).`,
      meta: { q15Mode: 'quadratic_sin_cos', fn, rightN, vals: variant.vals.join(','), expectedCount: uniqueRoots.length },
    };
  }

  const fn: TrigFn = pick(rng, ['sin', 'cos'] as const);
  const k = pick(rng, [2, 3]);
  const phase: Rational =
    mode === 'count_shifted' ? pick(rng, [rat(1, 3), rat(-1, 3), rat(1, 6), rat(-1, 6)]) : rat(0);
  const value: TrigSpecialValue = mode === 'count_shifted' ? pick(rng, ['0', '1/2'] as TrigSpecialValue[]) : '0';
  const left = mode === 'count_neg' ? pick(rng, [rat(-1), rat(-2)]) : rat(0);
  const right = mode === 'count_neg' ? pick(rng, [rat(1), rat(2)]) : pick(rng, [rat(2), rat(3)]);
  const leftClosed = rng() > 0.35;
  const rightClosed = rng() > 0.35;

  const sol = solveTrigRoots({ fn, k, phase, value, left, right, leftClosed, rightClosed });
  const baseMeta = {
    q15Mode: mode,
    fn,
    k,
    phaseNum: phase.num,
    phaseDen: phase.den,
    value,
    leftNum: left.num,
    leftDen: left.den,
    rightNum: right.num,
    rightDen: right.den,
    leftClosed,
    rightClosed,
  };

  if (mode === 'smallest_pos' && sol.smallestPositivePi) {
    const sp = sol.smallestPositivePi;
    return {
      id: 'var-q15',
      number: '15',
      part: 3,
      kind: 'short',
      topicId: 'trig',
      maxScore: 0.5,
      prompt: `Tìm nghiệm dương nhỏ nhất của phương trình $${sol.equationLatex}$ trên $${sol.intervalLatex}$. (Có thể nhập π hoặc pi.)`,
      expectedAnswer: formatPiLatex(sp).replace('\\frac{', '(').replace('}{', ')/(').replace('}', ')'),
      answerSpec: { type: 'exact_pi_multiple', coeff: sp },
      solution: `${sol.steps.join(' ')} Nghiệm dương nhỏ nhất là $${formatPiLatex(sp)}$.`,
      meta: { ...baseMeta, ansNum: sp.num, ansDen: sp.den },
    };
  }

  if (mode === 'largest_root' && sol.largestRootPi) {
    const lr = sol.largestRootPi;
    return {
      id: 'var-q15',
      number: '15',
      part: 3,
      kind: 'short',
      topicId: 'trig',
      maxScore: 0.5,
      prompt: `Tìm nghiệm lớn nhất của phương trình $${sol.equationLatex}$ trên $${sol.intervalLatex}$. (Có thể nhập π hoặc pi.)`,
      expectedAnswer: `${lr.num}/${lr.den}*pi`,
      answerSpec: { type: 'exact_pi_multiple', coeff: lr },
      solution: `${sol.steps.join(' ')} Nghiệm lớn nhất là $${formatPiLatex(lr)}$.`,
      meta: { ...baseMeta, ansNum: lr.num, ansDen: lr.den },
    };
  }

  if (mode === 'sum_roots' && sol.count > 0) {
    const sr = sol.sumRootsPi;
    return {
      id: 'var-q15',
      number: '15',
      part: 3,
      kind: 'short',
      topicId: 'trig',
      maxScore: 0.5,
      prompt: `Tính TỔNG tất cả các nghiệm của phương trình $${sol.equationLatex}$ trên $${sol.intervalLatex}$. (Có thể nhập π hoặc pi.)`,
      expectedAnswer: `${sr.num}/${sr.den}*pi`,
      answerSpec: { type: 'exact_pi_multiple', coeff: sr },
      solution: `${sol.steps.join(' ')} Tổng các nghiệm bằng $${formatPiLatex(sr)}$.`,
      meta: { ...baseMeta, ansNum: sr.num, ansDen: sr.den },
    };
  }

  return {
    id: 'var-q15',
    number: '15',
    part: 3,
    kind: 'short',
    topicId: 'trig',
    maxScore: 0.5,
    prompt: `Phương trình $${sol.equationLatex}$ có bao nhiêu nghiệm trên $${sol.intervalLatex}$?`,
    expectedAnswer: `${sol.count}`,
    answerSpec: { type: 'exact_integer', value: sol.count },
    solution: `${sol.steps.join(' ')} Tổng cộng có ${sol.count} nghiệm.`,
    meta: { ...baseMeta, q15Mode: mode === 'count_neg' || mode === 'count_shifted' ? mode : 'count_basic', expectedCount: sol.count },
  };
}

// ============================================================
// Q16: Expanded continuity parameter problems
// ============================================================
export function generateQ16Exam(rng: Rng): ExamQuestion {
  const mode = pick(rng, ['paramQuad_sum', 'paramQuad_intCount', 'interval_cont', 'radical_param'] as const);

  if (mode === 'paramQuad_intCount') {
    const a = randInt(rng, 1, 3);
    const limVal = 2 * a;
    const bound = pick(rng, [4, 9, 16]); // m^2 <= bound => 2*sqrt(bound)+1 integers
    const kMax = Math.round(Math.sqrt(bound));
    const count = 2 * kMax + 1;
    const cShift = limVal - bound;
    return {
      id: 'var-q16',
      number: '16',
      part: 3,
      kind: 'short',
      topicId: 'lim_cont',
      maxScore: 0.5,
      prompt: `Cho $f(x) = \\dfrac{x^2 - ${a * a}}{${fmtFactor('x', a)}}$ khi $x \\ne ${a}$ và $f(${a}) = m^2 ${fmtSignedConst(cShift)}$. Có bao nhiêu giá trị nguyên của $m$ để $f(${a}) \\le \\lim_{x \\to ${a}} f(x)$?`,
      expectedAnswer: `${count}`,
      answerSpec: { type: 'exact_integer', value: count },
      solution: `$\\lim_{x \\to ${a}} f(x) = ${limVal}$. Yêu cầu $m^2 ${fmtSignedConst(cShift)} \\le ${limVal} \\iff m^2 \\le ${bound} \\iff -${kMax} \\le m \\le ${kMax}$, có ${count} giá trị nguyên của $m$.`,
      meta: { q16Mode: 'paramQuad_intCount', a, limVal, cShift, bound, count },
    };
  }

  if (mode === 'interval_cont') {
    const a = randInt(rng, 1, 3);
    const k = randInt(rng, 2, 4);
    const c = randInt(rng, -2, 4);
    const mVal = k * a + c - a;
    return {
      id: 'var-q16',
      number: '16',
      part: 3,
      kind: 'short',
      topicId: 'lim_cont',
      maxScore: 0.5,
      prompt: `Tìm giá trị thực của $m$ để hàm số $f(x) = \\begin{cases} ${fmtLinear(k, c, 'x')} & (x \\le ${a}) \\\\ x + m & (x > ${a}) \\end{cases}$ liên tục trên $\\mathbb{R}$.`,
      expectedAnswer: `${mVal}`,
      answerSpec: { type: 'exact_integer', value: mVal },
      solution: `Hàm số liên tục trên mỗi khoảng $(-\\infty, ${a})$ và $(${a}, +\\infty)$. Để liên tục trên $\\mathbb{R}$ cần liên tục tại $x = ${a}$: $L_- = f(${a}) = ${k * a + c}$ bằng $L_+ = ${a} + m$, suy ra $m = ${mVal}$.`,
      meta: { q16Mode: 'interval_cont', a, k, c, mVal },
    };
  }

  if (mode === 'radical_param') {
    const r = pick(rng, [2, 3, 4]);
    const a = randInt(rng, 0, 4);
    const shift = r * r - a;
    const p = randInt(rng, -3, 3);
    const mTrue = 1 - p; // f(a) = (m + p) / (2r) = 1 / (2r) => m = 1 - p
    const shiftStr = fmtLinear(1, shift, 'x');
    const denStr = fmtLinear(1, -a, 'x');
    return {
      id: 'var-q16',
      number: '16',
      part: 3,
      kind: 'short',
      topicId: 'lim_cont',
      maxScore: 0.5,
      prompt: `Cho $f(x) = \\dfrac{\\sqrt{${shiftStr}} - ${r}}{${denStr}}$ khi $x \\ne ${a}$ và $f(${a}) = \\dfrac{${fmtLinear(1, p, 'm')}}{${2 * r}}$. Tìm $m$ để hàm số liên tục tại $x = ${a}$.`,
      expectedAnswer: `${mTrue}`,
      answerSpec: { type: 'exact_integer', value: mTrue },
      solution: `Nhân liên hợp được $\\lim_{x \\to ${a}} f(x) = \\dfrac{1}{${2 * r}}$. Cho $\\dfrac{${fmtLinear(1, p, 'm')}}{${2 * r}} = \\dfrac{1}{${2 * r}} \\iff ${fmtLinear(1, p, 'm')} = 1 \\iff m = ${mTrue}$.`,
      meta: { q16Mode: 'radical_param', a, r, shift, p, mTrue },
    };
  }

  // Default paramQuad_sum (BUG-01 fixed)
  const r1 = randInt(rng, 2, 5);
  let r2 = randInt(rng, -3, 1);
  if (r2 === r1) r2 = r1 - 3;
  const a = randInt(rng, 1, 3);
  const limVal = 2 * a;
  const bCoef = -(r1 + r2);
  const cCoef = r1 * r2 + limVal;
  const sumRoots = r1 + r2;
  const fALatex = fmtQuadratic(1, bCoef, cCoef, 'm');
  const eqZeroLatex = fmtQuadratic(1, bCoef, r1 * r2, 'm');
  return {
    id: 'var-q16',
    number: '16',
    part: 3,
    kind: 'short',
    topicId: 'lim_cont',
    maxScore: 0.5,
    prompt: `Cho $f(x) = \\dfrac{x^2 - ${a * a}}{${fmtFactor('x', a)}}$ khi $x \\ne ${a}$ và $f(${a}) = ${fALatex}$. Tính tổng các giá trị thực của $m$ để hàm liên tục tại $x = ${a}$.`,
    expectedAnswer: `${sumRoots}`,
    answerSpec: { type: 'exact_integer', value: sumRoots },
    solution: `$\\lim_{x \\to ${a}} f(x) = ${limVal}$. Liên tục $\\iff ${eqZeroLatex} = 0 \\iff ${fmtFactor('m', r1)}${fmtFactor('m', r2)} = 0$, nghiệm $m = ${r1}, ${r2}$, tổng bằng $${sumRoots}$.`,
    meta: { mode: 'paramQuad', q16Mode: 'paramQuad_sum', a, r1, r2, bCoef, cCoef, limVal, sumRoots },
  };
}

// ============================================================
// Q17: Expanded applied CSN (including affine recurrence & grouped sums)
// ============================================================
export function generateQ17AffineOrGrouped(rng: Rng, force?: 'affine' | 'grouped_sum'): PracticeQuestion {
  const mode = force ?? pick(rng, ['affine', 'grouped_sum'] as const);

  if (mode === 'affine') {
    const u0 = randInt(rng, 2, 6);
    const q = pick(rng, [2, 3]);
    const b = randInt(rng, 1, 5);
    const n = pick(rng, [3, 4]);
    let cur = u0;
    for (let i = 0; i < n; i++) cur = q * cur + b;
    return {
      id: `csn-aff-${u0}-${q}-${b}-${n}`,
      variantHash: `csn-aff:${u0}:${q}:${b}:${n}`,
      groupId: 'csn-c17-affine',
      topicId: 'csn',
      questionNumber: '17',
      kind: 'short',
      provenance: 'Bài tự biên soạn',
      prompt: `Một dãy số cho bởi $u_0 = ${u0}$ và $u_{n+1} = ${q}u_n + ${b}$ với mọi $n \\ge 0$. Tính $u_{${n}}$.`,
      expectedAnswer: `${cur}`,
      answerSpec: { type: 'exact_integer', value: cur },
      meta: { mode: 'affine', u0, q, b, n, ans: cur },
      hints: [
        'Tính tuần tự từng bước từ $u_0$ lên $u_1, u_2, \\ldots$',
        `Hoặc áp dụng công thức $u_n = u_0 q^n + b\\dfrac{1 - q^n}{1 - q}$.`,
        `Kiểm tra lại bằng phép tính tay đủ ${n} bước.`,
      ],
      solutionSteps: [
        `Áp dụng truy hồi $u_{n+1} = ${q}u_n + ${b}$ qua ${n} bước từ $u_0 = ${u0}$.`,
        `Kết quả: $u_{${n}} = ${cur}$.`,
      ],
      commonPitfall: 'Nhớ giữ đúng thứ tự: nhân $q$ trước rồi mới cộng $b$.',
    };
  }

  // grouped_sum: T1, T2 = q^m * T1, ask T3 = q^m * T2
  const r = pick(rng, [2, 3]); // q^m
  const t1 = randInt(rng, 3, 12);
  const t2 = t1 * r;
  const t3 = t2 * r;
  const m = pick(rng, [3, 4, 5]);
  return {
    id: `csn-grp-${t1}-${r}-${m}`,
    variantHash: `csn-grp:${t1}:${r}:${m}`,
    groupId: 'csn-c17-grouped',
    topicId: 'csn',
    questionNumber: '17',
    kind: 'short',
    provenance: 'Bài tự biên soạn',
    prompt: `Một cấp số nhân có tổng $${m}$ số hạng đầu bằng $${t1}$, tổng $${m}$ số hạng tiếp theo bằng $${t2}$. Tính tổng $${m}$ số hạng kế tiếp nữa (tức $T_3$).`,
    expectedAnswer: `${t3}`,
    answerSpec: { type: 'exact_integer', value: t3 },
    meta: { mode: 'grouped_sum', t1, t2, t3, r, m },
    hints: [
      `Hai nhóm liên tiếp cùng độ dài ${m} số hạng thỏa $T_2 = q^{${m}} T_1$.`,
      `Tìm tỉ số $q^{${m}} = T_2 / T_1 = ${t2} / ${t1} = ${r}$.`,
      `Suy ra $T_3 = q^{${m}} T_2 = ${r} \\cdot ${t2}$.`,
    ],
    solutionSteps: [
      `Ta có $T_2 = q^{${m}} T_1 \\Rightarrow q^{${m}} = \\dfrac{${t2}}{${t1}} = ${r}$.`,
      `Do đó $T_3 = q^{${m}} T_2 = ${r} \\cdot ${t2} = ${t3}$.`,
    ],
    commonPitfall: 'Nhầm $T_1, T_2, T_3$ là cấp số cộng thay vì cấp số nhân với công bội $q^m$.',
  };
}

// ============================================================
// Q18: Expanded geometry (centroid & cross-section)
// ============================================================
export function generateQ18CentroidOrCross(rng: Rng): PracticeQuestion {
  const mode = pick(rng, ['centroid', 'cross_section'] as const);

  if (mode === 'centroid') {
    const k = randInt(rng, 2, 7);
    const BC = 3 * k; // G1G2 = (2/3)*MN = (2/3)*(BC/2) = BC/3 = k
    return {
      id: `geom-cent-${BC}`,
      variantHash: `geom-cent:${BC}`,
      groupId: 'geom-c18-centroid',
      topicId: 'geom',
      questionNumber: '18',
      kind: 'short',
      provenance: 'Bài tự biên soạn',
      prompt: `Cho tứ diện $S.ABC$ có $BC = ${BC}$ cm. Gọi $G_1, G_2$ lần lượt là trọng tâm các tam giác $SAB$ và $SAC$. Tính độ dài $G_1G_2$ (cm).`,
      expectedAnswer: `${k}`,
      unit: 'cm',
      answerSpec: { type: 'exact_integer', value: k, unit: 'cm' },
      meta: { mode: 'centroid', BC, ans: k },
      hints: [
        'Gọi $M, N$ lần lượt là trung điểm $AB$ và $AC$.',
        'Trong $\\triangle SMN$, dùng tỉ số trọng tâm $SG_1/SM = SG_2/SN = 2/3$.',
        'Kết hợp đường trung bình $MN = BC/2$ để tính $G_1G_2$.',
      ],
      solutionSteps: [
        `Gọi $M, N$ là trung điểm $AB, AC$ thì $MN = \\frac{BC}{2} = \\frac{${BC}}{2}$ cm.`,
        `Vì $G_1, G_2$ là trọng tâm $\\triangle SAB, \\triangle SAC$ nên $\\frac{SG_1}{SM} = \\frac{SG_2}{SN} = \\frac{2}{3} \\Rightarrow G_1G_2 = \\frac{2}{3}MN = \\frac{1}{3}BC = ${k}$ cm.`,
      ],
      commonPitfall: 'Quên chia thêm cho 2 từ đường trung bình $MN = BC/2$.',
    };
  }

  // cross_section: valid triangle base ABC, plane parallel to (ABC) cuts SA, SB, SC at ratio p/q
  const [p, q] = pick(rng, [[1, 2], [1, 3], [2, 3], [2, 5]]);
  let AB = q * 3;
  let BC = q * 4;
  let CA = q * 5;
  for (let i = 0; i < 30; i++) {
    const a = q * randInt(rng, 2, 6);
    const b = q * randInt(rng, 2, 6);
    const c = q * randInt(rng, 2, 6);
    if (isValidTriangle(a, b, c)) {
      AB = a; BC = b; CA = c;
      break;
    }
  }
  const perimBase = AB + BC + CA;
  const perimSec = (p * perimBase) / q;
  return {
    id: `geom-cross-${p}-${q}-${AB}-${BC}-${CA}`,
    variantHash: `geom-cross:${p}/${q}:${[AB, BC, CA].sort((u, v) => u - v).join(':')}`,
    groupId: 'geom-c18-cross',
    topicId: 'geom',
    questionNumber: '18',
    kind: 'short',
    provenance: 'Bài tự biên soạn',
    prompt: `Cho hình chóp $S.ABC$ có chu vi đáy $\\triangle ABC$ với $AB = ${AB}$ cm, $BC = ${BC}$ cm, $CA = ${CA}$ cm. Một mặt phẳng song song với $(ABC)$ cắt $SA, SB, SC$ lần lượt tại $M, N, P$ sao cho $\\dfrac{SM}{SA} = \\dfrac{${p}}{${q}}$. Tính chu vi thiết diện $\\triangle MNP$ (cm).`,
    expectedAnswer: `${perimSec}`,
    unit: 'cm',
    answerSpec: { type: 'exact_integer', value: perimSec, unit: 'cm' },
    meta: { mode: 'cross_section', p, q, AB, BC, CA, perimBase, perimSec },
    hints: [
      'Giao tuyến của mặt phẳng cắt với mỗi mặt bên song song cạnh đáy tương ứng.',
      `Do đó $MN/AB = NP/BC = PM/CA = ${p}/${q}$.`,
      'Chu vi thiết diện bằng tỉ số đồng dạng nhân với chu vi tam giác đáy.',
    ],
    solutionSteps: [
      `Theo tính chất hai mặt phẳng song song, $MN \\parallel AB, NP \\parallel BC, PM \\parallel CA$ với tỉ số $\\dfrac{${p}}{${q}}$.`,
      `Chu vi đáy $P_{\\triangle ABC} = ${AB} + ${BC} + ${CA} = ${perimBase}$ cm.`,
      `Chu vi thiết diện $P_{\\triangle MNP} = \\dfrac{${p}}{${q}} \\cdot ${perimBase} = ${perimSec}$ cm.`,
    ],
    commonPitfall: 'Đừng nhân với bình phương tỉ số $(p/q)^2$ — đó là tỉ số diện tích, không phải chu vi.',
  };
}

// Re-export helper for Q1-Q12 expanded MCQ variety
export function makeExpandedQ1ToQ12(
  rng: Rng,
  num: '1' | '2' | '3' | '6' | '7' | '8' | '9' | '10' | '11' | '12'
): ExamQuestion | null {
  if (num === '1') {
    const extra = pick(rng, [
      { prompt: 'Đẳng thức nào sau đây không phải là một hằng đẳng thức lượng giác?', ok: '$\\cos 2x = 1 - 2\\cos^2 x$', bad: ['$\\sin 2x = 2\\sin x\\cos x$', '$\\cos 2x = 2\\cos^2 x - 1$', '$\\sin^2 x + \\cos^2 x = 1$'], sol: 'Đúng phải là $\\cos 2x = 2\\cos^2 x - 1 = 1 - 2\\sin^2 x$.' },
      { prompt: 'Công thức nhân đôi của $\\tan 2x$ (khi xác định) là:', ok: '$\\dfrac{2\\tan x}{1 - \\tan^2 x}$', bad: ['$\\dfrac{2\\tan x}{1 + \\tan^2 x}$', '$\\dfrac{\\tan x}{1 - \\tan^2 x}$', '$\\dfrac{1 - \\tan^2 x}{2\\tan x}$'], sol: 'Công thức nhân đôi: $\\tan 2x = \\dfrac{2\\tan x}{1 - \\tan^2 x}$.' },
    ]);
    return { id: 'var-q1', number: '1', part: 1, kind: 'mcq', topicId: 'trig', maxScore: 0.25, prompt: extra.prompt, choices: makeMcq4(rng, extra.ok, extra.bad, 'xq1'), solution: extra.sol };
  }
  if (num === '2') {
    const extra = pick(rng, [
      { prompt: 'Tập xác định của hàm số $y = \\tan x$ là:', ok: '$\\mathbb{R} \\setminus \\{\\frac{\\pi}{2} + k\\pi,\\; k \\in \\mathbb{Z}\\}$', bad: ['$\\mathbb{R} \\setminus \\{k\\pi,\\; k \\in \\mathbb{Z}\\}$', '$\\mathbb{R}$', '$[-1; 1]$'], sol: '$\\tan x = \\sin x / \\cos x$ xác định khi $\\cos x \\ne 0 \\iff x \\ne \\pi/2 + k\\pi$.' },
      { prompt: 'Trong các hàm số sau, hàm số nào là hàm số chẵn?', ok: '$y = \\cos x$', bad: ['$y = \\sin x$', '$y = \\tan x$', '$y = \\cot x$'], sol: 'Chỉ $\\cos(-x) = \\cos x$ là hàm chẵn; sin, tan, cot là hàm lẻ.' },
      { prompt: 'Tập giá trị của hàm số $y = \\sin x$ trên $\\mathbb{R}$ là:', ok: '$[-1; 1]$', bad: ['$[0; 1]$', '$\\mathbb{R}$', '$(-1; 1)$'], sol: 'Hàm sin nhận mọi giá trị từ $-1$ đến $1$.' },
    ]);
    return { id: 'var-q2', number: '2', part: 1, kind: 'mcq', topicId: 'trig', maxScore: 0.25, prompt: extra.prompt, choices: makeMcq4(rng, extra.ok, extra.bad, 'xq2'), solution: extra.sol };
  }
  if (num === '3') {
    const extra = pick(rng, [
      { prompt: 'Họ nghiệm của $\\sin(2x) = 1$ ($k \\in \\mathbb{Z}$) là:', ok: '$x = \\frac{\\pi}{4} + k\\pi$', bad: ['$x = \\frac{\\pi}{4} + 2k\\pi$', '$x = \\frac{\\pi}{2} + k\\pi$', '$x = -\\frac{\\pi}{4} + k\\pi$'], sol: '$2x = \\pi/2 + 2k\\pi \\iff x = \\pi/4 + k\\pi$.' },
      { prompt: 'Họ nghiệm của $\\cos(2x) = -1$ ($k \\in \\mathbb{Z}$) là:', ok: '$x = \\frac{\\pi}{2} + k\\pi$', bad: ['$x = \\pi + 2k\\pi$', '$x = k\\pi$', '$x = \\frac{\\pi}{2} + 2k\\pi$'], sol: '$2x = \\pi + 2k\\pi \\iff x = \\pi/2 + k\\pi$.' },
    ]);
    return { id: 'var-q3', number: '3', part: 1, kind: 'mcq', topicId: 'trig', maxScore: 0.25, prompt: extra.prompt, choices: makeMcq4(rng, extra.ok, extra.bad, 'xq3'), solution: extra.sol };
  }
  if (num === '6') {
    const extra = pick(rng, [
      { prompt: 'Tính $\\lim_{n \\to +\\infty} \\dfrac{3n + 1}{n^2 + 2}$.', ok: '$0$', bad: ['$3$', '$\\frac{1}{2}$', '$+\\infty$'], sol: 'Bậc tử nhỏ hơn bậc mẫu nên giới hạn bằng $0$.' },
      { prompt: 'Tính $\\lim_{n \\to +\\infty} \\left(\\frac{2}{3}\\right)^n$.', ok: '$0$', bad: ['$1$', '$\\frac{2}{3}$', '$+\\infty$'], sol: 'Vì $|2/3| < 1$ nên $(2/3)^n \\to 0$ khi $n \\to +\\infty$.' },
    ]);
    return { id: 'var-q6', number: '6', part: 1, kind: 'mcq', topicId: 'lim_cont', maxScore: 0.25, prompt: extra.prompt, choices: makeMcq4(rng, extra.ok, extra.bad, 'xq6'), solution: extra.sol };
  }
  if (num === '7') {
    const r = pick(rng, [2, 3]);
    const a = randInt(rng, 1, 3);
    const shift = r * r - a;
    return {
      id: 'var-q7',
      number: '7',
      part: 1,
      kind: 'mcq',
      topicId: 'lim_cont',
      maxScore: 0.25,
      prompt: `Tính $\\lim_{x \\to ${a}} \\dfrac{\\sqrt{${fmtLinear(1, shift, 'x')}} - ${r}}{${fmtLinear(1, -a, 'x')}}$.`,
      choices: makeMcq4(rng, `$\\frac{1}{${2 * r}}$`, [`$${2 * r}$`, `$\\frac{1}{${r}}$`, '$0$'], `xq7-${r}-${a}`),
      solution: `Nhân liên hợp được $\\lim_{x \\to ${a}} \\frac{1}{\\sqrt{${fmtLinear(1, shift, 'x')}} + ${r}} = \\frac{1}{${2 * r}}$.`,
    };
  }
  void fmtTrigArg; void addRat; void subRat; void mulRat; void divRat; void cmpRat;
  return null;
}
