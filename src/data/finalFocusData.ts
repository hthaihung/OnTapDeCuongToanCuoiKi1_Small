// Curated educational dataset for "Trọng tâm thi cuối kỳ"
// Sourced from the two new study PDFs (20 Hằng số vắng + 3 worked examples; 5 NEW Tỉ số đoạn thẳng)
// plus priority audited bank items 7.17 (word-g17-q07) and 9.18 (word-g18-q09).
// Note: Private source PDFs are excluded from version control; this module contains clean teaching content.

import { AnswerSpec } from '../math/grading';
import { fmtLinear } from '../math/latexFormat';
import { gcd } from '../math/rational';

export type RadicalOrder = 'sq_cu' | 'cu_sq';
export type RadicalTaskType = 'limit' | 'continuity' | 'param';

export interface RadicalFocusExercise {
  id: string;
  label: string;
  isExample?: boolean;
  isPriority: boolean;
  order: RadicalOrder;
  taskType: RadicalTaskType;
  /** (sqrt(ax+b) - cbrt(cx+d))/(x - x0) for sq_cu; (cbrt(ax+b) - sqrt(cx+d))/(x - x0) for cu_sq */
  a: number;
  b: number;
  c: number;
  d: number;
  x0: number;
  k: number;
  /** Exact reduced limit L = limNum / limDen */
  limNum: number;
  limDen: number;
  /** Continuity value f(x0) as display LaTeX (for continuity / param tasks) */
  fValLatex?: string;
  fValNum?: number;
  fValDen?: number;
  /** For param tasks: expression equals L, e.g. 'm' or '2m - 1' */
  paramExpr?: string;
  /** True/False for continuity tasks */
  isContinuous?: boolean;
  prompt: string;
  answerLabel: string;
  answerSpec: AnswerSpec;
  quickCheck: string;
  hints: [string, string, string];
  steps: string[];
  trapNote: string;
}

export interface GeometryRatioExercise {
  id: string;
  label: string;
  type: 1 | 2;
  /** Parameter r = SI/SF = SJ/SH (Type 1) or s = SP/SI (Type 2) */
  paramNum: number;
  paramDen: number;
  /** Exact reduced answer ansNum / ansDen */
  ansNum: number;
  ansDen: number;
  rounded2: string;
  targetRatioLatex: string;
  prompt: string;
  answerSpec: AnswerSpec;
  recognition: string;
  hints: [string, string, string];
  steps: string[];
  trapNote: string;
}

export interface DeduplicationEntry {
  sourceLabel: string;
  existingIds: string;
  verdict: string;
  note: string;
}

function fmtSignedRatLatex(num: number, den: number): string {
  const g = gcd(num, den);
  const s = (num < 0) !== (den < 0) ? -1 : 1;
  const n = Math.abs(num) / g;
  const d = Math.abs(den) / g;
  if (d === 1) return `${s * n}`;
  return s < 0 ? `-\\dfrac{${n}}{${d}}` : `\\dfrac{${n}}{${d}}`;
}

function fmtRatToken(num: number, den: number): string {
  const g = gcd(num, den);
  const s = (num < 0) !== (den < 0) ? -1 : 1;
  const n = Math.abs(num) / g;
  const d = Math.abs(den) / g;
  return d === 1 ? `${s * n}` : `${s * n}/${d}`;
}

function fmtDenom(x0: number): string {
  if (x0 === 0) return 'x';
  return x0 > 0 ? `x - ${x0}` : `x + ${Math.abs(x0)}`;
}

function fmtSqConj(linTex: string, k: number): string {
  return `\\sqrt{${linTex}} + ${k}`;
}

function fmtCuConj(linTex: string, k: number): string {
  const k2 = k * k;
  return `\\sqrt[3]{(${linTex})^2} + ${k === 1 ? '' : `${k}`}\\sqrt[3]{${linTex}} + ${k2}`;
}

