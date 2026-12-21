import { ErrorTag, ExamQuestion, McqChoice, PracticeQuestion, TopicId, TrueFalseItem } from '../types';
import { answersEquivalent, parseNumericAnswer, parsePairAnswer } from './parser';
import { formatPiLatex, rat } from './rational';
import { solveTrigRoots } from './trigRoots';

// Deterministic-friendly PRNG so tests and reloads can stay reproducible
function randInt(rng: () => number, min: number, max: number): number {
  return Math.floor(rng() * (max - min + 1)) + min;
}

function pick<T>(rng: () => number, arr: readonly T[]): T {
  return arr[Math.floor(rng() * arr.length)];
}

export function seededRng(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function shuffleChoices(rng: () => number, items: { label: string; correct: boolean; id: string }[]): McqChoice[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function makeUniqueMcq(
  rng: () => number,
  correctLabel: string,
  distractors: string[],
  prefix: string
): McqChoice[] {
  const seen = new Set<string>([correctLabel.replace(/\s+/g, '')]);
  const list: McqChoice[] = [{ id: `${prefix}-ok`, label: correctLabel, correct: true }];
  let idx = 0;
  for (const d of distractors) {
    const key = d.replace(/\s+/g, '');
    if (!seen.has(key) && list.length < 4) {
      seen.add(key);
      list.push({ id: `${prefix}-d${idx++}`, label: d, correct: false });
    }
  }
  return shuffleChoices(rng, list);
}

// ---------- 1. CẤP SỐ CỘNG ----------
export function generateCscQuestion(rng: () => number = Math.random, mode?: 'un' | 'findD' | 'sum' | 'tf'): PracticeQuestion {
  const chosen = mode ?? pick(rng, ['un', 'findD', 'sum', 'tf'] as const);
  const u1 = randInt(rng, -5, 12);
  let d = randInt(rng, -5, 6);
  if (d === 0) d = 3;

  if (chosen === 'un') {
    const n = randInt(rng, 5, 12);
    const ans = u1 + (n - 1) * d;
    const wrongSign = u1 - (n - 1) * d;
    const wrongSteps = u1 + n * d;
    return {
      id: `csc-un-${u1}-${d}-${n}`,
      variantHash: `csc-un:${u1}:${d}:${n}`,
      groupId: 'csc-un',
      topicId: 'csc',
      kind: 'short',
      provenance: 'Bài tự biên soạn',
      prompt: `Cho cấp số cộng có $u_1 = ${u1}$ và công sai $d = ${d}$. Tính $u_{${n}}$.`,
      expectedAnswer: `${ans}`,
      hints: [
        `Từ số thứ 1 đến số thứ ${n} có bao nhiêu bước cộng $d$?`,
        `Áp dụng công thức $u_n = u_1 + (n - 1)d$ với $n = ${n}$.`,
        `Thay số: $u_{${n}} = ${u1} + (${n - 1}) \\cdot (${d})$.`,
      ],
      solutionSteps: [
        `Từ $u_1$ đến $u_{${n}}$ có $${n - 1}$ bước cộng công sai $d = ${d}$.`,
        `$u_{${n}} = ${u1} + ${n - 1}\\cdot(${d}) = ${u1} ${d > 0 ? '+' : ''} ${(n - 1) * d} = ${ans}$.`,
      ],
      commonPitfall: 'Đừng nhân với $n$ thay vì $(n-1)$. Hãy luôn đếm số khoảng cách giữa hai vị trí.',
      diagnosticFn: (raw) => {
        const val = parseNumericAnswer(String(raw));
        if (val === null) return null;
        if (Math.abs(val - wrongSteps) < 1e-6) {
          return {
            tag: 'nhầm số mũ',
            message: `Em đã cộng ${n} lần công sai từ số thứ nhất tới số thứ ${n}. Hãy đếm lại ${n - 1} khoảng cách.`,
          };
        }
        if (Math.abs(val - wrongSign) < 1e-6) {
          return {
            tag: 'nhầm dấu',
            message: `Em bị ngược dấu công sai $d = ${d}$. Kiểm tra lại phép cộng với số âm.`,
          };
        }
        return { tag: 'đọc sai yêu cầu', message: `Kiểm tra lại $u_{${n}} = u_1 + (${n - 1})d$.` };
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
      prompt: `Cấp số cộng có $u_${m} = ${um}$ và $u_${k} = ${uk}$. Tìm công sai $d$ và số hạng đầu $u_1$ (ghi theo thứ tự $d$, $u_1$).`,
      expectedPair: [`${d}`, `${u1}`],
      pairLabels: ['d =', 'u₁ ='],
      hints: [
        `Đếm số bước từ vị trí ${m} đến vị trí ${k}: có ${gap} bước.`,
        `Tính $d = (u_${k} - u_${m}) / (${k} - ${m})$.`,
        `Sau khi có $d$, tính $u_1 = u_${m} - (${m - 1})d$.`,
      ],
      solutionSteps: [
        `Số bước giữa $u_${m}$ và $u_${k}$ là $${k} - ${m} = ${gap}$.`,
        `$d = \\dfrac{${uk} - (${um})}{${gap}} = \\dfrac{${uk - um}}{${gap}} = ${d}$.`,
        `$u_1 = u_${m} - ${m - 1}d = ${um} - ${m - 1}\\cdot(${d}) = ${u1}$.`,
      ],
      commonPitfall: 'Kiểm tra lại bằng cách thay $d, u_1$ vừa tìm vào công thức để tính ngược $u_k$.',
      diagnosticFn: (raw) => {
        const pair = parsePairAnswer(String(raw));
        if (!pair) return null;
        if (Math.abs(pair[0] - u1) < 1e-6 && Math.abs(pair[1] - d) < 1e-6) {
          return { tag: 'đọc sai yêu cầu', message: 'Em đã ghi đúng hai số nhưng bị đảo thứ tự. Đề yêu cầu $(d,\\; u_1)$.' };
        }
        if (Math.abs(pair[0] - -d) < 1e-6) {
          return { tag: 'nhầm dấu', message: `Công sai bị ngược dấu. Lấy số hạng sau trừ số hạng trước: $u_${k} - u_${m}$.` };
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
      hints: [
        `Tính số hạng cuối $u_{${n}} = u_1 + (${n - 1})d$ trước.`,
        `Dùng công thức $S_n = \\dfrac{n(u_1 + u_n)}{2}$.`,
        `Ở đây $u_{${n}} = ${un}$, thay vào $S_{${n}} = \\dfrac{${n}(${u1} + (${un}))}{2}$.`,
      ],
      solutionSteps: [
        `Tính $u_{${n}} = ${u1} + ${n - 1}\\cdot(${d}) = ${un}$.`,
        `Tính $S_{${n}} = \\dfrac{${n}(${u1} + ${un})}{2} = \\dfrac{${n}\\cdot(${u1 + un})}{2} = ${sn}$.`,
      ],
      commonPitfall: 'Đừng quên chia cho 2 trong công thức tổng $S_n$, và không nhầm $u_n$ với $S_n$.',
      diagnosticFn: (raw) => {
        const v = parseNumericAnswer(String(raw));
        if (v === null) return null;
        if (Math.abs(v - un) < 1e-6) {
          return { tag: 'đọc sai yêu cầu', message: `Em đang nhập $u_{${n}} = ${un}$ (một số hạng). Đề hỏi tổng $S_{${n}}$ của ${n} số hạng đầu.` };
        }
        if (Math.abs(v - sn * 2) < 1e-6) {
          return { tag: 'sai tỉ lệ', message: 'Em quên chia cho 2 trong công thức tổng $S_n = n(u_1+u_n)/2$.' };
        }
        return { tag: 'nhầm dấu', message: 'Kiểm tra lại dấu khi tính $u_n$ và cộng $u_1 + u_n$.' };
      },
    };
  }

  // tf (Câu 13 style)
  const u2 = u1 + d;
  const u5 = u1 + 4 * d;
  const s10 = 5 * (2 * u1 + 9 * d);
  const bCorrect = rng() > 0.5;
  const dCorrect = rng() > 0.5;
  const u1Shown = bCorrect ? u1 : u1 + (rng() > 0.5 ? 1 : -1);
  const s10Shown = dCorrect ? s10 : s10 + 10 * (rng() > 0.5 ? -1 : 1);
  const constTerm = u1 - d;
  const unFormula =
    constTerm === 0 ? `${d}n` : constTerm > 0 ? `${d}n + ${constTerm}` : `${d}n - ${Math.abs(constTerm)}`;

  const tfItems: TrueFalseItem[] = [
    { id: 'a', statement: `Công sai của cấp số cộng bằng $${d}$.`, answer: true, reason: `$d = (u_5 - u_2)/3 = (${u5} - (${u2}))/3 = ${d}$.` },
    { id: 'b', statement: `Số hạng đầu bằng $${u1Shown}$.`, answer: bCorrect, reason: `$u_1 = u_2 - d = ${u2} - (${d}) = ${u1}$.` },
    { id: 'c', statement: `Công thức số hạng tổng quát là $u_n = ${unFormula}$.`, answer: true, reason: `$u_n = ${u1} + (n-1)(${d}) = ${unFormula}$.` },
    { id: 'd', statement: `Tổng 10 số hạng đầu bằng $${s10Shown}$.`, answer: dCorrect, reason: `$S_{10} = 10[2(${u1}) + 9(${d})]/2 = ${s10}$.` },
  ];

  return {
    id: `csc-tf-${u1}-${d}-${bCorrect}-${dCorrect}`,
    variantHash: `csc-tf:${u1}:${d}:${bCorrect ? 1 : 0}:${dCorrect ? 1 : 0}`,
    groupId: 'csc-c13-tf',
    topicId: 'csc',
    questionNumber: '13',
    kind: 'tf',
    provenance: 'Bài tự biên soạn',
    prompt: `Cho cấp số cộng có $u_2 = ${u2}$ và $u_5 = ${u5}$. Xét tính đúng sai của từng ý sau:`,
    tfItems,
    hints: [
      'Tìm $d$ và $u_1$ trên nháp trước khi đọc từng ý a, b, c, d.',
      'Giữa $u_2$ và $u_5$ có 3 bước nên $d = (u_5 - u_2)/3$.',
      'Thay $n=1$ vào công thức tổng quát ở ý c để kiểm tra nhanh $u_1$.',
    ],
    solutionSteps: tfItems.map((it) => `Ý ${it.id} (${it.answer ? 'Đúng' : 'Sai'}): ${it.reason}`),
    commonPitfall: 'Đừng vội đoán từng ý tách rời; tìm đúng $(u_1, d)$ trước sẽ kiểm soát được cả 4 ý.',
  };
}

// ---------- 2. GTLN, GTNN LƯỢNG GIÁC ----------
export function generateGtlnQuestion(rng: () => number = Math.random, mode?: 'linear' | 'sq' | 'mix' | 'narrow'): PracticeQuestion {
  const chosen = mode ?? pick(rng, ['linear', 'linear', 'sq', 'mix', 'narrow'] as const);

  if (chosen === 'sq') {
    const a = pick(rng, [-6, -5, -4, -3, 2, 3, 4, 6]);
    const d = randInt(rng, -3, 6);
    const fn = pick(rng, ['sin', 'cos'] as const);
    const mn = Math.min(d, a + d);
    const mx = Math.max(d, a + d);
    return {
      id: `gtln-sq-${fn}-${a}-${d}`,
      variantHash: `gtln-sq:${fn}:${a}:${d}`,
      groupId: 'gtln-sq',
      topicId: 'gtln',
      questionNumber: '19',
      kind: 'pair',
      provenance: 'Bài tự biên soạn',
      prompt: `Tìm GTNN và GTLN của $y = ${a}\\${fn}^2 x ${d >= 0 ? '+' : '-'} ${Math.abs(d)}$ trên $\\mathbb{R}$. (Nhập theo thứ tự GTNN, GTLN)`,
      expectedPair: [`${mn}`, `${mx}`],
      pairLabels: ['min y =', 'max y ='],
      hints: [
        `Chú ý miền giá trị của bình phương: $0 \\le \\${fn}^2 x \\le 1$ (không phải $[-1, 1]$!).`,
        `Nhân cả ba vế với $${a}$ (nếu $${a} < 0$ nhớ đổi chiều bất đẳng thức).`,
        `Cộng thêm $${d}$ để so sánh hai đầu mút $${d}$ và $${a + d}$.`,
      ],
      solutionSteps: [
        `Ta có $0 \\le \\${fn}^2 x \\le 1$.`,
        a > 0
          ? `Nhân với ${a}: $0 \\le ${a}\\${fn}^2 x \\le ${a} \\Rightarrow ${mn} \\le y \\le ${mx}$.`
          : `Nhân với ${a} (đổi chiều): $${a} \\le ${a}\\${fn}^2 x \\le 0 \\Rightarrow ${mn} \\le y \\le ${mx}$.`,
        `Vậy $\\min y = ${mn}$ và $\\max y = ${mx}$.`,
      ],
      commonPitfall: 'Nhầm $0 \\le \\sin^2 x \\le 1$ thành $-1 \\le \\sin^2 x \\le 1$.',
      diagnosticFn: (raw) => {
        const pair = parsePairAnswer(String(raw));
        if (!pair) return null;
        if (Math.abs(pair[0] - mx) < 1e-6 && Math.abs(pair[1] - mn) < 1e-6) {
          return { tag: 'đọc sai yêu cầu', message: 'Em đã đảo thứ tự GTNN và GTLN. Hãy nhập (min, max).' };
        }
        const wrongLow = d - Math.abs(a);
        const wrongHigh = d + Math.abs(a);
        if (Math.abs(pair[0] - wrongLow) < 1e-6 && Math.abs(pair[1] - wrongHigh) < 1e-6) {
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
    const cStr = c === 0 ? '' : c > 0 ? ` + ${c}` : ` - ${Math.abs(c)}`;
    return {
      id: `gtln-mix-${p}-${q}-${c}`,
      variantHash: `gtln-mix:${p}:${q}:${c}`,
      groupId: 'gtln-mix',
      topicId: 'gtln',
      kind: 'pair',
      provenance: 'Bài tự biên soạn',
      prompt: `Tìm GTNN và GTLN của $y = ${p}\\sin x ${qStr}${cStr}$ trên $\\mathbb{R}$. (Nhập theo thứ tự GTNN, GTLN)`,
      expectedPair: [`${mn}`, `${mx}`],
      pairLabels: ['min y =', 'max y ='],
      hints: [
        `Tính biên độ $R = \\sqrt{a^2 + b^2} = \\sqrt{${p}^2 + (${q})^2}$.`,
        `Biểu thức đưa về $R\\sin(x + \\varphi) ${cStr}$.`,
        `Trên toàn trục số, cận dưới là $c - R$, cận trên là $c + R$.`,
      ],
      solutionSteps: [
        `Biên độ $R = \\sqrt{${p * p} + ${q * q}} = \\sqrt{${R * R}} = ${R}$.`,
        `Viết $y = ${R}\\sin(x + \\varphi)${cStr} với $\\cos\\varphi = ${p}/${R},\\; \\sin\\varphi = ${q}/${R}$.`,
        `Vì $-1 \\le \\sin(x+\\varphi) \\le 1$ nên $${mn} \\le y \\le ${mx}$.`,
      ],
      commonPitfall: 'Đừng cộng $|a| + |b|$! Phải dùng căn tổng bình phương $R = \\sqrt{a^2 + b^2}$.',
      diagnosticFn: (raw) => {
        const pair = parsePairAnswer(String(raw));
        if (!pair) return null;
        const naive = Math.abs(p) + Math.abs(q);
        if (Math.abs(pair[1] - (c + naive)) < 1e-6) {
          return { tag: 'thiếu điều kiện', message: `Không thể lấy $|a|+|b|=${naive}$ vì $\\sin x$ và $\\cos x$ không cùng đạt $\\pm 1$ tại một $x$. Phải tính $R=\\sqrt{a^2+b^2}=${R}$.` };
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
    const dStr = d === 0 ? '' : d > 0 ? ` + ${d}` : ` - ${Math.abs(d)}`;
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
      hints: [
        'Vì miền bị giới hạn $[0, \\pi/6]$, góc $\\pi/2$ KHÔNG nằm trong miền này!',
        'Trên $[0, \\pi/6]$, hàm $\\sin x$ đồng biến từ $\\sin 0 = 0$ đến $\\sin(\\pi/6) = 1/2$.',
        `Suy ra $0 \\le \\sin x \\le 1/2 \\Rightarrow ${mn} \\le y \\le ${mx}$.`,
      ],
      solutionSteps: [
        'Với $x \\in [0, \\pi/6]$, ta có $0 \\le \\sin x \\le \\dfrac{1}{2}$.',
        `Nhân ${a} và cộng ${d}: $${mn} \\le y \\le ${mx}$.`,
        `GTNN bằng $${mn}$ tại $x = 0$, GTLN bằng $${mx}$ tại $x = \\pi/6$.`,
      ],
      commonPitfall: 'Trên miền hẹp, phải kiểm tra xem góc đạt biên có nằm trong đoạn đề cho hay không.',
      diagnosticFn: (raw) => {
        const pair = parsePairAnswer(String(raw));
        if (!pair) return null;
        if (Math.abs(pair[1] - (d + a)) < 1e-6) {
          return { tag: 'thiếu điều kiện', message: 'Trên $[0, \\pi/6]$ thì $\\sin x$ chỉ đạt tối đa $1/2$, không đạt được $1$!' };
        }
        return { tag: 'đọc sai yêu cầu', message: 'Tính $\\sin 0 = 0$ và $\\sin(\\pi/6) = 1/2$ rồi nhân với hệ số.' };
      },
    };
  }

  // linear a sin/cos(bx + c) + d
  const fn = pick(rng, ['sin', 'cos'] as const);
  const a = pick(rng, [-5, -4, -3, -2, 2, 3, 4, 5]);
  const b = pick(rng, [1, 2, 3]);
  const phase = pick(rng, [rat(1, 3), rat(-1, 3), rat(1, 4), rat(-1, 4), rat(1, 6), rat(-1, 6)]);
  const d = randInt(rng, -3, 6);
  const mn = d - Math.abs(a);
  const mx = d + Math.abs(a);
  const phaseStr = phase.num > 0 ? `+ ${formatPiLatex(phase)}` : `- ${formatPiLatex(rat(-phase.num, phase.den))}`;
  const arg = b === 1 ? `x ${phaseStr}` : `${b}x ${phaseStr}`;
  const dStr = d === 0 ? '' : d > 0 ? ` + ${d}` : ` - ${Math.abs(d)}`;

  const attainMax = a > 0 ? `\\${fn}(${arg}) = 1` : `\\${fn}(${arg}) = -1`;
  const attainMin = a > 0 ? `\\${fn}(${arg}) = -1` : `\\${fn}(${arg}) = 1`;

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
    hints: [
      `Bắt đầu từ $-1 \\le \\${fn}(${arg}) \\le 1$.`,
      `Nhân cả ba vế với $${a}$ ${a < 0 ? '(nhớ đổi chiều bất đẳng thức!)' : ''} để được biên độ $|a| = ${Math.abs(a)}$.`,
      `Cộng thêm $${d}$ để ra $d - |a| \\le y \\le d + |a|$.`,
    ],
    solutionSteps: [
      `Ta có $-1 \\le \\${fn}(${arg}) \\le 1$.`,
      `Suy ra $-${Math.abs(a)} \\le ${a}\\${fn}(${arg}) \\le ${Math.abs(a)}$.`,
      `Cộng $${d}$: $${mn} \\le y \\le ${mx}$.`,
      `$\\max y = ${mx}$ khi $${attainMax}$; $\\min y = ${mn}$ khi $${attainMin}$.`,
    ],
    commonPitfall: a < 0
      ? 'Vì $a < 0$, GTLN đạt được khi sin/cos bằng $-1$ chứ không phải $+1$.'
      : 'Đừng quên viết cả điều kiện đạt dấu bằng khi trình bày tự luận.',
    diagnosticFn: (raw) => {
      const pair = parsePairAnswer(String(raw));
      if (!pair) return null;
      if (Math.abs(pair[0] - mx) < 1e-6 && Math.abs(pair[1] - mn) < 1e-6) {
        return { tag: 'đọc sai yêu cầu', message: 'Em đảo ngược hai số. Hãy nhập (GTNN, GTLN).' };
      }
      if (Math.abs(pair[0] - -Math.abs(a)) < 1e-6 && Math.abs(pair[1] - Math.abs(a)) < 1e-6 && d !== 0) {
        return { tag: 'thiếu điều kiện', message: `Em quên cộng hằng số dịch chuyển $d = ${d}$ vào hai cận.` };
      }
      return { tag: 'nhầm dấu', message: `Tính lại $d - |a| = ${mn}$ và $d + |a| = ${mx}$.` };
    },
  };
}

// ---------- 3. GIỚI HẠN & LIÊN TỤC ----------
export function generateLimContQuestion(rng: () => number = Math.random, mode?: 'seq' | 'removable' | 'paramLin' | 'paramQuad' | 'radical'): PracticeQuestion {
  const chosen = mode ?? pick(rng, ['seq', 'removable', 'paramLin', 'paramQuad', 'radical'] as const);

  if (chosen === 'seq') {
    const p = pick(rng, [2, 3, 4, 5, 6, 7]);
    const q = pick(rng, [2, 3, 4, 5].filter((v) => v !== p));
    const c = randInt(rng, -5, 5);
    const k = randInt(rng, 1, 4);
    const num = p;
    const den = q;
    const val = num / den;
    return {
      id: `lim-seq-${p}-${q}-${c}-${k}`,
      variantHash: `lim-seq:${p}:${q}:${c}:${k}`,
      groupId: 'lim-seq',
      topicId: 'lim_cont',
      questionNumber: '6',
      kind: 'mcq',
      provenance: 'Bài tự biên soạn',
      prompt: `Tính giới hạn $\\lim_{n \\to +\\infty} \\dfrac{${p}n^2 ${c >= 0 ? '+' : '-'} ${Math.abs(c)}}{${q}n^2 + ${k}n}$.`,
      choices: makeUniqueMcq(
        rng,
        `$${p}/${q}$`,
        [`$${q}/${p}$`, '$0$', '$+\\infty$', `$${p}$`],
        `lseq-${p}-${q}`
      ),
      expectedAnswer: `${val}`,
      hints: [
        'So sánh bậc lớn nhất của tử số và mẫu số.',
        'Cả tử và mẫu đều có bậc 2 theo $n$.',
        'Khi hai bậc bằng nhau, lấy tỉ số hai hệ số cao nhất.',
      ],
      solutionSteps: [
        'Chia cả tử và mẫu cho $n^2$: $\\dfrac{' + p + ' + (' + c + ')/n^2}{' + q + ' + ' + k + '/n}$.',
        `Vì $1/n \\to 0$ và $1/n^2 \\to 0$ nên giới hạn bằng $${p}/${q}$.`,
      ],
      commonPitfall: 'Đừng đảo ngược mẫu lên tử khi lấy tỉ số hệ số cao nhất.',
    };
  }

  if (chosen === 'removable') {
    // Built from (x - a)(x - b) / (x - a) => limit is a - b
    const a = randInt(rng, 1, 5);
    let b = randInt(rng, -4, 4);
    if (b === a) b = a - 3;
    const sum = a + b;
    const prod = a * b;
    const limitVal = a - b;
    const bTerm = sum === 0 ? '' : sum > 0 ? `- ${sum}x` : `+ ${Math.abs(sum)}x`;
    const cTerm = prod === 0 ? '' : prod > 0 ? `+ ${prod}` : `- ${Math.abs(prod)}`;
    return {
      id: `lim-rem-${a}-${b}`,
      variantHash: `lim-rem:${a}:${b}`,
      groupId: 'lim-removable',
      topicId: 'lim_cont',
      questionNumber: '7',
      kind: 'short',
      provenance: 'Bài tự biên soạn',
      prompt: `Tính giới hạn $\\lim_{x \\to ${a}} \\dfrac{x^2 ${bTerm} ${cTerm}}{x - ${a}}$.`,
      expectedAnswer: `${limitVal}`,
      hints: [
        `Thay $x = ${a}$ thấy dạng vô định $0/0$ nên phải phân tích tử số.`,
        `Tử số có nhân tử $(x - ${a})$. Hãy chia đa thức hoặc nhẩm nghiệm còn lại $b = ${b}$.`,
        `Rút gọn được $x ${b >= 0 ? '-' : '+'} ${Math.abs(b)}$ rồi thay $x = ${a}$.`,
      ],
      solutionSteps: [
        `Phân tích tử: $x^2 ${bTerm} ${cTerm} = (x - ${a})(x ${b >= 0 ? '-' : '+'} ${Math.abs(b)})$.`,
        `Khi $x \\ne ${a}$, rút gọn còn $x ${b >= 0 ? '-' : '+'} ${Math.abs(b)}$.`,
        `Giới hạn bằng $${a} - (${b}) = ${limitVal}$.`,
      ],
      commonPitfall: 'Đừng dừng lại ở bước thấy mẫu bằng 0 rồi kết luận không tồn tại giới hạn.',
      diagnosticFn: (raw) => {
        const v = parseNumericAnswer(String(raw));
        if (v === null) return null;
        if (Math.abs(v - (a + b)) < 1e-6) {
          return { tag: 'nhầm dấu', message: `Sau khi rút gọn còn $(x - (${b}))$, em đã cộng nhầm thành $a + b$ thay vì $a - b$.` };
        }
        return { tag: 'sai nhánh', message: `Thử kiểm tra giá trị tại $x = ${a}.01$ để đối chiếu dấu của giới hạn.` };
      },
    };
  }

  if (chosen === 'radical') {
    // lim_{x->a} (sqrt(x + shift) - r) / (x - a) = 1 / (2r)
    const r = pick(rng, [2, 3, 4]);
    const a = randInt(rng, 0, 4);
    const shift = r * r - a;
    const ans = `1/${2 * r}`;
    const shiftStr = shift === 0 ? 'x' : shift > 0 ? `x + ${shift}` : `x - ${Math.abs(shift)}`;
    return {
      id: `lim-rad-${a}-${r}`,
      variantHash: `lim-rad:${a}:${r}`,
      groupId: 'lim-radical',
      topicId: 'lim_cont',
      kind: 'short',
      provenance: 'Bài tự biên soạn',
      prompt: `Tính giới hạn $\\lim_{x \\to ${a}} \\dfrac{\\sqrt{${shiftStr}} - ${r}}{x - ${a}}$. (Nhập dạng phân số)`,
      expectedAnswer: ans,
      hints: [
        `Thay $x = ${a}$ cho dạng $0/0$ có căn bậc hai.`,
        `Nhân cả tử và mẫu với biểu thức liên hợp $\\sqrt{${shiftStr}} + ${r}$.`,
        `Tử thành $(${shiftStr}) - ${r * r} = x - ${a}$, rút gọn với mẫu rồi thay $x = ${a}$.`,
      ],
      solutionSteps: [
        `Nhân liên hợp: $\\dfrac{x - ${a}}{(x - ${a})(\\sqrt{${shiftStr}} + ${r})} = \\dfrac{1}{\\sqrt{${shiftStr}} + ${r}}$.`,
        `Thay $x = ${a}$: $\\dfrac{1}{${r} + ${r}} = \\dfrac{1}{${2 * r}}$.`,
      ],
      commonPitfall: 'Quên nhân liên hợp ở MẪU dẫn đến ra kết quả $2r$ thay vì $1/(2r)$.',
      diagnosticFn: (raw) => {
        const v = parseNumericAnswer(String(raw));
        if (v === null) return null;
        if (Math.abs(v - 2 * r) < 1e-6) {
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
    return {
      id: `cont-lin-${a}-${k}-${c}`,
      variantHash: `cont-lin:${a}:${k}:${c}`,
      groupId: 'cont-param-lin',
      topicId: 'lim_cont',
      questionNumber: '20',
      kind: 'short',
      provenance: 'Bài tự biên soạn',
      prompt: `Cho $f(x) = \\begin{cases} ${k}x ${c >= 0 ? '+' : '-'} ${Math.abs(c)} & (x \\le ${a}) \\\\ x + m & (x > ${a}) \\end{cases}$. Tìm $m$ để hàm liên tục tại $x = ${a}$.`,
      expectedAnswer: `${mTrue}`,
      hints: [
        `Tính $f(${a})$ và $L_- = \\lim_{x \\to ${a}^-} f(x)$ bằng nhánh $x \\le ${a}$.`,
        `Tính $L_+ = \\lim_{x \\to ${a}^+} f(x)$ bằng nhánh $x > ${a}$.`,
        `Cho $L_- = L_+$ để giải phương trình theo $m$.`,
      ],
      solutionSteps: [
        `$f(${a}) = L_- = ${k}\\cdot${a} ${c >= 0 ? '+' : '-'} ${Math.abs(c)} = ${k * a + c}$.`,
        `$L_+ = ${a} + m$.`,
        `Hàm liên tục tại $${a} \\iff ${a} + m = ${k * a + c} \\iff m = ${mTrue}$.`,
      ],
      commonPitfall: 'Đừng thay $x = a$ vào sai nhánh. Dấu bằng nằm ở nhánh nào thì dùng nhánh đó cho $f(a)$.',
    };
  }

  // paramQuad constructed from two known roots r1, r2
  const r1 = randInt(rng, 2, 5);
  const r2 = randInt(rng, -3, 1);
  const a = randInt(rng, 1, 3);
  const limVal = 2 * a; // from (x^2 - a^2)/(x - a)
  const bCoef = r1 + r2;
  const cCoef = r1 * r2 - limVal;
  const sumRoots = r1 + r2;
  const bStr = bCoef === 0 ? '' : bCoef > 0 ? `- ${bCoef}m` : `+ ${Math.abs(bCoef)}m`;
  const cStr = cCoef === 0 ? '' : cCoef > 0 ? `+ ${cCoef}` : `- ${Math.abs(cCoef)}`;
  return {
    id: `cont-quad-${a}-${r1}-${r2}`,
    variantHash: `cont-quad:${a}:${r1}:${r2}`,
    groupId: 'cont-c16-quad',
    topicId: 'lim_cont',
    questionNumber: '16',
    kind: 'short',
    provenance: 'Bài tự biên soạn',
    prompt: `Cho $f(x) = \\dfrac{x^2 - ${a * a}}{x - ${a}}$ khi $x \\ne ${a}$ và $f(${a}) = m^2 ${bStr} ${cStr}$. Tính tổng các giá trị thực của $m$ để hàm liên tục tại $x = ${a}$.`,
    expectedAnswer: `${sumRoots}`,
    hints: [
      `Khử dạng $0/0$: $\\lim_{x \\to ${a}} \\dfrac{x^2 - ${a * a}}{x - ${a}} = \\lim_{x \\to ${a}} (x + ${a}) = ${limVal}$.`,
      `Cho $f(${a}) = ${limVal}$, chuyển vế thành phương trình bậc hai theo $m$.`,
      `Hai nghiệm là $m = ${r1}$ và $m = ${r2}$. Đề hỏi TỔNG các giá trị $m$.`,
    ],
    solutionSteps: [
      `$\\lim_{x \\to ${a}} f(x) = ${limVal}$.`,
      `Liên tục tại $${a} \\iff m^2 ${bStr} ${cStr} = ${limVal} \\iff (m - ${r1})(m ${r2 >= 0 ? '-' : '+'} ${Math.abs(r2)}) = 0$.`,
      `Hai nghiệm $m = ${r1},\\; m = ${r2}$. Tổng bằng $${sumRoots}$.`,
    ],
    commonPitfall: 'Đọc kỹ yêu cầu cuối câu: đề hỏi TỔNG các giá trị $m$, không phải chỉ một nghiệm.',
    diagnosticFn: (raw) => {
      const v = parseNumericAnswer(String(raw));
      if (v === null) return null;
      if (Math.abs(v - r1) < 1e-6 || Math.abs(v - r2) < 1e-6) {
        return { tag: 'đọc sai yêu cầu', message: `Em mới nhập một nghiệm ($m = ${v}$). Đề hỏi TỔNG tất cả các giá trị thực của $m$.` };
      }
      if (Math.abs(v - -sumRoots) < 1e-6) {
        return { tag: 'nhầm dấu', message: 'Theo Vi-ét, tổng hai nghiệm của $m^2 - Sm + P = 0$ là $+S$ (đổi dấu hệ số bậc 1).' };
      }
      return { tag: 'nhầm dấu', message: `Kiểm tra lại $\\lim_{x\\to ${a}} (x + ${a}) = ${limVal}$ trước khi lập phương trình.` };
    },
  };
}

// ---------- 4. HÌNH HỌC KHÔNG GIAN ----------
export function generateGeomQuestion(rng: () => number = Math.random, mode?: 'thales' | 'tf14' | 'mcq'): PracticeQuestion {
  const chosen = mode ?? pick(rng, ['thales', 'tf14', 'mcq'] as const);

  if (chosen === 'thales') {
    const [p, q] = pick(rng, [
      [1, 2],
      [1, 3],
      [2, 3],
      [2, 5],
      [3, 4],
    ]);
    const abMult = pick(rng, [3, 4, 5, 6]);
    const AB = q * abMult;
    const SA = q * randInt(rng, 2, 5);
    const SB = q * randInt(rng, 2, 5);
    const MN = (p * AB) / q;
    const SM = (p * SA) / q;
    const SN = (p * SB) / q;
    const perim = MN + SM + SN;
    const askPerim = rng() > 0.45;
    const apex = pick(rng, ['S', 'P'] as const);
    const vA = apex === 'S' ? 'A' : 'E';
    const vB = apex === 'S' ? 'B' : 'F';
    const remain = q - p;

    return {
      id: `geom-thales-${p}-${q}-${AB}-${SA}-${SB}-${askPerim}`,
      variantHash: `geom-thales:${p}:${q}:${AB}:${SA}:${SB}:${askPerim ? 1 : 0}`,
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
      hints: [
        askPerim
          ? `Cẩn thận tỉ số từ đỉnh $${apex}$! Nếu $${apex}M / M${vA} = ${p}/${remain}$ thì $${apex}M / ${apex}${vA} = ${p}/(${p}+${remain}) = ${p}/${q}$.`
          : `Áp dụng định lý Thales đảo trong tam giác $${apex}${vA}${vB}$.`,
        `Từ tỉ số $${p}/${q}$, ta có $MN = \\frac{${p}}{${q}} \\cdot ${AB} = ${MN}$ cm.`,
        askPerim ? `Tính tiếp $${apex}M = ${SM}$ cm, $${apex}N = ${SN}$ cm rồi cộng chu vi.` : `Đáp số là $${MN}$ cm.`,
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
        if (askPerim && Math.abs(v - MN) < 1e-6) {
          return { tag: 'đọc sai yêu cầu', message: `Em mới tính $MN = ${MN}$ cm. Đề hỏi CHU VI tam giác $${apex}MN$.` };
        }
        if (remain > 0 && Math.abs(v - (p / remain) * AB) < 1e-6) {
          return { tag: 'sai tỉ lệ', message: `Tỉ số phải đo từ đỉnh $${apex}$: $\\dfrac{${p}}{${p}+${remain}} = \\dfrac{${p}}{${q}}$, không phải $\\dfrac{${p}}{${remain}}$.` };
        }
        return { tag: 'sai tỉ lệ', message: `Kiểm tra lại phép nhân tỉ lệ $\\dfrac{${p}}{${q}}$ với từng cạnh.` };
      },
    };
  }

  if (chosen === 'tf14') {
    const pool: TrueFalseItem[] = [
      { id: '1', statement: 'Hai đường thẳng phân biệt không giao nhau luôn song song.', answer: false, reason: 'Có thể chéo nhau (không đồng phẳng).' },
      { id: '2', statement: 'Hai đường thẳng phân biệt cùng song song với đường thứ ba thì song song nhau.', answer: true, reason: 'Tính chất bắc cầu (cùng phương).' },
      { id: '3', statement: 'Hai đường thẳng cùng song song với một mặt phẳng thì song song nhau.', answer: false, reason: 'Có thể cắt nhau hoặc chéo nhau trong mặt phẳng khác song song với mặt phẳng đã cho.' },
      { id: '4', statement: 'Hai mặt phẳng cùng song song với một đường thẳng thì song song nhau.', answer: false, reason: 'Chúng có thể cắt nhau theo giao tuyến song song với đường thẳng đó.' },
      { id: '5', statement: 'Hai mặt phẳng phân biệt cùng song song với mặt phẳng thứ ba thì song song nhau.', answer: true, reason: 'Tính chất bắc cầu của hai mặt phẳng song song.' },
      { id: '6', statement: 'Qua một điểm ngoài mặt phẳng có duy nhất một mặt phẳng song song với nó.', answer: true, reason: 'Tính chất cơ bản của quan hệ song song.' },
      { id: '7', statement: 'Qua một điểm ngoài mặt phẳng có vô số đường thẳng song song với mặt phẳng đó.', answer: true, reason: 'Mọi đường đi qua điểm đó và nằm trong mặt phẳng song song đều thỏa mãn.' },
      { id: '8', statement: 'Hai mặt phẳng phân biệt có điểm chung thì cắt nhau theo một đường thẳng.', answer: true, reason: 'Tiên đề giao tuyến của hai mặt phẳng.' },
    ];
    const picked = [...pool].sort(() => rng() - 0.5).slice(0, 4).map((item, i) => ({
      ...item,
      id: ['a', 'b', 'c', 'd'][i],
    }));
    return {
      id: `geom-tf-${picked.map((x) => x.statement.slice(0, 6)).join('-')}`,
      variantHash: `geom-tf:${picked.map((x) => x.reason.slice(0, 5)).join(':')}`,
      groupId: 'geom-c14-tf',
      topicId: 'geom',
      questionNumber: '14',
      kind: 'tf',
      provenance: 'Bài tự biên soạn',
      prompt: 'Xét tính đúng sai của các mệnh đề về quan hệ song song trong không gian sau:',
      tfItems: picked,
      hints: [
        'Hãy thử tưởng tượng một phòng học: sàn nhà, trần nhà, hai bức tường và các cạnh tường để kiểm chứng phản ví dụ.',
        'Hai đường chéo nhau rất hay bị nhầm là song song trong câu trắc nghiệm.',
        'Hai đường nằm trên trần nhà đều song song sàn nhưng chúng cắt nhau!',
      ],
      solutionSteps: picked.map((it) => `Ý ${it.id} (${it.answer ? 'Đúng' : 'Sai'}): ${it.reason}`),
      commonPitfall: 'Nhầm tính chất của hình học phẳng (không giao nhau ⇒ song song) sang không gian 3D (có thể chéo nhau).',
    };
  }

  // MCQ pool
  const bank = [
    {
      prompt: 'Ba điểm không thẳng hàng xác định bao nhiêu mặt phẳng?',
      ok: '1',
      bad: ['0', '2', 'Vô số'],
      sol: 'Ba điểm không thẳng hàng xác định duy nhất một mặt phẳng.',
    },
    {
      prompt: 'Cho $d \\not\\subset (P)$. Điều kiện nào đủ để kết luận $d \\parallel (P)$?',
      ok: '$d$ song song với một đường thẳng $a \\subset (P)$',
      bad: ['$d$ đi qua một điểm của $(P)$', '$d$ cắt một đường trong $(P)$', '$d$ có đúng một điểm chung với $(P)$'],
      sol: 'Định lý: $d \\not\\subset (P)$, $a \\subset (P)$ và $d \\parallel a \\Rightarrow d \\parallel (P)$.',
    },
    {
      prompt: 'Trong hình lăng trụ $ABC.A\'B\'C\'$, đường thẳng nào song song với $AA\'$?',
      ok: '$BB\'$',
      bad: ['$AB$', '$AC$', '$A\'B\'$'],
      sol: 'Các cạnh bên của hình lăng trụ song song và bằng nhau.',
    },
    {
      prompt: 'Trong hình hộp $ABCD.A\'B\'C\'D\'$, mặt phẳng nào song song với $(ABCD)$?',
      ok: '$(A\'B\'C\')$',
      bad: ['$(ABB\')$', '$(BCC\')$', '$(ADD\')$'],
      sol: 'Hai mặt đáy đối diện của hình hộp song song với nhau.',
    },
  ];
  const item = pick(rng, bank);
  return {
    id: `geom-mcq-${item.prompt.slice(0, 12)}`,
    variantHash: `geom-mcq:${item.prompt}`,
    groupId: 'geom-mcq',
    topicId: 'geom',
    kind: 'mcq',
    provenance: 'Bài tự biên soạn',
    prompt: item.prompt,
    choices: makeUniqueMcq(rng, item.ok, item.bad, 'gmcq'),
    hints: [
      'Nhớ lại định lý trong SGK về điểm, đường thẳng, mặt phẳng song song.',
      'Loại ngay các phương án gây cắt nhau.',
      'Kiểm tra điều kiện phụ (ví dụ $d \\not\\subset (P)$).',
    ],
    solutionSteps: [item.sol],
    commonPitfall: 'Trong câu chứng minh $d \\parallel (P)$, luôn nhớ nêu cả điều kiện $d \\not\\subset (P)$.',
  };
}

// ---------- 5. LƯỢNG GIÁC ----------
export function generateTrigQuestion(rng: () => number = Math.random, mode?: 'period' | 'countRoots' | 'identity' | 'basicEq'): PracticeQuestion {
  const chosen = mode ?? pick(rng, ['period', 'countRoots', 'identity', 'basicEq'] as const);

  if (chosen === 'period') {
    const fn = pick(rng, ['sin', 'cos', 'tan', 'cot'] as const);
    const a = pick(rng, [2, 3, 4, 5, 6]);
    const c = randInt(rng, -3, 3);
    const base = fn === 'sin' || fn === 'cos' ? 2 : 1;
    const per = rat(base, a);
    const perLatex = `$${formatPiLatex(per)}$`;
    const cStr = c === 0 ? '' : c > 0 ? `+ ${c}` : `- ${Math.abs(c)}`;
    return {
      id: `trig-per-${fn}-${a}-${c}`,
      variantHash: `trig-per:${fn}:${a}:${c}`,
      groupId: 'trig-period',
      topicId: 'trig',
      questionNumber: '2',
      kind: 'mcq',
      provenance: 'Bài tự biên soạn',
      prompt: `Chu kỳ cơ bản của hàm số $y = \\${fn}(${a}x ${cStr})$ là bao nhiêu?`,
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
      hints: [
        `Chu kỳ cơ bản của $\\${fn} x$ là $${base}\\pi$.`,
        `Với đối số $ax + b$, lấy chu kỳ cơ bản chia cho $|a|$.`,
        `Tính $${base}\\pi / ${a}$.`,
      ],
      solutionSteps: [
        `Hàm $y = \\${fn}(ax + b)$ có chu kỳ cơ bản $T = \\dfrac{${base}\\pi}{|a|}$.`,
        `Thay $|a| = ${a}$ ta được $T = ${formatPiLatex(per)}$.`,
      ],
      commonPitfall: 'Nhớ sin, cos có chu kỳ gốc $2\\pi$; tan, cot có chu kỳ gốc $\\pi$.',
    };
  }

  if (chosen === 'countRoots') {
    const fn = pick(rng, ['sin', 'cos'] as const);
    const k = pick(rng, [2, 3]);
    const rightN = pick(rng, [2, 3]);
    const leftClosed = rng() > 0.4;
    const rightClosed = rng() > 0.4;
    const sol = solveTrigRoots({
      fn,
      k,
      phase: rat(0),
      value: '0',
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
          return { tag: 'thiếu điều kiện', message: 'Em bị lệch 1–2 nghiệm ở hai đầu mút! Kiểm tra kỹ dấu ngoặc vuông `[ ]` (lấy) và ngoặc tròn `( )` (bỏ).' };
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
    ];
    const item = pick(rng, bank);
    return {
      id: `trig-eq-${item.prompt.slice(10, 20)}`,
      variantHash: `trig-eq:${item.prompt}`,
      groupId: 'trig-basic-eq',
      topicId: 'trig',
      questionNumber: '3',
      kind: 'mcq',
      provenance: 'Bài tự biên soạn',
      prompt: item.prompt,
      choices: makeUniqueMcq(rng, item.ok, item.bad, 'teq'),
      hints: ['Dùng bảng 4 góc đặc biệt hoặc đường tròn lượng giác.', 'Kiểm tra chu kỳ: sin/cos là $2k\\pi$, tan/cot là $k\\pi$.', 'Loại đáp án thiếu nghiệm.'],
      solutionSteps: [item.sol],
      commonPitfall: 'Nhầm đuôi $+2k\\pi$ cho tan/cot thay vì $+k\\pi$.',
    };
  }

  // identity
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
  ];
  const item = pick(rng, bank);
  return {
    id: `trig-id-${item.ok.slice(0, 14)}`,
    variantHash: `trig-id:${item.ok}`,
    groupId: 'trig-identity',
    topicId: 'trig',
    questionNumber: '1',
    kind: 'mcq',
    provenance: 'Bài tự biên soạn',
    prompt: item.prompt,
    choices: makeUniqueMcq(rng, item.ok, item.bad, 'tid'),
    hints: ['Nhớ câu “sin thì sin cos cos sin, cos thì cos cos sin sin dấu trừ”.', 'Thử thay nhanh $x = \\pi/4$ để loại phương án sai.', 'So sánh hai vế.'],
    solutionSteps: [item.sol],
    commonPitfall: 'Đảo dấu trong công thức $\\cos(a \\pm b)$ hoặc nhầm $1 - 2\\sin^2 x$ thành $1 - 2\\cos^2 x$.',
  };
}

// ---------- 6. CẤP SỐ NHÂN ----------
export function generateCsnQuestion(rng: () => number = Math.random, mode?: 'un' | 'depreciation' | 'double' | 'floors' | 'bounce'): PracticeQuestion {
  const chosen = mode ?? pick(rng, ['un', 'depreciation', 'double', 'floors', 'bounce'] as const);

  if (chosen === 'depreciation') {
    const start = pick(rng, [400, 500, 800, 1000, 1200]);
    const pct = pick(rng, [10, 20, 25]);
    const years = pick(rng, [2, 3]);
    const factor = (100 - pct) / 100;
    const val = Number((start * Math.pow(factor, years)).toFixed(4));
    const wrongMul = Number((start * (1 - (pct * years) / 100)).toFixed(4));
    const wrongExp = Number((start * Math.pow(factor, years - 1)).toFixed(4));
    return {
      id: `csn-dep-${start}-${pct}-${years}`,
      variantHash: `csn-dep:${start}:${pct}:${years}`,
      groupId: 'csn-c17-dep',
      topicId: 'csn',
      questionNumber: '17',
      kind: 'short',
      provenance: 'Bài tự biên soạn',
      prompt: `Một máy có giá ${start} triệu đồng, mỗi năm giảm ${pct}% so với giá trị đầu năm. Sau ${years} năm máy còn bao nhiêu triệu đồng?`,
      expectedAnswer: `${val}`,
      unit: 'triệu đồng',
      tolerance: 0.05,
      hints: [
        `Sau mỗi năm giá còn lại bằng $${100 - pct}\\% = ${String(factor).replace('.', ',')}$ lần năm trước.`,
        `Từ lúc mua (mốc 0) đến sau ${years} năm có đúng ${years} lần nhân.`,
        `Tính $${start} \\cdot (${String(factor).replace('.', ',')})^{${years}}$.`,
      ],
      solutionSteps: [
        `Mỗi năm giảm ${pct}% nghĩa là nhân công bội $q = 1 - ${pct}/100 = ${String(factor).replace('.', ',')}$.`,
        `Giá trị sau ${years} năm: $${start} \\cdot (${String(factor).replace('.', ',')})^{${years}} = ${String(val).replace('.', ',')}$ triệu đồng.`,
      ],
      commonPitfall: 'Đừng nhân tuyến tính $1 - n\\cdot r\\%$ và đừng trừ 1 ở số mũ khi tính từ mốc ban đầu.',
      diagnosticFn: (raw) => {
        const v = parseNumericAnswer(String(raw));
        if (v === null) return null;
        if (Math.abs(v - wrongExp) < 0.1) {
          return { tag: 'nhầm số mũ', message: `Từ lúc mua (năm 0) đến sau ${years} năm có đủ ${years} lần giảm, không phải ${years - 1} lần!` };
        }
        if (Math.abs(v - wrongMul) < 0.1) {
          return { tag: 'nhầm số mũ', message: 'Mỗi năm giảm theo giá trị đầu năm đó (lãi kép/khấu hao kép), phải dùng lũy thừa chứ không trừ thẳng.' };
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
      hints: [
        `Đổi ${hours} giờ = ${hours * 60} phút.`,
        `Số lần nhân đôi: $n = ${hours * 60} / ${mins} = ${steps}$.`,
        `Áp dụng $A_n = A_0 \\cdot 2^n = ${init} \\cdot 2^{${steps}}$.`,
      ],
      solutionSteps: [
        `Số chu kỳ nhân đôi trong ${hours} giờ là $${hours * 60} : ${mins} = ${steps}$.`,
        `Số lượng sau ${hours} giờ: $${init} \\cdot 2^{${steps}} = ${ans}$ nghìn con.`,
      ],
      commonPitfall: 'Quên đổi giờ sang phút hoặc dùng số mũ $n-1$ thay vì $n$ khi tính từ mốc ban đầu.',
      diagnosticFn: (raw) => {
        const v = parseNumericAnswer(String(raw));
        if (v === null) return null;
        if (Math.abs(v - init * Math.pow(2, steps - 1)) < 1e-6) {
          return { tag: 'nhầm số mũ', message: `Trong ${hours} giờ có đủ ${steps} lần phân đôi, không phải ${steps - 1}.` };
        }
        if (Math.abs(v - init * 2 * steps) < 1e-6) {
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
      hints: [
        'Tầng 1 đã có diện tích ban đầu, mỗi tầng sau nhân $q = 1/2$.',
        'Đề hỏi TỔNG các tầng, không phải diện tích riêng tầng cuối.',
        `Viết từng tầng ra cộng hoặc dùng $S_n = u_1(1 - q^n)/(1 - q)$.`,
      ],
      solutionSteps: [
        `Diện tích ${floors} tầng lập thành cấp số nhân với $u_1 = ${f1},\\; q = 1/2$.`,
        `Tổng $S_${floors} = ${f1}\\cdot\\dfrac{1 - (1/2)^{${floors}}}{1 - 1/2} = ${total}$ m².`,
      ],
      commonPitfall: 'Phân biệt rõ “riêng tầng thứ n” ($u_n$) với “tổng n tầng” ($S_n$).',
      diagnosticFn: (raw) => {
        const v = parseNumericAnswer(String(raw));
        if (v === null) return null;
        if (Math.abs(v - lastFloor) < 1e-6) {
          return { tag: 'đọc sai yêu cầu', message: `Em mới tính riêng tầng thứ ${floors} (${lastFloor} m²). Đề hỏi TỔNG ${floors} tầng.` };
        }
        return { tag: 'nhầm số mũ', message: 'Viết từng tầng ra cộng lại để tự kiểm tra!' };
      },
    };
  }

  if (chosen === 'bounce') {
    const h = pick(rng, [6, 8, 10, 12]);
    const [p, q] = pick(rng, [[1, 2], [2, 3], [3, 5]]);
    // S = h + 2 * h * r / (1 - r)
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
      prompt: `Thả một quả bóng từ độ cao ${h} m xuống sàn. Mỗi lần chạm sàn bóng nảy lên bằng $${p}/${q}$ độ cao trước đó. Tổng quãng đường bóng đi được đến khi dừng hẳn (vô hạn) là bao nhiêu mét?`,
      expectedAnswer: `${total}`,
      unit: 'm',
      tolerance: 0.05,
      hints: [
        `Chặng rơi đầu tiên chỉ có MỘT chiều: ${h} m.`,
        `Từ lần nảy đầu tiên trở đi, mỗi nhịp có hai chiều (lên và xuống): $2hq + 2hq^2 + \\cdots$.`,
        `Áp dụng $S = h + \\dfrac{2hq}{1 - q}$ với $q = ${p}/${q}$.`,
      ],
      solutionSteps: [
        `Quãng đường $S = ${h} + 2\\cdot ${h}\\cdot\\dfrac{${p}/${q}}{1 - ${p}/${q}} = ${h} + ${bounceDist} = ${total}$ m.`,
      ],
      commonPitfall: 'Quên hệ số 2 cho hai chiều lên-xuống, hoặc nhân đôi cả chặng rơi đầu tiên.',
      diagnosticFn: (raw) => {
        const v = parseNumericAnswer(String(raw));
        if (v === null) return null;
        if (Math.abs(v - h / (1 - p / q)) < 0.1) {
          return { tag: 'sai tỉ lệ', message: 'Em quên nhân đôi các chặng nảy lên và rơi xuống sau lần chạm đất đầu tiên!' };
        }
        return { tag: 'nhầm số mũ', message: `Kiểm tra công thức $S = h + \\dfrac{2hq}{1-q}$.` };
      },
    };
  }

  // basic u_n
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
    hints: [
      `Áp dụng $u_n = u_1 \\cdot q^{n-1}$.`,
      `Từ $u_1$ đến $u_{${n}}$ chỉ có $${n - 1}$ lần nhân công bội.`,
      `Cẩn thận dấu khi lũy thừa $q = ${q}$ ${n - 1} là số ${(n - 1) % 2 === 0 ? 'chẵn (ra dương)' : 'lẻ (giữ âm)'}.`,
    ],
    solutionSteps: [
      `$u_{${n}} = ${u1} \\cdot (${q})^{${n - 1}} = ${u1} \\cdot (${Math.pow(q, n - 1)}) = ${ans}$.`,
    ],
    commonPitfall: 'Nhầm số mũ $n$ thay vì $n-1$, hoặc sai dấu khi $q < 0$.',
    diagnosticFn: (raw) => {
      const v = parseNumericAnswer(String(raw));
      if (v === null) return null;
      if (Math.abs(v - u1 * Math.pow(q, n)) < 1e-6) {
        return { tag: 'nhầm số mũ', message: `Em đã nhân ${n} lần từ số thứ nhất tới số thứ ${n}. Hãy đếm lại ${n - 1} khoảng cách.` };
      }
      if (Math.abs(v - -ans) < 1e-6) {
        return { tag: 'nhầm dấu', message: `Kiểm tra dấu lũy thừa: $(${q})^{${n - 1}}$ là ${(n - 1) % 2 === 0 ? 'dương' : 'âm'}.` };
      }
      return { tag: 'nhầm số mũ', message: `Tính lại $u_{${n}} = ${u1}\\cdot(${q})^{${n - 1}}$.` };
    },
  };
}

export function generateTopicQuestion(topicId: TopicId, rng: () => number = Math.random): PracticeQuestion {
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
  });

  const c1 = generateTrigQuestion(rng, 'identity');
  const c2 = generateTrigQuestion(rng, 'period');
  const c3 = generateTrigQuestion(rng, 'basicEq');
  const c4 = generateCscQuestion(rng, 'un');
  const c5 = generateCsnQuestion(rng, 'un');
  const c6 = generateLimContQuestion(rng, 'seq');
  const c7 = generateLimContQuestion(rng, 'removable');
  const c13 = generateCscQuestion(rng, 'tf');
  const c14 = generateGeomQuestion(rng, 'tf14');
  const c15 = generateTrigQuestion(rng, 'countRoots');
  const c16 = generateLimContQuestion(rng, 'paramQuad');
  const c17 = generateCsnQuestion(rng, 'depreciation');
  const c18 = generateGeomQuestion(rng, 'thales');
  const c19 = generateGtlnQuestion(rng, 'linear');
  const c20 = generateLimContQuestion(rng, 'paramLin');

  const mkMcqFromShort = (num: string, q: PracticeQuestion, distractors: string[]): ExamQuestion => {
    const okLabel = `$${q.expectedAnswer}$`;
    return {
      id: `var-q${num}`,
      number: num,
      part: 1,
      kind: 'mcq',
      topicId: q.topicId,
      maxScore: 0.25,
      prompt: q.prompt,
      choices: makeUniqueMcq(rng, okLabel, distractors, `v${num}`),
      solution: q.solutionSteps.join(' '),
    };
  };

  const c4Val = Number(c4.expectedAnswer ?? 0);
  const c5Val = Number(c5.expectedAnswer ?? 0);
  const c7Val = Number(c7.expectedAnswer ?? 0);

  return [
    toExamMcq('1', c1),
    toExamMcq('2', c2),
    toExamMcq('3', c3),
    mkMcqFromShort('4', c4, [`$${c4Val + 2}$`, `$${-c4Val}$`, `$${c4Val - 3}$`]),
    mkMcqFromShort('5', c5, [`$${-c5Val}$`, `$${c5Val * 2}$`, `$${Math.trunc(c5Val / 2) || 1}$`]),
    toExamMcq('6', c6),
    mkMcqFromShort('7', c7, [`$${c7Val + 2}$`, `$${-c7Val}$`, '$0$']),
    {
      id: 'var-q8',
      number: '8',
      part: 1,
      kind: 'mcq',
      topicId: 'lim_cont',
      maxScore: 0.25,
      prompt: 'Hàm số nào liên tục tại $x = 2$?',
      choices: makeUniqueMcq(rng, '$\\dfrac{x-2}{x+1}$', ['$\\dfrac{1}{x-2}$', '$\\dfrac{x+1}{x-2}$', '$\\dfrac{1}{x^2-4}$'], 'v8'),
      solution: 'Chỉ $(x-2)/(x+1)$ có mẫu khác 0 tại $x = 2$.',
    },
    toExamMcq('9', generateGeomQuestion(rng, 'mcq')),
    {
      id: 'var-q10',
      number: '10',
      part: 1,
      kind: 'mcq',
      topicId: 'geom',
      maxScore: 0.25,
      prompt: 'Trong hình lăng trụ $ABC.A\'B\'C\'$, đường nào song song với $BB\'$?',
      choices: makeUniqueMcq(rng, '$CC\'$', ['$BC$', '$AB$', '$A\'C\'$'], 'v10'),
      solution: 'Các cạnh bên lăng trụ song song với nhau.',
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
      prompt: 'Trong hình hộp $ABCD.A\'B\'C\'D\'$, mặt phẳng nào song song với $(ADD\'A\')$?',
      choices: makeUniqueMcq(rng, '$(BCC\'B\')$', ['$(ABCD)$', '$(ABB\'A\')$', '$(CDD\'C\')$'], 'v12'),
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
      solution: c13.solutionSteps.join(' '),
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
      solution: c14.solutionSteps.join(' '),
    },
    {
      id: 'var-q15',
      number: '15',
      part: 3,
      kind: 'short',
      topicId: 'trig',
      maxScore: 0.5,
      prompt: c15.prompt,
      expectedAnswer: c15.expectedAnswer,
      solution: c15.solutionSteps.join(' '),
    },
    {
      id: 'var-q16',
      number: '16',
      part: 3,
      kind: 'short',
      topicId: 'lim_cont',
      maxScore: 0.5,
      prompt: c16.prompt,
      expectedAnswer: c16.expectedAnswer,
      solution: c16.solutionSteps.join(' '),
    },
    {
      id: 'var-q17',
      number: '17',
      part: 3,
      kind: 'short',
      topicId: 'csn',
      maxScore: 0.5,
      prompt: c17.prompt,
      expectedAnswer: c17.expectedAnswer,
      tolerance: c17.tolerance,
      solution: c17.solutionSteps.join(' '),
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
      solution: c18.solutionSteps.join(' '),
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
      rubricSteps: [
        'Đánh giá đúng $-1 \\le \\sin/\\cos \\le 1$ và nhân đổi chiều (nếu $a<0$)',
        'Kết luận đúng GTNN và GTLN',
        'Chỉ ra điều kiện $x$ đạt GTLN',
        'Chỉ ra điều kiện $x$ đạt GTNN',
      ],
    },
    {
      id: 'var-q20',
      number: '20',
      part: 4,
      kind: 'essay',
      topicId: 'lim_cont',
      maxScore: 1,
      prompt: c20.prompt,
      solution: c20.solutionSteps.join(' '),
      rubricSteps: [
        'Tính đúng giá trị tại điểm $f(a)$',
        'Tính đúng giới hạn trái $L_-$',
        'Tính đúng giới hạn phải $L_+$',
        'Cho $L_- = L_+ = f(a)$ và kết luận đúng $m$',
      ],
    },
    {
      id: 'var-q21',
      number: '21',
      part: 4,
      kind: 'essay',
      topicId: 'geom',
      maxScore: 1,
      geometryScene: 'scene_examA_21',
      prompt: 'Cho hình chóp $S.ABCD$ đáy hình chữ nhật tâm $O$. Gọi $M, N$ là trung điểm $SC, SD$.\n- a. Chứng minh $OM \\parallel (SAD)$.\n- b. Chứng minh $(OMN) \\parallel (SAB)$.',
      solution: 'a) $OM$ là đường trung bình $\\triangle SCA \\Rightarrow OM \\parallel SA$. Mà $SA \\subset (SAD)$, $O \\notin (SAD)$ nên $OM \\parallel (SAD)$. b) $MN \\parallel CD \\parallel AB$ và $OM \\parallel SA$. Hai đường $OM, MN$ cắt nhau tại $M$ lần lượt song song $SA, AB$ nên $(OMN) \\parallel (SAB)$.',
      subParts: [
        { key: 'q21a', label: 'Ý a (0,5 điểm)', maxScore: 0.5, solution: '$OM \\parallel SA$ trong $\\triangle SCA$, $SA \\subset (SAD)$, $O \\notin (SAD) \\Rightarrow OM \\parallel (SAD)$.' },
        { key: 'q21b', label: 'Ý b (0,5 điểm)', maxScore: 0.5, solution: '$MN \\parallel AB$ và $OM \\parallel SA$; hai đường cắt nhau tại $M$, hai mặt phẳng phân biệt $\\Rightarrow (OMN) \\parallel (SAB)$.' },
      ],
    },
  ];
}

export function formatAnswerCheck(q: PracticeQuestion, userRaw: string | Record<string, boolean>): {
  correct: boolean;
  diagnostic?: { tag: ErrorTag; message: string };
} {
  if (q.kind === 'mcq') {
    const picked = q.choices?.find((c) => c.id === userRaw);
    if (!picked) return { correct: false, diagnostic: { tag: 'đọc sai yêu cầu', message: 'Hãy chọn một đáp án.' } };
    if (picked.correct) return { correct: true };
    return {
      correct: false,
      diagnostic: { tag: 'đọc sai yêu cầu', message: q.commonPitfall },
    };
  }
  if (q.kind === 'tf') {
    const ansMap = (typeof userRaw === 'object' && userRaw ? userRaw : {}) as Record<string, boolean>;
    const items = q.tfItems ?? [];
    const allCorrect = items.length > 0 && items.every((it) => ansMap[it.id] === it.answer);
    if (allCorrect) return { correct: true };
    const wrongIds = items.filter((it) => ansMap[it.id] !== it.answer).map((it) => it.id);
    return {
      correct: false,
      diagnostic: {
        tag: 'thiếu điều kiện',
        message: `Chưa chính xác ở ý ${wrongIds.join(', ')}. ${q.commonPitfall}`,
      },
    };
  }
  if (q.kind === 'pair') {
    const userPair = parsePairAnswer(String(userRaw));
    const [e1, e2] = q.expectedPair ?? ['0', '0'];
    const p1 = parseNumericAnswer(e1);
    const p2 = parseNumericAnswer(e2);
    if (userPair && p1 !== null && p2 !== null) {
      if (Math.abs(userPair[0] - p1) <= (q.tolerance ?? 1e-4) && Math.abs(userPair[1] - p2) <= (q.tolerance ?? 1e-4)) {
        return { correct: true };
      }
    }
    const diag = q.diagnosticFn?.(userRaw) ?? { tag: 'đọc sai yêu cầu', message: q.commonPitfall };
    return { correct: false, diagnostic: diag };
  }
  // short
  const ok = answersEquivalent(String(userRaw), q.expectedAnswer ?? '', q.tolerance ?? 1e-4);
  if (ok) return { correct: true };
  const diag = q.diagnosticFn?.(userRaw) ?? { tag: 'đọc sai yêu cầu', message: q.commonPitfall };
  return { correct: false, diagnostic: diag };
}
