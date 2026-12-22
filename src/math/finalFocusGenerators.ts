// Parameterized generators for "Trọng tâm thi cuối kỳ":
// 1. Mixed square-root & cube-root continuity ("Hằng số vắng") — sq_cu, cu_sq, k ∈ {1,2,3}, param_m, param_linear
// 2. Q17 word-g17-q07 structure: grouped odd sum from two consecutive 3-term CSN sums
// 3. Q18 word-g18-q09 structure: plane through O parallel to (AMN) cutting SC at J => SJ/SC = 1/(2 - r)
// 4. Q18 PDF 1 structures: Type 1 (SX/SG = r/(2 - r)) & Type 2 (SH/SM = s/(3 - 2s))

import { ExamQuestion } from '../types';
import { AnswerSpec } from './grading';
import { fmtLinear } from './latexFormat';
import { gcd } from './rational';
import { Rng, pick, randInt } from './rng';

function reduceFrac(num: number, den: number): [number, number] {
  const g = gcd(num, den);
  const s = (num < 0) !== (den < 0) ? -1 : 1;
  return [(s * Math.abs(num)) / g, Math.abs(den) / g];
}

function fmtRatTex(num: number, den: number): string {
  const [n, d] = reduceFrac(num, den);
  if (d === 1) return `${n}`;
  return n < 0 ? `-\\dfrac{${Math.abs(n)}}{${d}}` : `\\dfrac{${n}}{${d}}`;
}

function fmtRatTok(num: number, den: number): string {
  const [n, d] = reduceFrac(num, den);
  return d === 1 ? `${n}` : `${n}/${d}`;
}

export interface GeneratedRadicalProblem {
  id: string;
  order: 'sq_cu' | 'cu_sq';
  taskType: 'limit' | 'continuity' | 'param';
  a: number;
  b: number;
  c: number;
  d: number;
  x0: number;
  k: number;
  limNum: number;
  limDen: number;
  fValNum?: number;
  fValDen?: number;
  paramCoef?: number;
  paramConst?: number;
  paramAnsNum?: number;
  paramAnsDen?: number;
  isContinuous?: boolean;
  prompt: string;
  answerLabel: string;
  answerSpec: AnswerSpec;
  hints: [string, string, string];
  steps: string[];
  meta: Record<string, number | string | boolean>;
}

export type MixedRadicalMode =
  | 'limit'
  | 'cont_sq_cu'
  | 'cont_cu_sq'
  | 'cont_k2_k3'
  | 'param_m'
  | 'param_linear';

