// Typed Answer Specification & Strict Grading Engine (BUG-03 & BUG-09)
// Separates floating-point implementation precision from educational answer tolerance.

import {
  answersEquivalent,
  parseExactPiMultiple,
  parseExactRationalExpr,
  parseNumericAnswer,
} from './parser';
import { Rational, eqRat, parseRationalToken } from './rational';

export type AnswerSpec =
  | { type: 'exact_integer'; value: number; unit?: string }
  | { type: 'exact_rational'; value: string; unit?: string } // e.g. "1/4", "-5/2"
  | { type: 'exact_numeric'; value: string; unit?: string }
  | { type: 'exact_pi_multiple'; coeff: Rational; unit?: string } // coeff * pi
  | { type: 'exact_radical'; value: string; unit?: string } // e.g. "sqrt(3)/2"
  | { type: 'rounded_decimal'; exactValue: number; decimals: number; unit?: string }
  | { type: 'numerical_approximation'; value: number; tolerance: number; unit?: string }
  | { type: 'ordered_pair'; first: AnswerSpec; second: AnswerSpec }
  | { type: 'unordered_set'; items: AnswerSpec[] }
  | { type: 'multiple_choice'; correctId: string }
  | { type: 'true_false'; answers: Record<string, boolean> }
  | { type: 'manual_essay'; maxScore: number };

const FLOAT_EPS = 1e-10;

const KNOWN_UNITS = [
  'triệu đồng',
  'nghìn con',
  'cm²',
  'm²',
  'cm',
  'dm',
  'km',
  'm',
  'đồng',
  'phút',
  'giờ',
  'lần',
  'nghiệm',
];

function stripMatchingUnit(raw: string, expectedUnit?: string): { expr: string; unitError?: string } {
  const s = raw.trim();
  const lower = s.toLowerCase();
  if (!expectedUnit) return { expr: s };

  const expLower = expectedUnit.toLowerCase();
  if (lower.endsWith(expLower)) {
    const rest = s.slice(0, s.length - expectedUnit.length).trim();
    if (rest.length > 0) return { expr: rest };
  }

  for (const u of KNOWN_UNITS) {
    if (u === expLower) continue;
    // Check word boundary so "m" does not match inside "cm"
    if (lower.endsWith(u)) {
      const before = s.slice(0, s.length - u.length);
      if (/[\d\s)]$/.test(before) && !/[a-zA-Z]/.test(before.slice(-1))) {
        return { expr: before.trim(), unitError: `Đơn vị không khớp: đề hỏi "${expectedUnit}" nhưng em nhập "${u}".` };
      }
    }
  }
  return { expr: s };
}

export interface GradeResult {
  correct: boolean;
  reason?: string;
}

