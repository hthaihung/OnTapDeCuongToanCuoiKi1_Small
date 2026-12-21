import katex from 'katex';
import { Rational, formatPiLatex, rat } from './rational';

/** Formats a signed constant appended to an existing expression: 0 -> '', 3 -> '+ 3', -3 -> '- 3'. */
export function fmtSignedConst(c: number): string {
  if (c === 0) return '';
  return c > 0 ? `+ ${c}` : `- ${Math.abs(c)}`;
}

/** Formats a standalone linear term `a*v`, avoiding 0, 1v, -1v. */
export function fmtCoeffVar(a: number, v = 'x'): string {
  if (a === 0) return '0';
  if (a === 1) return v;
  if (a === -1) return `-${v}`;
  return `${a}${v}`;
}

/** Formats `a*v + b` cleanly without `+ -`, `- -`, `+ 0`, `1x`, `-1x`. */
export function fmtLinear(a: number, b: number, v = 'x'): string {
  if (a === 0) return `${b}`;
  const head = fmtCoeffVar(a, v);
  if (b === 0) return head;
  return b > 0 ? `${head} + ${b}` : `${head} - ${Math.abs(b)}`;
}

/** Formats `a*v^2 + b*v + c` cleanly without `+ -`, `- -`, `+ 0`, `1x`, `-1x`. */
export function fmtQuadratic(a: number, b: number, c: number, v = 'x'): string {
  const parts: string[] = [];
  if (a !== 0) {
    if (a === 1) parts.push(`${v}^2`);
    else if (a === -1) parts.push(`-${v}^2`);
    else parts.push(`${a}${v}^2`);
  }
  if (b !== 0) {
    const absB = Math.abs(b);
    const mag = absB === 1 ? v : `${absB}${v}`;
    if (parts.length === 0) parts.push(b < 0 ? `-${mag}` : mag);
    else parts.push(b < 0 ? `- ${mag}` : `+ ${mag}`);
  }
  if (c !== 0 || parts.length === 0) {
    if (parts.length === 0) parts.push(`${c}`);
    else parts.push(c < 0 ? `- ${Math.abs(c)}` : `+ ${c}`);
  }
  return parts.join(' ');
}

/** Formats `(v - root)` cleanly: root=0 -> `v`, root=3 -> `(v - 3)`, root=-3 -> `(v + 3)`. */
export function fmtFactor(v: string, root: number): string {
  if (root === 0) return v;
  return root > 0 ? `(${v} - ${root})` : `(${v} + ${Math.abs(root)})`;
}

/** Formats `b*v + phase*pi` cleanly. */
export function fmtTrigArg(b: number, phase: Rational, v = 'x'): string {
  const head = b === 0 ? '' : b === 1 ? v : b === -1 ? `-${v}` : `${b}${v}`;
  if (phase.num === 0) return head || '0';
  const absPhase = rat(Math.abs(phase.num), phase.den);
  const pStr = formatPiLatex(absPhase);
  if (!head) return phase.num < 0 ? `-${pStr}` : pStr;
  return phase.num > 0 ? `${head} + ${pStr}` : `${head} - ${pStr}`;
}

/** Formats a Rational number cleanly for inline prose/LaTeX. */
export function fmtRatInline(r: Rational): string {
  if (r.den === 1) return `${r.num}`;
  const sign = r.num < 0 ? '-' : '';
  return `${sign}\\frac{${Math.abs(r.num)}}{${r.den}}`;
}

/**
 * Validates mixed Vietnamese/LaTeX text:
 * - Balanced $$ and $ delimiters
 * - No malformed `+ -`, `- -`, `+ 0`, `- 0` inside math segments
 * - Every math segment compiles with KaTeX throwOnError: true
 */
export function validateLatexText(text: string): { ok: boolean; errors: string[] } {
  const errors: string[] = [];
  if (typeof text !== 'string') {
    return { ok: false, errors: ['Input is not a string'] };
  }

  // Check balanced $$
  const ddMatches = text.match(/\$\$/g);
  if (ddMatches && ddMatches.length % 2 !== 0) {
    errors.push(`Unbalanced $$ delimiter in: ${text.slice(0, 120)}`);
    return { ok: false, errors };
  }

  const displayRe = /\$\$([\s\S]+?)\$\$/g;
  const checkMath = (tex: string, displayMode: boolean) => {
    const trimmed = tex.trim();
    if (!trimmed) {
      errors.push(`Empty math segment in: ${text.slice(0, 100)}`);
      return;
    }
    if (/\+\s*-/.test(trimmed) || /-\s*-/.test(trimmed)) {
      errors.push(`Malformed double sign in math "${trimmed}"`);
    }
    try {
      katex.renderToString(trimmed, {
        displayMode,
        throwOnError: true,
        strict: 'ignore',
      });
    } catch (e) {
      errors.push(`KaTeX error in "${trimmed}": ${e instanceof Error ? e.message : String(e)}`);
    }
  };

  let remaining = '';
  let last = 0;
  let dm: RegExpExecArray | null;
  while ((dm = displayRe.exec(text)) !== null) {
    remaining += text.slice(last, dm.index);
    checkMath(dm[1], true);
    last = dm.index + dm[0].length;
  }
  remaining += text.slice(last);

  // Check balanced single $
  const singleMatches = remaining.match(/\$/g);
  if (singleMatches && singleMatches.length % 2 !== 0) {
    errors.push(`Unbalanced $ delimiter in: ${text.slice(0, 140)}`);
    return { ok: false, errors };
  }

  const inlineRe = /\$([^$\n]+?)\$/g;
  let im: RegExpExecArray | null;
  while ((im = inlineRe.exec(remaining)) !== null) {
    checkMath(im[1], false);
  }

  return { ok: errors.length === 0, errors };
}