export function generateMixedRadicalProblem(
  rng: Rng,
  mode?: MixedRadicalMode
): GeneratedRadicalProblem {
  const chosen: MixedRadicalMode =
    mode ??
    pick(rng, ['limit', 'cont_sq_cu', 'cont_cu_sq', 'cont_k2_k3', 'param_m', 'param_linear'] as const);

  const order: 'sq_cu' | 'cu_sq' =
    chosen === 'cont_cu_sq' ? 'cu_sq' : chosen === 'cont_sq_cu' ? 'sq_cu' : pick(rng, ['sq_cu', 'cu_sq'] as const);
  const k = chosen === 'cont_k2_k3' ? pick(rng, [2, 3]) : pick(rng, [1, 1, 2, 3]);
  const x0 = randInt(rng, -2, 2);

  // Pick distinct positive coefficients a, c so both radicands are strictly increasing near x0
  let a = randInt(rng, 2, 6);
  let c = randInt(rng, 2, 6);
  if (a === c) c = a === 6 ? 5 : a + 1;

  const k2 = k * k;
  const k3 = k * k * k;
  // Ensure at x = x0: first radical = k and second radical = k
  const b = (order === 'sq_cu' ? k2 : k3) - a * x0;
  const d = (order === 'sq_cu' ? k3 : k2) - c * x0;

  const rawNum = order === 'sq_cu' ? 3 * a * k - 2 * c : 2 * a - 3 * c * k;
  const rawDen = 6 * k2;
  const [limNum, limDen] = reduceFrac(rawNum, rawDen);
  const limTex = fmtRatTex(limNum, limDen);
  const limTok = fmtRatTok(limNum, limDen);

  const lin1 = fmtLinear(a, b, 'x');
  const lin2 = fmtLinear(c, d, 'x');
  const denTex = x0 === 0 ? 'x' : x0 > 0 ? `x - ${x0}` : `x + ${Math.abs(x0)}`;
  const t1 = order === 'sq_cu' ? `\\sqrt{${lin1}}` : `\\sqrt[3]{${lin1}}`;
  const t2 = order === 'sq_cu' ? `\\sqrt[3]{${lin2}}` : `\\sqrt{${lin2}}`;
  const fracExpr = `\\dfrac{${t1} - ${t2}}{${denTex}}`;

  const t1Val = order === 'sq_cu' ? fmtRatTex(a, 2 * k) : fmtRatTex(a, 3 * k2);
  const t2Val = order === 'sq_cu' ? fmtRatTex(c, 3 * k2) : fmtRatTex(c, 2 * k);

  const baseSteps: string[] = [
    `**Bước 1:** Thay $x = ${x0}$ vào hai căn đều được **$k = ${k}$** (dạng $\\dfrac{0}{0}$).`,
    `**Bước 2:** Thêm bớt hằng số vắng $${k}$: $(${t1} - ${k}) - (${t2} - ${k})$.`,
    `**Bước 3:** Nhân liên hợp từng nhóm và rút $(${denTex})$ khi $x \\ne ${x0}$.`,
    `**Bước 4:** Thay $x = ${x0}$: $L = ${t1Val} - ${t2Val} = ${limTex}$.`,
  ];

  const baseMeta = {
    order,
    a,
    b,
    c,
    d,
    x0,
    k,
    limNum,
    limDen,
  };

  if (chosen === 'limit') {
    return {
      id: `mrad-${order}-${a}-${b}-${c}-${d}-${x0}`,
      order,
      taskType: 'limit',
      a, b, c, d, x0, k, limNum, limDen,
      prompt: `Tính giới hạn $L = \\lim_{x \\to ${x0}} ${fracExpr}$.`,
      answerLabel: `$${limTex}$`,
      answerSpec: limDen === 1 ? { type: 'exact_integer', value: limNum } : { type: 'exact_rational', value: limTok },
      hints: [
        `Thay $x = ${x0}$ vào từng căn để xác định hằng số vắng $k$.`,
        `Tách $(${t1} - ${k}) - (${t2} - ${k})$ rồi nhân liên hợp.`,
        `Công thức kiểm tra nhanh: $L = ${order === 'sq_cu' ? '\\frac{a}{2k} - \\frac{c}{3k^2}' : '\\frac{a}{3k^2} - \\frac{c}{2k}'}$.`,
      ],
      steps: baseSteps,
      meta: { ...baseMeta, taskType: 'limit' },
    };
  }

  if (chosen === 'param_m' || chosen === 'param_linear') {
    const p = chosen === 'param_linear' ? pick(rng, [2, 3]) : 1;
    const q = chosen === 'param_linear' ? pick(rng, [-1, 1, -2, 2]) : 0;
    const pExpr = fmtLinear(p, q, 'm');
    // p * m + q = limNum / limDen => m = (limNum - q * limDen) / (p * limDen)
    const [mNum, mDen] = reduceFrac(limNum - q * limDen, p * limDen);
    const mTex = fmtRatTex(mNum, mDen);
    const mTok = fmtRatTok(mNum, mDen);
    baseSteps.push(`**Bước 5:** Để hàm số liên tục tại $x = ${x0}$, ta cần $f(${x0}) = L \\iff ${pExpr} = ${limTex}$.`);
    baseSteps.push(`**Bước 6:** Giải ra **$m = ${mTex}$**.`);
    return {
      id: `mrad-p-${order}-${a}-${c}-${x0}-${p}-${q}`,
      order,
      taskType: 'param',
      a, b, c, d, x0, k, limNum, limDen,
      paramCoef: p,
      paramConst: q,
      paramAnsNum: mNum,
      paramAnsDen: mDen,
      prompt: `Tìm tham số thực $m$ để hàm số $$f(x) = \\begin{cases} ${fracExpr} & \\text{khi } x \\ne ${x0} \\\\ ${pExpr} & \\text{khi } x = ${x0} \\end{cases}$$ liên tục tại $x = ${x0}$.`,
      answerLabel: `$m = ${mTex}$`,
      answerSpec: mDen === 1 ? { type: 'exact_integer', value: mNum } : { type: 'exact_rational', value: mTok },
      hints: [
        `Tính giới hạn $L = \\lim_{x \\to ${x0}} f(x)$ bằng hằng số vắng $k = ${k}$.`,
        `Lập phương trình liên tục $${pExpr} = L$.`,
        `Giải tìm $m$ ở dạng phân số tối giản.`,
      ],
      steps: baseSteps,
      meta: { ...baseMeta, taskType: 'param', paramCoef: p, paramConst: q, paramAnsNum: mNum, paramAnsDen: mDen },
    };
  }

  // Continuity check: 50% continuous, 50% discontinuous (including sign trap if limNum != 0)
  const isCont = rng() > 0.5;
  let fNum = limNum;
  let fDen = limDen;
  if (!isCont) {
    if (limNum !== 0 && rng() > 0.5) {
      fNum = -limNum; // sign trap!
    } else {
      fNum = limNum + (rng() > 0.5 ? 1 : -1);
    }
    [fNum, fDen] = reduceFrac(fNum, fDen);
  }
  const fTex = fmtRatTex(fNum, fDen);
  baseSteps.push(`**Bước 5:** Ta có $f(${x0}) = ${fTex}$. So sánh với $L = ${limTex}$: ${isCont ? 'bằng nhau' : 'khác nhau'}.`);
  baseSteps.push(`**Bước 6:** Vậy hàm số **${isCont ? 'liên tục' : 'gián đoạn'}** tại $x = ${x0}$.`);

  return {
    id: `mrad-c-${order}-${a}-${c}-${x0}-${fNum}-${fDen}`,
    order,
    taskType: 'continuity',
    a, b, c, d, x0, k, limNum, limDen,
    fValNum: fNum,
    fValDen: fDen,
    isContinuous: isCont,
    prompt: `Xét tính liên tục tại $x = ${x0}$ của hàm số $$f(x) = \\begin{cases} ${fracExpr} & \\text{khi } x \\ne ${x0} \\\\ ${fTex} & \\text{khi } x = ${x0}. \\end{cases}$$`,
    answerLabel: isCont ? 'Liên tục' : 'Gián đoạn',
    answerSpec: { type: 'multiple_choice', correctId: isCont ? 'cont' : 'discont' },
    hints: [
      `Thay $x = ${x0}$ vào hai căn để tìm $k$.`,
      `Thêm bớt $k = ${k}$, nhân liên hợp rồi tính $L$.`,
      `So sánh $L$ với $f(${x0}) = ${fTex}$ (chú ý dấu âm/dương!).`,
    ],
    steps: baseSteps,
    meta: { ...baseMeta, taskType: 'continuity', fValNum: fNum, fValDen: fDen, continuous: isCont },
  };
}

