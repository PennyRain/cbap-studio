import { refineVietnamese } from '../../shared/refine-vi';
import { useStudyStore } from './store';

/**
 * Dịch phần GIẢI THÍCH (sheet gốc chỉ có giải thích tiếng Anh) theo yêu cầu khi người dùng bấm nút.
 * - Câu hỏi & lựa chọn: dùng bản dịch VI đã lưu trong dữ liệu (đã chuẩn hoá thuật ngữ lúc import),
 *   không dịch lại tại runtime để ổn định & dùng được offline.
 * - Giải thích: gọi Google Translate (endpoint không cần key, giống bản web gốc đã dùng),
 *   kết quả được cache trong localStorage và hậu xử lý bằng cùng bộ từ điển thuật ngữ
 *   (shared/refine-vi.js) để nhất quán cách gọi tên BABOK.
 * Đây vẫn là DỊCH MÁY — UI luôn ghi rõ như vậy.
 */
export async function translateEnToVi(text: string): Promise<string> {
  const trimmed = text.trim();
  if (!trimmed) return '';
  // Endpoint công khai của Google Translate web (client=gtx). Có thể bị chặn tuỳ mạng/quốc gia.
  const url = `https://translate.googleapis.com/translate_a/single?client=gtx&sl=en&tl=vi&dt=t&q=${encodeURIComponent(trimmed.slice(0, 4000))}`;
  const res = await fetch(url);
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const data = (await res.json()) as Array<Array<[string, string]>>;
  const raw = (data?.[0] ?? []).map((item) => item[0] ?? '').join('');
  if (!raw.trim()) throw new Error('Rỗng');
  return refineVietnamese(raw);
}

type StoreUpdate = ReturnType<typeof useStudyStore>[1];

/** Hook tiện ích: lấy bản dịch giải thích từ cache hoặc dịch mới rồi lưu cache. */
export function useExplanationTranslation(update: StoreUpdate, cache: Record<number, string>) {
  return async (questionId: number, explanationEn: string): Promise<string> => {
    const cached = cache[questionId];
    if (cached) return cached;
    const vi = await translateEnToVi(explanationEn);
    update((s) => ({ ...s, explanationViCache: { ...s.explanationViCache, [questionId]: vi } }));
    return vi;
  };
}
