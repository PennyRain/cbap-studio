import { useEffect, useMemo, useRef, useState } from 'react';
import type { Mode } from './types';
import { PACKS, getPack } from './data/packs';
import { useStudyStore } from './lib/store';
import { hashString, shuffle } from './lib/text';
import { isSupabaseConfigured, supabase, todayLocalISO, type UserProfile, detectTimezone } from './lib/supabase';
import { makeRecordStudy } from './lib/activity';
import { Icon, type IconName } from './components/Icon';
import { EmptyPool } from './components/ui';
import { AuthModal } from './components/AuthModal';
import { QuizMode } from './modes/QuizMode';
import { ClozeMode } from './modes/ClozeMode';
import { TranslateMode } from './modes/TranslateMode';
import { ListenMode } from './modes/ListenMode';
import { SpeakMode } from './modes/SpeakMode';

const MODES: { key: Mode; label: string; desc: string; icon: IconName }[] = [
  { key: 'quiz', label: 'Trắc nghiệm', desc: 'Làm như đề thật, xem giải thích & mã tham chiếu', icon: 'list' },
  { key: 'cloze', label: 'Điền khuyết', desc: 'Che từ khoá ngẫu nhiên — tự điền từ vựng', icon: 'pen' },
  { key: 'translate', label: 'Dịch câu', desc: 'Tự dịch EN↔VI, đối chiếu & lưu bản dịch của bạn', icon: 'globe' },
  { key: 'listen', label: 'Nghe hiểu', desc: 'Ẩn chữ, nghe câu hỏi rồi trả lời / chép chính tả', icon: 'ear' },
  { key: 'speak', label: 'Đọc to', desc: 'Speech-to-text chấm % khớp từng từ bạn đọc', icon: 'mic' },
];

type CountSel = '10' | '20' | '50' | 'all';

