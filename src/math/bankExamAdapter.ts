// BankRecord -> ExamQuestion adapter & authentic exam builders (BUG-20, BUG-21, BUG-22)

import { BankRecord } from '../types/bank';
import { ExamQuestion, McqChoice, TopicId, TrueFalseItem } from '../types';
import {
  buildBankShortAnswerSpec,
  isEligibleForScoredExam,
  matchesTeacherEssayConstraint,
  parseBankTfPattern,
} from './bankEligibility';
import { fisherYates, seededRng } from './rng';

function mapBankTopicId(rec: BankRecord): TopicId {
  if (rec.group === 19) return 'gtln';
  if (rec.group === 4 || rec.group === 13) return 'csc';
  if (rec.group === 5 || rec.group === 17) return 'csn';
  if (rec.group === 1 || rec.group === 2 || rec.group === 3 || rec.group === 15) return 'trig';
  if (rec.group === 6 || rec.group === 7 || rec.group === 8 || rec.group === 16 || rec.group === 20) return 'lim_cont';
  return 'geom';
}

function slotPartAndMaxScore(slot: number): { part: 1 | 2 | 3 | 4; maxScore: number } {
  if (slot <= 12) return { part: 1, maxScore: 0.25 };
  if (slot <= 14) return { part: 2, maxScore: 1 };
  if (slot <= 18) return { part: 3, maxScore: 0.5 };
  return { part: 4, maxScore: 1 };
}

/** Parses inline text a) ... b) ... c) ... d) statements for pure-text True/False questions. */
function parseTextTfStatements(rawPrompt: string): { stem: string; items: { id: string; text: string }[] } | null {
  if (!rawPrompt || rawPrompt.includes('[CT]')) return null;
  const matchA = /(?:^|\n|\s)a\)\s+/i.exec(rawPrompt);
  if (!matchA) return null;
  const stem = rawPrompt.slice(0, matchA.index).trim();
  const rest = rawPrompt.slice(matchA.index).trim();
  const parts = rest.split(/(?=(?:^|\n|\s)[a-d]\)\s+)/i).map((p) => p.trim()).filter(Boolean);
  if (parts.length !== 4) return null;
  const items: { id: string; text: string }[] = [];
  const keys = ['a', 'b', 'c', 'd'];
  for (let i = 0; i < 4; i++) {
    const re = new RegExp(`^${keys[i]}\\)\\s*([\\s\\S]+)$`, 'i');
    const m = re.exec(parts[i]);
    if (!m) return null;
    items.push({ id: keys[i], text: m[1].trim() });
  }
  return { stem, items };
}

function buildMcqChoices(rec: BankRecord, answerLetter: string, useCorrected: boolean): McqChoice[] {
  const letters = ['A', 'B', 'C', 'D'];
  const upperAns = answerLetter.trim().toUpperCase();
  const sourceOpts = useCorrected && rec.correctedVersion?.options
    ? rec.correctedVersion.options
    : rec.options;

  if (sourceOpts && sourceOpts.length === 4) {
    return sourceOpts.map((opt) => ({
      id: opt.label.toUpperCase(),
      label: opt.text,
      correct: opt.label.toUpperCase() === upperAns,
    }));
  }

  // Image-based MCQ (inline PNG / WebP) where A/B/C/D options are rendered inside the image
  return letters.map((L) => ({
    id: L,
    label: `Phương án ${L} (xem trong đề gốc)`,
    correct: L === upperAns,
  }));
}

export interface AdapterOptions {
  useCorrectedVersion?: boolean;
}

