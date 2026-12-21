// Safe mathematical expression parser — ZERO eval / new Function.
// Fixed precedence (BUG-04):
//   expr    := term (('+' | '-') term)*
//   term    := unary (('*' | '/' | implicitMul) unary)*
//   unary   := ('+' | '-') unary | power
//   power   := primary ('^' unary)?     (right-associative, binds tighter than unary -)
//   primary := number | 'pi' | 'sqrt(' expr ')' | '(' expr ')'
// Thus: -2^2 = -(2^2) = -4, (-2)^2 = 4, 2^-2 = 0.25, 2^3^2 = 512.

import {
  Rational,
  addRat,
  divRat,
  mulRat,
  rat,
  subRat,
} from './rational';

const MAX_INPUT_LENGTH = 120;
const MAX_DEPTH = 16;
const MAX_ABS_EXP = 100;

export function normalizeMathInput(raw: string): string {
  return raw
    .trim()
    .toLowerCase()
    .replace(/\$/g, '')
    .replace(/\\pi/g, 'pi')
    .replace(/π/g, 'pi')
    .replace(/\\sqrt\{([^}]+)\}/g, 'sqrt($1)')
    .replace(/√\(([^)]+)\)/g, 'sqrt($1)')
    .replace(/√(\d+(?:[.,]\d+)?)/g, 'sqrt($1)')
    .replace(/\\frac\{([^}]+)\}\{([^}]+)\}/g, '($1)/($2)')
    .replace(/−/g, '-')
    .replace(/–/g, '-')
    .replace(/—/g, '-')
    .replace(/·|×/g, '*')
    .replace(/:/g, '/')
    .replace(/\s+/g, '');
}

/** Check whether a raw input contains a pi token (for exact_pi_multiple grading). */
export function hasPiSymbol(raw: string): boolean {
  return /\\pi|π|\bpi\b/i.test(raw) || /\d\s*pi/i.test(raw) || /pi\s*\//i.test(raw);
}

/** Normalize a single independent input string (Vietnamese decimal comma -> dot). */
function prepareSingleExpr(raw: string): string | null {
  if (typeof raw !== 'string') return null;
  const trimmed = raw.trim();
  if (!trimmed || trimmed.length > MAX_INPUT_LENGTH) return null;
  // Reject ambiguous separated numeric tokens before stripping whitespace:
  // e.g. "2 56", "2 1/3", "3 .5", "3. 5"
  const withDot = trimmed.replace(/,/g, '.');
  if (/[0-9.]\s+[0-9.]/.test(withDot)) return null;
  const norm = normalizeMathInput(withDot);
  if (!norm || norm.length > MAX_INPUT_LENGTH) return null;
  // Reject disallowed characters early
  if (/[^0-9a-z.+\-*/^()]/.test(norm)) return null;
  return norm;
}

class SafeExprParser {
  private pos = 0;
  private depth = 0;
  constructor(private readonly input: string) {}

  parse(): number | null {
    if (!this.input) return null;
    const val = this.parseExpr();
    if (val === null || this.pos !== this.input.length || !Number.isFinite(val)) {
      return null;
    }
    return val;
  }

  private enter(): boolean {
    this.depth++;
    return this.depth <= MAX_DEPTH;
  }

  private leave(): void {
    this.depth--;
  }

  private peek(): string {
    return this.input[this.pos] ?? '';
  }

  private parseExpr(): number | null {
    if (!this.enter()) return null;
    try {
      let left = this.parseTerm();
      if (left === null) return null;
      while (this.peek() === '+' || this.peek() === '-') {
        const op = this.input[this.pos++];
        const right = this.parseTerm();
        if (right === null) return null;
        left = op === '+' ? left + right : left - right;
        if (!Number.isFinite(left)) return null;
      }
      return left;
    } finally {
      this.leave();
    }
  }

