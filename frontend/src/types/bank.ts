export type CategoryId = 1 | 2 | 3 | 4 | 5 | 6;

export interface QuestionOption {
  readonly id: number;
  readonly text: string;
}

export interface Question {
  readonly id: number;
  readonly categoryId: CategoryId;
  readonly question: string;
  readonly options: readonly QuestionOption[];
  readonly correctAnswerIds: readonly number[];
  readonly isCritical: boolean;
  readonly images: readonly string[];
  readonly sourcePages: readonly number[];
}

export interface Category {
  readonly id: CategoryId;
  readonly startId: number;
  readonly endId: number;
  readonly count: number;
  readonly name: string;
}

export interface CriticalQuestionList {
  readonly count: number;
  readonly questionIds: readonly number[];
  readonly source: {
    readonly document: string;
    readonly date: string;
    readonly appendix: string;
    readonly url: string;
  };
}

export interface BankMetadata {
  readonly bankVersion: string;
  readonly labels: Readonly<Record<string, string>>;
  readonly dimensions?: Readonly<Record<string, { width: number; height: number }>>;
}
