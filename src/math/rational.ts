// Exact rational arithmetic for boundary-safe trigonometric root counting and formatting

export interface Rational {
  readonly num: number;
  readonly den: number; // always positive
}

export function gcd(a: number, b: number): number {
  let x = Math.abs(Math.trunc(a));
  let y = Math.abs(Math.trunc(b));
  while (y !== 0) {
    const t = x % y;
    x = y;
    y = t;
  }
  return x === 0 ? 1 : x;
}

export function rat(num: number, den = 1): Rational {
  if (!Number.isFinite(num) || !Number.isFinite(den) || den === 0) {
    throw new Error(`Invalid rational: ${num}/${den}`);
  }
  const n = Math.trunc(num);
  const d = Math.trunc(den);
  if (n === 0) return { num: 0, den: 1 };
  const sign = d < 0 ? -1 : 1;
  const g = gcd(n, d);
  return { num: (sign * n) / g, den: Math.abs(d) / g };
}

export function addRat(a: Rational, b: Rational): Rational {
  return rat(a.num * b.den + b.num * a.den, a.den * b.den);
}

export function subRat(a: Rational, b: Rational): Rational {
  return rat(a.num * b.den - b.num * a.den, a.den * b.den);
}

export function mulRat(a: Rational, b: Rational): Rational {
  return rat(a.num * b.num, a.den * b.den);
}

export function divRat(a: Rational, b: Rational): Rational {
  if (b.num === 0) throw new Error('Division by zero in Rational');
  return rat(a.num * b.den, a.den * b.num);
}

export function cmpRat(a: Rational, b: Rational): number {
  const lhs = a.num * b.den;
  const rhs = b.num * a.den;
  return lhs < rhs ? -1 : lhs > rhs ? 1 : 0;
}

export function eqRat(a: Rational, b: Rational): boolean {
  return a.num === b.num && a.den === b.den;
}

export function toFloat(a: Rational): number {
  return a.num / a.den;
}

/** Mathematical floor(a/b) for Rational */
export function floorRat(a: Rational): number {
  return Math.floor(a.num / a.den);
}

/** Mathematical ceil(a/b) for Rational */
export function ceilRat(a: Rational): number {
  return Math.ceil(a.num / a.den);
}

export function keyRat(a: Rational): string {
  return `${a.num}/${a.den}`;
}

export function formatRational(a: Rational): string {
  if (a.den === 1) return `${a.num}`;
  return `${a.num}/${a.den}`;
}

export function formatRationalLatex(a: Rational): string {
  if (a.num === 0) return '0';
  if (a.den === 1) return `${a.num}`;
  const sign = a.num < 0 ? '-' : '';
  return `${sign}\\frac{${Math.abs(a.num)}}{${a.den}}`;
}

/** Formats r * pi cleanly in LaTeX, e.g., -5\pi/12, \pi/2, 0, -\pi */
export function formatPiLatex(r: Rational): string {
  if (r.num === 0) return '0';
  const sign = r.num < 0 ? '-' : '';
  const absN = Math.abs(r.num);
  if (r.den === 1) {
    if (absN === 1) return `${sign}\\pi`;
    return `${sign}${absN}\\pi`;
  }
  const numStr = absN === 1 ? '\\pi' : `${absN}\\pi`;
  return `${sign}\\frac{${numStr}}{${r.den}}`;
}

/** Formats r * pi cleanly in inline slash style, e.g., -5\pi/12, \pi/2 */
export function formatPiInline(r: Rational): string {
  if (r.num === 0) return '0';
  const sign = r.num < 0 ? '-' : '';
  const absN = Math.abs(r.num);
  if (r.den === 1) {
    return absN === 1 ? `${sign}\\pi` : `${sign}${absN}\\pi`;
  }
  const numStr = absN === 1 ? '\\pi' : `${absN}\\pi`;
  return `${sign}${numStr}/${r.den}`;
}

export function parseRationalToken(raw: string): Rational | null {
  const s = raw.trim().replace(/−/g, '-').replace(/,/g, '.');
  if (!s) return null;
  if (/^[+-]?\d+\/\d+$/.test(s)) {
    const [n, d] = s.split('/').map(Number);
    if (d === 0) return null;
    return rat(n, d);
  }
  if (/^[+-]?\d+$/.test(s)) {
    return rat(Number(s), 1);
  }
  if (/^[+-]?\d*\.\d+$/.test(s)) {
    const parts = s.split('.');
    const decLen = parts[1].length;
    const scale = Math.pow(10, decLen);
    return rat(Math.round(Number(s) * scale), scale);
  }
  return null;
}

export function sortAndDedupeRat(list: Rational[]): Rational[] {
  const seen = new Set<string>();
  const out: Rational[] = [];
  for (const r of list) {
    const k = keyRat(r);
    if (!seen.has(k)) {
      seen.add(k);
      out.push(r);
    }
  }
  return out.sort(cmpRat);
}