  private parseTerm(): number | null {
    if (!this.enter()) return null;
    try {
      let left = this.parseUnary();
      if (left === null) return null;
      while (true) {
        const ch = this.peek();
        if (ch === '*' || ch === '/') {
          this.pos++;
          const right = this.parseUnary();
          if (right === null) return null;
          if (ch === '/' && Math.abs(right) < 1e-15) return null;
          left = ch === '*' ? left * right : left / right;
          if (!Number.isFinite(left)) return null;
        } else if (
          ch === '(' ||
          this.input.startsWith('pi', this.pos) ||
          this.input.startsWith('sqrt(', this.pos)
        ) {
          // Implicit multiplication: 2pi, 2(pi/3), 3sqrt(2)
          const right = this.parsePower();
          if (right === null) return null;
          left = left * right;
          if (!Number.isFinite(left)) return null;
        } else {
          break;
        }
      }
      return left;
    } finally {
      this.leave();
    }
  }

  private parseUnary(): number | null {
    if (!this.enter()) return null;
    try {
      if (this.peek() === '+') {
        this.pos++;
        return this.parseUnary();
      }
      if (this.peek() === '-') {
        this.pos++;
        const v = this.parseUnary();
        return v === null ? null : v === 0 ? 0 : -v;
      }
      return this.parsePower();
    } finally {
      this.leave();
    }
  }

  private parsePower(): number | null {
    if (!this.enter()) return null;
    try {
      const base = this.parsePrimary();
      if (base === null) return null;
      if (this.peek() === '^') {
        this.pos++;
        // Exponent accepts unary signs and is right-associative: 2^-2, 2^3^2
        const exp = this.parseUnary();
        if (exp === null || Math.abs(exp) > MAX_ABS_EXP) return null;
        if (base === 0 && exp <= 0) return null; // 0^0 and 0^-n invalid
        if (base < 0 && !Number.isInteger(exp)) return null; // complex in real mode
        const res = Math.pow(base, exp);
        return Number.isFinite(res) ? res : null;
      }
      return base;
    } finally {
      this.leave();
    }
  }

  private parsePrimary(): number | null {
    if (!this.enter()) return null;
    try {
      const ch = this.peek();
      if (ch === '(') {
        this.pos++;
        const v = this.parseExpr();
        if (v === null || this.peek() !== ')') return null;
        this.pos++;
        return v;
      }
      if (this.input.startsWith('pi', this.pos)) {
        this.pos += 2;
        return Math.PI;
      }
      if (this.input.startsWith('sqrt(', this.pos)) {
        this.pos += 5;
        const inner = this.parseExpr();
        if (inner === null || inner < 0 || this.peek() !== ')') return null;
        this.pos++;
        return Math.sqrt(inner);
      }
      const start = this.pos;
      let sawDot = false;
      while (this.pos < this.input.length) {
        const c = this.input[this.pos];
        if (c >= '0' && c <= '9') {
          this.pos++;
        } else if (c === '.' && !sawDot) {
          sawDot = true;
          this.pos++;
        } else {
          break;
        }
      }
      if (this.pos === start) return null;
      const numStr = this.input.slice(start, this.pos);
      if (numStr === '.') return null;
      const num = Number(numStr);
      return Number.isFinite(num) ? num : null;
    } finally {
      this.leave();
    }
  }
}

/** Exact rational recursive-descent parser for pure rational arithmetic expressions. */
class ExactRationalParser {
  private pos = 0;
  private depth = 0;
  constructor(private readonly input: string) {}

  parse(): Rational | null {
    if (!this.input) return null;
    const val = this.parseExpr();
    if (val === null || this.pos !== this.input.length) return null;
    return val;
  }

  private enter(): boolean {
    this.depth++;
    return this.depth <= MAX_DEPTH;
  }

  private leave(): void {
    this.depth--;
  }

  private peek(): string {
    return this.input[this.pos] ?? '';
  }

