export interface QuizOption {
  key: string;
  textEn: string;
  textVi: string;
}

export interface Question {
  id: number;
  questionEn: string;
  questionVi: string;
  options: QuizOption[];
  answer: string | null;
  explanationEn: string;
  babokRef: string | null;
  domainKey: string;
  domainLabel: string;
  needsReview?: string;
  answerConflict?: boolean;
  note?: string;
}

export type Mode = 'quiz' | 'cloze' | 'translate' | 'listen' | 'speak';

/** Kết quả trắc nghiệm đã lưu (localStorage) */
export interface QuizRecord {
  selected: string;
  correct: boolean;
}
export type QuizState = Record<number, QuizRecord>;

/** Tiến trình từng chế độ được lưu trong localStorage */
export interface StudyStore {
  quiz: QuizState;
  /** Điểm đọc to tốt nhất theo khoá `${questionId}:${target}` dạng 0..100 */
  speakBest: Record<string, number>;
  /** Bản dịch do người dùng tự viết/lưu lại, khoá `${questionId}:${source}` */
  myTranslations: Record<string, string>;
  /** Người dùng đánh dấu "bản dịch VI này khó hiểu" */
  flaggedVi: Record<number, boolean>;
  /** Cache bản dịch máy của phần giải thích (EN->VI) theo questionId */
  explanationViCache: Record<number, string>;
}