export default function App() {
  const [store, update] = useStudyStore();
  const [mode, setMode] = useState<Mode>('quiz');

  // Tài khoản (tuỳ chọn — chưa cấu hình Supabase thì vẫn học offline)
  const [userId, setUserId] = useState<string | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [authOpen, setAuthOpen] = useState(false);

  useEffect(() => {
    if (!supabase) return;
    let cancelled = false;

    const loadProfile = async (uid: string, email: string) => {
      if (!supabase) return;
      const { data } = await supabase.from('profiles').select('*').eq('id', uid).maybeSingle();
      if (cancelled) return;
      if (data) {
        setProfile(data as UserProfile);
        return;
      }
      // Trigger handle_new_user() thường đã tạo sẵn; đây là lưới an toàn khi trigger chưa kịp/chưa bật.
      const fallback: UserProfile = {
        id: uid,
        email,
        display_name: email.split('@')[0] ?? null,
        timezone: detectTimezone(),
        reminder_enabled: true,
        reminder_email: email,
      };
      await supabase.from('profiles').upsert(fallback, { onConflict: 'id', ignoreDuplicates: true });
      const { data: again } = await supabase.from('profiles').select('*').eq('id', uid).maybeSingle();
      if (!cancelled) setProfile((again as UserProfile) ?? fallback);
    };

    void supabase.auth.getSession().then(({ data }) => {
      const user = data.session?.user;
      setUserId(user?.id ?? null);
      if (user) void loadProfile(user.id, user.email ?? '');
    });
    const { data: sub } = supabase.auth.onAuthStateChange((_event, session) => {
      const user = session?.user;
      setUserId(user?.id ?? null);
      if (user) void loadProfile(user.id, user.email ?? '');
      else setProfile(null);
    });
    return () => {
      cancelled = true;
      sub.subscription.unsubscribe();
    };
  }, []);

  const recordStudy = makeRecordStudy(update, userId);
  const todayAttempts = store.activityDays?.[todayLocalISO()]?.attempts ?? 0;

  // Bộ câu hỏi đang chọn (lưu trong store để mở lại đúng bộ)
  const pack = getPack(store.selectedPack ?? 'cbap');
  const switchPack = (packId: string) => {
    update((s) => ({ ...s, selectedPack: packId }));
    setDomain('all');
    setQuery('');
    setRangeFrom('');
    setRangeTo('');
    setOnlyWrong(false);
    setSeed((s) => s + 1);
  };

  // Bộ lọc phiên học
  const [domain, setDomain] = useState<string>('all');
  const [rangeFrom, setRangeFrom] = useState('');
  const [rangeTo, setRangeTo] = useState('');
  const [query, setQuery] = useState('');
  const [onlyWrong, setOnlyWrong] = useState(false);
  const [shuffleOn, setShuffleOn] = useState(true);
  const [countSel, setCountSel] = useState<CountSel>('20');
  const [seed, setSeed] = useState(1);

  const stageRef = useRef<HTMLDivElement>(null);

  const domains = useMemo(() => {
    const map = new Map<string, { label: string; count: number }>();
    for (const q of pack.questions) {
      const cur = map.get(q.domainKey) ?? { label: q.domainLabel, count: 0 };
      cur.count++;
      map.set(q.domainKey, cur);
    }
    return [...map.entries()]
      .map(([key, v]) => ({ key, ...v }))
      .sort((a, b) => {
        if (a.key === 'unknown') return 1;
        if (b.key === 'unknown') return -1;
        return a.label.localeCompare(b.label, 'vi');
      });
  }, [pack]);

  const packIds = useMemo(() => new Set(pack.questions.map((q) => q.id)), [pack]);
  const packAnswered = useMemo(
    () => Object.keys(store.quiz).filter((id) => packIds.has(Number(id))).length,
    [store.quiz, packIds],
  );
  const packWrongIds = useMemo(
    () =>
      new Set(
        Object.entries(store.quiz)
          .filter(([id, r]) => !r.correct && packIds.has(Number(id)))
          .map(([id]) => Number(id)),
      ),
    [store.quiz, packIds],
  );

  const baseFiltered = useMemo(() => {
    const from = rangeFrom.trim() ? Number(rangeFrom) : null;
    const to = rangeTo.trim() ? Number(rangeTo) : null;
    const qLower = query.trim().toLowerCase();
    return pack.questions.filter((q) => {
      if (domain !== 'all' && q.domainKey !== domain) return false;
      if (from !== null && q.id < from) return false;
      if (to !== null && q.id > to) return false;
      if (onlyWrong && !packWrongIds.has(q.id)) return false;
      if (qLower) {
        const hay = `${q.id} ${q.questionEn} ${q.questionVi} ${q.contextEn ?? ''}`.toLowerCase();
        if (!hay.includes(qLower)) return false;
      }
      return true;
    });
  }, [pack, domain, rangeFrom, rangeTo, query, onlyWrong, packWrongIds]);

  const pool = useMemo(() => {
    let usable = baseFiltered;
    if (mode === 'quiz' || mode === 'listen') {
      usable = usable.filter((q) => q.options.length >= 2 && q.answer);
    } else if (mode === 'cloze') {
      usable = usable.filter((q) => q.questionEn.trim().split(/\s+/).length >= 6);
    }
    const ordered = shuffleOn
      ? shuffle(usable, hashString(`${pack.id}:${mode}:${seed}:${domain}:${rangeFrom}-${rangeTo}:${query}:${onlyWrong}`))
      : [...usable].sort((a, b) => a.id - b.id);
    return countSel === 'all' ? ordered : ordered.slice(0, Number(countSel));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [baseFiltered, mode, seed, shuffleOn, countSel]);

  const poolKey = `${pack.id}-${mode}-${seed}-${hashString(pool.map((q) => q.id).join(',')).toString(36)}`;

  const speakValues = Object.values(store.speakBest);
  const speakAvg = speakValues.length ? Math.round(speakValues.reduce((a, b) => a + b, 0) / speakValues.length) : null;
  const totalQuestions = PACKS.reduce((sum, p) => sum + p.questions.length, 0);
  const needsReviewCount = pack.questions.filter((q) => q.needsReview).length;

  const newSession = (scroll = true) => {
    setSeed((s) => s + 1);
    if (scroll) stageRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const resetFilters = () => {
    setDomain('all');
    setRangeFrom('');
    setRangeTo('');
    setQuery('');
    setOnlyWrong(false);
    newSession(false);
  };

  const switchMode = (m: Mode) => {
    setMode(m);
    newSession(false);
  };

  return (
    <div className="min-h-screen">
      {/* Header */}
      <header className="sticky top-0 z-40 border-b border-slate-200/70 bg-white/80 backdrop-blur-md">
        <div className="mx-auto flex max-w-5xl items-center gap-2.5 px-4 py-3">
          <span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br ${pack.gradient} text-white shadow-lg`}>
            <Icon name="layers" size={20} />
          </span>
          <span className="min-w-0">
            <span className="block truncate text-[17px] leading-tight font-extrabold tracking-tight text-ink">CBAP Studio</span>
            <span className="block truncate text-xs font-medium text-slate-500">Học ngoại ngữ qua câu hỏi trắc nghiệm</span>
          </span>
          <span className="ml-auto flex shrink-0 items-center gap-2">
            <span className="badge badge-ref hide-below-md">{pack.questions.length} câu · {pack.nameVi}</span>
            <span className="badge badge-domain hide-below-sm">{packAnswered} đã làm</span>
            {speakAvg !== null && <span className="badge badge-answer hide-below-lg">Đọc to TB {speakAvg}%</span>}
            <button
              type="button"
              className="btn-ghost btn-ghost-sm"
              onClick={() => setAuthOpen(true)}
              title={isSupabaseConfigured ? 'Tài khoản & nhắc học qua email' : 'Bật nhắc học qua email (chưa cấu hình backend)'}
            >
              <Icon name="bell" size={15} />
              <span className="hidden xs:inline sm:inline">
                {profile ? (profile.display_name || profile.email.split('@')[0]) : 'Nhắc email'}
              </span>
            </button>
          </span>
        </div>
      </header>

      <main className="mx-auto max-w-5xl px-4 pb-[max(4rem,env(safe-area-inset-bottom))]">
        {/* Hero gọn */}
        <section className="pt-7 pb-5 text-center sm:text-left">
          <h1 className="text-[26px] leading-tight font-black tracking-tight text-ink sm:text-[34px]">
            Học qua câu hỏi, <span className="bg-gradient-to-r from-indigo-600 to-violet-500 bg-clip-text text-transparent">nhớ như chơi</span>
          </h1>
          <p className="mx-auto mt-2 max-w-2xl text-[15px] leading-relaxed text-slate-600 sm:mx-0">
            Chọn bộ câu hỏi — <strong className="text-ink">CBAP, Y học, Tiếng Anh đời sống hay IELTS</strong> — rồi luyện bằng
            trắc nghiệm, điền khuyết, dịch câu, nghe hiểu và đọc to. Tiến độ học hôm nay được ghi nhận để nhắc qua email nếu bạn quên.
          </p>

          <div className="mt-5 grid grid-cols-2 gap-2.5 lg:grid-cols-4">
            <button type="button" className="card p-3.5 text-left transition hover:-translate-y-0.5" onClick={() => switchMode('quiz')}>
              <span className="block text-[11px] font-bold tracking-wide text-slate-400 uppercase">Đã làm ({pack.nameVi})</span>
              <span className="mt-0.5 block text-xl font-extrabold text-ink">{packAnswered}<span className="text-sm font-semibold text-slate-400">/{pack.questions.length}</span></span>
            </button>
            <button
              type="button"
              className="card p-3.5 text-left transition hover:-translate-y-0.5"
              onClick={() => { setOnlyWrong((v) => !v); newSession(false); }}
              title="Bật/tắt lọc chỉ các câu đã làm sai"
            >
              <span className="block text-[11px] font-bold tracking-wide text-slate-400 uppercase">Câu sai cần ôn {onlyWrong ? '· đang lọc' : ''}</span>
              <span className="mt-0.5 block text-xl font-extrabold text-amber-600">{packWrongIds.size}</span>
            </button>
            <button type="button" className="card p-3.5 text-left transition hover:-translate-y-0.5" onClick={() => switchMode('speak')}>
              <span className="block text-[11px] font-bold tracking-wide text-slate-400 uppercase">Điểm đọc to (TB tốt nhất)</span>
              <span className="mt-0.5 block text-xl font-extrabold text-emerald-600">{speakAvg !== null ? `${speakAvg}%` : '—'}</span>
            </button>
            <button type="button" className="card p-3.5 text-left transition hover:-translate-y-0.5" onClick={() => switchMode('translate')}>
              <span className="block text-[11px] font-bold tracking-wide text-slate-400 uppercase">Hôm nay đã học (lượt)</span>
              <span className="mt-0.5 block text-xl font-extrabold text-indigo-600">{todayAttempts}</span>
            </button>
          </div>
        </section>

        {/* Chọn bộ câu hỏi */}
        <section aria-label="Chọn bộ câu hỏi">
          <h2 className="mb-2.5 text-sm font-extrabold tracking-wide text-slate-500 uppercase">1 · Chọn bộ câu hỏi</h2>
          <div className="grid grid-cols-2 gap-2.5 lg:grid-cols-4">
            {PACKS.map((p) => {
              const active = pack.id === p.id;
              return (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => switchPack(p.id)}
                  aria-pressed={active}
                  className={`rounded-3xl border p-3.5 text-left transition ${
                    active
                      ? `border-transparent bg-gradient-to-br ${p.gradient} text-white shadow-lg`
                      : 'card hover:-translate-y-0.5 hover:border-indigo-300'
                  }`}
                >
                  <span className={`mb-2 flex h-9 w-9 items-center justify-center rounded-xl ${active ? 'bg-white/20 text-white' : 'bg-indigo-50 text-indigo-600'}`}>
                    <Icon name={p.icon} size={18} />
                  </span>
                  <span className={`block text-[15px] font-extrabold ${active ? 'text-white' : 'text-ink'}`}>{p.nameVi}</span>
                  <span className={`mt-0.5 block text-xs leading-snug ${active ? 'text-white/85' : 'text-slate-500'}`}>{p.desc}</span>
                  <span className={`mt-2 inline-block rounded-full px-2 py-0.5 text-[11px] font-bold ${active ? 'bg-white/20 text-white' : 'bg-slate-100 text-slate-600'}`}>
                    {p.questions.length} câu
                  </span>
                </button>
              );
            })}
          </div>
          {pack.disclaimer && (
            <p className="mt-2.5 rounded-2xl bg-rose-50 px-4 py-2.5 text-[13px] font-medium text-rose-700 ring-1 ring-rose-200">
              {pack.disclaimer}
            </p>
          )}
        </section>

        {/* Tabs chế độ */}
        <section aria-label="Chọn chế độ luyện" className="mt-6">
          <h2 className="mb-2.5 text-sm font-extrabold tracking-wide text-slate-500 uppercase">2 · Chọn cách học</h2>
          <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-5">
            {MODES.map((m, i) => {
              const active = mode === m.key;
              return (
                <button
                  key={m.key}
                  type="button"
                  onClick={() => switchMode(m.key)}
                  aria-pressed={active}
                  className={`${i === MODES.length - 1 ? 'col-span-2 sm:col-span-1' : ''} rounded-3xl border p-3.5 text-left transition ${
                    active
                      ? 'border-indigo-500 bg-gradient-to-b from-indigo-600 to-violet-600 text-white shadow-lg shadow-indigo-600/30'
                      : 'card hover:-translate-y-0.5 hover:border-indigo-300'
                  }`}
                >
                  <span className={`mb-2 flex h-9 w-9 items-center justify-center rounded-xl ${active ? 'bg-white/20 text-white' : 'bg-indigo-50 text-indigo-600'}`}>
                    <Icon name={m.icon} size={18} />
                  </span>
                  <span className={`block text-[15px] font-extrabold ${active ? 'text-white' : 'text-ink'}`}>{m.label}</span>
                  <span className={`mt-0.5 block text-xs leading-snug ${active ? 'text-indigo-100' : 'text-slate-500'}`}>{m.desc}</span>
                </button>
              );
            })}
          </div>
        </section>

        {/* Bộ lọc phiên */}
        <section className="card mt-4 p-4" aria-label="Bộ lọc câu hỏi">
          <h2 className="mb-3 text-sm font-extrabold tracking-wide text-slate-500 uppercase">3 · Tuỳ chỉnh phiên học</h2>
          <div className="flex flex-wrap items-end gap-2.5">
            <label className="flex min-w-[170px] flex-1 basis-full flex-col gap-1 text-xs font-bold text-slate-500 sm:basis-auto">
              Chủ đề trong bộ {pack.nameVi}
              <select className="input-control w-full" value={domain} onChange={(e) => setDomain(e.target.value)}>
                <option value="all">Tất cả chủ đề</option>
                {domains.map((d) => (
                  <option key={d.key} value={d.key}>
                    {d.label === 'Chưa phân loại' ? 'Chưa phân loại (nguồn không ghi mã)' : d.label} ({d.count})
                  </option>
                ))}
              </select>
            </label>

            <label className="flex min-w-[170px] flex-1 basis-full flex-col gap-1 text-xs font-bold text-slate-500 sm:basis-auto">
              Tìm kiếm (EN/VI/mã câu)
              <input
                className="input-control w-full"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="VD: stakeholder, sốt, 42…"
              />
            </label>

            <span className="flex flex-col gap-1 text-xs font-bold text-slate-500">
              Khoảng mã câu
              <span className="flex items-center gap-1.5">
                <input className="input-control w-[78px] text-center" inputMode="numeric" value={rangeFrom} onChange={(e) => setRangeFrom(e.target.value.replace(/[^\d]/g, ''))} placeholder="Từ" aria-label="Từ mã câu" />
                <span className="text-slate-400">–</span>
                <input className="input-control w-[78px] text-center" inputMode="numeric" value={rangeTo} onChange={(e) => setRangeTo(e.target.value.replace(/[^\d]/g, ''))} placeholder="Đến" aria-label="Đến mã câu" />
              </span>
            </span>

            <label className="flex flex-col gap-1 text-xs font-bold text-slate-500">
              Số câu / phiên
              <select className="input-control" value={countSel} onChange={(e) => setCountSel(e.target.value as CountSel)}>
                <option value="10">10 câu</option>
                <option value="20">20 câu</option>
                <option value="50">50 câu</option>
                <option value="all">Tất cả khớp lọc</option>
              </select>
            </label>

            <label className="flex min-h-[44px] cursor-pointer items-center gap-2 text-sm font-semibold text-slate-700">
              <input type="checkbox" className="h-5 w-5 accent-indigo-600" checked={shuffleOn} onChange={(e) => setShuffleOn(e.target.checked)} />
              Trộn câu
            </label>
            <label className={`flex min-h-[44px] cursor-pointer items-center gap-2 text-sm font-semibold ${onlyWrong ? 'text-amber-700' : 'text-slate-700'}`}>
              <input type="checkbox" className="h-5 w-5 accent-amber-500" checked={onlyWrong} onChange={(e) => setOnlyWrong(e.target.checked)} />
              Chỉ câu sai ({packWrongIds.size})
            </label>

            <button type="button" className="btn-primary ml-auto w-full sm:w-auto sm:justify-center" onClick={() => newSession(true)}>
              <Icon name="refresh" size={15} /> Tạo bộ mới
            </button>
          </div>
          <p className="mt-2.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-400">
            <span>
              Bộ hiện tại: <strong className="text-slate-600">{pool.length} câu</strong> · {MODES.find((m) => m.key === mode)?.label} · {pack.nameVi}
              {(mode === 'quiz' || mode === 'listen') && needsReviewCount > 0 ? ` (đã loại ${needsReviewCount} câu thiếu lựa chọn ở nguồn)` : ''}
            </span>
            {(domain !== 'all' || query || rangeFrom || rangeTo || onlyWrong) && (
              <button type="button" className="font-bold text-indigo-600 hover:underline" onClick={resetFilters}>
                Xoá bộ lọc
              </button>
            )}
          </p>
        </section>

        {/* Sân khấu luyện tập */}
        <div ref={stageRef} className="mt-5 scroll-mt-24">
          {pool.length === 0 ? (
            <EmptyPool onReset={resetFilters} />
          ) : mode === 'quiz' ? (
            <QuizMode key={poolKey} pool={pool} store={store} update={update} onStudy={recordStudy} />
          ) : mode === 'cloze' ? (
            <ClozeMode key={poolKey} pool={pool} store={store} update={update} onStudy={recordStudy} />
          ) : mode === 'translate' ? (
            <TranslateMode key={poolKey} pool={pool} store={store} update={update} onStudy={recordStudy} />
          ) : mode === 'listen' ? (
            <ListenMode key={poolKey} pool={pool} store={store} update={update} onStudy={recordStudy} />
          ) : (
            <SpeakMode key={poolKey} pool={pool} store={store} update={update} onStudy={recordStudy} />
          )}
        </div>

        {/* Ghi chú minh bạch */}
        <section className="mt-10 grid gap-3 md:grid-cols-3">
          <div className="card p-4">
            <h3 className="flex items-center gap-2 text-sm font-extrabold text-ink"><Icon name="globe" size={16} className="text-indigo-600" /> Dữ liệu & bản dịch</h3>
            <p className="mt-1.5 text-[13px] leading-relaxed text-slate-600">
              {totalQuestions} câu của {PACKS.length} bộ: CBAP nhập từ Google Sheets của bản gốc; Y học/Đời sống/IELTS là câu tự soạn trong repo
              (<code className="font-mono text-[12px]">src/data/</code>). Bản dịch VI của CBAP là máy dịch đã chuẩn hoá thuật ngữ — hãy dùng nút
              “Dịch khó hiểu” và lưu bản dịch của bạn ở chế độ Dịch câu. Câu thiếu dữ liệu nguồn được gắn nhãn thay vì tự ý sửa.
            </p>
          </div>
          <div className="card p-4">
            <h3 className="flex items-center gap-2 text-sm font-extrabold text-ink"><Icon name="bell" size={16} className="text-amber-600" /> Nhắc học sau 22h qua email</h3>
            <p className="mt-1.5 text-[13px] leading-relaxed text-slate-600">
              Mỗi lượt học được ghi vào hoạt động theo ngày của tài khoản bạn. Sau 22h theo múi giờ của từng người, hệ thống chỉ gửi email cho
              người hôm nay <strong>chưa có lượt nào</strong>, tối đa 1 email/ngày. Bấm nút chuông ở đầu trang để đăng nhập và bật/tắt nhắc —
              cần cấu hình Supabase + Resend free theo README nếu nút này báo chưa cấu hình.
            </p>
          </div>
          <div className="card p-4">
            <h3 className="flex items-center gap-2 text-sm font-extrabold text-ink"><Icon name="mic" size={16} className="text-emerald-600" /> Giọng nói cần Chrome/Edge</h3>
            <p className="mt-1.5 text-[13px] leading-relaxed text-slate-600">
              Đọc mẫu dùng giọng đọc của trình duyệt; chấm đọc dùng SpeechRecognition — chỉ Chrome/Edge hỗ trợ, cần micro, mạng và HTTPS/localhost.
              Firefox hiện ô gõ dự phòng. Âm thanh không được lưu lại bởi ứng dụng.
            </p>
          </div>
        </section>

        <footer className="mt-8 text-center text-xs leading-relaxed text-slate-400">
          CBAP Studio — dự án học tập cá nhân. BABOK® là thương hiệu của IIBA; IELTS là thương hiệu của Cambridge/IDP/British Council — ứng dụng này không thuộc các tổ chức đó.
          <br />
          Gợi ý học: mỗi ngày 1 phiên 20 câu + 5 câu điền khuyết + 5 câu đọc to cùng một chủ đề sẽ nhớ lâu hơn chỉ đọc giải thích.
        </footer>
      </main>

      <AuthModal
        open={authOpen}
        onClose={() => setAuthOpen(false)}
        profile={profile}
        onProfileChange={setProfile}
        studiedToday={todayAttempts > 0}
        todayAttempts={todayAttempts}
      />
    </div>
  );
}