  private safeCheck(r: Rational): Rational | null {
    if (!Number.isSafeInteger(r.num) || !Number.isSafeInteger(r.den)) return null;
    return r;
  }

  private parseExpr(): Rational | null {
    if (!this.enter()) return null;
    try {
      let left = this.parseTerm();
      if (left === null) return null;
      while (this.peek() === '+' || this.peek() === '-') {
        const op = this.input[this.pos++];
        const right = this.parseTerm();
        if (right === null) return null;
        left = this.safeCheck(op === '+' ? addRat(left, right) : subRat(left, right));
        if (left === null) return null;
      }
      return left;
    } finally {
      this.leave();
    }
  }

  private parseTerm(): Rational | null {
    if (!this.enter()) return null;
    try {
      let left = this.parseUnary();
      if (left === null) return null;
      while (true) {
        const ch = this.peek();
        if (ch === '*' || ch === '/') {
          this.pos++;
          const right = this.parseUnary();
          if (right === null) return null;
          if (ch === '/' && right.num === 0) return null;
          left = this.safeCheck(ch === '*' ? mulRat(left, right) : divRat(left, right));
          if (left === null) return null;
        } else if (ch === '(') {
          const right = this.parsePower();
          if (right === null) return null;
          left = this.safeCheck(mulRat(left, right));
          if (left === null) return null;
        } else {
          break;
        }
      }
      return left;
    } finally {
      this.leave();
    }
  }

  private parseUnary(): Rational | null {
    if (!this.enter()) return null;
    try {
      if (this.peek() === '+') {
        this.pos++;
        return this.parseUnary();
      }
      if (this.peek() === '-') {
        this.pos++;
        const v = this.parseUnary();
        return v === null ? null : rat(-v.num, v.den);
      }
      return this.parsePower();
    } finally {
      this.leave();
    }
  }

  private parsePower(): Rational | null {
    if (!this.enter()) return null;
    try {
      const base = this.parsePrimary();
      if (base === null) return null;
      if (this.peek() === '^') {
        this.pos++;
        const exp = this.parseUnary();
        if (exp === null || exp.den !== 1 || Math.abs(exp.num) > 20) return null;
        const e = exp.num;
        if (base.num === 0 && e <= 0) return null;
        if (e === 0) return rat(1);
        const posE = Math.abs(e);
        const pNum = Math.pow(base.num, posE);
        const pDen = Math.pow(base.den, posE);
        if (!Number.isSafeInteger(pNum) || !Number.isSafeInteger(pDen)) return null;
        return e > 0 ? rat(pNum, pDen) : rat(pDen, pNum);
      }
      return base;
    } finally {
      this.leave();
    }
  }

  private parsePrimary(): Rational | null {
    if (!this.enter()) return null;
    try {
      if (this.peek() === '(') {
        this.pos++;
        const v = this.parseExpr();
        if (v === null || this.peek() !== ')') return null;
        this.pos++;
        return v;
      }
      const start = this.pos;
      let sawDot = false;
      while (this.pos < this.input.length) {
        const c = this.input[this.pos];
        if (c >= '0' && c <= '9') this.pos++;
        else if (c === '.' && !sawDot) {
          sawDot = true;
          this.pos++;
        } else break;
      }
      if (this.pos === start) return null;
      const numStr = this.input.slice(start, this.pos);
      if (numStr === '.') return null;
      if (!sawDot) {
        const n = Number(numStr);
        return Number.isSafeInteger(n) ? rat(n, 1) : null;
      }
      const [, frac = ''] = numStr.split('.');
      if (frac.length > 9) return null;
      const scale = Math.pow(10, frac.length);
      const n = Math.round(Number(numStr) * scale);
      return Number.isSafeInteger(n) && Number.isSafeInteger(scale) ? rat(n, scale) : null;
    } finally {
      this.leave();
    }
  }
}

export function parseNumericAnswer(raw: string): number | null {
  const norm = prepareSingleExpr(raw);
  if (!norm) return null;
  return new SafeExprParser(norm).parse();
}

