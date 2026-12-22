import { AnswerSpec } from '../math/grading';
import { BankOrigin, BankPromptPart, BankQuestionProgress, VerificationStatus } from './bank';

export type NavTab = 'hom-nay' | 'trong-tam' | 'ngan-hang' | 'chuyen-de' | 'thi-thu' | 'so-loi';

export type TrackId = 'tu-dau' | 'on-gap' | 'thi-thu';

export type TopicId = 'csc' | 'gtln' | 'lim_cont' | 'geom' | 'trig' | 'csn';

export type ProvenanceLabel =
  | 'Giáo viên xác nhận'
  | 'Theo ma trận'
  | 'Dạng nên luyện'
  | 'Bài tự biên soạn';

export type ErrorTag =
  | 'nhầm dấu'
  | 'nhầm số mũ'
  | 'sai nhánh'
  | 'thiếu điều kiện'
  | 'sai tỉ lệ'
  | 'đọc sai yêu cầu'
  | 'Quên công thức'
  | 'Sai dấu'
  | 'Sai điều kiện'
  | 'Sai biến đổi'
  | 'Sai khoảng nghiệm'
  | 'Sai làm tròn'
  | 'Nhầm công sai và công bội'
  | 'Nhầm định lý'
  | 'Thiếu giả thiết hình học'
  | 'Sai cách trình bày'
  | 'Chưa hiểu bản chất';

export const MISTAKE_CAUSES: ErrorTag[] = [
  'Quên công thức',
  'Sai dấu',
  'Sai điều kiện',
  'Sai biến đổi',
  'Sai khoảng nghiệm',
  'Sai làm tròn',
  'Nhầm công sai và công bội',
  'Nhầm định lý',
  'Thiếu giả thiết hình học',
  'Sai cách trình bày',
  'Chưa hiểu bản chất',
];

export type GeometryTemplateId =
  | 'pyramid_parallelogram'
  | 'pyramid_rectangle'
  | 'pyramid_trapezoid'
  | 'tetra_midpoints'
  | 'tetra_thales'
  | 'pyramid_centroids'
  | 'two_parallelograms'
  | 'pyramid_base_center'
  | 'triangular_prism'
  | 'parallelepiped';

export interface McqChoice {
  id: string;
  label: string;
  correct: boolean;
}

export interface TrueFalseItem {
  id: string; // 'a' | 'b' | 'c' | 'd'
  statement: string;
  answer: boolean;
  reason: string;
}

export type QuestionKind = 'mcq' | 'tf' | 'short' | 'pair' | 'essay';

export interface PracticeQuestion {
  id: string;
  variantHash: string;
  groupId: string;
  topicId: TopicId;
  questionNumber?: string;
  kind: QuestionKind;
  prompt: string;
  provenance?: ProvenanceLabel;
  choices?: McqChoice[];
  tfItems?: TrueFalseItem[];
  expectedAnswer?: string; // canonical numeric/fraction/pi string
  expectedPair?: [string, string]; // for min, max or (d, u1)
  pairLabels?: [string, string];
  unit?: string;
  tolerance?: number;
  answerSpec?: AnswerSpec;
  hints: [string, string, string];
  solutionSteps: string[];
  commonPitfall: string;
  diagnosticFn?: (raw: string | [string, string] | Record<string, boolean>) => { tag: ErrorTag; message: string } | null;
  geometryScene?: 'scene_1_21' | 'scene_examA_21' | 'scene_tetra_ratio';
  geometryTemplateId?: GeometryTemplateId;
  rubricSteps?: string[];
  maxScore?: number;
  /** Structured mathematical parameters for independent verification tests. */
  meta?: Record<string, number | string | boolean>;
}

export interface FixedDrill {
  id: string;
  prompt: string;
  kind: 'short' | 'pair';
  expected: string;
  expectedPair?: [string, string];
  pairLabels?: [string, string];
  answerSpec: AnswerSpec;
  solution: string;
  hint: string;
  errorTag: ErrorTag;
}

export interface FormulaRow {
  situation: string;
  formula: string;
}

export interface WorkedExample {
  id: string;
  title: string;
  prompt: string;
  steps: string[];
  conclusion: string;
  note?: string;
}

export interface LessonContent {
  id: TopicId;
  order: number;
  shortTitle: string;
  title: string;
  examRef: string;
  scoreLabel: string;
  minutesFull: number;
  minutesCrash: number;
  goal: string;
  provenance?: ProvenanceLabel;
  prerequisites: string[];
  concepts: {
    heading: string;
    paragraphs: string[];
    callout?: { tone: 'accent' | 'warn' | 'graph'; text: string };
    table?: { headers: string[]; rows: string[][] };
    displayFormulas?: string[];
    bullets?: string[];
  }[];
  formulaTable?: FormulaRow[];
  workedExamples: WorkedExample[];
  fixedDrills: FixedDrill[];
  bankNotes?: string[];
}