export function bankRecordToExamQuestion(
  rec: BankRecord,
  slotNumber: number,
  options?: AdapterOptions
): ExamQuestion {
  const { part, maxScore } = slotPartAndMaxScore(slotNumber);
  const useCorrected = Boolean(options?.useCorrectedVersion && rec.correctedVersion);
  const ans = useCorrected && rec.correctedVersion
    ? rec.correctedVersion.answer
    : rec.verifiedAnswer;
  const reasoning = useCorrected && rec.correctedVersion
    ? rec.correctedVersion.reasoning
    : (rec.reasoning || '');

  const isInvalidOrAmbiguous =
    rec.verificationStatus === 'invalid' ||
    rec.verificationStatus === 'ambiguous' ||
    rec.verificationStatus === 'needs_review';
  const isUnscoredOriginal = isInvalidOrAmbiguous && !useCorrected;

  const base: ExamQuestion = {
    id: rec.id,
    number: String(slotNumber),
    part,
    kind: part === 1 ? 'mcq' : part === 2 ? 'tf' : part === 3 ? 'short' : 'essay',
    topicId: mapBankTopicId(rec),
    maxScore,
    prompt: useCorrected && rec.correctedVersion
      ? rec.correctedVersion.prompt
      : (rec.stemText && rec.options && rec.format === 'text' ? rec.stemText : rec.rawPromptText),
    solution: (() => {
      const lines = [`Đáp án đã kiểm chứng: ${ans}`];
      if (reasoning) lines.push(reasoning);
      if (rec.correctionNote) lines.push(`Ghi chú kiểm chứng: ${rec.correctionNote}`);
      return lines.join('\n');
    })(),
    sourceId: rec.id,
    sourceName: rec.name,
    sourceOrigin: rec.origin,
    verificationStatus: rec.verificationStatus,
    promptParts: useCorrected ? undefined : (rec.format === 'inline_png' ? rec.promptParts : undefined),
    mediaUrls: useCorrected ? undefined : (rec.mediaUrls?.length ? rec.mediaUrls : undefined),
    // BUG-23 FIX: Never expose rec.correctionNote pre-submission (may contain answers).
    // Only show answer-free problem-statement replacement notices here.
    correctedNotice: useCorrected && rec.correctedVersion
      ? `Câu hỏi hiển thị bản đề đã hiệu chỉnh từ ${rec.id} (không dùng đề gốc bị lỗi).`
      : undefined,
    isUnscoredOriginal,
  };

  if (part === 1) {
    // Clarify exam102-q02 explicitly as smallest positive period WITHOUT revealing the answer (BUG-23)
    if (rec.id === 'exam102-q02' && !useCorrected) {
      base.prompt = 'Hàm số y = cos x tuần hoàn với chu kì (dương nhỏ nhất) bằng bao nhiêu?';
      base.correctedNotice = 'Câu 2 được hiểu là tìm chu kỳ dương nhỏ nhất.';
    }
    const choices = buildMcqChoices(rec, ans, useCorrected);
    const correctId = choices.find((c) => c.correct)?.id ?? 'A';
    return {
      ...base,
      choices,
      answerSpec: { type: 'multiple_choice', correctId },
    };
  }

  if (part === 2) {
    const tfMap = parseBankTfPattern(ans) ?? { a: false, b: false, c: false, d: false };
    const parsed = !useCorrected && rec.format === 'text' ? parseTextTfStatements(rec.rawPromptText) : null;
    if (parsed) {
      base.prompt = parsed.stem;
    }
    const tfItems: TrueFalseItem[] = ['a', 'b', 'c', 'd'].map((k, idx) => ({
      id: k,
      statement: parsed ? parsed.items[idx].text : `Mệnh đề ${k}) (đọc trong ảnh đề gốc)`,
      answer: tfMap[k],
      reason: reasoning || `Đáp án đã kiểm chứng: ${ans}`,
    }));
    return {
      ...base,
      tfItems,
      answerSpec: { type: 'true_false', answers: tfMap },
    };
  }

  if (part === 3) {
    const spec = buildBankShortAnswerSpec({ ...rec, verifiedAnswer: ans });
    return {
      ...base,
      expectedAnswer: ans,
      answerSpec: spec ?? undefined,
      isUnscoredOriginal: isUnscoredOriginal || spec === null,
    };
  }

  // Part 4 essay (Q19, Q20, Q21)
  if (slotNumber === 21) {
    const is101Corrected = rec.id === 'exam101-q21' && useCorrected;
    return {
      ...base,
      answerSpec: { type: 'manual_essay', maxScore: 1 },
      rubricSteps: [
        'Ý a (0,5đ): Xác định đúng đường thẳng trong mặt phẳng đích song song với đường cần chứng minh và nêu điều kiện không nằm trong mặt phẳng.',
        'Ý b (0,5đ): Chỉ ra hai đường cắt nhau lần lượt song song với hai đường trong mặt phẳng kia và khẳng định hai mặt phẳng phân biệt.',
      ],
      subParts: [
        {
          key: 'q21a',
          label: is101Corrected
            ? 'Ý a (0,5đ) · Chứng minh BM ∥ (SCD)'
            : 'Ý a (0,5đ) · Chứng minh đường thẳng song song mặt phẳng',
          maxScore: 0.5,
          solution: reasoning || `Đáp án ý a: ${ans}`,
        },
        {
          key: 'q21b',
          label: is101Corrected
            ? 'Ý b (0,5đ · Bản hiệu chỉnh v2) · Lấy N trung điểm SA, chứng minh (BMN) ∥ (SCD)'
            : 'Ý b (0,5đ) · Chứng minh hai mặt phẳng song song',
          maxScore: 0.5,
          solution: reasoning || `Đáp án ý b: ${ans}`,
        },
      ],
    };
  }

  return {
    ...base,
    answerSpec: { type: 'manual_essay', maxScore: 1 },
    rubricSteps:
      slotNumber === 19
        ? [
            'Nêu đúng tập xác định D = ℝ (0,25đ)',
            'Biến đổi đúng bất đẳng thức lượng giác (0,25đ)',
            'Kết luận đúng GTLN và điều kiện đạt, k ∈ ℤ (0,25đ)',
            'Kết luận đúng GTNN và điều kiện đạt, k ∈ ℤ (0,25đ)',
          ]
        : [
            'Tính đúng f(x₀) (0,25đ)',
            'Tính đúng giới hạn trái / phải (0,5đ)',
            'So sánh và kết luận đúng / giải đúng phương trình tham số (0,25đ)',
          ],
  };
}

