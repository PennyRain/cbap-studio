export interface QuizOption {
  key: string;
  textEn: string;
  textVi: string;
}

export interface Question {
  /** Số nguyên duy nhất trên toàn cục bộ (CBAP 1–249, Y học 1001+, Đời sống 2001+, IELTS 3001+) */
  id: number;
  /** Bộ câu hỏi chứa câu này: 'cbap' | 'medicine' | 'daily' | 'ielts' */
  packId: string;
  questionEn: string;
  questionVi: string;
  /** Đoạn ngữ cảnh tuỳ chọn (đề đọc hiểu IELTS...). Các chế độ dựa trên câu đơn bỏ qua trường này. */
  contextEn?: string;
  contextVi?: string;
  options: QuizOption[];
  answer: string | null;
  explanationEn: string;
  babokRef: string | null;
  domainKey: string;
  domainLabel: string;
  tags?: string[];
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
  /** Bộ câu hỏi đang chọn (đồng bộ với Supabase profile khi đã đăng nhập, nếu có) */
  selectedPack?: string;
  /** Hoạt động học theo ngày (giờ địa phương của máy) — nguồn cho nhắc nhở khi chạy local */
  activityDays?: Record<string, { attempts: number; minutes: number }>;
}