function buildRadicalItem(spec: {
  id: string;
  label: string;
  isExample?: boolean;
  isPriority: boolean;
  order: RadicalOrder;
  taskType: RadicalTaskType;
  a: number;
  b: number;
  c: number;
  d: number;
  x0: number;
  k: number;
  fValNum?: number;
  fValDen?: number;
  paramExpr?: string;
  paramAnsNum?: number;
  paramAnsDen?: number;
  trapNote: string;
}): RadicalFocusExercise {
  const { id, label, isExample, isPriority, order, taskType, a, b, c, d, x0, k } = spec;
  const k2 = k * k;
  const lin1 = fmtLinear(a, b, 'x');
  const lin2 = fmtLinear(c, d, 'x');
  const denTex = fmtDenom(x0);

  // Exact limit using Fraction math:
  // sq_cu: a/(2k) - c/(3k^2) = (3ak - 2c) / (6k^2)
  // cu_sq: a/(3k^2) - c/(2k) = (2a - 3ck) / (6k^2)
  const rawNum = order === 'sq_cu' ? 3 * a * k - 2 * c : 2 * a - 3 * c * k;
  const rawDen = 6 * k2;
  const g = gcd(rawNum, rawDen);
  const limNum = rawNum / g;
  const limDen = rawDen / g;
  const limLatex = fmtSignedRatLatex(limNum, limDen);
  const limToken = fmtRatToken(limNum, limDen);

  const term1 = order === 'sq_cu' ? `\\sqrt{${lin1}}` : `\\sqrt[3]{${lin1}}`;
  const term2 = order === 'sq_cu' ? `\\sqrt[3]{${lin2}}` : `\\sqrt{${lin2}}`;
  const fracExpr = `\\dfrac{${term1} - ${term2}}{${denTex}}`;

  const term1Diff = order === 'sq_cu'
    ? `\\dfrac{${a}}{${fmtSqConj(lin1, k)}}`
    : `\\dfrac{${a}}{${fmtCuConj(lin1, k)}}`;
  const term2Diff = order === 'sq_cu'
    ? `\\dfrac{${c}}{${fmtCuConj(lin2, k)}}`
    : `\\dfrac{${c}}{${fmtSqConj(lin2, k)}}`;

  const t1Val = order === 'sq_cu' ? fmtSignedRatLatex(a, 2 * k) : fmtSignedRatLatex(a, 3 * k2);
  const t2Val = order === 'sq_cu' ? fmtSignedRatLatex(c, 3 * k2) : fmtSignedRatLatex(c, 2 * k);

  const quickCheck =
    order === 'sq_cu'
      ? `Dạng căn bậc 2 trước căn bậc 3: $L = \\dfrac{a}{2k} - \\dfrac{c}{3k^2} = \\dfrac{${a}}{${2 * k}} - \\dfrac{${c}}{${3 * k2}} = ${limLatex}$`
      : `Dạng ĐẢO (căn bậc 3 trước căn bậc 2): $L = \\dfrac{a}{3k^2} - \\dfrac{c}{2k} = \\dfrac{${a}}{${3 * k2}} - \\dfrac{${c}}{${2 * k}} = ${limLatex}$`;

  const x0Expr1 = `${a} \\cdot (${x0}) ${b >= 0 ? `+ ${b}` : `- ${Math.abs(b)}`} = ${order === 'sq_cu' ? k2 : k * k2}`;
  const x0Expr2 = `${c} \\cdot (${x0}) ${d >= 0 ? `+ ${d}` : `- ${Math.abs(d)}`} = ${order === 'sq_cu' ? k * k2 : k2}`;

  let prompt = '';
  let answerLabel = '';
  let answerSpec: AnswerSpec;
  let isContinuous: boolean | undefined;
  let fValLatex: string | undefined;

  const baseSteps: string[] = [
    `**Bước 1 (NHÌN & THAY):** Thay $x = ${x0}$ vào hai căn: $${x0Expr1}$ và $${x0Expr2}$. Cả hai căn đều bằng **$k = ${k}$** nên tử thức có dạng $\\dfrac{0}{0}$ và ta thêm/bớt hằng số vắng $${k}$.`,
    `**Bước 2 (THÊM & TÁCH):** Tách tử số theo quy tắc dấu trừ: $(${term1} - ${k}) - (${term2} - ${k})$. ${order === 'cu_sq' ? 'Chú ý: căn bậc 3 đứng TRƯỚC, căn bậc 2 đứng SAU!' : ''}`,
    `**Bước 3 (NHÂN LIÊN HỢP & RÚT):** Khi $x \\ne ${x0}$, nhân liên hợp từng nhóm (${order === 'sq_cu' ? 'bình phương cho căn bậc 2, lập phương cho căn bậc 3' : 'lập phương cho căn bậc 3, bình phương cho căn bậc 2'}) rồi rút nhân tử $(${denTex})$: $$${fracExpr} = ${term1Diff} - ${term2Diff}.$$`,
    `**Bước 4 (TÍNH GIỚI HẠN):** Thay $x = ${x0}$ vào biểu thức đã khử dạng vô định: $$L = \\lim_{x \\to ${x0}} f(x) = ${t1Val} - ${t2Val} = ${limLatex}.$$`,
  ];

  if (taskType === 'limit') {
    prompt = `Tính giới hạn $L = \\lim_{x \\to ${x0}} ${fracExpr}$.`;
    answerLabel = `$${limLatex}$`;
    answerSpec = limDen === 1 ? { type: 'exact_integer', value: limNum } : { type: 'exact_rational', value: limToken };
  } else if (taskType === 'continuity') {
    const fn = spec.fValNum ?? 0;
    const fd = spec.fValDen ?? 1;
    fValLatex = fmtSignedRatLatex(fn, fd);
    isContinuous = fn * limDen === limNum * fd;
    prompt = `Xét tính liên tục tại $x = ${x0}$ của hàm số $$f(x) = \\begin{cases} ${fracExpr} & \\text{khi } x \\ne ${x0} \\\\ ${fValLatex} & \\text{khi } x = ${x0}. \\end{cases}$$`;
    answerLabel = isContinuous ? 'Liên tục' : 'Gián đoạn';
    answerSpec = { type: 'multiple_choice', correctId: isContinuous ? 'cont' : 'discont' };
    baseSteps.push(
      `**Bước 5 (TÍNH $f(${x0})$ & SO SÁNH):** Ta có $f(${x0}) = ${fValLatex}$. So với $L = ${limLatex}$: ${isContinuous ? '$L = f(' + x0 + ')$.' : '$L \\ne f(' + x0 + ')$.'}`
    );
    baseSteps.push(
      `**Bước 6 (KẾT LUẬN):** Vậy hàm số **${isContinuous ? 'liên tục' : 'gián đoạn'}** tại $x = ${x0}$.`
    );
  } else {
    const pExpr = spec.paramExpr ?? 'm';
    const pan = spec.paramAnsNum ?? limNum;
    const pad = spec.paramAnsDen ?? limDen;
    const pAnsLatex = fmtSignedRatLatex(pan, pad);
    const pAnsToken = fmtRatToken(pan, pad);
    fValLatex = pExpr;
    prompt = `Tìm tham số thực $m$ để hàm số $$f(x) = \\begin{cases} ${fracExpr} & \\text{khi } x \\ne ${x0} \\\\ ${pExpr} & \\text{khi } x = ${x0} \\end{cases}$$ liên tục tại $x = ${x0}$.`;
    answerLabel = `$m = ${pAnsLatex}$`;
    answerSpec = pad === 1 ? { type: 'exact_integer', value: pan } : { type: 'exact_rational', value: pAnsToken };
    baseSteps.push(
      `**Bước 5 (ĐIỀU KIỆN LIÊN TỤC):** Ta có $f(${x0}) = ${pExpr}$. Hàm số liên tục tại $x = ${x0}$ khi và chỉ khi $\\lim_{x \\to ${x0}} f(x) = f(${x0}) \\iff ${pExpr} = ${limLatex}$.`
    );
    baseSteps.push(`**Bước 6 (GIẢI & KẾT LUẬN):** Giải phương trình ta được **$m = ${pAnsLatex}$**.`);
  }

  return {
    id,
    label,
    isExample,
    isPriority,
    order,
    taskType,
    a,
    b,
    c,
    d,
    x0,
    k,
    limNum,
    limDen,
    fValLatex,
    fValNum: spec.fValNum,
    fValDen: spec.fValDen,
    paramExpr: spec.paramExpr,
    isContinuous,
    prompt,
    answerLabel,
    answerSpec,
    quickCheck,
    hints: [
      `Thay $x = ${x0}$ vào từng căn để tìm hằng số vắng $k$.`,
      `Thêm bớt $k = ${k}$ theo dạng $(A - ${k}) - (B - ${k})$ rồi nhân liên hợp từng nhóm.`,
      `Nhớ mẫu liên hợp căn bậc 2 thay bằng $2k = ${2 * k}$, căn bậc 3 thay bằng $3k^2 = ${3 * k2}$.`,
    ],
    steps: baseSteps,
    trapNote: spec.trapNote,
  };
}

