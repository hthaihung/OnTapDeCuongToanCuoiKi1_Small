import { useCallback, useEffect, useState } from 'react';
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
  mastered: false,
  completedDrillIds: [],
});

export function createInitialState(): AppState {
  return {
    version: 1,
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
  };
}

function isPlainObject(v: unknown): v is Record<string, unknown> {
  return typeof v === 'object' && v !== null && !Array.isArray(v);
}

export function sanitizeState(raw: unknown): AppState {
  const base = createInitialState();
  if (!isPlainObject(raw)) return base;

  const validTabs: NavTab[] = ['hom-nay', 'chuyen-de', 'thi-thu', 'so-loi'];
  const validTopics: TopicId[] = ['csc', 'gtln', 'lim_cont', 'geom', 'trig', 'csn'];
  const validTracks: TrackId[] = ['tu-dau', 'on-gap', 'thi-thu'];

  const next: AppState = {
    ...base,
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
    activeExam: isPlainObject(raw.activeExam) && Array.isArray(raw.activeExam.questions)
      ? (raw.activeExam as unknown as ExamSession)
      : null,
    examHistory: Array.isArray(raw.examHistory) ? (raw.examHistory as ExamHistoryItem[]).slice(0, 40) : [],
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
        const streak = typeof s.streakNoHint === 'number' ? Math.max(0, Math.trunc(s.streakNoHint)) : 0;
        next.topicStats[id] = {
          attempts: typeof s.attempts === 'number' ? Math.max(0, Math.trunc(s.attempts)) : 0,
          correct: typeof s.correct === 'number' ? Math.max(0, Math.trunc(s.correct)) : 0,
          streakNoHint: streak,
          distinctCorrectHashes: distinct,
          mastered: streak >= 3 && distinct.length >= 3 ? true : Boolean(s.mastered),
          completedDrillIds: Array.isArray(s.completedDrillIds)
            ? s.completedDrillIds.filter((x): x is string => typeof x === 'string')
            : [],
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

  const recordPracticeAttempt = useCallback(
    (payload: {
      topicId: TopicId;
      groupId: string;
      variantHash: string;
      correct: boolean;
      usedHint: boolean;
      questionSummary: string;
      userAnswer: string;
      correctAnswer: string;
      errorTag?: ErrorTag;
      diagnostic?: string;
    }) => {
      setState((prev) => {
        const cur = prev.topicStats[payload.topicId] ?? emptyTopicStat();
        let streakNoHint = cur.streakNoHint;
        let distinctCorrectHashes = cur.distinctCorrectHashes;

        if (payload.correct && !payload.usedHint) {
          streakNoHint = cur.streakNoHint + 1;
          if (!distinctCorrectHashes.includes(payload.variantHash)) {
            distinctCorrectHashes = [...distinctCorrectHashes, payload.variantHash];
          }
        } else if (!payload.correct) {
          streakNoHint = 0;
        }
        // Note: if correct WITH hint, streak does not advance and mastery is not triggered

        const mastered = cur.mastered || (streakNoHint >= 3 && distinctCorrectHashes.length >= 3);
        const nextStat: TopicStat = {
          ...cur,
          attempts: cur.attempts + 1,
          correct: cur.correct + (payload.correct ? 1 : 0),
          streakNoHint,
          distinctCorrectHashes,
          mastered,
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

  // Exam management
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

  const setPart2ScoringMode = useCallback((mode: 'linear' | 'moet') => {
    setState((prev) => {
      if (!prev.activeExam) return prev;
      return {
        ...prev,
        activeExam: { ...prev.activeExam, part2ScoringMode: mode },
      };
    });
  }, []);

  const setPart4SelfScore = useCallback((key: 'q19' | 'q20' | 'q21a' | 'q21b', value: number | null) => {
    setState((prev) => {
      if (!prev.activeExam) return prev;
      return {
        ...prev,
        activeExam: {
          ...prev.activeExam,
          part4SelfScores: { ...prev.activeExam.part4SelfScores, [key]: value },
        },
      };
    });
  }, []);

  const submitExam = useCallback((historyItem?: ExamHistoryItem, mistakes?: Omit<MistakeEntry, 'id' | 'timestamp' | 'resolved'>[]) => {
    setState((prev) => {
      if (!prev.activeExam || prev.activeExam.submittedAt !== null) return prev;
      const now = Date.now();
      const updatedExam: ExamSession = {
        ...prev.activeExam,
        submittedAt: now,
        loggedMistakes: true,
      };
      const newMistakes: MistakeEntry[] = (mistakes ?? []).map((m, i) => ({
        ...m,
        id: `exam-err-${now}-${i}`,
        timestamp: now,
        resolved: false,
      }));
      return {
        ...prev,
        activeExam: updatedExam,
        examHistory: historyItem ? [historyItem, ...prev.examHistory].slice(0, 30) : prev.examHistory,
        errorLog: newMistakes.length ? [...newMistakes, ...prev.errorLog].slice(0, 150) : prev.errorLog,
      };
    });
  }, []);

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
