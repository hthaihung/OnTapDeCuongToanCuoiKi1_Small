import {
  Rational,
  addRat,
  ceilRat,
  divRat,
  floorRat,
  formatPiLatex,
  mulRat,
  rat,
  sortAndDedupeRat,
  subRat,
} from './rational';

export type TrigFn = 'sin' | 'cos' | 'tan';

export interface TrigRootConfig {
  fn: TrigFn;
  k: number; // positive integer multiplier in fn(k*x + phase*pi)
  phase: Rational; // multiple of pi
  value: '0' | '1' | '-1' | '1/2' | '-1/2' | 'sqrt3/2' | '-sqrt3/2' | 'sqrt2/2' | '-sqrt2/2' | 'sqrt3/3' | 'sqrt3';
  left: Rational; // multiple of pi
  right: Rational; // multiple of pi
  leftClosed: boolean;
  rightClosed: boolean;
}

export interface TrigFamily {
  basePi: Rational; // x = basePi * pi + m * periodPi * pi
  periodPi: Rational;
  kMin: number;
  kMax: number;
  roots: Rational[];
}

export interface TrigRootSolution {
  families: TrigFamily[];
  allRoots: Rational[]; // sorted, deduplicated multiples of pi
  count: number;
  equationLatex: string;
  intervalLatex: string;
  steps: string[];
}

function baseAnglesForValue(fn: TrigFn, value: TrigRootConfig['value']): { bases: Rational[]; period: Rational } {
  if (fn === 'sin') {
    if (value === '0') return { bases: [rat(0)], period: rat(1) };
    if (value === '1') return { bases: [rat(1, 2)], period: rat(2) };
    if (value === '-1') return { bases: [rat(-1, 2)], period: rat(2) };
    if (value === '1/2') return { bases: [rat(1, 6), rat(5, 6)], period: rat(2) };
    if (value === '-1/2') return { bases: [rat(-1, 6), rat(7, 6)], period: rat(2) };
    if (value === 'sqrt2/2') return { bases: [rat(1, 4), rat(3, 4)], period: rat(2) };
    if (value === '-sqrt2/2') return { bases: [rat(-1, 4), rat(5, 4)], period: rat(2) };
    if (value === 'sqrt3/2') return { bases: [rat(1, 3), rat(2, 3)], period: rat(2) };
    if (value === '-sqrt3/2') return { bases: [rat(-1, 3), rat(4, 3)], period: rat(2) };
    return { bases: [rat(0)], period: rat(1) };
  }
  if (fn === 'cos') {
    if (value === '0') return { bases: [rat(1, 2)], period: rat(1) };
    if (value === '1') return { bases: [rat(0)], period: rat(2) };
    if (value === '-1') return { bases: [rat(1)], period: rat(2) };
    if (value === '1/2') return { bases: [rat(1, 3), rat(-1, 3)], period: rat(2) };
    if (value === '-1/2') return { bases: [rat(2, 3), rat(-2, 3)], period: rat(2) };
    if (value === 'sqrt2/2') return { bases: [rat(1, 4), rat(-1, 4)], period: rat(2) };
    if (value === '-sqrt2/2') return { bases: [rat(3, 4), rat(-3, 4)], period: rat(2) };
    if (value === 'sqrt3/2') return { bases: [rat(1, 6), rat(-1, 6)], period: rat(2) };
    if (value === '-sqrt3/2') return { bases: [rat(5, 6), rat(-5, 6)], period: rat(2) };
    return { bases: [rat(1, 2)], period: rat(1) };
  }
  // tan
  if (value === '0') return { bases: [rat(0)], period: rat(1) };
  if (value === '1') return { bases: [rat(1, 4)], period: rat(1) };
  if (value === '-1') return { bases: [rat(-1, 4)], period: rat(1) };
  if (value === 'sqrt3/3') return { bases: [rat(1, 6)], period: rat(1) };
  if (value === 'sqrt3') return { bases: [rat(1, 3)], period: rat(1) };
  return { bases: [rat(1, 4)], period: rat(1) };
}

export function formatTrigValueLatex(value: TrigRootConfig['value']): string {
  switch (value) {
    case '1/2':
      return '\\frac{1}{2}';
    case '-1/2':
      return '-\\frac{1}{2}';
    case 'sqrt2/2':
      return '\\frac{\\sqrt{2}}{2}';
    case '-sqrt2/2':
      return '-\\frac{\\sqrt{2}}{2}';
    case 'sqrt3/2':
      return '\\frac{\\sqrt{3}}{2}';
    case '-sqrt3/2':
      return '-\\frac{\\sqrt{3}}{2}';
    case 'sqrt3/3':
      return '\\frac{\\sqrt{3}}{3}';
    case 'sqrt3':
      return '\\sqrt{3}';
    default:
      return value;
  }
}

export function solveTrigRoots(cfg: TrigRootConfig): TrigRootSolution {
  const { bases, period } = baseAnglesForValue(cfg.fn, cfg.value);
  const kRat = rat(cfg.k, 1);
  const periodX = divRat(period, kRat);

  const families: TrigFamily[] = [];
  const rawRoots: Rational[] = [];
  const steps: string[] = [];

  const innerArg =
    cfg.phase.num === 0
      ? cfg.k === 1
        ? 'x'
        : `${cfg.k}x`
      : `${cfg.k === 1 ? 'x' : `${cfg.k}x`}${cfg.phase.num > 0 ? '+' : ''}${formatPiLatex(cfg.phase)}`;

  const eqLatex = `\\${cfg.fn}(${innerArg}) = ${formatTrigValueLatex(cfg.value)}`;
  const leftBr = cfg.leftClosed ? '[' : '(';
  const rightBr = cfg.rightClosed ? ']' : ')';
  const intervalLatex = `${leftBr}${formatPiLatex(cfg.left)},\\;${formatPiLatex(cfg.right)}${rightBr}`;

  bases.forEach((b) => {
    const baseX = divRat(subRat(b, cfg.phase), kRat);
    // Solve left <= baseX + m*periodX <= right (strict when open)
    const lowRaw = divRat(subRat(cfg.left, baseX), periodX);
    const highRaw = divRat(subRat(cfg.right, baseX), periodX);

    let kMin = ceilRat(lowRaw);
    if (!cfg.leftClosed && lowRaw.den === 1) {
      kMin = lowRaw.num + 1;
    }
    let kMax = floorRat(highRaw);
    if (!cfg.rightClosed && highRaw.den === 1) {
      kMax = highRaw.num - 1;
    }

    const roots: Rational[] = [];
    if (kMin <= kMax) {
      for (let m = kMin; m <= kMax; m++) {
        const r = addRat(baseX, mulRat(rat(m, 1), periodX));
        roots.push(r);
        rawRoots.push(r);
      }
    }

    families.push({ basePi: baseX, periodPi: periodX, kMin, kMax, roots });
    const countLabel = kMin <= kMax ? `${kMax - kMin + 1} giá trị $k$ ($${kMin} \\le k \\le ${kMax}$)` : 'không có giá trị $k$ nguyên';
    const baseStr = formatPiLatex(baseX);
    const perStr = formatPiLatex(periodX);
    steps.push(`Họ nghiệm $x = ${baseStr === '0' ? '' : `${baseStr} + `}k\\cdot ${perStr}$: ${countLabel}.`);
  });

  const allRoots = sortAndDedupeRat(rawRoots);
  return {
    families,
    allRoots,
    count: allRoots.length,
    equationLatex: eqLatex,
    intervalLatex,
    steps,
  };
}
