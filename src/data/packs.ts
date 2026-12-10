import type { Question } from '../types';
import type { IconName } from '../components/Icon';
import cbapRaw from './questions.json';
import medicineRaw from './medicine.json';
import dailyRaw from './daily-life.json';
import ieltsRaw from './ielts.json';

export interface PackMeta {
  id: string;
  nameVi: string;
  nameEn: string;
  desc: string;
  icon: IconName;
  /** Gradient class đầy đủ (literal để Tailwind không tree-shake mất) */
  gradient: string;
  disclaimer?: string;
  questions: Question[];
}

function seededRandom(seed: number) {
  let s = seed >>> 0 || 1;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

/**
 * Chuẩn hoá 1 câu: ép packId, và (đối với bộ tự soạn) xáo vị trí lựa chọn theo seed theo id
 * rồi gán lại key A–D + answer tương ứng — tránh lệch đáp án đúng về một vị trí.
 */
function normalize(raw: Question[], packId: string, shuffleOptions: boolean): Question[] {
  return raw.map((q) => {
    const base: Question = { ...q, packId, tags: q.tags ?? [] };
    if (!shuffleOptions || !base.options?.length || !base.answer) return base;
    const correctIdx = base.options.findIndex((o) => o.key === base.answer);
    if (correctIdx < 0) return base;
    const order = base.options.map((_, i) => i);
    const rnd = seededRandom(base.id * 2654435761);
    for (let i = order.length - 1; i > 0; i--) {
      const j = Math.floor(rnd() * (i + 1));
      [order[i], order[j]] = [order[j], order[i]];
    }
    const options = order.map((origIdx, pos) => ({
      ...base.options[origIdx],
      key: 'ABCD'[pos],
    }));
    const answer = 'ABCD'[order.indexOf(correctIdx)];
    return { ...base, options, answer };
  });
}

export const PACKS: PackMeta[] = [
  {
    id: 'cbap',
    nameVi: 'CBAP / BABOK',
    nameEn: 'CBAP Quiz Practice',
    desc: 'Toàn bộ bộ câu hỏi gốc kèm giải thích & mã BABOK',
    icon: 'bookOpen',
    gradient: 'from-indigo-600 to-violet-600',
    questions: normalize(cbapRaw as Question[], 'cbap', false),
  },
  {
    id: 'medicine',
    nameVi: 'Y học cơ bản',
    nameEn: 'Medicine Basics',
    desc: 'Giải phẫu, dược lý, bệnh lý & sơ cứu — học thuật ngữ y khoa bằng tiếng Anh',
    icon: 'heart',
    gradient: 'from-rose-500 to-red-500',
    disclaimer:
      'Bộ câu hỏi giáo dục, không phải tư vấn y tế. Các câu sơ cứu là kiến thức phổ thông — hãy học kỹ năng thực hành ở khoá được chứng nhận.',
    questions: normalize(medicineRaw as Question[], 'medicine', true),
  },
  {
    id: 'daily',
    nameVi: 'Tiếng Anh đời sống',
    nameEn: 'Everyday English',
    desc: 'Giao tiếp, mua sắm, ăn uống, đường đi, công việc — tình huống dùng hằng ngày',
    icon: 'home',
    gradient: 'from-emerald-500 to-teal-500',
    questions: normalize(dailyRaw as Question[], 'daily', true),
  },
  {
    id: 'ielts',
    nameVi: 'Luyện thi IELTS',
    nameEn: 'IELTS Practice',
    desc: 'Từ vựng học thuật, ngữ pháp, đọc hiểu & kỹ năng Nghe/Nói/Viết',
    icon: 'globe',
    gradient: 'from-sky-500 to-blue-600',
    questions: normalize(ieltsRaw as Question[], 'ielts', true),
  },
];

export function getPack(packId: string): PackMeta {
  return PACKS.find((p) => p.id === packId) ?? PACKS[0];
}