export function parseExactRationalExpr(raw: string): Rational | null {
  const norm = prepareSingleExpr(raw);
  if (!norm) return null;
  return new ExactRationalParser(norm).parse();
}

/**
 * Parses an exact multiple of pi (e.g. "pi/2", "-5π/12", "0") into a Rational coefficient.
 * Rejects plain decimal approximations like "1.57" when non-zero.
 */
export function parseExactPiMultiple(raw: string): Rational | null {
  const norm = prepareSingleExpr(raw);
  if (!norm) return null;
  if (norm === '0') return rat(0);
  if (!norm.includes('pi')) return null;
  // Evaluate numeric value divided by pi, also try exact rational substitution
  const replaced = norm.replace(/pi/g, '(1)');
  // Careful: only valid if expression is linear/homogeneous in pi (verify scaling!)
  const valWithPi = new SafeExprParser(norm).parse();
  if (valWithPi === null) return null;
  const r = new ExactRationalParser(replaced).parse();
  if (r === null) return null;
  // Ensure linearity in pi (e.g. reject pi^2 or pi + 1)
  if (Math.abs(valWithPi - (r.num / r.den) * Math.PI) > 1e-10) return null;
  return r;
}

/** Exact semantic equivalence key for MCQ deduplication (e.g. "1/2" == "2/4" == "0.5" == "0,5"). */
export function mathEquivKey(label: string): string {
  const cleaned = label.trim().replace(/^\$+|\$+$/g, '').trim();
  const r = parseExactRationalExpr(cleaned);
  if (r !== null) return `rat:${r.num}/${r.den}`;
  const piR = parseExactPiMultiple(cleaned);
  if (piR !== null) return `pi:${piR.num}/${piR.den}`;
  const num = parseNumericAnswer(cleaned);
  if (num !== null) return `num:${num.toFixed(9)}`;
  return `tex:${normalizeMathInput(cleaned)}`;
}

export function answersEquivalent(userRaw: string, expectedRaw: string, tol = 1e-10): boolean {
  const ur = parseExactRationalExpr(userRaw);
  const er = parseExactRationalExpr(expectedRaw);
  if (ur !== null && er !== null) {
    return ur.num === er.num && ur.den === er.den;
  }
  const u = parseNumericAnswer(userRaw);
  const e = parseNumericAnswer(expectedRaw);
  if (u === null || e === null) return false;
  return Math.abs(u - e) <= tol;
}

/**
 * BUG-09 FIX: Independently parses two separate inputs (never joins them with commas).
 * Handles ("3,0", "2,0"), ("(1+2)", "(3-1)"), ("-0,5", "1/2"), ("pi/2", "3pi/2").
 */
export function parseIndependentPair(rawA: string, rawB: string): [number, number] | null {
  const a = parseNumericAnswer(rawA);
  const b = parseNumericAnswer(rawB);
  if (a === null || b === null) return null;
  return [a, b];
}

/** Legacy string pair parser (prefers semicolon when commas are used as decimal separators). */
export function parsePairAnswer(raw: string): [number, number] | null {
  if (typeof raw !== 'string') return null;
  const trimmed = raw.trim();
  // Strip outer matching parens only if they wrap the whole pair
  const stripped =
    (trimmed.startsWith('(') && trimmed.endsWith(')')) ||
    (trimmed.startsWith('[') && trimmed.endsWith(']'))
      ? trimmed.slice(1, -1)
      : trimmed;
  const parts = stripped.includes(';') ? stripped.split(';') : stripped.split(',');
  if (parts.length !== 2) return null;
  return parseIndependentPair(parts[0], parts[1]);
}

export function formatVnNumber(n: number, maxDecimals = 4): string {
  if (!Number.isFinite(n)) return '';
  const rounded = Number(n.toFixed(maxDecimals));
  return String(rounded).replace('.', ',');
}
