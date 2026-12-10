import { useMemo, useRef, useState } from 'react';
import type { Mode, Question } from './types';
import rawQuestions from './data/questions.json';
import { useStudyStore } from './lib/store';
import { hashString, shuffle } from './lib/text';
import { Icon, type IconName } from './components/Icon';
import { EmptyPool } from './components/ui';
import { QuizMode } from './modes/QuizMode';
import { ClozeMode } from './modes/ClozeMode';
import { TranslateMode } from './modes/TranslateMode';
import { ListenMode } from './modes/ListenMode';
import { SpeakMode } from './modes/SpeakMode';

const QUESTIONS = rawQuestions as Question[];

const MODES: { key: Mode; label: string; desc: string; icon: IconName }[] = [
  { key: 'quiz', label: 'Trắc nghiệm', desc: 'Làm như đề thật, xem giải thích & BABOK ref', icon: 'list' },
  { key: 'cloze', label: 'Điền khuyết', desc: 'Che từ khoá ngẫu nhiên — tự điền từ vựng BA', icon: 'pen' },
  { key: 'translate', label: 'Dịch câu', desc: 'Tự dịch EN↔VI, đối chiếu & lưu bản dịch của bạn', icon: 'globe' },
  { key: 'listen', label: 'Nghe hiểu', desc: 'Ẩn chữ, nghe câu hỏi rồi trả lời / chép chính tả', icon: 'ear' },
  { key: 'speak', label: 'Đọc to', desc: 'Speech-to-text chấm % khớp từng từ bạn đọc', icon: 'mic' },
];

type CountSel = '10' | '20' | '50' | 'all';