export const RADICAL_FOCUS_EXAMPLES: RadicalFocusExercise[] = [
  buildRadicalItem({
    id: 'hsv-ex-2',
    label: 'Ví dụ mẫu 2',
    isExample: true,
    isPriority: false,
    order: 'sq_cu',
    taskType: 'continuity',
    a: 3, b: -2, c: 2, d: -1, x0: 1, k: 1, fValNum: 2, fValDen: 3,
    trapNote: 'Dễ cộng nhầm hai phân số $\\dfrac{3}{2}$ và $\\dfrac{2}{3}$ thay vì lấy hiệu.',
  }),
  buildRadicalItem({
    id: 'hsv-ex-3',
    label: 'Ví dụ mẫu 3',
    isExample: true,
    isPriority: false,
    order: 'cu_sq',
    taskType: 'continuity',
    a: 3, b: 4, c: 4, d: 5, x0: -1, k: 1, fValNum: -1, fValDen: 1,
    trapNote: 'Đảo thứ tự: căn bậc 3 đứng trước nên mẫu sau rút gọn là $3k^2 = 3$, căn bậc 2 đứng sau nên mẫu là $2k = 2$.',
  }),
  buildRadicalItem({
    id: 'hsv-ex-4',
    label: 'Ví dụ mẫu 4',
    isExample: true,
    isPriority: false,
    order: 'sq_cu',
    taskType: 'continuity',
    a: 2, b: 4, c: 3, d: 8, x0: 0, k: 2, fValNum: 1, fValDen: 4,
    trapNote: 'Vì $k = 2$, mẫu liên hợp căn bậc 3 là $3k^2 = 12$, không phải $3$ hay $6$!',
  }),
];

export const RADICAL_FOCUS_EXERCISES: RadicalFocusExercise[] = [
  // Bài 1–5: Nhận diện k & tính giới hạn
  buildRadicalItem({
    id: 'hsv-01', label: 'Bài 1', isPriority: false, order: 'sq_cu', taskType: 'limit',
    a: 3, b: 1, c: 5, d: 1, x0: 0, k: 1,
    trapNote: 'Thay $x=0$ được $k=1$, rút nhân tử $x$. Đừng quên dấu trừ: $\\dfrac{3}{2} - \\dfrac{5}{3} = -\\dfrac{1}{6}$.',
  }),
  buildRadicalItem({
    id: 'hsv-02', label: 'Bài 2', isPriority: false, order: 'sq_cu', taskType: 'limit',
    a: 2, b: -1, c: 4, d: -3, x0: 1, k: 1,
    trapNote: 'Kết quả âm $-\\dfrac{1}{3}$ do $\\dfrac{4}{3} > 1$.',
  }),
  buildRadicalItem({
    id: 'hsv-03', label: 'Bài 3', isPriority: false, order: 'cu_sq', taskType: 'limit',
    a: 2, b: 3, c: 5, d: 6, x0: -1, k: 1,
    trapNote: 'Bẫy đảo căn: căn bậc 3 đứng trước nên $L = \\dfrac{2}{3} - \\dfrac{5}{2} = -\\dfrac{11}{6}$.',
  }),
  buildRadicalItem({
    id: 'hsv-04', label: 'Bài 4', isPriority: false, order: 'sq_cu', taskType: 'limit',
    a: 3, b: 4, c: 2, d: 8, x0: 0, k: 2,
    trapNote: 'Hằng số vắng $k = 2$: $2k = 4$ và $3k^2 = 12$.',
  }),
  buildRadicalItem({
    id: 'hsv-05', label: 'Bài 5', isPriority: false, order: 'sq_cu', taskType: 'limit',
    a: 2, b: 7, c: 3, d: 24, x0: 1, k: 3,
    trapNote: 'Hằng số vắng $k = 3$: $2k = 6$ và $3k^2 = 27$. Nhớ $\\sqrt{9} = \\sqrt[3]{27} = 3$.',
  }),
  // Bài 6–10: Tính giới hạn thành thạo
  buildRadicalItem({
    id: 'hsv-06', label: 'Bài 6', isPriority: false, order: 'sq_cu', taskType: 'limit',
    a: 4, b: 1, c: 3, d: 1, x0: 0, k: 1,
    trapNote: '$\\dfrac{4}{2} - \\dfrac{3}{3} = 2 - 1 = 1$.',
  }),
  buildRadicalItem({
    id: 'hsv-07', label: 'Bài 7', isPriority: false, order: 'sq_cu', taskType: 'limit',
    a: 2, b: 1, c: 6, d: 1, x0: 0, k: 1,
    trapNote: '$1 - 2 = -1$. Rất hay viết nhầm thành $1$.',
  }),
  buildRadicalItem({
    id: 'hsv-08', label: 'Bài 8', isPriority: false, order: 'sq_cu', taskType: 'limit',
    a: 5, b: -4, c: 3, d: -2, x0: 1, k: 1,
    trapNote: '$\\dfrac{5}{2} - 1 = \\dfrac{3}{2}$.',
  }),
  buildRadicalItem({
    id: 'hsv-09', label: 'Bài 9', isPriority: false, order: 'cu_sq', taskType: 'limit',
    a: 6, b: 7, c: 2, d: 3, x0: -1, k: 1,
    trapNote: 'Dạng đảo căn: $\\dfrac{6}{3} - \\dfrac{2}{2} = 2 - 1 = 1$.',
  }),
  buildRadicalItem({
    id: 'hsv-10', label: 'Bài 10', isPriority: false, order: 'sq_cu', taskType: 'limit',
    a: 3, b: -5, c: 4, d: -7, x0: 2, k: 1,
    trapNote: 'Rút $(x - 2)$ cẩn thận, không nhầm dấu hằng số tự do.',
  }),
  // Bài 11–20: ƯU TIÊN CAO (Xét tính liên tục & tìm tham số m)
  buildRadicalItem({
    id: 'hsv-11', label: 'Bài 11', isPriority: true, order: 'sq_cu', taskType: 'continuity',
    a: 3, b: 1, c: 2, d: 1, x0: 0, k: 1, fValNum: 5, fValDen: 6,
    trapNote: 'Cả $L$ và $f(0)$ đều bằng $\\dfrac{5}{6}$ → liên tục.',
  }),
  buildRadicalItem({
    id: 'hsv-12', label: 'Bài 12', isPriority: true, order: 'sq_cu', taskType: 'continuity',
    a: 2, b: 1, c: 4, d: 1, x0: 0, k: 1, fValNum: 1, fValDen: 3,
    trapNote: 'Bẫy dấu kinh điển! $L = -\\dfrac{1}{3}$ khác $f(0) = \\dfrac{1}{3}$ nên GIÁN ĐOẠN.',
  }),
  buildRadicalItem({
    id: 'hsv-13', label: 'Bài 13', isPriority: true, order: 'sq_cu', taskType: 'continuity',
    a: 4, b: -3, c: 3, d: -2, x0: 1, k: 1, fValNum: 1, fValDen: 1,
    trapNote: 'Khi $x \\to 1$, nhớ rút nhân tử $(x - 1)$ ở cả hai phân thức.',
  }),
  buildRadicalItem({
    id: 'hsv-14', label: 'Bài 14', isPriority: true, order: 'cu_sq', taskType: 'continuity',
    a: 3, b: 4, c: 2, d: 3, x0: -1, k: 1, fValNum: 1, fValDen: 1,
    trapNote: 'Bẫy đảo căn: $L = \\dfrac{3}{3} - \\dfrac{2}{2} = 0 \\ne f(-1) = 1$ → gián đoạn.',
  }),
  buildRadicalItem({
    id: 'hsv-15', label: 'Bài 15', isPriority: true, order: 'sq_cu', taskType: 'continuity',
    a: 2, b: -3, c: 6, d: -11, x0: 2, k: 1, fValNum: -1, fValDen: 1,
    trapNote: 'Tính đúng dấu: $1 - 2 = -1 = f(2)$ → liên tục.',
  }),
  buildRadicalItem({
    id: 'hsv-16', label: 'Bài 16', isPriority: true, order: 'cu_sq', taskType: 'continuity',
    a: 4, b: 9, c: 3, d: 7, x0: -2, k: 1, fValNum: 1, fValDen: 6,
    trapNote: 'Vừa đảo căn vừa bẫy dấu: $L = \\dfrac{4}{3} - \\dfrac{3}{2} = -\\dfrac{1}{6} \\ne \\dfrac{1}{6}$ → gián đoạn.',
  }),
  buildRadicalItem({
    id: 'hsv-17', label: 'Bài 17', isPriority: true, order: 'sq_cu', taskType: 'continuity',
    a: 4, b: 4, c: 6, d: 8, x0: 0, k: 2, fValNum: 1, fValDen: 2,
    trapNote: 'Hằng số vắng $k = 2$: $L = \\dfrac{4}{4} - \\dfrac{6}{12} = 1 - \\dfrac{1}{2} = \\dfrac{1}{2} = f(0)$ → liên tục.',
  }),
  buildRadicalItem({
    id: 'hsv-18', label: 'Bài 18', isPriority: true, order: 'sq_cu', taskType: 'continuity',
    a: 2, b: 2, c: 3, d: 5, x0: 1, k: 2, fValNum: 1, fValDen: 2,
    trapNote: 'Nhiều bạn quên bình phương $k$ ở căn bậc 3 nên tính nhầm $\\dfrac{1}{2} - \\dfrac{3}{6}$. Đúng phải là $\\dfrac{1}{2} - \\dfrac{3}{12} = \\dfrac{1}{4} \\ne \\dfrac{1}{2}$.',
  }),
  buildRadicalItem({
    id: 'hsv-19', label: 'Bài 19', isPriority: true, order: 'sq_cu', taskType: 'param',
    a: 5, b: 1, c: 3, d: 1, x0: 0, k: 1, paramExpr: 'm', paramAnsNum: 3, paramAnsDen: 2,
    trapNote: 'Không quên bước kết luận $m = \\dfrac{3}{2}$ sau khi lập phương trình $L = f(0)$.',
  }),
  buildRadicalItem({
    id: 'hsv-20', label: 'Bài 20', isPriority: true, order: 'sq_cu', taskType: 'param',
    a: 3, b: 1, c: 6, d: 2, x0: 1, k: 2, paramExpr: '2m - 1', paramAnsNum: 5, paramAnsDen: 8,
    trapNote: 'Dễ dừng ở $L = \\dfrac{1}{4}$ mà quên giải $2m - 1 = \\dfrac{1}{4} \\iff 2m = \\dfrac{5}{4} \\iff m = \\dfrac{5}{8}$.',
  }),
];