export interface AuthenticExamResult {
  ok: true;
  title: string;
  notice: string;
  questions: ExamQuestion[];
  sourceIds: string[];
}

export interface AuthenticExamError {
  ok: false;
  message: string;
}

/**
 * BUG-20 FIX: Load the exact authentic Exam 101 or Exam 102 records (`q01..q21`)
 * in original question order, preserving original Q16/Q17 ordering.
 * NEVER silently substitutes randomly generated questions.
 */
export function buildAuthenticExam(
  records: BankRecord[],
  examCode: 'exam101' | 'exam102'
): AuthenticExamResult | AuthenticExamError {
  const expectedPrefix = examCode === 'exam101' ? 'exam101-q' : 'exam102-q';
  const expectedIds = Array.from({ length: 21 }, (_, idx) => `${expectedPrefix}${String(idx + 1).padStart(2, '0')}`);
  const byId = new Map(records.map((r) => [r.id, r]));

  const missing = expectedIds.filter((id) => !byId.has(id));
  if (missing.length > 0) {
    return {
      ok: false,
      message: `Không tải được đầy đủ đề gốc ${examCode === 'exam101' ? '101' : '102'} (thiếu ${missing.length}/21 câu: ${missing.slice(0, 5).join(', ')}). Vui lòng chạy trên máy cục bộ có thư mục .local-bank hoặc kiểm tra tệp nguồn.`,
    };
  }

  const questions: ExamQuestion[] = [];
  for (let i = 0; i < 21; i++) {
    const rec = byId.get(expectedIds[i])!;
    // Use verified corrected version for invalid exam101-q21 (Q21b v2 replacement)
    const useCorrected =
      rec.id === 'exam101-q21' &&
      rec.correctedVersion?.verified === true &&
      Boolean(rec.correctedVersion.reasoning?.trim());
    questions.push(bankRecordToExamQuestion(rec, i + 1, { useCorrectedVersion: useCorrected }));
  }

  const notice =
    examCode === 'exam101'
      ? 'Đề 101 gốc (giữ nguyên thứ tự Q1–Q21, gồm Q16 CSN & Q17 Liên tục). Riêng Câu 21b gốc sai giả thiết nên hiển thị bản đề thay thế đã kiểm chứng.'
      : 'Đề 102 gốc (giữ nguyên thứ tự Q1–Q21, gồm Q16 CSN & Q17 Liên tục). Câu 2 được hiểu là tìm chu kỳ dương nhỏ nhất.';

  return {
    ok: true,
    title: examCode === 'exam101' ? 'Đề 101 · Bản gốc đã kiểm chứng (90 phút)' : 'Đề 102 · Bản gốc đã kiểm chứng (90 phút)',
    notice,
    questions,
    sourceIds: questions.map((q) => q.sourceId!),
  };
}

export interface BankMatrixExamResult {
  ok: true;
  title: string;
  notice: string;
  questions: ExamQuestion[];
  sourceIds: string[];
  fallbacks: { slot: number; reason: string }[];
}