/** Adapter producing a Q20 ExamQuestion for generateVariantExam */
export function generateMixedRadicalQ20Essay(
  rng: Rng,
  q20Mode: 'mixed_radical_cont' | 'mixed_radical_discont' | 'mixed_radical_param' | 'mixed_radical_reversed'
): ExamQuestion {
  const modeMap: Record<typeof q20Mode, MixedRadicalMode> = {
    mixed_radical_cont: 'cont_sq_cu',
    mixed_radical_discont: 'cont_k2_k3',
    mixed_radical_param: rng() > 0.5 ? 'param_linear' : 'param_m',
    mixed_radical_reversed: 'cont_cu_sq',
  };
  const prob = generateMixedRadicalProblem(rng, modeMap[q20Mode]);
  const rubricSteps =
    prob.taskType === 'param'
      ? [
          `Xác định đúng hằng số vắng $k = ${prob.k}$ và tách tử $(A - ${prob.k}) - (B - ${prob.k})$`,
          `Nhân liên hợp đúng cho cả căn bậc 2 và căn bậc 3, rút nhân tử`,
          `Tính đúng giới hạn $L = ${fmtRatTex(prob.limNum, prob.limDen)}$`,
          `Giải đúng $m = ${fmtRatTex(prob.paramAnsNum ?? 0, prob.paramAnsDen ?? 1)}$`,
        ]
      : [
          `Xác định đúng hằng số vắng $k = ${prob.k}$ và tách tử đúng dấu trừ`,
          `Nhân liên hợp đúng cho cả hai căn và rút nhân tử`,
          `Tính đúng giới hạn $L = ${fmtRatTex(prob.limNum, prob.limDen)}$`,
          `So sánh với $f(${prob.x0})$ và kết luận đúng (${prob.isContinuous ? 'liên tục' : 'gián đoạn'})`,
        ];

  return {
    id: 'var-q20',
    number: '20',
    part: 4,
    kind: 'essay',
    topicId: 'lim_cont',
    maxScore: 1,
    prompt: prob.prompt,
    solution: prob.steps.join(' '),
    rubricSteps,
    meta: {
      ...prob.meta,
      q20Mode,
    },
  };
}

