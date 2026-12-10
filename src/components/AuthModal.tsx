import { useEffect, useState } from 'react';
import { isSupabaseConfigured, supabase, detectTimezone, todayLocalISO, type UserProfile } from '../lib/supabase';
import { Icon } from './Icon';

interface Props {
  open: boolean;
  onClose: () => void;
  profile: UserProfile | null;
  onProfileChange: (p: UserProfile | null) => void;
  studiedToday: boolean;
  todayAttempts: number;
}

const COMMON_ZONES = [
  'Asia/Ho_Chi_Minh', 'Asia/Bangkok', 'Asia/Singapore', 'Asia/Kuala_Lumpur',
  'Asia/Tokyo', 'Asia/Shanghai', 'Asia/Seoul', 'Asia/Kolkata',
  'Europe/London', 'Europe/Berlin', 'America/New_York', 'America/Los_Angeles',
  'Australia/Sydney', 'UTC',
];

export function AuthModal({ open, onClose, profile, onProfileChange, studiedToday, todayAttempts }: Props) {
  const [tab, setTab] = useState<'login' | 'register'>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);

  // Form cài đặt (khi đã đăng nhập)
  const [draftName, setDraftName] = useState('');
  const [draftTz, setDraftTz] = useState('Asia/Ho_Chi_Minh');
  const [draftReminderEmail, setDraftReminderEmail] = useState('');
  const [draftReminderOn, setDraftReminderOn] = useState(true);
  const [testing, setTesting] = useState(false);

  useEffect(() => {
    if (profile) {
      setDraftName(profile.display_name ?? '');
      setDraftTz(profile.timezone);
      setDraftReminderEmail(profile.reminder_email ?? profile.email);
      setDraftReminderOn(profile.reminder_enabled);
    }
  }, [profile?.id]); // eslint-disable-line react-hooks/exhaustive-deps

  if (!open) return null;

  const saveProfile = async (patch: Partial<UserProfile>) => {
    if (!supabase || !profile) return;
    const next = { ...profile, ...patch };
    onProfileChange(next);
    const { error } = await supabase.from('profiles').update(patch).eq('id', profile.id);
    if (error) {
      setErr(`Chưa lưu được cài đặt lên máy chủ: ${error.message}`);
      onProfileChange(profile);
    } else {
      setMsg('Đã lưu cài đặt nhắc học.');
      setErr(null);
    }
  };

  const handleAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!supabase) return;
    setBusy(true);
    setErr(null);
    setMsg(null);
    try {
      if (tab === 'login') {
        const { error } = await supabase.auth.signInWithPassword({ email, password });
        if (error) throw error;
        setMsg('Đăng nhập thành công. Tiến trình học của bạn sẽ được đồng bộ để nhắc qua email.');
        onClose();
      } else {
        const { data, error } = await supabase.auth.signUp({
          email,
          password,
          options: {
            data: {
              display_name: name.trim() || email.split('@')[0],
              timezone: detectTimezone(),
            },
          },
        });
        if (error) throw error;
        // Nếu project bật "Confirm email", session sẽ rỗng cho đến khi người dùng bấm link trong email.
        if (data.session) {
          setMsg('Đăng ký thành công và đã đăng nhập.');
          onClose();
        } else {
          setMsg('Đăng ký xong! Hãy mở email để xác nhận tài khoản, sau đó đăng nhập tại đây.');
          setTab('login');
        }
      }
    } catch (ex) {
      setErr(ex instanceof Error ? ex.message : 'Có lỗi, hãy thử lại.');
    } finally {
      setBusy(false);
    }
  };

  const handleTestReminder = async () => {
    if (!supabase) return;
    setTesting(true);
    setErr(null);
    setMsg(null);
    try {
      const { data, error } = await supabase.functions.invoke('send-reminders', { body: { test: true } });
      if (error) throw error;
      const d = data as { sent?: number; wouldSend?: number; reason?: string } | null;
      if (d?.reason === 'no_provider') {
        setMsg('Backend đã nhận yêu cầu và xác định bạn thuộc diện cần nhắc, nhưng chưa cấu hình nhà cung cấp email (Resend) trên máy chủ — xem README.');
      } else if ((d?.sent ?? 0) > 0) {
        setMsg('Đã gửi email nhắc học thử vào hộp thư của bạn. Kiểm tra cả mục Spam nếu chưa thấy.');
      } else {
        setMsg('Backend đã kiểm tra: ' + JSON.stringify(d ?? {}));
      }
    } catch (ex) {
      setErr(`Chưa gọi được Edge Function send-reminders (${ex instanceof Error ? ex.message : 'lỗi'}). Hãy deploy function theo README (supabase functions deploy send-reminders).`);
    } finally {
      setTesting(false);
    }
  };

  const handleSignOut = async () => {
    await supabase?.auth.signOut();
    onProfileChange(null);
    onClose();
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-card modal-card-wide" onClick={(e) => e.stopPropagation()} role="dialog" aria-modal="true" aria-label="Tài khoản và nhắc học qua email">
        <div className="flex items-start justify-between gap-3 text-left">
          <div>
            <h3 className="flex items-center gap-2 text-lg font-extrabold text-ink">
              <Icon name="bell" size={19} className="text-indigo-600" /> Nhắc học qua email
            </h3>
            <p className="mt-1 text-[13px] leading-relaxed text-slate-500">
              Sau 22h, hệ thống kiểm tra từng người: nếu hôm nay <strong>chưa học</strong> (chưa có hoạt động nào được ghi nhận) thì gửi một email nhắc.
              Đã học rồi thì không gửi. Mỗi người chỉ nhận tối đa 1 email/ngày.
            </p>
          </div>
          <button type="button" className="btn-ghost btn-ghost-sm shrink-0" onClick={onClose} aria-label="Đóng">
            <Icon name="x" size={15} />
          </button>
        </div>

        <div className="mt-4 text-left">
          <p className={`rounded-xl px-3.5 py-2.5 text-[13px] font-medium ring-1 ${studiedToday ? 'bg-emerald-50 text-emerald-800 ring-emerald-200' : 'bg-amber-50 text-amber-800 ring-amber-200'}`}>
            Trên thiết bị này: hôm nay ({todayLocalISO()}) bạn {studiedToday ? `đã học (${todayAttempts} lượt)` : 'chưa có hoạt động nào'}.
          </p>
        </div>

        {!isSupabaseConfigured ? (
          <div className="mt-4 rounded-2xl bg-slate-50 p-4 text-left ring-1 ring-slate-200">
            <p className="font-bold text-ink">Chưa cấu hình backend (đang chạy chế độ offline 1 người dùng)</p>
            <p className="mt-1.5 text-[13px] leading-relaxed text-slate-600">
              Để bật đăng nhập + nhắc email cho nhiều người, hãy tạo Supabase project free, dán SQL trong{' '}
              <code className="font-mono text-[12px]">supabase/schema.sql</code>, đặt biến{' '}
              <code className="font-mono text-[12px]">VITE_SUPABASE_URL</code> và{' '}
              <code className="font-mono text-[12px]">VITE_SUPABASE_ANON_KEY</code>, rồi deploy Edge Function{' '}
              <code className="font-mono text-[12px]">send-reminders</code> kèm Resend API key. Hướng dẫn từng bước ở README mục
              “Backend &amp; email nhắc học”.
            </p>
            <p className="mt-2 text-[13px] text-slate-500">Bạn vẫn học bình thường được ngay bây giờ — tiến trình lưu trên thiết bị này.</p>
          </div>
        ) : profile ? (
          <div className="mt-4 space-y-4 text-left">
            <div className="rounded-2xl bg-indigo-50 p-4 ring-1 ring-indigo-100">
              <p className="text-sm text-slate-600">Đang đăng nhập</p>
              <p className="font-bold text-ink">{profile.email}</p>
            </div>

            <label className="block text-sm font-semibold text-ink">
              Tên hiển thị (để email nhắc gọi tên bạn)
              <input className="input-control mt-1 w-full" value={draftName} onChange={(e) => setDraftName(e.target.value)} placeholder="VD: Linh" />
            </label>

            <label className="block text-sm font-semibold text-ink">
              Múi giờ của bạn (22h tính theo múi giờ này)
              <input className="input-control mt-1 w-full" value={draftTz} onChange={(e) => setDraftTz(e.target.value)} list="tz-list" />
              <datalist id="tz-list">
                {COMMON_ZONES.map((z) => <option key={z} value={z} />)}
              </datalist>
              <span className="mt-1 block text-xs font-normal text-slate-400">Máy này nhận diện: {detectTimezone()}</span>
            </label>

            <label className="block text-sm font-semibold text-ink">
              Email nhận nhắc
              <input className="input-control mt-1 w-full" value={draftReminderEmail} onChange={(e) => setDraftReminderEmail(e.target.value)} type="email" />
            </label>

            <label className="flex cursor-pointer items-center gap-2.5 text-sm font-semibold text-ink">
              <input
                type="checkbox"
                className="h-5 w-5 accent-indigo-600"
                checked={draftReminderOn}
                onChange={(e) => setDraftReminderOn(e.target.checked)}
              />
              Bật nhắc học sau 22h (chỉ khi hôm đó chưa học)
            </label>

            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                className="btn-primary"
                onClick={() => void saveProfile({ display_name: draftName.trim() || null, timezone: draftTz.trim() || 'Asia/Ho_Chi_Minh', reminder_email: draftReminderEmail.trim() || profile.email, reminder_enabled: draftReminderOn })}
              >
                <Icon name="save" size={15} /> Lưu cài đặt
              </button>
              <button type="button" className="btn-ghost" onClick={() => void handleTestReminder()} disabled={testing}>
                <Icon name="mail" size={15} /> {testing ? 'Đang gửi thử…' : 'Gửi thử email nhắc cho tôi'}
              </button>
              <button type="button" className="btn-ghost" onClick={() => void handleSignOut()}>
                Đăng xuất
              </button>
            </div>
          </div>
        ) : (
          <form className="mt-4 text-left" onSubmit={handleAuth}>
            <div className="segmented mb-4" role="tablist" aria-label="Đăng nhập hoặc đăng ký">
              <button type="button" className={tab === 'login' ? 'seg-on' : ''} onClick={() => setTab('login')}>Đăng nhập</button>
              <button type="button" className={tab === 'register' ? 'seg-on' : ''} onClick={() => setTab('register')}>Đăng ký</button>
            </div>
            <label className="block text-sm font-semibold text-ink">
              Email
              <input className="input-control mt-1 w-full" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="ban@example.com" autoComplete="email" />
            </label>
            {tab === 'register' && (
              <label className="mt-3 block text-sm font-semibold text-ink">
                Tên hiển thị (để email nhắc gọi tên bạn)
                <input className="input-control mt-1 w-full" value={name} onChange={(e) => setName(e.target.value)} placeholder="VD: Linh" autoComplete="name" />
              </label>
            )}
            <label className="mt-3 block text-sm font-semibold text-ink">
              Mật khẩu
              <input className="input-control mt-1 w-full" type="password" required minLength={6} value={password} onChange={(e) => setPassword(e.target.value)} placeholder="Ít nhất 6 ký tự" autoComplete={tab === 'login' ? 'current-password' : 'new-password'} />
            </label>
            <button type="submit" className="btn-primary mt-4 w-full justify-center" disabled={busy}>
              {busy ? 'Đang xử lý…' : tab === 'login' ? 'Đăng nhập' : 'Tạo tài khoản'}
            </button>
            <p className="mt-2.5 text-xs leading-relaxed text-slate-400">
              Đăng nhập để hoạt động học hôm nay được đồng bộ lên máy chủ — chỉ khi đó hệ thống 22h mới biết bạn đã học trên thiết bị này hay thiết bị khác.
            </p>
          </form>
        )}

        {msg && <p className="mt-4 rounded-xl bg-emerald-50 px-3.5 py-2.5 text-left text-[13px] font-medium text-emerald-800 ring-1 ring-emerald-200">{msg}</p>}
        {err && <p className="mt-4 rounded-xl bg-rose-50 px-3.5 py-2.5 text-left text-[13px] font-medium text-rose-700 ring-1 ring-rose-200">{err}</p>}
      </div>
    </div>
  );
}
