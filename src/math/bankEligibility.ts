// Centralized Bank Eligibility & Strict Typed AnswerSpec Derivation (BUG-22)
// Ensures ONLY independently verified or corrected records with valid grading specs
// can be auto-graded, penalize student progress, or enter scored examinations.

import { BankProblemType, BankRecord, VerificationStatus } from '../types/bank';
import { AnswerSpec } from './grading';

export function isVerifiedBankStatus(status: VerificationStatus): boolean {
  return status === 'verified' || status === 'corrected';
}

export function canPenalizeBankRecord(rec: Pick<BankRecord, 'verificationStatus'>): boolean {
  return isVerifiedBankStatus(rec.verificationStatus);
}

export function isAutoGradableBankRecord(rec: Pick<BankRecord, 'verificationStatus' | 'autoOriginal' | 'verifiedAnswer'>): boolean {
  if (!isVerifiedBankStatus(rec.verificationStatus)) return false;
  if (!rec.autoOriginal) return false;
  return /^[ABCD]$/.test(String(rec.verifiedAnswer ?? '').trim().toUpperCase());
}

/** Parses Vietnamese decimal comma / unicode minus / trailing parenthetical note into strict AnswerSpec. */
export function buildBankShortAnswerSpec(rec: Pick<BankRecord, 'id' | 'verifiedAnswer' | 'rawPromptText'>): AnswerSpec | null {
  const rawAns = String(rec.verifiedAnswer ?? '').trim();
  if (!rawAns) return null;

  // Extract canonical value before any parenthetical note like "5/2 (2,5)" or "1/4 (0,25)"
  const primary = rawAns.split('(')[0].trim().replace(/−/g, '-').replace(/\s+/g, '');
  const promptLower = (rec.rawPromptText || '').toLowerCase();

  // Check if explicitly asking for rounding
  const asksHundreds = /hàng phần trăm/.test(promptLower);
  const asksTenths = /hàng phần mười/.test(promptLower);
  const asksUnits = /hàng đơn vị/.test(promptLower);

  // Exact fraction like "5/2", "1/4", "-3/7"
  if (/^-?\d+\/\d+$/.test(primary)) {
    const [, den] = primary.split('/').map(Number);
    if (den === 0) return null;
    return { type: 'exact_rational', value: primary };
  }

  // Integer string like "8", "-2", "285", "2115"
  if (/^-?\d+$/.test(primary)) {
    const val = Number(primary);
    if (!Number.isSafeInteger(val)) return null;
    if (asksUnits) {
      return { type: 'rounded_decimal', exactValue: val, decimals: 0 };
    }
    return { type: 'exact_integer', value: val };
  }

  // Decimal string like "0,6", "0,75", "99,90234375", "6,28", "357,1", "900,0"
  if (/^-?\d+[.,]\d+$/.test(primary)) {
    const normalized = primary.replace(',', '.');
    const val = Number(normalized);
    if (!Number.isFinite(val)) return null;
    const decPart = normalized.split('.')[1] || '';
    if (asksHundreds || asksTenths) {
      const decimals = asksHundreds ? 2 : 1;
      return { type: 'rounded_decimal', exactValue: val, decimals };
    }
    // Exact finite decimal -> convert to exact rational string (e.g. "0.6" -> "3/5")
    const scale = Math.pow(10, decPart.length);
    const num = Math.round(val * scale);
    if (Number.isSafeInteger(num) && Number.isSafeInteger(scale)) {
      return { type: 'exact_rational', value: `${num}/${scale}` };
    }
    return { type: 'exact_numeric', value: normalized };
  }

  return null;
}

/** Parses a 4-character True/False answer like "ĐĐSĐ" or "SĐĐĐ". */
export function parseBankTfPattern(raw: string): Record<string, boolean> | null {
  const s = String(raw ?? '').trim().toUpperCase();
  if (!/^[ĐS]{4}$/.test(s)) return null;
  return {
    a: s[0] === 'Đ',
    b: s[1] === 'Đ',
    c: s[2] === 'Đ',
    d: s[3] === 'Đ',
  };
}

