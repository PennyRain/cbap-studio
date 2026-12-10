// Edge Function: send-reminders
// ---------------------------------------------------------------------------
// Mục đích: sau 22h (theo múi giờ của từng người dùng), gửi email nhắc học cho
// những người HÔM NAY CHƯA HỌC. Phân biệt từng người nhờ bảng daily_activity
// (client ghi qua RPC record_activity mỗi khi người dùng làm một lượt).
// Mỗi người tối đa 1 email/ngày nhờ unique (user_id, local_date) ở reminder_logs.
//
// Cách gọi:
//  1) Job hẹn giờ (GitHub Actions cron): POST kèm header `x-cron-secret: <CRON_SECRET>`
//     -> quét toàn bộ profiles có reminder_enabled = true.
//  2) Người dùng bấm "Gửi thử" trong app: POST kèm Authorization: Bearer <JWT của họ>
//     và body { "test": true } -> chỉ gửi cho chính người đó, bỏ qua kiểm tra giờ/đã học.
//
// Secrets cần đặt (supabase secrets set ...):
//  CRON_SECRET        chuỗi bí mật tự chọn, trùng với GitHub Actions secret cùng tên
//  RESEND_API_KEY     key từ resend.com (free 3.000 email/tháng)
//  REMINDER_FROM      vd "CBAP Studio <onboarding@resend.dev>" (domain thật sau khi verify ở Resend)
//  APP_URL            vd https://ten-ban.vercel.app (nút bấm trong email)
// SUPABASE_URL và SUPABASE_SERVICE_ROLE_KEY được Supabase tự bơm vào môi trường.
// Chưa có RESEND_API_KEY -> chế độ dry-run: trả danh sách "sẽ gửi" mà không gửi/không ghi log.
// ---------------------------------------------------------------------------

import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type, x-cron-secret',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};

function json(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, 'Content-Type': 'application/json' },
  });
}

/** Ngày + giờ hiện tại theo múi giờ IANA của người dùng, bằng Intl của runtime (không cần thư viện tz). */
function localPartsInTz(date: Date, timeZone: string): { dateISO: string; hour: number } {
  const fmt = new Intl.DateTimeFormat('en-GB', {
    timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    hourCycle: 'h23',
  });
  const parts: Record<string, string> = {};
  for (const p of fmt.formatToParts(date)) parts[p.type] = p.value;
  return {
    dateISO: `${parts.year}-${parts.month}-${parts.day}`,
    hour: Number.parseInt(parts.hour ?? '0', 10),
  };
}

function escapeHtml(s: string): string {
  return s
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;');
}

function buildEmail(name: string, appUrl: string): { subject: string; html: string; text: string } {
  const greeting = name ? `${escapeHtml(name)} ơi` : 'bạn ơi';
  const subject = 'Tối nay mình học một chút nhé — chỉ cần 10 phút thôi';
  const html = `<!doctype html>
<html lang="vi"><body style="font-family:system-ui,-apple-system,'Segoe UI',sans-serif;background:#f6f5f0;margin:0;padding:24px">
  <div style="max-width:520px;margin:0 auto;background:#fff;border-radius:20px;padding:28px;border:1px solid #e2e8f0">
    <h1 style="font-size:20px;margin:0 0 12px;color:#171a26">Hôm nay bạn chưa học, ${greeting}</h1>
    <p style="color:#475569;line-height:1.65;font-size:15px;margin:0 0 14px">
      Đã qua 22h rồi — dành khoảng 10 phút làm trắc nghiệm, vài câu điền khuyết hoặc đọc to một câu
      là tiến độ hôm nay được ghi nhận và chuỗi học được nối tiếp. Học đều mỗi ngày một chút
      hiệu quả hơn học dồn cuối tuần nhiều đấy.
    </p>
    <a href="${escapeHtml(appUrl)}" style="display:inline-block;background:linear-gradient(135deg,#4f46e5,#7c3aed);color:#fff;text-decoration:none;font-weight:700;padding:12px 22px;border-radius:999px">Học ngay bây giờ</a>
    <p style="color:#94a3b8;font-size:12px;line-height:1.6;margin:18px 0 0">
      Bạn nhận email này vì đã bật "Nhắc học sau 22h" trong CBAP Studio và hôm nay hệ thống chưa ghi nhận hoạt động học của bạn.
      Muốn tắt, hãy đăng nhập và tắt mục nhắc học trong cài đặt tài khoản.
    </p>
  </div>
</body></html>`;
  const text = `Hôm nay bạn chưa học, ${name || 'bạn'} ơi.\n\nĐã qua 22h rồi — dành khoảng 10 phút làm trắc nghiệm, vài câu điền khuyết hoặc đọc to một câu là tiến độ hôm nay được ghi nhận.\n\nHọc ngay: ${appUrl}\n\nBạn nhận email này vì đã bật nhắc học sau 22h và hôm nay hệ thống chưa ghi nhận hoạt động học. Muốn tắt, hãy đăng nhập và tắt mục nhắc học trong cài đặt tài khoản.`;
  return { subject, html, text };
}

