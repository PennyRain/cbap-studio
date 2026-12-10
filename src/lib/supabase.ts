import { createClient, type SupabaseClient } from '@supabase/supabase-js';

/**
 * Supabase (free tier) là backend tuỳ chọn cho: đăng nhập nhiều người dùng,
 * đồng bộ hoạt động học theo ngày, và email nhắc học sau 22h (Edge Function + Resend).
 * Chưa cấu hình VITE_SUPABASE_URL / VITE_SUPABASE_ANON_KEY thì app chạy hoàn toàn
 * offline bằng localStorage như trước — xem mục "Backend & email nhắc học" trong README.
 */
const url = import.meta.env.VITE_SUPABASE_URL as string | undefined;
const anonKey = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined;

export const isSupabaseConfigured = Boolean(url && anonKey);

export const supabase: SupabaseClient | null = isSupabaseConfigured
  ? createClient(url!, anonKey!, {
      auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true },
    })
  : null;

export interface UserProfile {
  id: string;
  email: string;
  display_name: string | null;
  timezone: string;
  reminder_enabled: boolean;
  reminder_email: string | null;
}

export function detectTimezone(): string {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone || 'Asia/Ho_Chi_Minh';
  } catch {
    return 'Asia/Ho_Chi_Minh';
  }
}

/** Ngày theo giờ địa phương của thiết bị, dạng YYYY-MM-DD (khớp với daily_activity ở backend). */
export function todayLocalISO(date = new Date()): string {
  const y = date.getFullYear();
  const m = `${date.getMonth() + 1}`.padStart(2, '0');
  const d = `${date.getDate()}`.padStart(2, '0');
  return `${y}-${m}-${d}`;
}