export default function App() {
  const [store, update] = useStudyStore();
  const [mode, setMode] = useState<Mode>('quiz');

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
    for (const q of QUESTIONS) {
      const cur = map.get(q.domainKey) ?? { label: q.domainLabel, count: 0 };
      cur.count++;
      map.set(q.domainKey, cur);
    }
    return [...map.entries()]
      .map(([key, v]) => ({ key, ...v }))
      .sort((a, b) => {
        if (a.key === 'unknown') return 1;
        if (b.key === 'unknown') return -1;
        return Number(a.key) - Number(b.key);
      });
  }, []);

  const wrongIds = useMemo(
    () => new Set(Object.entries(store.quiz).filter(([, r]) => !r.correct).map(([id]) => Number(id))),
    [store.quiz],
  );

  const baseFiltered = useMemo(() => {
    const from = rangeFrom.trim() ? Number(rangeFrom) : null;
    const to = rangeTo.trim() ? Number(rangeTo) : null;
    const qLower = query.trim().toLowerCase();
    return QUESTIONS.filter((q) => {
      if (domain !== 'all' && q.domainKey !== domain) return false;
      if (from !== null && q.id < from) return false;
      if (to !== null && q.id > to) return false;
      if (onlyWrong && !wrongIds.has(q.id)) return false;
      if (qLower) {
        const hay = `${q.id} ${q.questionEn} ${q.questionVi}`.toLowerCase();
        if (!hay.includes(qLower)) return false;
      }
      return true;
    });
  }, [domain, rangeFrom, rangeTo, query, onlyWrong, wrongIds]);

  const pool = useMemo(() => {
    let usable = baseFiltered;
    if (mode === 'quiz' || mode === 'listen') {
      usable = usable.filter((q) => q.options.length >= 2 && q.answer);
    } else if (mode === 'cloze') {
      usable = usable.filter((q) => q.questionEn.trim().split(/\s+/).length >= 6);
    }
    const ordered = shuffleOn
      ? shuffle(usable, hashString(`${mode}:${seed}:${domain}:${rangeFrom}-${rangeTo}:${query}:${onlyWrong}`))
      : [...usable].sort((a, b) => a.id - b.id);
    return countSel === 'all' ? ordered : ordered.slice(0, Number(countSel));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [baseFiltered, mode, seed, shuffleOn, countSel]);

  const poolKey = `${mode}-${seed}-${hashString(pool.map((q) => q.id).join(',')).toString(36)}`;

  const answeredCount = Object.keys(store.quiz).length;
  const flaggedCount = Object.values(store.flaggedVi).filter(Boolean).length;
  const speakValues = Object.values(store.speakBest);
  const speakAvg = speakValues.length ? Math.round(speakValues.reduce((a, b) => a + b, 0) / speakValues.length) : null;
  const needsReviewCount = QUESTIONS.filter((q) => q.needsReview).length;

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
        <div className="mx-auto flex max-w-5xl items-center gap-3 px-4 py-3">
          <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-gradient-to-br from-indigo-600 to-violet-600 text-white shadow-lg shadow-indigo-600/30">
            <Icon name="layers" size={20} />
          </span>
          <span>
            <span className="block text-[17px] leading-tight font-extrabold tracking-tight text-ink">CBAP Studio</span>
            <span className="block text-xs font-medium text-slate-500">Học CBAP bằng tiếng Anh · 5 chế độ luyện</span>
          </span>
          <span className="ml-auto hidden items-center gap-2 sm:flex">
            <span className="badge badge-ref">249 câu hỏi</span>
            <span className="badge badge-domain">{answeredCount} đã làm</span>
            {speakAvg !== null && <span className="badge badge-answer">Đọc to TB {speakAvg}%</span>}
          </span>
        </div>
      </header>

      <main className="mx-auto max-w-5xl px-4 pb-16">
        {/* Hero gọn */}
        <section className="pt-8 pb-6 text-center sm:text-left">
          <h1 className="text-[28px] leading-tight font-black tracking-tight text-ink sm:text-[34px]">
            Luyện CBAP, <span className="bg-gradient-to-r from-indigo-600 to-violet-500 bg-clip-text text-transparent">đồng thời luyện tiếng Anh</span>
          </h1>
          <p className="mx-auto mt-2 max-w-2xl text-[15px] leading-relaxed text-slate-600 sm:mx-0">
            Không chỉ chọn đáp án: hãy <strong className="text-ink">điền khuyết từ khoá</strong>, <strong className="text-ink">tự dịch câu</strong>,
            <strong className="text-ink"> nghe và trả lời</strong>, rồi <strong className="text-ink">đọc to để máy chấm phát âm</strong> — tất cả trên cùng một bộ câu hỏi song ngữ.
          </p>

          <div className="mt-5 grid grid-cols-2 gap-2.5 sm:grid-cols-4">
            <button type="button" className="card p-3.5 text-left transition hover:-translate-y-0.5" onClick={() => switchMode('quiz')}>
              <span className="block text-[11px] font-bold tracking-wide text-slate-400 uppercase">Đã làm trắc nghiệm</span>
              <span className="mt-0.5 block text-xl font-extrabold text-ink">{answeredCount}<span className="text-sm font-semibold text-slate-400">/249</span></span>
            </button>
            <button
              type="button"
              className="card p-3.5 text-left transition hover:-translate-y-0.5"
              onClick={() => { setOnlyWrong((v) => !v); newSession(false); }}
              title="Bật/tắt lọc chỉ các câu đã làm sai"
            >
              <span className="block text-[11px] font-bold tracking-wide text-slate-400 uppercase">Câu sai cần ôn {onlyWrong ? '· đang lọc' : ''}</span>
              <span className="mt-0.5 block text-xl font-extrabold text-amber-600">{wrongIds.size}</span>
            </button>
            <button type="button" className="card p-3.5 text-left transition hover:-translate-y-0.5" onClick={() => switchMode('speak')}>
              <span className="block text-[11px] font-bold tracking-wide text-slate-400 uppercase">Điểm đọc to (TB tốt nhất)</span>
              <span className="mt-0.5 block text-xl font-extrabold text-emerald-600">{speakAvg !== null ? `${speakAvg}%` : '—'}</span>
            </button>
            <button type="button" className="card p-3.5 text-left transition hover:-translate-y-0.5" onClick={() => switchMode('translate')}>
              <span className="block text-[11px] font-bold tracking-wide text-slate-400 uppercase">Câu dịch đã báo khó hiểu</span>
              <span className="mt-0.5 block text-xl font-extrabold text-rose-500">{flaggedCount}</span>
            </button>
          </div>
        </section>

        {/* Tabs chế độ */}
        <nav className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-5" aria-label="Chọn chế độ luyện">
          {MODES.map((m) => {
            const active = mode === m.key;
            return (
              <button
                key={m.key}
                type="button"
                onClick={() => switchMode(m.key)}
                aria-pressed={active}
                className={`rounded-3xl border p-3.5 text-left transition ${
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
        </nav>

        {/* Bộ lọc phiên */}
        <section className="card mt-4 p-4" aria-label="Bộ lọc câu hỏi">
          <div className="flex flex-wrap items-end gap-2.5">
            <label className="flex min-w-[180px] flex-1 flex-col gap-1 text-xs font-bold text-slate-500 sm:flex-none">
              Lĩnh vực BABOK
              <select className="input-control w-full sm:w-56" value={domain} onChange={(e) => setDomain(e.target.value)}>
                <option value="all">Tất cả lĩnh vực</option>
                {domains.map((d) => (
                  <option key={d.key} value={d.key}>
                    {d.label === 'Chưa phân loại' ? 'Chưa phân loại (nguồn không ghi mã)' : d.label} ({d.count})
                  </option>
                ))}
              </select>
            </label>

            <label className="flex min-w-[180px] flex-1 flex-col gap-1 text-xs font-bold text-slate-500">
              Tìm kiếm (EN/VI/STT)
              <input
                className="input-control w-full"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="VD: stakeholder, truy vết, 42…"
              />
            </label>

            <span className="flex flex-col gap-1 text-xs font-bold text-slate-500">
              Khoảng STT gốc
              <span className="flex items-center gap-1.5">
                <input className="input-control w-[74px] text-center" inputMode="numeric" value={rangeFrom} onChange={(e) => setRangeFrom(e.target.value.replace(/[^\d]/g, ''))} placeholder="Từ" aria-label="Từ câu số" />
                <span className="text-slate-400">–</span>
                <input className="input-control w-[74px] text-center" inputMode="numeric" value={rangeTo} onChange={(e) => setRangeTo(e.target.value.replace(/[^\d]/g, ''))} placeholder="Đến" aria-label="Đến câu số" />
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

            <label className="flex cursor-pointer items-center gap-2 pb-2 text-sm font-semibold text-slate-700">
              <input type="checkbox" className="h-4 w-4 accent-indigo-600" checked={shuffleOn} onChange={(e) => setShuffleOn(e.target.checked)} />
              Trộn câu
            </label>
            <label className={`flex cursor-pointer items-center gap-2 pb-2 text-sm font-semibold ${onlyWrong ? 'text-amber-700' : 'text-slate-700'}`}>
              <input type="checkbox" className="h-4 w-4 accent-amber-500" checked={onlyWrong} onChange={(e) => setOnlyWrong(e.target.checked)} />
              Chỉ câu sai ({wrongIds.size})
            </label>

            <button type="button" className="btn-primary ml-auto" onClick={() => newSession(true)}>
              <Icon name="refresh" size={15} /> Tạo bộ mới
            </button>
          </div>
          <p className="mt-2.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-400">
            <span>
              Bộ hiện tại: <strong className="text-slate-600">{pool.length} câu</strong> cho chế độ {MODES.find((m) => m.key === mode)?.label}
              {mode === 'quiz' || mode === 'listen' ? ' (đã loại câu thiếu lựa chọn ở nguồn)' : ''}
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
            <QuizMode key={poolKey} pool={pool} store={store} update={update} />
          ) : mode === 'cloze' ? (
            <ClozeMode key={poolKey} pool={pool} store={store} update={update} />
          ) : mode === 'translate' ? (
            <TranslateMode key={poolKey} pool={pool} store={store} update={update} />
          ) : mode === 'listen' ? (
            <ListenMode key={poolKey} pool={pool} store={store} update={update} />
          ) : (
            <SpeakMode key={poolKey} pool={pool} store={store} update={update} />
          )}
        </div>

        {/* Ghi chú minh bạch về dữ liệu & kỹ thuật */}
        <section className="mt-10 grid gap-3 md:grid-cols-3">
          <div className="card p-4">
            <h3 className="flex items-center gap-2 text-sm font-extrabold text-ink"><Icon name="globe" size={16} className="text-indigo-600" /> Dữ liệu & bản dịch</h3>
            <p className="mt-1.5 text-[13px] leading-relaxed text-slate-600">
              249 câu được nhập từ cùng Google Sheets như bản web gốc, nay nằm trong repo (`src/data/questions.json`) nên tải nhanh, dùng offline cho phần trắc nghiệm.
              Bản dịch VI là máy dịch đã chuẩn hoá thuật ngữ BABOK bằng script — chưa phải biên tập tay toàn bộ. Câu {needsReviewCount === 2 ? '142, 143' : ''} thiếu lựa chọn và vài câu mâu thuẫn đáp án được gắn nhãn cảnh báo thay vì tự ý sửa.
            </p>
          </div>
          <div className="card p-4">
            <h3 className="flex items-center gap-2 text-sm font-extrabold text-ink"><Icon name="mic" size={16} className="text-emerald-600" /> Giọng nói cần Chrome/Edge</h3>
            <p className="mt-1.5 text-[13px] leading-relaxed text-slate-600">
              Đọc mẫu dùng giọng đọc có sẵn của trình duyệt (TTS). Chấm đọc dùng SpeechRecognition — chỉ Chrome/Edge hỗ trợ, cần micro, mạng và chạy ở HTTPS/localhost.
              Firefox sẽ hiện ô gõ dự phòng. Âm thanh không được ghi lại hay gửi đi nơi khác ngoài dịch vụ nhận dạng của trình duyệt.
            </p>
          </div>
          <div className="card p-4">
            <h3 className="flex items-center gap-2 text-sm font-extrabold text-ink"><Icon name="save" size={16} className="text-amber-600" /> Tiến trình lưu trên máy bạn</h3>
            <p className="mt-1.5 text-[13px] leading-relaxed text-slate-600">
              Đáp án đã làm, câu sai, bản dịch của bạn, điểm đọc tốt nhất và cache dịch giải thích đều lưu ở localStorage của trình duyệt — không cần tài khoản.
              Xoá dữ liệu trình duyệt sẽ mất tiến trình; muốn đồng bộ nhiều thiết bị cần thêm backend sau này.
            </p>
          </div>
        </section>

        <footer className="mt-8 text-center text-xs leading-relaxed text-slate-400">
          CBAP Studio — bản học thử cá nhân dựa trên bộ câu hỏi công khai của web gốc. BABOK® là thương hiệu của IIBA; ứng dụng này không thuộc IIBA.
          <br />
          Gợi ý học: mỗi ngày 1 phiên trắc nghiệm 20 câu + 5 câu điền khuyết + 5 câu đọc to cùng một chủ đề sẽ nhớ thuật ngữ lâu hơn chỉ đọc giải thích.
        </footer>
      </main>
    </div>
  );
}