interface ProfileRow {
  id: string;
  email: string;
  display_name: string | null;
  timezone: string;
  reminder_enabled: boolean;
  reminder_email: string | null;
}

Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });
  if (req.method !== 'POST') return json({ error: 'method_not_allowed' }, 405);

  const supabaseUrl = Deno.env.get('SUPABASE_URL') ?? '';
  const serviceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? '';
  const anonKey = Deno.env.get('SUPABASE_ANON_KEY') ?? '';
  const cronSecret = Deno.env.get('CRON_SECRET') ?? '';
  const resendKey = Deno.env.get('RESEND_API_KEY') ?? '';
  const from = Deno.env.get('REMINDER_FROM') ?? 'CBAP Studio <onboarding@resend.dev>';
  const appUrl = Deno.env.get('APP_URL') ?? 'http://localhost:5173';

  if (!supabaseUrl || !serviceKey) return json({ error: 'Chưa cấu hình SUPABASE_URL / SUPABASE_SERVICE_ROLE_KEY' }, 500);

  const body = await req.json().catch(() => ({})) as { test?: boolean };

  // ---- Xác thực: cron (gửi cho tất cả) hoặc JWT của người dùng (chỉ gửi thử cho mình) ----
  let mode: 'cron' | 'self' = 'cron';
  let selfUserId: string | null = null;

  const providedSecret = req.headers.get('x-cron-secret') ?? '';
  if (cronSecret && providedSecret === cronSecret) {
    mode = 'cron';
  } else {
    const authHeader = req.headers.get('Authorization') ?? '';
    const token = authHeader.toLowerCase().startsWith('bearer ') ? authHeader.slice(7).trim() : '';
    if (!token || !anonKey) return json({ error: 'unauthorized' }, 401);
    const userClient = createClient(supabaseUrl, anonKey, {
      global: { headers: { Authorization: `Bearer ${token}` } },
    });
    const { data, error } = await userClient.auth.getUser(token);
    if (error || !data.user) return json({ error: 'unauthorized' }, 401);
    mode = 'self';
    selfUserId = data.user.id;
  }

  const admin = createClient(supabaseUrl, serviceKey);

  const query = admin
    .from('profiles')
    .select('id, email, display_name, timezone, reminder_enabled, reminder_email');
  const { data: profiles, error: profileError } = selfUserId
    ? await query.eq('id', selfUserId)
    : await query.eq('reminder_enabled', true);
  if (profileError) return json({ error: `Đọc profiles thất bại: ${profileError.message}` }, 500);

  const now = new Date();
  const summary = {
    mode,
    checked: 0,
    sent: 0,
    failed: 0,
    skippedStudied: 0,
    skippedOutsideWindow: 0,
    skippedAlreadySent: 0,
    skippedDisabled: 0,
    wouldSend: [] as string[],
  };

  for (const profile of (profiles ?? []) as ProfileRow[]) {
    summary.checked++;
    const recipient = profile.reminder_email || profile.email;
    const isTest = mode === 'self' && body.test === true;
    const tz = profile.timezone || 'Asia/Ho_Chi_Minh';

    let local: { dateISO: string; hour: number };
    try {
      local = localPartsInTz(now, tz);
    } catch {
      local = localPartsInTz(now, 'Asia/Ho_Chi_Minh');
    }

    if (!isTest) {
      if (!profile.reminder_enabled) { summary.skippedDisabled++; continue; }
      if (local.hour < 22) { summary.skippedOutsideWindow++; continue; }
    }

    if (!isTest) {
      const { data: act } = await admin
        .from('daily_activity')
        .select('attempts')
        .eq('user_id', profile.id)
        .eq('activity_date', local.dateISO)
        .maybeSingle();
      if ((act?.attempts ?? 0) > 0) { summary.skippedStudied++; continue; }

      // Giữ chỗ gửi trước bằng unique (user_id, local_date): nếu đã có log -> bỏ qua.
      const { error: logError } = await admin.from('reminder_logs').insert({
        user_id: profile.id,
        local_date: local.dateISO,
        recipient,
        status: 'pending',
      });
      if (logError) {
        if (logError.code === '23505') { summary.skippedAlreadySent++; continue; }
        return json({ error: `Ghi reminder_logs thất bại: ${logError.message}`, summary }, 500);
      }
    }

    if (!resendKey) {
      // Dry-run: xoá log giữ chỗ (nếu có) để lần chạy thật sau vẫn gửi được, và báo danh sách sẽ gửi.
      if (!isTest) {
        await admin.from('reminder_logs').delete()
          .eq('user_id', profile.id).eq('local_date', local.dateISO);
      }
      summary.wouldSend.push(recipient);
      continue;
    }

    const email = buildEmail(profile.display_name ?? '', appUrl);
    const res = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${resendKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ from, to: [recipient], subject: email.subject, html: email.html, text: email.text }),
    });

    if (!res.ok) {
      const detail = (await res.text().catch(() => '')).slice(0, 400);
      if (!isTest) {
        await admin.from('reminder_logs')
          .update({ status: 'failed', error_detail: detail || `HTTP ${res.status}` })
          .eq('user_id', profile.id).eq('local_date', local.dateISO);
      }
      summary.failed++;
      continue;
    }

    const sent = (await res.json().catch(() => ({}))) as { id?: string };
    if (!isTest) {
      await admin.from('reminder_logs')
        .update({ status: 'sent', provider_id: sent.id ?? null })
        .eq('user_id', profile.id).eq('local_date', local.dateISO);
    }
    summary.sent++;
  }

  return json({
    ...summary,
    ...(summary.wouldSend.length && !resendKey ? { reason: 'no_provider' } : {}),
  });
});
