// Safe mathematical expression parser — ZERO eval / new Function.
// Accepts Vietnamese decimal commas (2,5), dots (2.5), fractions (-5/2),
// unicode minus (−), pi/π multiples (pi/8, -5pi/12), sqrt(n), and pairs (-3, 1 or -3; 1).

export function normalizeMathInput(raw: string): string {
  return raw
    .trim()
    .toLowerCase()
    .replace(/\$/g, '')
    .replace(/\\pi/g, 'pi')
    .replace(/π/g, 'pi')
    .replace(/\\sqrt\{([^}]+)\}/g, 'sqrt($1)')
    .replace(/√\(([^)]+)\)/g, 'sqrt($1)')
    .replace(/√(\d+(\.\d+)?)/g, 'sqrt($1)')
    .replace(/\\frac\{([^}]+)\}\{([^}]+)\}/g, '($1)/($2)')
    .replace(/−/g, '-')
    .replace(/–/g, '-')
    .replace(/—/g, '-')
    .replace(/·|×/g, '*')
    .replace(/:/g, '/')
    .replace(/\s+/g, '');
}

/**
 * Recursive descent parser for safe constant arithmetic expressions:
 * numbers (with . or ,), pi, sqrt(...), +, -, *, /, ^, parentheses.
 */
class SafeExprParser {
  private pos = 0;
  constructor(private readonly input: string) {}

  parse(): number | null {
    if (!this.input) return null;
    const val = this.parseExpr();
    if (val === null || this.pos !== this.input.length || !Number.isFinite(val)) {
      return null;
    }
    return val;
  }

  private peek(): string {
    return this.input[this.pos] ?? '';
  }

  private parseExpr(): number | null {
    let left = this.parseTerm();
    if (left === null) return null;
    while (this.peek() === '+' || this.peek() === '-') {
      const op = this.input[this.pos++];
      const right = this.parseTerm();
      if (right === null) return null;
      left = op === '+' ? left + right : left - right;
    }
    return left;
  }

  private parseTerm(): number | null {
    let left = this.parsePower();
    if (left === null) return null;
    while (true) {
      const ch = this.peek();
      if (ch === '*' || ch === '/') {
        this.pos++;
        const right = this.parsePower();
        if (right === null) return null;
        if (ch === '/' && Math.abs(right) < 1e-12) return null;
        left = ch === '*' ? left * right : left / right;
      } else if (ch === '(' || ch === 'p' || ch === 's') {
        // implicit multiplication e.g. 2pi, 3sqrt(2), 2(3)
        const right = this.parsePower();
        if (right === null) return null;
        left = left * right;
      } else {
        break;
      }
    }
    return left;
  }

  private parsePower(): number | null {
    const base = this.parseUnary();
    if (base === null) return null;
    if (this.peek() === '^') {
      this.pos++;
      const exp = this.parsePower();
      if (exp === null) return null;
      return Math.pow(base, exp);
    }
    return base;
  }

  private parseUnary(): number | null {
    if (this.peek() === '+') {
      this.pos++;
      return this.parseUnary();
    }
    if (this.peek() === '-') {
      this.pos++;
      const v = this.parseUnary();
      return v === null ? null : -v;
    }
    return this.parsePrimary();
  }

  private parsePrimary(): number | null {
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
    const num = Number(numStr);
    return Number.isFinite(num) ? num : null;
  }
}

export function parseNumericAnswer(raw: string): number | null {
  if (typeof raw !== 'string') return null;
  const trimmed = raw.trim();
  if (!trimmed) return null;
  // Single number may use Vietnamese decimal comma
  const withDot = trimmed.replace(/,/g, '.');
  const norm = normalizeMathInput(withDot);
  if (!norm) return null;
  return new SafeExprParser(norm).parse();
}

export function answersEquivalent(userRaw: string, expectedRaw: string, tol = 1e-6): boolean {
  const u = parseNumericAnswer(userRaw);
  const e = parseNumericAnswer(expectedRaw);
  if (u === null || e === null) {
    return normalizeMathInput(userRaw.replace(/,/g, '.')) === normalizeMathInput(expectedRaw.replace(/,/g, '.'));
  }
  return Math.abs(u - e) <= tol;
}

export function parsePairAnswer(raw: string): [number, number] | null {
  if (typeof raw !== 'string') return null;
  const cleaned = raw.trim().replace(/^[(\[]/, '').replace(/[)\]]$/, '');
  const parts = cleaned.includes(';') ? cleaned.split(';') : cleaned.split(',');
  if (parts.length !== 2) return null;
  const a = parseNumericAnswer(parts[0]);
  const b = parseNumericAnswer(parts[1]);
  if (a === null || b === null) return null;
  return [a, b];
}

export function formatVnNumber(n: number, maxDecimals = 4): string {
  if (!Number.isFinite(n)) return '';
  const rounded = Number(n.toFixed(maxDecimals));
  return String(rounded).replace('.', ',');
}