// ============================================================
// Q17: word-g17-q07 (7.17) structure — grouped odd sum
// ============================================================
export function generateQ17OddGroupedSum(rng: Rng): {
  prompt: string;
  expectedAnswer: string;
  unit: string;
  answerSpec: AnswerSpec;
  solutionSteps: string[];
  meta: Record<string, number | string | boolean>;
} {
  const q = pick(rng, [2, 3]);
  const u1 = q === 2 ? randInt(rng, 5, 30) : randInt(rng, 2, 12);
  const sFirst3 = u1 * (1 + q + q * q);
  const sLast3 = sFirst3 * q * q * q;
  const oddSum = u1 * (1 + q * q + Math.pow(q, 4));
  const unit = 'hộp';

  return {
    prompt: `Trong $6$ ngày liên tiếp, số hộp một cơ sở đóng gói được mỗi ngày lập thành một cấp số nhân có công bội dương ($q > 0$). Biết tổng số hộp đóng gói trong $3$ ngày đầu là $${sFirst3}$ ${unit} và trong $3$ ngày cuối là $${sLast3}$ ${unit}. Hỏi cơ sở đóng gói được tổng cộng bao nhiêu ${unit} trong các ngày thứ nhất, thứ ba và thứ năm?`,
    expectedAnswer: `${oddSum}`,
    unit,
    answerSpec: { type: 'exact_integer', value: oddSum, unit },
    solutionSteps: [
      `Ta có $u_4 + u_5 + u_6 = q^3(u_1 + u_2 + u_3) \\implies q^3 = \\dfrac{${sLast3}}{${sFirst3}} = ${q * q * q} \\implies q = ${q}$ (vì $q > 0$).`,
      `Từ $u_1(1 + q + q^2) = ${sFirst3} \\implies ${1 + q + q * q}u_1 = ${sFirst3} \\implies u_1 = ${u1}$.`,
      `Tổng cần tìm: $u_1 + u_3 + u_5 = u_1(1 + q^2 + q^4) = ${u1}(1 + ${q * q} + ${Math.pow(q, 4)}) = ${oddSum}$ (${unit}).`,
    ],
    meta: { mode: 'odd_grouped_sum', q, u1, sFirst3, sLast3, oddSum },
  };
}

// ============================================================
// Q18: word-g18-q09 (9.18) structure — plane parallel ratio
// ============================================================
export function generateQ18PlaneParallelRatio(rng: Rng): {
  prompt: string;
  expectedAnswer: string;
  answerSpec: AnswerSpec;
  solutionSteps: string[];
  meta: Record<string, number | string | boolean>;
} {
  const [p, q] = pick(rng, [
    [1, 3],
    [1, 2],
    [2, 3],
    [2, 5],
    [3, 5],
    [3, 4],
  ] as const);
  // SJ / SC = 1 / (2 - p/q) = q / (2q - p)
  const [ansN, ansD] = reduceFrac(q, 2 * q - p);
  const ansTok = fmtRatTok(ansN, ansD);
  const ansTex = fmtRatTex(ansN, ansD);
  return {
    prompt: `Cho hình chóp $S.ABCD$ có đáy $ABCD$ là hình bình hành tâm $O$. Trên các cạnh $SB, SD$ lần lượt lấy các điểm $M, N$ sao cho $\\dfrac{SM}{SB} = \\dfrac{SN}{SD} = \\dfrac{${p}}{${q}}$. Mặt phẳng $(\\alpha)$ qua $O$ và song song với $(AMN)$, cắt $SC$ tại $J$. Tính tỉ số $\\dfrac{SJ}{SC}$ (nhập phân số tối giản hoặc số thập phân).`,
    expectedAnswer: ansTok,
    answerSpec: { type: 'exact_rational', value: ansTok },
    solutionSteps: [
      `Gọi $K = SO \\cap MN$. Do $MN \\parallel BD$ theo tỉ lệ $\\dfrac{${p}}{${q}}$ nên $\\dfrac{SK}{SO} = \\dfrac{${p}}{${q}}$.`,
      `Gọi $I = AK \\cap SC$. Áp dụng Menelaus cho $\\triangle SOC$ với cát tuyến $A, K, I$: $\\dfrac{SI}{IC} = \\dfrac{1}{2} \\cdot \\dfrac{KS}{OK} = \\dfrac{p}{2(q - p)} \\implies \\dfrac{SI}{SC} = \\dfrac{${p}}{${2 * q - p}}$.`,
      `Vì $(\\alpha) \\parallel (AMN)$ nên $OJ \\parallel AI$ trong $(SAC)$. Theo định lý Thales (vì $O$ là trung điểm $AC$), $J$ là trung điểm $IC$, do đó $\\dfrac{SJ}{SC} = \\dfrac{1}{2 - r} = \\dfrac{${q}}{${2 * q - p}} = ${ansTex}$.`,
    ],
    meta: { mode: 'plane_parallel_ratio', p, q, ansN, ansD },
  };
}