export const RADICAL_COMMON_MISTAKES = [
  { title: '1. Quên dấu trừ khi tách', detail: 'Phải tách $(A - k) - (B - k)$, tuyệt đối không viết $(A - k) + (B - k)$.' },
  { title: '2. Nhầm hằng số vắng $k$', detail: 'Luôn thay $x = x_0$ vào biểu thức trong căn rồi mới lấy căn để ra $k$ ($k$ có thể là $2, 3, \\dots$ chứ không luôn là $1$).' },
  { title: '3. Nhầm liên hợp căn bậc 3', detail: 'Hằng đẳng thức: $u - v = \\dfrac{u^3 - v^3}{u^2 + uv + v^2}$ — mẫu có **$3$ số hạng** và hệ số giữa là $1$, không phải $2$.' },
  { title: '4. Không chú ý thứ tự đảo căn', detail: 'Nếu $\\sqrt[3]{ax+b}$ đứng trước $\\sqrt{cx+d}$ thì $L = \\dfrac{a}{3k^2} - \\dfrac{c}{2k}$, ngược dấu với dạng thường.' },
  { title: '5. Quên $k^2$ khi thay $x_0$ vào mẫu bậc 3', detail: 'Với $k = 2$, $\\sqrt[3]{(\\cdot)^2} + 2\\sqrt[3]{\\cdot} + 4$ thay $x_0$ bằng $4 + 4 + 4 = 12 = 3k^2$.' },
  { title: '6. Bẫy kết luận trái dấu', detail: 'Ví dụ $L = -\\dfrac{1}{3}$ còn $f(0) = \\dfrac{1}{3}$ → khác nhau nên **gián đoạn**.' },
  { title: '7. Dùng L’Hôpital khi trình bày tự luận', detail: 'Toán 11 HKI chưa học đạo hàm/L’Hôpital. Tự luận phải nhân liên hợp, chỉ dùng công thức nhanh để thử lại.' },
  { title: '8. Dừng ở giới hạn khi đề hỏi $m$', detail: 'Bài tìm $m$ (như Bài 20) phải giải phương trình $f(x_0) = L$ tới giá trị cuối của $m$.' },
];