export interface SubTypeStat {
  attempts: number;
  correct: number;
}

export interface TopicStat {
  attempts: number;
  correct: number;
  streakNoHint: number;
  distinctCorrectHashes: string[];
  /** Rolling window of last consecutive distinct qualifying (no-hint, no-solution) variant hashes. */
  rollingQualifyingHashes: string[];
  mastered: boolean;
  /** True if student answered wrong after having achieved historical mastery. */
  needsReview: boolean;
  completedDrillIds: string[];
  subTypeStats: Record<string, SubTypeStat>;
}

export interface MistakeEntry {
  id: string;
  groupId: string;
  topicId: TopicId;
  sourceId?: string;
  variantHash?: string;
  questionSummary: string;
  userAnswer: string;
  correctAnswer: string;
  errorTag: ErrorTag;
  diagnostic: string;
  hintUsed?: boolean;
  attempts?: number;
  timeSpentSec?: number;
  timestamp: number;
  resolved: boolean;
}

export interface ExamQuestion {
  id: string;
  number: string; // '1' .. '21'
  part: 1 | 2 | 3 | 4;
  kind: QuestionKind;
  topicId: TopicId;
  maxScore: number;
  prompt: string;
  choices?: McqChoice[];
  tfItems?: TrueFalseItem[];
  expectedAnswer?: string;
  unit?: string;
  tolerance?: number;
  answerSpec?: AnswerSpec;
  solution: string;
  rubricSteps?: string[];
  subParts?: {
    key: 'q21a' | 'q21b';
    label: string;
    maxScore: number;
    solution: string;
  }[];
  geometryScene?: 'scene_examA_21';
  geometryTemplateId?: GeometryTemplateId;
  meta?: Record<string, number | string | boolean>;
  // Authentic source provenance & media fields (BUG-20, BUG-21)
  sourceId?: string;
  sourceName?: string;
  sourceOrigin?: BankOrigin;
  verificationStatus?: VerificationStatus;
  promptParts?: BankPromptPart[];
  mediaUrls?: string[];
  correctedNotice?: string;
  isUnscoredOriginal?: boolean;
}

export type ExamAnswerValue = string | Record<string, boolean>;

export interface ExamSession {
  examId: string;
  title: string;
  sourceKind: 'examA' | 'variant' | 'exam101' | 'exam102' | 'bank' | 'weakness' | 'essay3' | 'quick';
  startedAt: number;
  deadlineAt: number;
  submittedAt: number | null;
  questions: ExamQuestion[];
  answers: Record<string, ExamAnswerValue>;
  flags: Record<string, boolean>;
  part2ScoringMode: 'linear' | 'moet';
  part4SelfScores: {
    q19: number | null;
    q20: number | null;
    q21a: number | null;
    q21b: number | null;
  };
  loggedMistakes?: boolean;
  notice?: string;
}

export interface ExamHistoryItem {
  examId: string;
  title: string;
  submittedAt: number;
  autoScore: number;
  autoMax: number;
  selfScore: number | null;
  selfMax: number;
  allEssaysGraded: boolean;
  totalScore: number | null;
  part2ScoringMode: 'linear' | 'moet';
}

export type FlashcardCategory =
  | 'Công thức lượng giác'
  | 'Hàm số lượng giác'
  | 'Phương trình lượng giác'
  | 'Cấp số cộng'
  | 'Cấp số nhân'
  | 'Giới hạn dãy số'
  | 'Giới hạn hàm số'
  | 'Hàm số liên tục'
  | 'Quan hệ song song trong không gian';

export type FlashcardKind =
  | 'recognition'
  | 'application'
  | 'missing'
  | 'true_false'
  | 'mistake'
  | 'geometry'
  | 'quick_calc';

export interface Flashcard {
  id: string;
  topicId: TopicId;
  category?: FlashcardCategory;
  kind?: FlashcardKind;
  front: string;
  back: string;
  tip?: string;
  condition?: string;
  example?: string;
  trap?: string;
}

export interface AppState {
  version: number;
  onboardingDone: boolean;
  selectedTrack: TrackId;
  warmupCompleted: boolean;
  lastVisited: {
    tab: NavTab;
    topicId: TopicId;
  };
  theme: 'light' | 'dark';
  focusMode: boolean;
  topicStats: Record<TopicId, TopicStat>;
  scheduleChecks480: Record<string, boolean>;
  scheduleChecks240: Record<string, boolean>;
  flashcardKnown: Record<string, boolean>;
  errorLog: MistakeEntry[];
  activeExam: ExamSession | null;
  examHistory: ExamHistoryItem[];
  bankProgress: Record<string, BankQuestionProgress>;
  lastBankQuestionId: string | null;
  studyMinutesTotal: number;
  guidedStepByTopic: Record<string, number>;
}
