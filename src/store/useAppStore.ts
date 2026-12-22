import { useCallback, useEffect, useState } from 'react';
import { clampSelfScore, gradeExamSession } from '../math/examGrading';
import { BankProgressStatus, BankQuestionProgress } from '../types/bank';
import {
  AppState,
  ErrorTag,
  ExamAnswerValue,
  ExamHistoryItem,
  ExamSession,
  MistakeEntry,
  NavTab,
  TopicId,
  TopicStat,
  TrackId,
} from '../types';

export const STORAGE_KEY = 'toan11_vaohoc_v1';

const emptyTopicStat = (): TopicStat => ({
  attempts: 0,
  correct: 0,
  streakNoHint: 0,
  distinctCorrectHashes: [],
  rollingQualifyingHashes: [],
  mastered: false,
  needsReview: false,
  completedDrillIds: [],
  subTypeStats: {},
});

export function createInitialState(): AppState {
  return {
    version: 3,
    onboardingDone: false,
    selectedTrack: 'tu-dau',
    warmupCompleted: false,
    lastVisited: {
      tab: 'hom-nay',
      topicId: 'csc',
    },
    theme: 'light',
    focusMode: false,
    topicStats: {
      csc: emptyTopicStat(),
      gtln: emptyTopicStat(),
      lim_cont: emptyTopicStat(),
      geom: emptyTopicStat(),
      trig: emptyTopicStat(),
      csn: emptyTopicStat(),
    },
    scheduleChecks480: {},
    scheduleChecks240: {},
    flashcardKnown: {},
    errorLog: [],
    activeExam: null,
    examHistory: [],
    bankProgress: {},
    lastBankQuestionId: null,
    studyMinutesTotal: 0,
    guidedStepByTopic: {},
  };
}

function isPlainObject(v: unknown): v is Record<string, unknown> {
  return typeof v === 'object' && v !== null && !Array.isArray(v);
}