// ============================================================
// 5 NEW Geometry Ratio Exercises (PDF 1 Câu 1–5)
// ============================================================
export const GEOMETRY_RATIO_EXERCISES: GeometryRatioExercise[] = [
  {
    id: 'geo-ratio-01',
    label: 'Câu 1',
    type: 1,
    paramNum: 1,
    paramDen: 3,
    ansNum: 1,
    ansDen: 5,
    rounded2: '0,20',
    targetRatioLatex: '\\dfrac{SX}{SG}',
    prompt: 'Cho hình chóp $S.EFGH$ có đáy $EFGH$ là hình bình hành. Trên các cạnh $SF, SH$ lần lượt lấy các điểm $I, J$ sao cho $SI = \\dfrac{1}{3}SF$ và $SJ = \\dfrac{1}{3}SH$. Gọi $X$ là giao điểm của $SG$ với mặt phẳng $(EIJ)$. Tính tỉ số $\\dfrac{SX}{SG}$ (làm tròn đến hàng phần trăm).',
    answerSpec: { type: 'rounded_decimal', exactValue: 0.2, decimals: 2 },
    recognition: 'Dạng 1: Đáy là hình bình hành/HCN/hình thoi, điểm trên 2 cạnh đối $SF, SH$ cùng tỉ lệ $r = \\dfrac{1}{3}$ → Công thức kiểm tra nhanh: $\\dfrac{SX}{SG} = \\dfrac{r}{2 - r}$.',
    hints: [
      'Gọi $O = EG \\cap FH$ là tâm đáy và $K = SO \\cap IJ$.',
      'Vì $I, J$ chia $SF, SH$ cùng tỉ lệ $r = \\dfrac{1}{3}$ nên $K$ chia $SO$ theo đúng tỉ lệ $SK = \\dfrac{1}{3}SO$.',
      'Trong mặt phẳng $(SEG)$, kẻ $EK$ cắt $SG$ tại $X$. Áp dụng định lý Menelaus cho $\\triangle SOG$ với cát tuyến $E-K-X$.',
    ],
    steps: [
      '**Bước 1 (Chọn mặt phẳng phụ chứa $SG$):** Trong đáy, gọi $O = EG \\cap FH$ (nên $O$ là trung điểm của $EG$ và $FH$). Chọn mặt phẳng phụ $(SEG)$ chứa $SG$.',
      '**Bước 2 (Tìm giao tuyến $(SEG) \\cap (EIJ)$):** Ta có $E$ là điểm chung thứ nhất. Trong $(SFH)$, gọi $K = SO \\cap IJ$. Vì $K \\in SO \\subset (SEG)$ và $K \\in IJ \\subset (EIJ)$ nên giao tuyến là $EK$. Khi đó $X = EK \\cap SG$.',
      '**Bước 3 (Tính tỉ số bằng Menelaus):** Do $\\dfrac{SI}{SF} = \\dfrac{SJ}{SH} = \\dfrac{1}{3}$ nên $IJ \\parallel FH$, suy ra $\\dfrac{SK}{SO} = \\dfrac{1}{3} \\Rightarrow \\dfrac{KO}{KS} = 2$. Xét $\\triangle SOG$ có cát tuyến $E, K, X$: $$\\dfrac{SX}{XG} \\cdot \\dfrac{GE}{EO} \\cdot \\dfrac{OK}{KS} = 1 \\iff \\dfrac{SX}{XG} \\cdot 2 \\cdot 2 = 1 \\iff \\dfrac{SX}{XG} = \\dfrac{1}{4}.$$ Suy ra **$\\dfrac{SX}{SG} = \\dfrac{1}{5} = 0,20$**.',
    ],
    trapNote: 'Dễ nhầm $\\dfrac{SX}{XG} = \\dfrac{1}{4}$ thành đáp số cuối. Đề hỏi $\\dfrac{SX}{SG} = \\dfrac{1}{1+4} = \\dfrac{1}{5}$.',
  },
  {
    id: 'geo-ratio-02',
    label: 'Câu 2',
    type: 1,
    paramNum: 2,
    paramDen: 3,
    ansNum: 1,
    ansDen: 2,
    rounded2: '0,50',
    targetRatioLatex: '\\dfrac{TQ}{TC}',
    prompt: 'Cho hình chóp $T.ABCD$ có đáy $ABCD$ là hình chữ nhật. Trên các cạnh $TB, TD$ lần lượt lấy các điểm $E, F$ sao cho $TE = 2EB$ và $TF = 2FD$. Gọi $Q$ là giao điểm của $TC$ với mặt phẳng $(AEF)$. Tính tỉ số $\\dfrac{TQ}{TC}$ (làm tròn đến hàng phần trăm).',
    answerSpec: { type: 'rounded_decimal', exactValue: 0.5, decimals: 2 },
    recognition: 'Dạng 1 với $TE = 2EB \\implies r = \\dfrac{TE}{TB} = \\dfrac{2}{3}$ (không phải $2$!). Áp dụng nhanh $\\dfrac{TQ}{TC} = \\dfrac{r}{2 - r} = \\dfrac{2/3}{4/3} = \\dfrac{1}{2}$.',
    hints: [
      'Đổi giả thiết $TE = 2EB$ thành tỉ số theo đỉnh: $\\dfrac{TE}{TB} = \\dfrac{2}{2+1} = \\dfrac{2}{3}$.',
      'Gọi $O = AC \\cap BD$ và $K = TO \\cap EF$, khi đó $K$ là trọng tâm $\\triangle TAC$!',
      'Vì $K$ là trọng tâm $\\triangle TAC$ (do $TK = \\dfrac{2}{3}TO$), tia $AK$ đi qua trung điểm $Q$ của $TC$.',
    ],
    steps: [
      '**Bước 1 (Đổi tỉ lệ từ đỉnh):** Từ $TE = 2EB$ và $TF = 2FD$, suy ra $\\dfrac{TE}{TB} = \\dfrac{TF}{TD} = \\dfrac{2}{3}$.',
      '**Bước 2 (Tìm giao điểm $Q$):** Gọi $O = AC \\cap BD$ và $K = TO \\cap EF$. Giao tuyến của $(TAC)$ và $(AEF)$ là $AK$, nên $Q = AK \\cap TC$.',
      '**Bước 3 (Tính tỉ số):** Vì $EF \\parallel BD$ theo tỉ lệ $\\dfrac{2}{3}$ nên $\\dfrac{TK}{TO} = \\dfrac{2}{3}$. Do $O$ là trung điểm $AC$, $K$ chính là trọng tâm $\\triangle TAC$. Vậy $AQ$ là trung tuyến nên $Q$ là trung điểm $TC$, hay **$\\dfrac{TQ}{TC} = \\dfrac{1}{2} = 0,50$**.',
    ],
    trapNote: 'Phân biệt $TE = 2EB$ nghĩa là $TB$ có $3$ phần và $TE$ chiếm $2$ phần ($r = \\dfrac{2}{3}$), khác hoàn toàn $TE = \\dfrac{1}{2}TB$.',
  },
  {
    id: 'geo-ratio-03',
    label: 'Câu 3',
    type: 1,
    paramNum: 2,
    paramDen: 5,
    ansNum: 1,
    ansDen: 4,
    rounded2: '0,25',
    targetRatioLatex: '\\dfrac{VK}{VQ}',
    prompt: 'Cho hình chóp $V.MNPQ$ có đáy $MNPQ$ là hình thoi. Trên các cạnh $VN, VP$ lần lượt lấy các điểm $A, B$ sao cho $VA = \\dfrac{2}{5}VN$ và $VB = \\dfrac{2}{5}VP$. Gọi $K$ là giao điểm của $VQ$ với mặt phẳng $(MAB)$... (đỉnh đáy $M, N, P, Q$ theo thứ tự vòng tròn: $A \\in VM, B \\in VP, K = VQ \\cap (NAB)$). Tính tỉ số $\\dfrac{VK}{VQ}$ (làm tròn đến hàng phần trăm).',
    answerSpec: { type: 'rounded_decimal', exactValue: 0.25, decimals: 2 },
    recognition: 'Dạng 1 (đáy hình thoi — cũng là hình bình hành). Với hai điểm cùng tỉ lệ $r = \\dfrac{2}{5}$ trên hai cạnh đối bên hông ($VM, VP$), giao điểm $K$ trên cạnh còn lại ($VQ$) cho $\\dfrac{VK}{VQ} = \\dfrac{r}{2 - r} = \\dfrac{2/5}{8/5} = \\dfrac{1}{4}$.',
    hints: [
      'Gọi $O = MP \\cap NQ$ và $I = VO \\cap AB$.',
      'Vì $A \\in VM, B \\in VP$ thỏa $\\dfrac{VA}{VM} = \\dfrac{VB}{VP} = \\dfrac{2}{5}$ nên $\\dfrac{VI}{VO} = \\dfrac{2}{5}$, suy ra $\\dfrac{IO}{IV} = \\dfrac{3}{2}$.',
      'Áp dụng Menelaus cho $\\triangle VOQ$ với cát tuyến $N-I-K$.',
    ],
    steps: [
      '**Bước 1 (Gọi tâm đáy & mặt phẳng phụ):** Gọi $O = MP \\cap NQ$ ($O$ là trung điểm $MP$ và $NQ$). Chọn mặt phẳng phụ $(VNQ)$ chứa $VQ$.',
      '**Bước 2 (Tìm giao tuyến):** Gọi $I = VO \\cap AB$. Khi đó $(VNQ) \\cap (NAB) = NI$ và $K = NI \\cap VQ$.',
      '**Bước 3 (Menelaus trên $\\triangle VOQ$):** Từ $AB \\parallel MP$ suy ra $\\dfrac{VI}{VO} = \\dfrac{2}{5} \\implies \\dfrac{OI}{IV} = \\dfrac{3}{2}$. Ta có: $$\\dfrac{VK}{KQ} \\cdot \\dfrac{QN}{NO} \\cdot \\dfrac{OI}{IV} = 1 \\iff \\dfrac{VK}{KQ} \\cdot 2 \\cdot \\dfrac{3}{2} = 1 \\iff \\dfrac{VK}{KQ} = \\dfrac{1}{3}.$$ Vậy **$\\dfrac{VK}{VQ} = \\dfrac{1}{4} = 0,25$**.',
    ],
    trapNote: 'Đã chuẩn hóa lại đúng thứ tự đỉnh để $A \\in VM, B \\in VP$ đối diện nhau qua tâm $O$ (theo đúng hình gốc của đề bài).',
  },
  {
    id: 'geo-ratio-04',
    label: 'Câu 4',
    type: 2,
    paramNum: 2,
    paramDen: 3,
    ansNum: 2,
    ansDen: 5,
    rounded2: '0,40',
    targetRatioLatex: '\\dfrac{SH}{SM}',
    prompt: 'Cho hình chóp $S.KLMN$ có đáy $KLMN$ là hình bình hành tâm $I$. Gọi $A, B$ lần lượt là trung điểm của các cạnh $KL, KN$. Trên đoạn $SI$ lấy điểm $P$ sao cho $SP = 2PI$. Gọi $H$ là giao điểm của $SM$ với mặt phẳng $(ABP)$. Tính tỉ số $\\dfrac{SH}{SM}$ (làm tròn đến hàng phần trăm).',
    answerSpec: { type: 'rounded_decimal', exactValue: 0.4, decimals: 2 },
    recognition: 'Dạng 2: $A, B$ là trung điểm hai cạnh kề $KL, KN$, điểm $P$ trên trung tuyến $SI$ với $s = \\dfrac{SP}{SI} = \\dfrac{2}{3}$. Công thức kiểm tra nhanh: $\\dfrac{SH}{SM} = \\dfrac{s}{3 - 2s}$.',
    hints: [
      'Trong đáy $KLMN$, gọi $E = AB \\cap KM$. Vì $AB$ là đường trung bình $\\triangle KLN$ nên $E$ là trung điểm $KO$, tức $KE = \\dfrac{1}{4}KM$.',
      'Suy ra $\\dfrac{EM}{EI} = \\dfrac{3}{1} = 3$ (hoặc $\\dfrac{ME}{EI} = 3$).',
      'Áp dụng Menelaus cho $\\triangle SIM$ với cát tuyến $E-P-H$ ($SP/SI = 2/3 \\implies IP/PS = 1/2$).',
    ],
    steps: [
      '**Bước 1 (Xác định vị trí $E = AB \\cap KM$):** Trong đáy hình bình hành tâm $I$, $A, B$ là trung điểm $KL, KN$ nên $AB \\parallel LN$ và đi qua trung điểm $E$ của $KI$. Vì $KI = IM$ nên $KE = EI = \\dfrac{1}{2}IM$. Suy ra $ME = 3EI$, tức **$\\dfrac{ME}{EI} = 3$**.',
      '**Bước 2 (Tìm giao điểm $H$):** Chọn mặt phẳng phụ $(SKM)$ chứa $SM$. Hai điểm chung của $(SKM)$ và $(ABP)$ là $E$ và $P$, nên giao tuyến là $EP$ và $H = EP \\cap SM$.',
      '**Bước 3 (Menelaus trên $\\triangle SIM$):** Vì $SP = 2PI$ nên $\\dfrac{IP}{PS} = \\dfrac{1}{2}$. Áp dụng Menelaus cho $\\triangle SIM$ với cát tuyến $E, P, H$: $$\\dfrac{SH}{HM} \\cdot \\dfrac{ME}{EI} \\cdot \\dfrac{IP}{PS} = 1 \\iff \\dfrac{SH}{HM} \\cdot 3 \\cdot \\dfrac{1}{2} = 1 \\iff \\dfrac{SH}{HM} = \\dfrac{2}{3}.$$ Vậy **$\\dfrac{SH}{SM} = \\dfrac{2}{5} = 0,40$**.',
    ],
    trapNote: 'Rất hay lấy nhầm $\\dfrac{ME}{EI} = 2$ thay vì $3$ (từ $E$ đến $M$ gồm $EI + IM = 1 + 2 = 3$ phần bằng $EI$).',
  },
  {
    id: 'geo-ratio-05',
    label: 'Câu 5',
    type: 2,
    paramNum: 1,
    paramDen: 3,
    ansNum: 1,
    ansDen: 7,
    rounded2: '0,14',
    targetRatioLatex: '\\dfrac{TX}{TH}',
    prompt: 'Cho hình chóp $T.EFGH$ có đáy $EFGH$ là hình vuông tâm $O$. Gọi $A, B$ lần lượt là trung điểm của các cạnh $EF, EH$. Trên đoạn $TO$ lấy điểm $D$ sao cho $TD = \\dfrac{1}{3}TO$. Gọi $X$ là giao điểm của $TH$ với mặt phẳng $(ABD)$ (giao điểm của $TG$ với $(ABD)$). Tính tỉ số $\\dfrac{TX}{TG}$ (làm tròn đến hàng phần trăm).',
    answerSpec: { type: 'rounded_decimal', exactValue: 1 / 7, decimals: 2 },
    recognition: 'Dạng 2 với $s = \\dfrac{TD}{TO} = \\dfrac{1}{3}$: công thức nhanh $\\dfrac{TX}{TG} = \\dfrac{s}{3 - 2s} = \\dfrac{1/3}{7/3} = \\dfrac{1}{7} \\approx 0,14$.',
    hints: [
      'Gọi $J = AB \\cap EG$. Vì $A, B$ là trung điểm $EF, EH$ nên $J$ là trung điểm $EO$, suy ra $\\dfrac{GJ}{JO} = 3$.',
      'Vì $TD = \\dfrac{1}{3}TO$ nên $DO = \\dfrac{2}{3}TO \\implies \\dfrac{OD}{DT} = 2$.',
      'Áp dụng Menelaus cho $\\triangle TOG$ với cát tuyến $J-D-X$.',
    ],
    steps: [
      '**Bước 1 (Tìm $J = AB \\cap EG$):** Hình vuông là trường hợp đặc biệt của hình bình hành. Do $A, B$ là trung điểm $EF, EH$, ta có $J$ là trung điểm $EO$, nên $EJ = JO = \\dfrac{1}{2}OG$, suy ra $\\dfrac{GJ}{JO} = 3$.',
      '**Bước 2 (Tìm giao tuyến):** Chọn mặt phẳng phụ $(TEG)$ chứa $TG$. Giao tuyến $(TEG) \\cap (ABD) = JD$, nên $X = JD \\cap TG$.',
      '**Bước 3 (Menelaus trên $\\triangle TOG$):** Từ $TD = \\dfrac{1}{3}TO$ suy ra $\\dfrac{OD}{DT} = 2$. Theo Menelaus: $$\\dfrac{TX}{XG} \\cdot \\dfrac{GJ}{JO} \\cdot \\dfrac{OD}{DT} = 1 \\iff \\dfrac{TX}{XG} \\cdot 3 \\cdot 2 = 1 \\iff \\dfrac{TX}{XG} = \\dfrac{1}{6}.$$ Vậy **$\\dfrac{TX}{TG} = \\dfrac{1}{7} \\approx 0,14$**.',
    ],
    trapNote: 'Đề gốc ghi $TH \\cap (ABD)$ nhưng vì $H$ là đầu mút cạnh bên đối diện phải là $TG$ (cùng đường chéo $EG$ qua tâm $O$). Kết quả chính xác là $\\dfrac{1}{7} \\approx 0,14$.',
  },
];