export interface BankMatrixExamError {
  ok: false;
  message: string;
}

/**
 * BUG-21 FIX: Build a real 21-question exam from audited eligible records in `.local-bank`.
 * - Matches groups 1..21 (12 MCQ = 3đ, 2 T/F = 2đ, 4 Short = 2đ, 3 Essay = 3đ, 90 min, 10 points).
 * - Excludes invalid, ambiguous, and needs_review originals.
 * - Avoids duplicate mathematical questions via `duplicateGroupId || id`.
 * - Discloses any fallback slot explicitly.
 */
export function buildBankMatrixExam(
  allRecords: BankRecord[],
  seed: number
): BankMatrixExamResult | BankMatrixExamError {
  if (!allRecords || allRecords.length === 0) {
    return {
      ok: false,
      message: 'Chưa có dữ liệu ngân hàng đề gốc cục bộ (.local-bank). Không thể sinh đề từ ngân hàng đề gốc.',
    };
  }

  const rng = seededRng(seed);
  const usedDupKeys = new Set<string>();
  const questions: ExamQuestion[] = [];
  const fallbacks: { slot: number; reason: string }[] = [];
  const eligibleCount = allRecords.filter((r) => isEligibleForScoredExam(r, { allowVerifiedCorrectedVersion: false })).length;

  for (let slot = 1; slot <= 21; slot++) {
    const candidates = allRecords.filter((rec) => {
      if (rec.group !== slot) return false;
      if (!isEligibleForScoredExam(rec, { allowVerifiedCorrectedVersion: false })) return false;
      if (!matchesTeacherEssayConstraint(rec, slot)) return false;
      const dupKey = rec.duplicateGroupId || rec.id;
      if (usedDupKeys.has(dupKey)) return false;
      return true;
    });

    if (candidates.length === 0) {
      // Only allow correctedVersion when explicitly marked verified === true and matches teacher constraint
      const corrCandidates = allRecords.filter((rec) => {
        if (rec.group !== slot) return false;
        if (!isEligibleForScoredExam(rec, { allowVerifiedCorrectedVersion: true })) return false;
        if (!matchesTeacherEssayConstraint(rec, slot)) return false;
        const dupKey = rec.duplicateGroupId || rec.id;
        return !usedDupKeys.has(dupKey);
      });
      if (corrCandidates.length > 0) {
        const picked = fisherYates(rng, corrCandidates)[0];
        usedDupKeys.add(picked.duplicateGroupId || picked.id);
        questions.push(bankRecordToExamQuestion(picked, slot, { useCorrectedVersion: true }));
        fallbacks.push({ slot, reason: `Dùng bản hiệu chỉnh đã kiểm chứng của ${picked.id}` });
      } else {
        fallbacks.push({ slot, reason: `Không còn câu gốc đủ điều kiện đúng dạng giáo viên xác nhận ở nhóm ${slot}` });
      }
      continue;
    }

    const picked = fisherYates(rng, candidates)[0];
    usedDupKeys.add(picked.duplicateGroupId || picked.id);
    questions.push(bankRecordToExamQuestion(picked, slot));
  }

  if (questions.length < 21) {
    return {
      ok: false,
      message: `Ngân hàng hiện chỉ cung cấp đủ điều kiện cho ${questions.length}/21 vị trí câu thi (${fallbacks.map((f) => `C${f.slot}`).join(', ')}).`,
    };
  }

  const fallbackNote =
    fallbacks.length > 0
      ? ` Lưu ý vị trí dùng bản hiệu chỉnh: ${fallbacks.map((f) => `Câu ${f.slot} (${f.reason})`).join('; ')}.`
      : '';

  return {
    ok: true,
    title: `Đề từ ngân hàng đề gốc (seed ${seed}, 90 phút)`,
    notice: `Đề được rút ngẫu nhiên có hạt giống (seed ${seed}) từ ${eligibleCount} bản ghi đã kiểm chứng đủ điều kiện, đúng ma trận 21 câu (12 TN + 2 Đ/S + 4 TLN + 3 TL), đúng trọng tâm tự luận (Câu 19 GTLN/GTNN, Câu 20 liên tục tại điểm, Câu 21 song song), không trùng bài toán.${fallbackNote}`,
    questions,
    sourceIds: questions.map((q) => q.sourceId!),
    fallbacks,
  };
}