export function hasValidBankGradingSpec(rec: BankRecord, useCorrectedVersion = false): boolean {
  const ans = useCorrectedVersion && rec.correctedVersion
    ? rec.correctedVersion.answer
    : rec.verifiedAnswer;

  if (rec.group >= 1 && rec.group <= 12) {
    return /^[ABCD]$/.test(String(ans ?? '').trim().toUpperCase());
  }
  if (rec.group === 13 || rec.group === 14) {
    return parseBankTfPattern(ans) !== null;
  }
  if (rec.group >= 15 && rec.group <= 18) {
    return buildBankShortAnswerSpec({ ...rec, verifiedAnswer: ans }) !== null;
  }
  if (rec.group >= 19 && rec.group <= 21) {
    const sol = useCorrectedVersion && rec.correctedVersion
      ? rec.correctedVersion.reasoning
      : (rec.reasoning || rec.verifiedAnswer);
    return Boolean(sol && sol.trim().length > 0);
  }
  return false;
}

/**
 * Classifies semantic problem type using explicit metadata first, then deterministic
 * inspection of verified fields (BUG-24 teacher-confirmed essay constraints).
 */
export function classifyBankProblemType(rec: BankRecord): BankProblemType {
  if (rec.problemType) return rec.problemType;

  const ans = String(rec.verifiedAnswer ?? '').toLowerCase();
  const prompt = String(rec.rawPromptText ?? '').toLowerCase();

  if (rec.group === 19) {
    if (/(max|min|gtln|gtnn|giá trị lớn nhất|giá trị nhỏ nhất)/.test(ans) || /(giá trị lớn nhất|giá trị nhỏ nhất|gtln|gtnn)/.test(prompt)) {
      return 'trig_extrema';
    }
    if (/^(lẻ|chẵn|không chẵn|hàm chẵn|hàm lẻ)/.test(ans.trim()) || /chẵn lẻ/.test(prompt)) {
      return 'trig_parity';
    }
    if (/^\[/.test(ans.trim()) || /tập giá trị/.test(prompt)) {
      return 'trig_range';
    }
    if (/ℝ|\\setminus|∖/.test(ans) || /tập xác định/.test(prompt)) {
      return 'trig_domain';
    }
    return 'other';
  }

  if (rec.group === 20) {
    return 'continuity_at_point';
  }

  if (rec.group === 21) {
    return 'geom_line_and_plane_parallel';
  }

  return 'other';
}

/**
 * Teacher-confirmed essay requirements for simulated bank exams (BUG-24):
 * - Q19: GTLN and GTNN of trigonometric functions (`trig_extrema`)
 * - Q20: Continuity at a point (`continuity_at_point`)
 * - Q21a & Q21b: Line // plane and two parallel planes (`geom_line_and_plane_parallel`)
 */
export function matchesTeacherEssayConstraint(rec: BankRecord, slot: number): boolean {
  if (slot === 19) return classifyBankProblemType(rec) === 'trig_extrema';
  if (slot === 20) return classifyBankProblemType(rec) === 'continuity_at_point';
  if (slot === 21) return classifyBankProblemType(rec) === 'geom_line_and_plane_parallel';
  return true;
}

/**
 * Single centralized source of truth for scored-exam eligibility (BUG-22 & BUG-24).
 * Never allows needs_review, ambiguous, or invalid originals to enter scored exams.
 * Requires explicit verification evidence (`verified === true` and non-empty reasoning)
 * before allowing a `correctedVersion` into scored exams.
 */
export function isEligibleForScoredExam(
  rec: BankRecord,
  options?: { allowVerifiedCorrectedVersion?: boolean }
): boolean {
  if (isVerifiedBankStatus(rec.verificationStatus)) {
    return hasValidBankGradingSpec(rec, false);
  }
  if (
    options?.allowVerifiedCorrectedVersion &&
    rec.correctedVersion &&
    rec.correctedVersion.verified === true &&
    Boolean(rec.correctedVersion.reasoning && rec.correctedVersion.reasoning.trim().length > 0)
  ) {
    return hasValidBankGradingSpec(rec, true);
  }
  return false;
}