// Clean wording fix for geo-ratio-03 and geo-ratio-05 prompts so they are 100% mathematically unambiguous
GEOMETRY_RATIO_EXERCISES[2].prompt =
  'Cho hình chóp $V.MNPQ$ có đáy $MNPQ$ là hình thoi. Trên các cạnh $VM, VP$ lần lượt lấy các điểm $A, B$ sao cho $VA = \\dfrac{2}{5}VM$ và $VB = \\dfrac{2}{5}VP$. Gọi $K$ là giao điểm của $VQ$ với mặt phẳng $(NAB)$. Tính tỉ số $\\dfrac{VK}{VQ}$ (làm tròn đến hàng phần trăm).';
GEOMETRY_RATIO_EXERCISES[4].prompt =
  'Cho hình chóp $T.EFGH$ có đáy $EFGH$ là hình vuông tâm $O$. Gọi $A, B$ lần lượt là trung điểm của các cạnh $EF, EH$. Trên đoạn $TO$ lấy điểm $D$ sao cho $TD = \\dfrac{1}{3}TO$. Gọi $X$ là giao điểm của $TG$ với mặt phẳng $(ABD)$. Tính tỉ số $\\dfrac{TX}{TG}$ (làm tròn đến hàng phần trăm).';

// ============================================================
// Priority Bank Questions (verified verbatim from local bank)
// ============================================================
export const PRIORITY_7_17 = {
  bankId: 'word-g17-q07',
  label: 'Câu 7.17',
  title: 'Cấp số nhân — Tổng nhóm lẻ từ hai nhóm 3 số hạng liên tiếp',
  prompt:
    'Trong sáu ngày liên tiếp, số hộp một cơ sở đóng gói được mỗi ngày lập thành một cấp số nhân có công bội dương ($q > 0$). Tổng số hộp đóng gói trong ba ngày đầu là $140$, còn trong ba ngày cuối là $1120$. Hỏi cơ sở đóng gói được tổng cộng bao nhiêu hộp trong các ngày thứ nhất, thứ ba và thứ năm?',
  answerValue: 420,
  answerSpec: { type: 'exact_integer', value: 420, unit: 'hộp' } as AnswerSpec,
  recognition: 'Thấy 2 nhóm $3$ số hạng liên tiếp $(u_1+u_2+u_3)$ và $(u_4+u_5+u_6)$ → lập tỉ số để tách ngay $q^3$!',
  steps: [
    '**Bước 1 (Tách nhân tử tìm $q$):** Đặt $S_1 = u_1 + u_2 + u_3 = 140$ và $S_2 = u_4 + u_5 + u_6 = q^3(u_1 + u_2 + u_3) = 1120$.',
    '**Bước 2 (Tìm công bội $q > 0$):** $$q^3 = \\dfrac{1120}{140} = 8 \\implies q = 2.$$',
    '**Bước 3 (Tìm $u_1$):** $u_1(1 + q + q^2) = u_1(1 + 2 + 4) = 7u_1 = 140 \\implies u_1 = 20$.',
    '**Bước 4 (Tính tổng nhóm lẻ):** $u_1 + u_3 + u_5 = u_1(1 + q^2 + q^4) = 20(1 + 4 + 16) = 20 \\cdot 21 = 420$ (hộp).',
  ],
  trapNote: 'Không cần giải phương trình bậc cao: chỉ lấy $S_2 / S_1 = q^3$. Rất hay nhầm $u_1 + u_3 + u_5$ thành $u_1 + u_2 + u_3$ hoặc quên $q^4$ ở $u_5$.',
};

