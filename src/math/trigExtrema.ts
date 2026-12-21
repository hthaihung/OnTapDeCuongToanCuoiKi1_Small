// Analytical extrema solver for trigonometric graphs (BUG-11).
// Never relies on sampling tolerances to determine min/max or attainment points.

export interface TrigExtremaInput {
  fn: 'sin' | 'cos';
  a: number;
  b: number;
  c: number;
  d: number;
  squared: boolean;
  domainStart: number;
  domainEnd: number;
}

export interface ExtremumPoint {
  x: number;
  y: number;
}

export interface TrigExtremaResult {
  isConstant: boolean;
  minVal: number;
  maxVal: number;
  minPoints: ExtremumPoint[];
  maxPoints: ExtremumPoint[];
}

export function evalTrigFunc(input: TrigExtremaInput, x: number): number {
  const raw = input.fn === 'sin' ? Math.sin(input.b * x + input.c) : Math.cos(input.b * x + input.c);
  return input.a * (input.squared ? raw * raw : raw) + input.d;
}

export function computeAnalyticalTrigExtrema(input: TrigExtremaInput): TrigExtremaResult {
  const { fn, a, b, c, domainStart, domainEnd } = input;
  const eps = 1e-11;

  if (a === 0 || b === 0) {
    const val = evalTrigFunc(input, domainStart);
    return {
      isConstant: true,
      minVal: val,
      maxVal: val,
      minPoints: [{ x: domainStart, y: val }],
      maxPoints: [{ x: domainStart, y: val }],
    };
  }

  // Exact critical angles t = b*x + c where sin/cos or sin^2/cos^2 achieves extremum
  // For sin(t): t = pi/2 + k*pi
  // For cos(t): t = k*pi
  // For sin^2(t) or cos^2(t): t = k*(pi/2)
  const step = input.squared ? Math.PI / 2 : Math.PI;
  const offset = !input.squared && fn === 'sin' ? Math.PI / 2 : 0;

  const t1 = b * domainStart + c;
  const t2 = b * domainEnd + c;
  const tLo = Math.min(t1, t2);
  const tHi = Math.max(t1, t2);

  const kStart = Math.ceil((tLo - offset) / step - eps);
  const kEnd = Math.floor((tHi - offset) / step + eps);

  const candidates: number[] = [domainStart, domainEnd];
  for (let k = kStart; k <= kEnd; k++) {
    const t = offset + k * step;
    const x = (t - c) / b;
    if (x >= domainStart - eps && x <= domainEnd + eps) {
      candidates.push(Math.max(domainStart, Math.min(domainEnd, x)));
    }
  }

  // Deduplicate candidates
  candidates.sort((u, v) => u - v);
  const uniqueX: number[] = [];
  for (const x of candidates) {
    if (uniqueX.length === 0 || Math.abs(x - uniqueX[uniqueX.length - 1]) > 1e-9) {
      uniqueX.push(x);
    }
  }

  let minVal = Infinity;
  let maxVal = -Infinity;
  const evaluated = uniqueX.map((x) => {
    const y = evalTrigFunc(input, x);
    if (y < minVal) minVal = y;
    if (y > maxVal) maxVal = y;
    return { x, y };
  });

  // Snap near-exact theoretical bounds only within 1e-12 floating-point epsilon
  const cleanVal = (v: number) => {
    const nearest = Math.round(v * 2) / 2;
    return Math.abs(v - nearest) < 1e-11 ? nearest : v;
  };
  minVal = cleanVal(minVal);
  maxVal = cleanVal(maxVal);

  const minPoints = evaluated.filter((p) => Math.abs(p.y - minVal) <= 1e-9);
  const maxPoints = evaluated.filter((p) => Math.abs(p.y - maxVal) <= 1e-9);

  return {
    isConstant: false,
    minVal,
    maxVal,
    minPoints,
    maxPoints,
  };
}
