export type BankOrigin = 'word' | 'pdf' | 'exam101' | 'exam102';
export type BankChapter = 'trig' | 'seq' | 'lim' | 'geom';
export type BankSection = 'I' | 'II' | 'III' | 'IV';
export type BankFormat = 'text' | 'inline_png' | 'webp';

export type BankProblemType =
  | 'trig_extrema'
  | 'trig_domain'
  | 'trig_range'
  | 'trig_parity'
  | 'continuity_at_point'
  | 'geom_line_and_plane_parallel'
  | 'other';

export type VerificationStatus =
  | 'verified'
  | 'corrected'
  | 'ambiguous'
  | 'invalid'
  | 'needs_review';

export interface BankPromptPart {
  type: 'text' | 'img';
  value: string;
  width?: number;
}

export interface BankOption {
  label: string;
  text: string;
}

export interface BankCorrectedVersion {
  prompt: string;
  options?: BankOption[];
  answer: string;
  reasoning: string;
  note: string;
  /** Explicit flag proving this corrected version was independently verified. */
  verified?: boolean;
}

export interface BankRecord {
  id: string;
  origin: BankOrigin;
  sourceLabel: string;
  group: number;
  originalNumber: number;
  name: string;
  topic: string;
  chapter: BankChapter;
  section: BankSection;
  difficulty: 1 | 2 | 3;
  format: BankFormat;
  rawPromptText: string;
  promptParts: BankPromptPart[];
  stemText: string | null;
  options: BankOption[] | null;
  ref: number | null;
  mediaUrls: string[];
  originalAnswer: string;
  verifiedAnswer: string;
  reasoning: string;
  flag: string | null;
  autoOriginal: boolean;
  autoGradable: boolean;
  verificationStatus: VerificationStatus;
  verificationMethod: string;
  correctionNote: string | null;
  correctedVersion: BankCorrectedVersion | null;
  duplicateGroupId: string | null;
  relatedIds: string[];
  generatorHint: string | null;
  examEligible: boolean;
  isFocusEssay: boolean;
  problemType?: BankProblemType;
}

export interface BankManifest {
  schemaVersion: number;
  generatedAt: string;
  sources: {
    htmlSha256: string;
    mdSha256: string | null;
  };
  counts: {
    totalRecords: number;
    word: number;
    pdf: number;
    exam101: number;
    exam102: number;
    uniqueProblems: number;
    sharedRefPairs: number;
    autoOriginal: number;
    flagged: number;
    pureText: number;
    inlinePng: number;
    webpRef: number;
    mKeys: number;
    webpTotalFrames: number;
    webpUniqueFiles: number;
    eqTotalImages: number;
    eqUniqueFiles: number;
    missingRefs: number;
    orphanMKeys: number;
  };
  verification?: {
    updatedAt: string;
    verified: number;
    corrected: number;
    ambiguous: number;
    invalid: number;
    needs_review: number;
    autoGradableAfterAudit: number;
    examEligibleCount: number;
  };
  shards: {
    id: BankOrigin;
    label: string;
    file: string;
    count: number;
  }[];
}

export type BankProgressStatus = 'unseen' | 'done' | 'wrong' | 'review' | 'mastered';

export interface BankQuestionProgress {
  status: BankProgressStatus;
  attempts: number;
  correctCount: number;
  bookmarked: boolean;
  lastAnswer?: string;
  lastAt: number;
}