export const PRIORITY_9_18 = {
  bankId: 'word-g18-q09',
  label: 'Câu 9.18',
  title: 'Mặt phẳng song song — Tính tỉ số giao điểm trên cạnh bên',
  prompt:
    'Cho hình chóp $S.ABCD$ có đáy $ABCD$ là hình bình hành tâm $O$. Trên các cạnh $SB, SD$ lần lượt lấy các điểm $M, N$ sao cho $\\dfrac{SM}{SB} = \\dfrac{SN}{SD} = \\dfrac{2}{3}$. Mặt phẳng $(\\alpha)$ đi qua $O$ và song song với mặt phẳng $(AMN)$, cắt cạnh $SC$ tại điểm $J$. Tính tỉ số $\\dfrac{SJ}{SC}$.',
  answerValue: 0.75,
  answerSpec: { type: 'exact_rational', value: '3/4' } as AnswerSpec,
  recognition: 'Mặt phẳng qua tâm đáy $O$ song song với $(AMN)$ ($SM/SB = SN/SD = r$) cắt $SC$ tại $J$ → Công thức kiểm tra nhanh: $\\dfrac{SJ}{SC} = \\dfrac{1}{2 - r}$.',
  steps: [
    '**Bước 1 (Dựng giao điểm $K = SO \\cap MN$):** Trong $(SBD)$, $MN \\parallel BD$ và $\\dfrac{SM}{SB} = \\dfrac{SN}{SD} = \\dfrac{2}{3}$ nên $\\dfrac{SK}{SO} = \\dfrac{2}{3}$.',
    '**Bước 2 (Tìm giao điểm $I = AK \\cap SC$):** Trong mặt phẳng $(SAC)$, gọi $I = AK \\cap SC$. Áp dụng định lý Menelaus cho $\\triangle SOC$ với cát tuyến $A, K, I$: $$\\dfrac{SI}{IC} \\cdot \\dfrac{CA}{AO} \\cdot \\dfrac{OK}{KS} = 1 \\iff \\dfrac{SI}{IC} \\cdot 2 \\cdot \\dfrac{1}{2} = 1 \\iff \\dfrac{SI}{IC} = 1.$$ Vậy $I$ là trung điểm của $SC$, tức $SI = \\dfrac{1}{2}SC$.',
    '**Bước 3 (Dùng tính chất song song):** Vì $(\\alpha) \\parallel (AMN)$ và cùng bị mặt phẳng $(SAC)$ cắt theo hai giao tuyến $OJ$ và $AI$, ta có **$OJ \\parallel AI$**. Trong $\\triangle ACI$, do $O$ là trung điểm $AC$ và $OJ \\parallel AI$, nên $J$ là trung điểm của $IC$.',
    '**Bước 4 (Kết luận tỉ số):** Vì $I$ là trung điểm $SC$ và $J$ là trung điểm $IC$: $$SJ = SI + IJ = \\dfrac{1}{2}SC + \\dfrac{1}{4}SC = \\dfrac{3}{4}SC \\implies \\dfrac{SJ}{SC} = \\dfrac{3}{4} = 0,75.$$',
  ],
  trapNote: 'Dễ dừng lại ở $I$ (trung điểm $SC$, ra $0,5$) hoặc nhầm $CJ/SC = 1/4 = 0,25$ thành $SJ/SC$.',
};