/** Safe migration from v1/v2 to v3 preserving all valid student progress. */
export function sanitizeState(raw: unknown): AppState {
  const base = createInitialState();
  if (!isPlainObject(raw)) return base;

  const validTabs: NavTab[] = ['hom-nay', 'trong-tam', 'ngan-hang', 'chuyen-de', 'thi-thu', 'so-loi'];
  const validTopics: TopicId[] = ['csc', 'gtln', 'lim_cont', 'geom', 'trig', 'csn'];
  const validTracks: TrackId[] = ['tu-dau', 'on-gap', 'thi-thu'];
  const validBankStatuses: BankProgressStatus[] = ['unseen', 'done', 'wrong', 'review', 'mastered'];

  const sanitizedBankProgress: Record<string, BankQuestionProgress> = {};
  if (isPlainObject(raw.bankProgress)) {
    for (const [k, v] of Object.entries(raw.bankProgress)) {
      if (isPlainObject(v)) {
        sanitizedBankProgress[k] = {
          status: validBankStatuses.includes(v.status as BankProgressStatus)
            ? (v.status as BankProgressStatus)
            : 'unseen',
          attempts: typeof v.attempts === 'number' ? Math.max(0, Math.trunc(v.attempts)) : 0,
          correctCount: typeof v.correctCount === 'number' ? Math.max(0, Math.trunc(v.correctCount)) : 0,
          bookmarked: Boolean(v.bookmarked),
          lastAnswer: typeof v.lastAnswer === 'string' ? v.lastAnswer : undefined,
          lastAt: typeof v.lastAt === 'number' ? v.lastAt : Date.now(),
        };
      }
    }
  }

  const next: AppState = {
    ...base,
    version: 3,
    onboardingDone: Boolean(raw.onboardingDone),
    selectedTrack: validTracks.includes(raw.selectedTrack as TrackId) ? (raw.selectedTrack as TrackId) : 'tu-dau',
    warmupCompleted: Boolean(raw.warmupCompleted),
    theme: raw.theme === 'dark' ? 'dark' : 'light',
    focusMode: Boolean(raw.focusMode),
    scheduleChecks480: isPlainObject(raw.scheduleChecks480)
      ? (raw.scheduleChecks480 as Record<string, boolean>)
      : {},
    scheduleChecks240: isPlainObject(raw.scheduleChecks240)
      ? (raw.scheduleChecks240 as Record<string, boolean>)
      : {},
    flashcardKnown: isPlainObject(raw.flashcardKnown) ? (raw.flashcardKnown as Record<string, boolean>) : {},
    errorLog: Array.isArray(raw.errorLog) ? (raw.errorLog as MistakeEntry[]).slice(0, 200) : [],
    activeExam:
      isPlainObject(raw.activeExam) && Array.isArray(raw.activeExam.questions)
        ? (raw.activeExam as unknown as ExamSession)
        : null,
    examHistory: Array.isArray(raw.examHistory)
      ? (raw.examHistory as Record<string, unknown>[]).slice(0, 40).map((h) => ({
          examId: typeof h.examId === 'string' ? h.examId : `hist-${Date.now()}`,
          title: typeof h.title === 'string' ? h.title : 'Đề thi thử',
          submittedAt: typeof h.submittedAt === 'number' ? h.submittedAt : Date.now(),
          autoScore: typeof h.autoScore === 'number' ? Math.max(0, Math.min(7, h.autoScore)) : 0,
          autoMax: 7,
          selfScore: typeof h.selfScore === 'number' ? Math.max(0, Math.min(3, h.selfScore)) : null,
          selfMax: 3,
          allEssaysGraded: Boolean(h.allEssaysGraded),
          totalScore: typeof h.totalScore === 'number' ? Math.max(0, Math.min(10, h.totalScore)) : null,
          part2ScoringMode: h.part2ScoringMode === 'moet' ? 'moet' : 'linear',
        }))
      : [],
    bankProgress: sanitizedBankProgress,
    lastBankQuestionId: typeof raw.lastBankQuestionId === 'string' ? raw.lastBankQuestionId : null,
    studyMinutesTotal: typeof raw.studyMinutesTotal === 'number' && Number.isFinite(raw.studyMinutesTotal)
      ? Math.max(0, Math.trunc(raw.studyMinutesTotal))
      : 0,
    guidedStepByTopic: isPlainObject(raw.guidedStepByTopic)
      ? Object.fromEntries(
          Object.entries(raw.guidedStepByTopic).filter(([, v]) => typeof v === 'number' && Number.isFinite(v))
        ) as Record<string, number>
      : {},
  };

  if (isPlainObject(raw.lastVisited)) {
    const t = raw.lastVisited.tab as NavTab;
    const tp = raw.lastVisited.topicId as TopicId;
    next.lastVisited = {
      tab: validTabs.includes(t) ? t : 'hom-nay',
      topicId: validTopics.includes(tp) ? tp : 'csc',
    };
  }

  if (isPlainObject(raw.topicStats)) {
    for (const id of validTopics) {
      const s = raw.topicStats[id];
      if (isPlainObject(s)) {
        const distinct = Array.isArray(s.distinctCorrectHashes)
          ? s.distinctCorrectHashes.filter((x): x is string => typeof x === 'string')
          : [];
        const rolling = Array.isArray(s.rollingQualifyingHashes)
          ? s.rollingQualifyingHashes.filter((x): x is string => typeof x === 'string')
          : [];
        const streak = rolling.length > 0 ? rolling.length : (typeof s.streakNoHint === 'number' ? Math.max(0, Math.trunc(s.streakNoHint)) : 0);
        const subTypeStats = isPlainObject(s.subTypeStats)
          ? (s.subTypeStats as TopicStat['subTypeStats'])
          : {};
        next.topicStats[id] = {
          attempts: typeof s.attempts === 'number' ? Math.max(0, Math.trunc(s.attempts)) : 0,
          correct: typeof s.correct === 'number' ? Math.max(0, Math.trunc(s.correct)) : 0,
          streakNoHint: Math.min(3, streak),
          distinctCorrectHashes: distinct,
          rollingQualifyingHashes: rolling.slice(-3),
          mastered: Boolean(s.mastered) || rolling.length >= 3,
          needsReview: Boolean(s.needsReview),
          completedDrillIds: Array.isArray(s.completedDrillIds)
            ? s.completedDrillIds.filter((x): x is string => typeof x === 'string')
            : [],
          subTypeStats,
        };
      }
    }
  }

  return next;
}