// ============================================================
// Q18: PDF 1 Type 1 & Type 2 intersection ratio generators
// ============================================================
export function generateQ18RatioSection(
  rng: Rng,
  type?: 1 | 2
): {
  type: 1 | 2;
  prompt: string;
  expectedAnswer: string;
  answerSpec: AnswerSpec;
  solutionSteps: string[];
  meta: Record<string, number | string | boolean>;
} {
  const chosen: 1 | 2 = type ?? pick(rng, [1, 2] as const);
  const [p, q] = pick(rng, [
    [1, 3],
    [1, 2],
    [2, 3],
    [2, 5],
    [3, 5],
    [3, 4],
  ] as const);

  if (chosen === 1) {
    // SX / SG = r / (2 - r) = p / (2q - p)
    const [ansN, ansD] = reduceFrac(p, 2 * q - p);
    const val = ansN / ansD;
    const rounded = val.toFixed(2);
    return {
      type: 1,
      prompt: `Cho hình chóp $S.ABCD$ có đáy $ABCD$ là hình bình hành. Trên các cạnh $SB, SD$ lần lượt lấy các điểm $M, N$ sao cho $\\dfrac{SM}{SB} = \\dfrac{SN}{SD} = \\dfrac{${p}}{${q}}$. Gọi $X$ là giao điểm của $SC$ với mặt phẳng $(AMN)$. Tính tỉ số $\\dfrac{SX}{SC}$ (làm tròn đến hàng phần trăm).`,
      expectedAnswer: rounded,
      answerSpec: { type: 'rounded_decimal', exactValue: val, decimals: 2 },
      solutionSteps: [
        `Gọi $O = AC \\cap BD$ và $K = SO \\cap MN$. Do $MN \\parallel BD$ nên $\\dfrac{SK}{SO} = \\dfrac{${p}}{${q}} \\implies \\dfrac{OK}{KS} = \\dfrac{${q - p}}{${p}}$.`,
        `Trong $(SAC)$, giao tuyến với $(AMN)$ là $AK$, suy ra $X = AK \\cap SC$.`,
        `Theo Menelaus cho $\\triangle SOC$ với cát tuyến $A, K, X$: $\\dfrac{SX}{XC} \\cdot \\dfrac{CA}{AO} \\cdot \\dfrac{OK}{KS} = 1 \\implies \\dfrac{SX}{XC} = \\dfrac{${p}}{${2 * (q - p)}}$.`,
        `Suy ra $\\dfrac{SX}{SC} = \\dfrac{${ansN}}{${ansD}} \\approx ${rounded.replace('.', ',')}$.`,
      ],
      meta: { mode: 'ratio_type1', p, q, ansN, ansD },
    };
  }

  // Type 2: SH / SM = s / (3 - 2s) = p / (3q - 2p)
  const [ansN, ansD] = reduceFrac(p, 3 * q - 2 * p);
  const val = ansN / ansD;
  const rounded = val.toFixed(2);
  return {
    type: 2,
    prompt: `Cho hình chóp $S.ABCD$ có đáy $ABCD$ là hình bình hành tâm $O$. Gọi $M, N$ lần lượt là trung điểm của các cạnh $AB, AD$. Trên đoạn $SO$ lấy điểm $P$ sao cho $\\dfrac{SP}{SO} = \\dfrac{${p}}{${q}}$. Gọi $H$ là giao điểm của $SC$ với mặt phẳng $(MNP)$. Tính tỉ số $\\dfrac{SH}{SC}$ (làm tròn đến hàng phần trăm).`,
    expectedAnswer: rounded,
    answerSpec: { type: 'rounded_decimal', exactValue: val, decimals: 2 },
    solutionSteps: [
      `Trong đáy, gọi $E = MN \\cap AC$. Do $M, N$ là trung điểm $AB, AD$ nên $E$ là trung điểm $AO$, suy ra $\\dfrac{CE}{EO} = 3$.`,
      `Trong $(SAC)$, giao tuyến với $(MNP)$ là $EP$, suy ra $H = EP \\cap SC$.`,
      `Theo Menelaus cho $\\triangle SOC$ với cát tuyến $E, P, H$: $\\dfrac{SH}{HC} \\cdot \\dfrac{CE}{EO} \\cdot \\dfrac{OP}{PS} = 1 \\implies \\dfrac{SH}{HC} = \\dfrac{${p}}{${3 * (q - p)}}$.`,
      `Suy ra $\\dfrac{SH}{SC} = \\dfrac{${ansN}}{${ansD}} \\approx ${rounded.replace('.', ',')}$.`,
    ],
    meta: { mode: 'ratio_type2', p, q, ansN, ansD },
  };
}