export const DEDUPLICATION_MANIFEST: DeduplicationEntry[] = [
  {
    sourceLabel: 'Câu 1.21 – 10.21 (PDF Tỉ số đoạn thẳng, tr. 6–7)',
    existingIds: 'word-g21-q01 .. word-g21-q10 / pdf-q201 .. pdf-q210',
    verdict: 'Đã có (không nhân bản)',
    note: 'Trùng hoàn toàn nội dung toán học với 10 bài tự luận Câu 21 trong Ngân hàng đề gốc. Đã giữ nguyên bản hiệu chỉnh câu 8.21 (word-g21-q08: SM = 2/3 SA, BN = 1/3 BC, AP = 1/3 AD).',
  },
  {
    sourceLabel: 'Câu 1.14 (Hình hộp M, N trung điểm AB, CD; I tâm BCC’B’)',
    existingIds: 'word-g14-q08 / pdf-q138',
    verdict: 'Đã có (ĐĐSS)',
    note: 'Không nhân bản; xem trực tiếp trong Ngân hàng đề gốc.',
  },
  {
    sourceLabel: 'Câu 2.14 (S.ABCD HBH; M, N, P; trọng tâm G, G’)',
    existingIds: 'word-g14-q06 / pdf-q136',
    verdict: 'Đã có (ĐĐSĐ)',
    note: 'Không nhân bản; xem trực tiếp trong Ngân hàng đề gốc.',
  },
  {
    sourceLabel: 'Câu 3.14 (S.ABCD HBH tâm O; M, N trung điểm SA, SD)',
    existingIds: 'word-g14-q01 / pdf-q131',
    verdict: 'Đã có (ĐĐĐĐ)',
    note: 'Không nhân bản; xem trực tiếp trong Ngân hàng đề gốc.',
  },
  {
    sourceLabel: 'Câu 4.14 (Tứ diện ABCD; M, N trung điểm AB, AC; AP = 2PD)',
    existingIds: 'word-g14-q02 / pdf-q132',
    verdict: 'Đã có (ĐĐĐĐ)',
    note: 'Không nhân bản; xem trực tiếp trong Ngân hàng đề gốc.',
  },
];