function loadState(): AppState {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return createInitialState();
    return sanitizeState(JSON.parse(raw));
  } catch {
    return createInitialState();
  }
}

function syncHistoryWithSession(history: ExamHistoryItem[], session: ExamSession): ExamHistoryItem[] {
  const graded = gradeExamSession(session);
  const updated: ExamHistoryItem = {
    examId: session.examId,
    title: session.title,
    submittedAt: session.submittedAt ?? Date.now(),
    autoScore: graded.autoScore,
    autoMax: 7,
    selfScore: graded.selfScore,
    selfMax: 3,
    allEssaysGraded: graded.allEssaysGraded,
    totalScore: graded.totalScore,
    part2ScoringMode: session.part2ScoringMode,
  };
  const idx = history.findIndex((h) => h.examId === session.examId);
  if (idx === -1) return [updated, ...history].slice(0, 30);
  const copy = [...history];
  copy[idx] = updated;
  return copy;
}

export function useAppStore() {
  const [state, setState] = useState<AppState>(() => loadState());

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore storage quota errors gracefully
    }
  }, [state]);

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', state.theme);
  }, [state.theme]);

  const setTab = useCallback((tab: NavTab) => {
    setState((prev) => ({
      ...prev,
      onboardingDone: true,
      lastVisited: { ...prev.lastVisited, tab },
    }));
  }, []);

  const openTopic = useCallback((topicId: TopicId) => {
    setState((prev) => ({
      ...prev,
      onboardingDone: true,
      lastVisited: { tab: 'chuyen-de', topicId },
    }));
  }, []);

  const selectTrack = useCallback((track: TrackId) => {
    setState((prev) => ({
      ...prev,
      selectedTrack: track,
      onboardingDone: true,
    }));
  }, []);

  const completeWarmup = useCallback(() => {
    setState((prev) => ({
      ...prev,
      warmupCompleted: true,
      onboardingDone: true,
    }));
  }, []);

  const toggleTheme = useCallback(() => {
    setState((prev) => ({
      ...prev,
      theme: prev.theme === 'light' ? 'dark' : 'light',
    }));
  }, []);

  const toggleFocusMode = useCallback(() => {
    setState((prev) => ({
      ...prev,
      focusMode: !prev.focusMode,
    }));
  }, []);

  /** BUG-14 FIX: Rolling 3-distinct-variant mastery window (wrong, hint, or solution reveal resets streak). */
  const recordPracticeAttempt = useCallback(
    (payload: {
      topicId: TopicId;
      groupId: string;
      variantHash: string;
      correct: boolean;
      usedHint: boolean;
      revealedSolution?: boolean;
      questionSummary: string;
      userAnswer: string;
      correctAnswer: string;
      errorTag?: ErrorTag;
      diagnostic?: string;
    }) => {
      setState((prev) => {
        const cur = prev.topicStats[payload.topicId] ?? emptyTopicStat();
        let rolling = [...(cur.rollingQualifyingHashes ?? [])];
        let distinct = [...cur.distinctCorrectHashes];
        let needsReview = cur.needsReview;
        const usedAssist = payload.usedHint || Boolean(payload.revealedSolution);

        if (!payload.correct) {
          rolling = [];
          if (cur.mastered) needsReview = true;
        } else if (usedAssist) {
          // Hint or solution reveal breaks the qualifying streak per BUG-14 spec
          rolling = [];
        } else {
          // Only advance if this exact mathematical variant is not already in the rolling window
          if (!rolling.includes(payload.variantHash)) {
            rolling.push(payload.variantHash);
          }
          if (!distinct.includes(payload.variantHash)) {
            distinct.push(payload.variantHash);
          }
          if (rolling.length >= 3) {
            needsReview = false;
          }
        }

        const mastered = cur.mastered || rolling.length >= 3;
        const streakNoHint = Math.min(3, rolling.length);

        const prevSub = cur.subTypeStats[payload.groupId] ?? { attempts: 0, correct: 0 };
        const nextSubTypeStats = {
          ...cur.subTypeStats,
          [payload.groupId]: {
            attempts: prevSub.attempts + 1,
            correct: prevSub.correct + (payload.correct ? 1 : 0),
          },
        };

        const nextStat: TopicStat = {
          ...cur,
          attempts: cur.attempts + 1,
          correct: cur.correct + (payload.correct ? 1 : 0),
          streakNoHint,
          distinctCorrectHashes: distinct,
          rollingQualifyingHashes: rolling.slice(-3),
          mastered,
          needsReview,
          subTypeStats: nextSubTypeStats,
        };

        let nextErrors = prev.errorLog;
        if (!payload.correct) {
          const entry: MistakeEntry = {
            id: `err-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
            groupId: payload.groupId,
            topicId: payload.topicId,
            questionSummary: payload.questionSummary,
            userAnswer: payload.userAnswer || '(bỏ trống)',
            correctAnswer: payload.correctAnswer,
            errorTag: payload.errorTag ?? 'đọc sai yêu cầu',
            diagnostic: payload.diagnostic ?? 'Kiểm tra lại các bước biến đổi.',
            timestamp: Date.now(),
            resolved: false,
          };
          nextErrors = [entry, ...prev.errorLog].slice(0, 120);
        }

        return {
          ...prev,
          topicStats: { ...prev.topicStats, [payload.topicId]: nextStat },
          errorLog: nextErrors,
        };
      });
    },
    []
  );

  const markDrillCompleted = useCallback((topicId: TopicId, drillId: string) => {
    setState((prev) => {
      const cur = prev.topicStats[topicId] ?? emptyTopicStat();
      if (cur.completedDrillIds.includes(drillId)) return prev;
      return {
        ...prev,
        topicStats: {
          ...prev.topicStats,
          [topicId]: { ...cur, completedDrillIds: [...cur.completedDrillIds, drillId] },
        },
      };
    });
  }, []);

  const toggleSchedule480 = useCallback((id: string) => {
    setState((prev) => ({
      ...prev,
      scheduleChecks480: { ...prev.scheduleChecks480, [id]: !prev.scheduleChecks480[id] },
    }));
  }, []);

  const toggleSchedule240 = useCallback((id: string) => {
    setState((prev) => ({
      ...prev,
      scheduleChecks240: { ...prev.scheduleChecks240, [id]: !prev.scheduleChecks240[id] },
    }));
  }, []);

  const setFlashcardKnown = useCallback((id: string, known: boolean) => {
    setState((prev) => ({
      ...prev,
      flashcardKnown: { ...prev.flashcardKnown, [id]: known },
    }));
  }, []);

  const resolveError = useCallback((id: string, resolved = true) => {
    setState((prev) => ({
      ...prev,
      errorLog: prev.errorLog.map((e) => (e.id === id ? { ...e, resolved } : e)),
    }));
  }, []);

  const updateErrorTag = useCallback((id: string, errorTag: ErrorTag) => {
    setState((prev) => ({
      ...prev,
      errorLog: prev.errorLog.map((e) => (e.id === id ? { ...e, errorTag } : e)),
    }));
  }, []);

  const recordBankAttempt = useCallback(
    (payload: {
      id: string;
      status: BankProgressStatus;
      lastAnswer?: string;
      isCorrect?: boolean;
      skipPenalty?: boolean;
      topicId?: TopicId;
      questionSummary?: string;
      correctAnswer?: string;
      errorTag?: ErrorTag;
      diagnostic?: string;
    }) => {
      setState((prev) => {
        const cur = prev.bankProgress[payload.id] ?? {
          status: 'unseen' as BankProgressStatus,
          attempts: 0,
          correctCount: 0,
          bookmarked: false,
          lastAt: Date.now(),
        };
        const nextProg: BankQuestionProgress = {
          ...cur,
          status: payload.skipPenalty ? cur.status === 'unseen' ? 'review' : cur.status : payload.status,
          attempts: payload.skipPenalty ? cur.attempts : cur.attempts + 1,
          correctCount: payload.skipPenalty ? cur.correctCount : cur.correctCount + (payload.isCorrect ? 1 : 0),
          lastAnswer: payload.lastAnswer ?? cur.lastAnswer,
          lastAt: Date.now(),
        };
        let errorLog = prev.errorLog;
        if (!payload.skipPenalty && payload.isCorrect === false && payload.topicId && payload.questionSummary) {
          const entry: MistakeEntry = {
            id: `bank-err-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
            groupId: 'bank',
            sourceId: payload.id,
            topicId: payload.topicId,
            questionSummary: payload.questionSummary,
            userAnswer: payload.lastAnswer || '(bỏ trống)',
            correctAnswer: payload.correctAnswer || '',
            errorTag: payload.errorTag ?? 'Chưa hiểu bản chất',
            diagnostic: payload.diagnostic ?? 'Ôn lại câu gốc hoặc thử làm câu đổi số tương tự.',
            timestamp: Date.now(),
            resolved: false,
          };
          errorLog = [entry, ...prev.errorLog].slice(0, 150);
        }
        return {
          ...prev,
          lastBankQuestionId: payload.id,
          bankProgress: { ...prev.bankProgress, [payload.id]: nextProg },
          errorLog,
        };
      });
    },
    []
  );

  const toggleBankBookmark = useCallback((id: string) => {
    setState((prev) => {
      const cur = prev.bankProgress[id] ?? {
        status: 'unseen' as BankProgressStatus,
        attempts: 0,
        correctCount: 0,
        bookmarked: false,
        lastAt: Date.now(),
      };
      return {
        ...prev,
        bankProgress: {
          ...prev.bankProgress,
          [id]: { ...cur, bookmarked: !cur.bookmarked, lastAt: Date.now() },
        },
      };
    });
  }, []);

  const setLastBankQuestionId = useCallback((id: string | null) => {
    setState((prev) => ({ ...prev, lastBankQuestionId: id }));
  }, []);

  const setGuidedStep = useCallback((topicId: string, step: number) => {
    setState((prev) => ({
      ...prev,
      guidedStepByTopic: { ...prev.guidedStepByTopic, [topicId]: Math.max(1, Math.min(10, Math.trunc(step))) },
    }));
  }, []);

  const addStudyMinutes = useCallback((minutes: number) => {
    if (!Number.isFinite(minutes) || minutes <= 0) return;
    setState((prev) => ({
      ...prev,
      studyMinutesTotal: prev.studyMinutesTotal + Math.trunc(minutes),
    }));
  }, []);

  const addErrorEntries = useCallback((entries: Omit<MistakeEntry, 'id' | 'timestamp' | 'resolved'>[]) => {
    if (entries.length === 0) return;
    setState((prev) => {
      const now = Date.now();
      const created: MistakeEntry[] = entries.map((e, i) => ({
        ...e,
        id: `exam-err-${now}-${i}`,
        timestamp: now,
        resolved: false,
      }));
      return { ...prev, errorLog: [...created, ...prev.errorLog].slice(0, 150) };
    });
  }, []);

  const startExam = useCallback((session: ExamSession) => {
    setState((prev) => ({
      ...prev,
      onboardingDone: true,
      lastVisited: { ...prev.lastVisited, tab: 'thi-thu' },
      activeExam: session,
    }));
  }, []);

  const updateExamAnswer = useCallback((questionId: string, value: ExamAnswerValue) => {
    setState((prev) => {
      if (!prev.activeExam || prev.activeExam.submittedAt !== null) return prev;
      return {
        ...prev,
        activeExam: {
          ...prev.activeExam,
          answers: { ...prev.activeExam.answers, [questionId]: value },
        },
      };
    });
  }, []);

  const toggleExamFlag = useCallback((questionId: string) => {
    setState((prev) => {
      if (!prev.activeExam) return prev;
      return {
        ...prev,
        activeExam: {
          ...prev.activeExam,
          flags: { ...prev.activeExam.flags, [questionId]: !prev.activeExam.flags[questionId] },
        },
      };
    });
  }, []);

  // BUG-15 FIX: Synchronize examHistory whenever scoring mode or essay self-score changes post-submit
  const setPart2ScoringMode = useCallback((mode: 'linear' | 'moet') => {
    setState((prev) => {
      if (!prev.activeExam) return prev;
      const updatedExam: ExamSession = { ...prev.activeExam, part2ScoringMode: mode };
      const examHistory =
        updatedExam.submittedAt !== null
          ? syncHistoryWithSession(prev.examHistory, updatedExam)
          : prev.examHistory;
      return {
        ...prev,
        activeExam: updatedExam,
        examHistory,
      };
    });
  }, []);

  const setPart4SelfScore = useCallback((key: 'q19' | 'q20' | 'q21a' | 'q21b', value: number | null) => {
    setState((prev) => {
      if (!prev.activeExam) return prev;
      const clamped = clampSelfScore(key, value);
      const updatedExam: ExamSession = {
        ...prev.activeExam,
        part4SelfScores: { ...prev.activeExam.part4SelfScores, [key]: clamped },
      };
      const examHistory =
        updatedExam.submittedAt !== null
          ? syncHistoryWithSession(prev.examHistory, updatedExam)
          : prev.examHistory;
      return {
        ...prev,
        activeExam: updatedExam,
        examHistory,
      };
    });
  }, []);

  const submitExam = useCallback(
    (_historyItem?: ExamHistoryItem, mistakes?: Omit<MistakeEntry, 'id' | 'timestamp' | 'resolved'>[]) => {
      setState((prev) => {
        if (!prev.activeExam || prev.activeExam.submittedAt !== null) return prev;
        const now = Date.now();
        const updatedExam: ExamSession = {
          ...prev.activeExam,
          submittedAt: now,
          loggedMistakes: true,
        };
        const examHistory = syncHistoryWithSession(prev.examHistory, updatedExam);
        const newMistakes: MistakeEntry[] = (mistakes ?? []).map((m, i) => ({
          ...m,
          id: `exam-err-${now}-${i}`,
          timestamp: now,
          resolved: false,
        }));
        return {
          ...prev,
          activeExam: updatedExam,
          examHistory,
          errorLog: newMistakes.length ? [...newMistakes, ...prev.errorLog].slice(0, 150) : prev.errorLog,
        };
      });
    },
    []
  );

  const clearActiveExam = useCallback(() => {
    setState((prev) => ({ ...prev, activeExam: null }));
  }, []);

  const exportStateJson = useCallback(() => {
    return JSON.stringify(state, null, 2);
  }, [state]);

  const importStateJson = useCallback((jsonText: string): { ok: boolean; message: string } => {
    try {
      const parsed = JSON.parse(jsonText);
      if (!isPlainObject(parsed) || !isPlainObject(parsed.topicStats)) {
        return { ok: false, message: 'Tệp JSON không đúng định dạng dữ liệu của Toán 11 · Vào học.' };
      }
      const next = sanitizeState(parsed);
      setState(next);
      return { ok: true, message: 'Đã nhập dữ liệu tiến độ thành công.' };
    } catch {
      return { ok: false, message: 'Không thể đọc tệp JSON. Vui lòng kiểm tra lại.' };
    }
  }, []);

  const resetAllState = useCallback(() => {
    const fresh = createInitialState();
    setState(fresh);
    try {
      window.localStorage.removeItem(STORAGE_KEY);
    } catch {
      // ignore
    }
  }, []);

  return {
    state,
    setTab,
    openTopic,
    selectTrack,
    completeWarmup,
    toggleTheme,
    toggleFocusMode,
    recordPracticeAttempt,
    markDrillCompleted,
    toggleSchedule480,
    toggleSchedule240,
    setFlashcardKnown,
    resolveError,
    updateErrorTag,
    recordBankAttempt,
    toggleBankBookmark,
    setLastBankQuestionId,
    setGuidedStep,
    addStudyMinutes,
    addErrorEntries,
    startExam,
    updateExamAnswer,
    toggleExamFlag,
    setPart2ScoringMode,
    setPart4SelfScore,
    submitExam,
    clearActiveExam,
    exportStateJson,
    importStateJson,
    resetAllState,
  };
}