export function gradeAnswer(
  userInput: string | [string, string] | string[] | Record<string, boolean>,
  spec: AnswerSpec
): GradeResult {
  switch (spec.type) {
    case 'manual_essay':
      return { correct: false, reason: 'Bài tự luận cần tự đối chiếu và chấm tay.' };

    case 'multiple_choice':
      return {
        correct: typeof userInput === 'string' && userInput === spec.correctId,
      };

    case 'true_false': {
      const ans = (typeof userInput === 'object' && userInput && !Array.isArray(userInput)
        ? userInput
        : {}) as Record<string, boolean>;
      const keys = Object.keys(spec.answers);
      if (keys.length === 0) return { correct: false };
      const allAnswered = keys.every((k) => typeof ans[k] === 'boolean');
      if (!allAnswered) return { correct: false, reason: 'Chưa trả lời đủ 4 ý.' };
      return { correct: keys.every((k) => ans[k] === spec.answers[k]) };
    }

    case 'ordered_pair': {
      if (!Array.isArray(userInput) || userInput.length !== 2) {
        return { correct: false, reason: 'Cần nhập đủ hai giá trị.' };
      }
      const r1 = gradeAnswer(String(userInput[0]), spec.first);
      const r2 = gradeAnswer(String(userInput[1]), spec.second);
      if (!r1.correct || !r2.correct) {
        return { correct: false, reason: r1.reason ?? r2.reason };
      }
      return { correct: true };
    }

    case 'unordered_set': {
      if (!Array.isArray(userInput) || userInput.length !== spec.items.length) {
        return { correct: false, reason: `Cần nhập đủ ${spec.items.length} giá trị.` };
      }
      const used = new Set<number>();
      for (const expectedItem of spec.items) {
        let matched = false;
        for (let i = 0; i < userInput.length; i++) {
          if (used.has(i)) continue;
          if (gradeAnswer(String(userInput[i]), expectedItem).correct) {
            used.add(i);
            matched = true;
            break;
          }
        }
        if (!matched) return { correct: false };
      }
      return { correct: true };
    }

    case 'exact_integer': {
      if (typeof userInput !== 'string') return { correct: false };
      const { expr, unitError } = stripMatchingUnit(userInput, spec.unit);
      if (unitError) return { correct: false, reason: unitError };
      const val = parseExactRationalExpr(expr);
      if (val !== null) {
        if (val.den === 1 && val.num === spec.value) return { correct: true };
        return { correct: false, reason: `Đáp án phải là số nguyên chính xác (${spec.value}).` };
      }
      const num = parseNumericAnswer(expr);
      if (num === null) return { correct: false, reason: 'Biểu thức không hợp lệ.' };
      return {
        correct: Number.isInteger(num) && Math.abs(num - spec.value) <= FLOAT_EPS,
        reason: `Đáp án phải là số nguyên chính xác.`,
      };
    }

    case 'exact_rational': {
      if (typeof userInput !== 'string') return { correct: false };
      const { expr, unitError } = stripMatchingUnit(userInput, spec.unit);
      if (unitError) return { correct: false, reason: unitError };
      const expectedRat = parseExactRationalExpr(spec.value) ?? parseRationalToken(spec.value);
      const userRat = parseExactRationalExpr(expr);
      if (expectedRat !== null && userRat !== null) {
        return { correct: eqRat(userRat, expectedRat) };
      }
      return { correct: answersEquivalent(expr, spec.value, FLOAT_EPS) };
    }

    case 'exact_numeric': {
      if (typeof userInput !== 'string') return { correct: false };
      const { expr, unitError } = stripMatchingUnit(userInput, spec.unit);
      if (unitError) return { correct: false, reason: unitError };
      return { correct: answersEquivalent(expr, spec.value, FLOAT_EPS) };
    }

    case 'exact_pi_multiple': {
      if (typeof userInput !== 'string') return { correct: false };
      const { expr, unitError } = stripMatchingUnit(userInput, spec.unit);
      if (unitError) return { correct: false, reason: unitError };
      const userPi = parseExactPiMultiple(expr);
      if (userPi === null) {
        return {
          correct: false,
          reason: 'Hãy nhập giá trị chính xác theo π (ví dụ pi/8 hoặc π/2), không làm tròn số thập phân.',
        };
      }
      return { correct: eqRat(userPi, spec.coeff) };
    }

    case 'exact_radical': {
      if (typeof userInput !== 'string') return { correct: false };
      const { expr, unitError } = stripMatchingUnit(userInput, spec.unit);
      if (unitError) return { correct: false, reason: unitError };
      const u = parseNumericAnswer(expr);
      const e = parseNumericAnswer(spec.value);
      if (u === null || e === null) return { correct: false };
      return { correct: Math.abs(u - e) <= FLOAT_EPS };
    }

    case 'rounded_decimal': {
      if (typeof userInput !== 'string') return { correct: false };
      const { expr, unitError } = stripMatchingUnit(userInput, spec.unit);
      if (unitError) return { correct: false, reason: unitError };
      const scale = Math.pow(10, spec.decimals);
      const expectedRounded = Math.round((spec.exactValue + Number.EPSILON) * scale) / scale;
      const u = parseNumericAnswer(expr);
      if (u === null) return { correct: false };
      return { correct: Math.abs(u - expectedRounded) <= FLOAT_EPS };
    }

    case 'numerical_approximation': {
      if (typeof userInput !== 'string') return { correct: false };
      const { expr, unitError } = stripMatchingUnit(userInput, spec.unit);
      if (unitError) return { correct: false, reason: unitError };
      const u = parseNumericAnswer(expr);
      if (u === null) return { correct: false };
      return { correct: Math.abs(u - spec.value) <= spec.tolerance };
    }
  }
}
