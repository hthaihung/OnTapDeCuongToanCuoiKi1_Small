// Shared pure exam grading, completion tracking (BUG-13), and score bounds (BUG-15).

import { ExamAnswerValue, ExamQuestion, ExamSession } from '../types';
import { gradeAnswer } from './grading';

export type QuestionCompletion = 'unanswered' | 'partial' | 'completed';

export function getQuestionCompletion(q: ExamQuestion, ans: ExamAnswerValue | undefined): QuestionCompletion {
  if (ans === undefined) return 'unanswered';
  if (q.kind === 'tf') {
    const items = q.tfItems ?? [];
    const map = typeof ans === 'object' && ans ? ans : {};
    const answeredCount = items.filter((it) => typeof map[it.id] === 'boolean').length;
    if (answeredCount === 0) return 'unanswered';
    if (answeredCount < items.length) return 'partial';
    return 'completed';
  }
  const s = String(ans).trim();
  return s.length > 0 ? 'completed' : 'unanswered';
}

export function clampSelfScore(key: 'q19' | 'q20' | 'q21a' | 'q21b', value: number | null): number | null {
  if (value === null) return null;
  if (!Number.isFinite(value)) return null;
  const max = key === 'q19' || key === 'q20' ? 1 : 0.5;
  const clamped = Math.max(0, Math.min(max, value));
  return Number(clamped.toFixed(2));
}

export function computeSelfScoreSummary(
  scores: ExamSession['part4SelfScores'],
  requiredKeys: ('q19' | 'q20' | 'q21a' | 'q21b')[] = ['q19', 'q20', 'q21a', 'q21b']
): {
  selfScore: number | null;
  allEssaysGraded: boolean;
  gradedCount: number;
} {
  const keys = requiredKeys.length > 0 ? requiredKeys : (['q19', 'q20', 'q21a', 'q21b'] as const);
  const vals = keys.map((k) => scores[k]);
  const gradedCount = vals.filter((v) => v !== null).length;
  const allEssaysGraded = gradedCount === keys.length;
  if (gradedCount === 0) return { selfScore: null, allEssaysGraded: false, gradedCount: 0 };
  const sum = vals.reduce<number>((acc, v) => acc + (v ?? 0), 0);
  return {
    selfScore: Number(Math.max(0, Math.min(3, sum)).toFixed(2)),
    allEssaysGraded,
    gradedCount,
  };
}

export function gradeTfQuestion(
  q: ExamQuestion,
  ans: ExamAnswerValue | undefined,
  mode: 'linear' | 'moet'
): { score: number; rightCount: number } {
  const map = typeof ans === 'object' && ans ? ans : {};
  const items = q.tfItems ?? [];
  const rightCount = items.filter((it) => map[it.id] === it.answer).length;
  if (mode === 'moet') {
    const table = [0, 0.1, 0.25, 0.5, 1];
    return { score: table[rightCount] ?? 0, rightCount };
  }
  return { score: Number((rightCount * 0.25).toFixed(2)), rightCount };
}

export function gradeExamSession(session: ExamSession): {
  autoScore: number;
  selfScore: number | null;
  allEssaysGraded: boolean;
  totalScore: number | null;
  details: Record<string, { correct: boolean; score: number; rightCount?: number; reason?: string }>;
} {
  let total = 0;
  const details: Record<string, { correct: boolean; score: number; rightCount?: number; reason?: string }> = {};

  for (const q of session.questions) {
    if (q.isUnscoredOriginal) {
      details[q.id] = { correct: true, score: 0, reason: 'Câu đề gốc có lỗi / mơ hồ — không chấm trừ điểm.' };
      continue;
    }
    const ans = session.answers[q.id];
    if (q.part === 1) {
      const picked = q.choices?.find((c) => c.id === ans);
      const ok = Boolean(picked?.correct);
      const sc = ok ? 0.25 : 0;
      total += sc;
      details[q.id] = { correct: ok, score: sc };
    } else if (q.part === 2) {
      const { score, rightCount } = gradeTfQuestion(q, ans, session.part2ScoringMode);
      total += score;
      details[q.id] = { correct: rightCount === 4, score, rightCount };
    } else if (q.part === 3) {
      if (typeof ans !== 'string' || ans.trim() === '') {
        details[q.id] = { correct: false, score: 0, reason: 'Chưa trả lời.' };
      } else if (q.answerSpec) {
        const res = gradeAnswer(ans, q.answerSpec);
        const sc = res.correct ? 0.5 : 0;
        total += sc;
        details[q.id] = { correct: res.correct, score: sc, reason: res.reason };
      } else {
        // Strict exact fallback if answerSpec omitted (never 0.01 global tolerance!)
        const res = gradeAnswer(ans, { type: 'exact_numeric', value: q.expectedAnswer ?? '', unit: q.unit });
        const sc = res.correct ? 0.5 : 0;
        total += sc;
        details[q.id] = { correct: res.correct, score: sc, reason: res.reason };
      }
    }
  }

  const requiredKeys: ('q19' | 'q20' | 'q21a' | 'q21b')[] = [];
  if (session.questions.some((q) => q.number === '19')) requiredKeys.push('q19');
  if (session.questions.some((q) => q.number === '20')) requiredKeys.push('q20');
  if (session.questions.some((q) => q.number === '21')) {
    requiredKeys.push('q21a', 'q21b');
  }
  const autoScore = Number(Math.max(0, Math.min(7, total)).toFixed(2));
  const { selfScore, allEssaysGraded } = computeSelfScoreSummary(session.part4SelfScores, requiredKeys);
  const totalScore = selfScore === null ? null : Number(Math.max(0, Math.min(10, autoScore + selfScore)).toFixed(2));

  return {
    autoScore,
    selfScore,
    allEssaysGraded,
    totalScore,
    details,
  };
}
