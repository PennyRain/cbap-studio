import { supabase, todayLocalISO } from './supabase';
import type { StudyStore } from '../types';

type Update = (updater: (s: StudyStore) => StudyStore) => void;

/**
 * Ghi nhận người dùng vừa học (một lượt chấm ở bất kỳ chế độ nào).
 * - Luôn ghi vào localStorage (activityDays) để chế độ offline vẫn biết hôm nay đã học.
 * - Nếu đã đăng nhập Supabase: gọi RPC record_activity() cộng dồn nguyên tử vào
 *   bảng daily_activity — đây là dữ liệu để job email 22h phân biệt ai đã học/ai chưa.
 * Ước lượng phút học: 1 lượt ≈ 1 phút (đủ cho mục đích nhắc nhở, không dùng để chấm công).
 */
export function makeRecordStudy(update: Update, userId: string | null) {
  return (attempts = 1) => {
    const safeAttempts = Math.max(1, Math.round(attempts));
    const date = todayLocalISO();
    update((s) => {
      const days = { ...(s.activityDays ?? {}) };
      const cur = days[date] ?? { attempts: 0, minutes: 0 };
      days[date] = { attempts: cur.attempts + safeAttempts, minutes: cur.minutes + safeAttempts };
      return { ...s, activityDays: days };
    });

    if (supabase && userId) {
      void supabase
        .rpc('record_activity', { p_date: date, p_attempts: safeAttempts, p_minutes: safeAttempts })
        .then(({ error }) => {
          if (error) console.debug('[activity] chưa đồng bộ được lên Supabase:', error.message);
        });
    }
  };
}

/** Hôm nay (giờ địa phương máy) người dùng local đã học chưa? */
export function studiedTodayLocal(store: StudyStore): boolean {
  return (store.activityDays?.[todayLocalISO()]?.attempts ?? 0) > 0;
}
