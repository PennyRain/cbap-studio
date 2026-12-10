import { useEffect, useMemo, useState } from 'react';
import type { Question, StudyStore } from '../types';
import { GlossaryText } from '../components/GlossaryText';
import { SessionNav, SourceBadge, SpeakButton, ViReference } from '../components/ui';
import { Icon } from '../components/Icon';
import { mainSentence, reverseCoverage, translationCoverage } from '../lib/text';

interface Props {
  pool: Question[];
  store: StudyStore;
  update: (updater: (s: StudyStore) => StudyStore) => void;
  onStudy: (attempts?: number) => void;
}

type Direction = 'en2vi' | 'vi2en';
type Source = 'question' | 'answer';

export function TranslateMode({ pool, store, update, onStudy }: Props) {
  const [index, setIndex] = useState(0);
  const [direction, setDirection] = useState<Direction>('en2vi');
  const [source, setSource] = useState<Source>('question');
  const [text, setText] = useState('');
  const [revealed, setRevealed] = useState(false);
  const [grade, setGrade] = useState<'good' | 'bad' | null>(null);
  const [savedNote, setSavedNote] = useState(false);
  const [session, setSession] = useState({ done: 0, good: 0 });

  const q = pool[Math.min(index, pool.length - 1)];
  const correctOpt = q?.options.find((o) => o.key === q.answer);

  const enText = useMemo(() => {
    if (!q) return '';
    const raw = source === 'answer' ? (correctOpt?.textEn ?? q.questionEn) : q.questionEn;
    const flat = raw.replace(/\s+/g, ' ').trim();
    return flat.length > 260 ? mainSentence(flat) : flat;
  }, [q, source, correctOpt]);

  const viText = source === 'answer' ? (correctOpt?.textVi ?? '') : (q?.questionVi ?? '');
  const storeKey = q ? `${q.id}:${source}:${direction}` : '';

  useEffect(() => {
    if (!q) return;
    setText(store.myTranslations[storeKey] ?? '');
    setRevealed(false);
    setGrade(null);
    setSavedNote(false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [q?.id, direction, source]);

  const coverage = useMemo(() => {
    if (!revealed) return [];
    return direction === 'en2vi' ? translationCoverage(enText, text) : reverseCoverage(enText, text);
  }, [revealed, direction, enText, text]);

  const coveredCount = coverage.filter((c) => c.covered).length;

  const saveMine = () => {
    if (!text.trim()) return;
    update((s) => ({ ...s, myTranslations: { ...s.myTranslations, [storeKey]: text.trim() } }));
    setSavedNote(true);
  };

  const selfGrade = (g: 'good' | 'bad') => {
    if (!grade) onStudy(1);
    setGrade(g);
    setSession((s) => ({ done: s.done + (grade ? 0 : 1), good: s.good + (g === 'good' && !grade ? 1 : grade === 'bad' && g === 'good' ? 1 : grade === 'good' && g === 'bad' ? -1 : 0) }));
  };

  const move = (dir: number) => setIndex((v) => Math.min(pool.length - 1, Math.max(0, v + dir)));
  const goRandom = () => {
    if (pool.length <= 1) return;
    let n = index;
    while (n === index) n = Math.floor(Math.random() * pool.length);
    setIndex(n);
  };

  if (!q) return null;
  const hasMySaved = Boolean(store.myTranslations[storeKey]);

  return (
    <div>
      <div className="card p-5 sm:p-7">
        <div className="flex flex-wrap items-center gap-2">
          <SourceBadge q={q} />
          <span className="ml-auto">
            <SpeakButton text={enText} label="Nghe câu EN" small />
          </span>
        </div>

        <div className="mt-4 flex flex-wrap items-center gap-2">
          <div className="segmented" role="tablist" aria-label="Hướng dịch">
            <button type="button" className={direction === 'en2vi' ? 'seg-on' : ''} onClick={() => setDirection('en2vi')}>
              Anh → Việt
            </button>
            <button type="button" className={direction === 'vi2en' ? 'seg-on' : ''} onClick={() => setDirection('vi2en')}>
              Việt → Anh
            </button>
          </div>
          <div className="segmented" role="tablist" aria-label="Nguồn câu">
            <button type="button" className={source === 'question' ? 'seg-on' : ''} onClick={() => setSource('question')}>Câu hỏi</button>
            <button type="button" className={source === 'answer' && correctOpt ? 'seg-on' : ''} onClick={() => correctOpt && setSource('answer')} disabled={!correctOpt}>
              Đáp án đúng
            </button>
          </div>
        </div>

        <div className="mt-4 rounded-2xl bg-slate-50 p-4 ring-1 ring-slate-200/80">
          <p className="panel-label">{direction === 'en2vi' ? 'Dịch câu này sang tiếng Việt:' : 'Câu tiếng Việt — hãy dịch sang tiếng Anh:'}</p>
          {direction === 'en2vi' ? (
            <p className="text-[18px] leading-relaxed font-medium text-ink">
              <GlossaryText text={enText} />
            </p>
          ) : (
            <p className="whitespace-pre-line text-[18px] leading-relaxed font-medium text-ink">{viText || '(Chưa có bản dịch VI trong nguồn cho câu này)'}</p>
          )}
        </div>

        <label className="mt-4 block text-sm font-semibold text-ink" htmlFor="translate-input">
          Bản dịch của bạn {hasMySaved && <span className="badge badge-domain ml-1">đã lưu từ lần trước — sửa tự do rồi lưu lại</span>}
        </label>
        <textarea
          id="translate-input"
          value={text}
          onChange={(e) => setText(e.target.value)}
          rows={4}
          placeholder={direction === 'en2vi' ? 'Gõ bản dịch tiếng Việt của bạn… (cố gắng giữ đúng thuật ngữ BABOK)' : 'Type your English translation…'}
          className="input-textarea mt-1.5"
        />
        <p className="mt-1 text-right text-xs text-slate-400">{text.trim() ? text.trim().split(/\s+/).length : 0} từ</p>

        <div className="mt-2 flex flex-wrap items-center gap-2">
          <button type="button" className="btn-primary" onClick={() => setRevealed(true)} disabled={!text.trim()}>
            <Icon name="check" size={16} /> Đối chiếu bản tham khảo
          </button>
          <button type="button" className="btn-ghost" onClick={saveMine} disabled={!text.trim()}>
            <Icon name="save" size={15} /> Lưu bản dịch của tôi
          </button>
          {savedNote && <span className="text-[13px] font-medium text-emerald-600">Đã lưu trên máy này — từ nay câu này hiện bản dịch của bạn trước.</span>}
        </div>

        {revealed && (
          <div className="mt-5 space-y-4">
            {direction === 'en2vi' ? (
              <ViReference
                questionId={q.id}
                textVi={viText}
                flagged={Boolean(store.flaggedVi[q.id])}
                onToggleFlag={(id) => update((s) => ({ ...s, flaggedVi: { ...s.flaggedVi, [id]: !s.flaggedVi[id] } }))}
              />
            ) : (
              <div className="vi-ref">
                <p className="vi-ref-label">Bản gốc tiếng Anh (đối chiếu)</p>
                <p className="whitespace-pre-line">
                  <GlossaryText text={enText} />
                </p>
              </div>
            )}

            {coverage.length > 0 && (
              <div className="rounded-2xl bg-white p-4 ring-1 ring-slate-200">
                <p className="panel-label">
                  Thuật ngữ then chốt đã giữ đúng: {coveredCount}/{coverage.length}
                </p>
                <ul className="mt-2 space-y-1.5">
                  {coverage.map((c) => (
                    <li key={c.term} className="flex items-start gap-2 text-sm">
                      {c.covered ? (
                        <Icon name="check" size={15} className="mt-0.5 shrink-0 text-emerald-600" />
                      ) : (
                        <Icon name="x" size={15} className="mt-0.5 shrink-0 text-amber-500" />
                      )}
                      <span>
                        <strong className="text-ink">{c.term}</strong>
                        <span className="text-slate-500"> → {c.vi}</span>
                        {!c.covered && <span className="text-amber-700"> (cân nhắc bổ sung vào bản dịch)</span>}
                      </span>
                    </li>
                  ))}
                </ul>
                <p className="mt-2 text-xs text-slate-400">
                  Đây chỉ là kiểm tra thuật ngữ, không chấm được toàn bộ nghĩa — hãy tự đọc lại và đối chiếu với bản tham khảo.
                </p>
              </div>
            )}

            <div className="flex flex-wrap items-center gap-2">
              <span className="text-sm font-semibold text-ink">Bạn tự đánh giá:</span>
              <button type="button" className={`btn-ghost ${grade === 'good' ? 'btn-ghost-active' : ''}`} onClick={() => selfGrade('good')}>
                <Icon name="check" size={15} /> Đúng ý
              </button>
              <button type="button" className={`btn-ghost ${grade === 'bad' ? 'btn-ghost-active-warn' : ''}`} onClick={() => selfGrade('bad')}>
                <Icon name="refresh" size={15} /> Chưa đúng — luyện lại
              </button>
              {session.done > 0 && <span className="ml-auto text-xs text-slate-500">Phiên này: {session.good}/{session.done} câu tự chấm đúng ý</span>}
            </div>
          </div>
        )}

        <p className="mt-4 text-xs leading-relaxed text-slate-400">
          Bản dịch tham khảo VI trong dữ liệu là máy dịch đã chuẩn hoá thuật ngữ BABOK (xem README) — chưa phải bản biên tập tay.
          Nếu thấy câu nào khó hiểu, bấm "Dịch khó hiểu" và lưu bản dịch của chính bạn để thay thế dần.
        </p>
      </div>

      <SessionNav index={index} total={pool.length} questionId={q.id} onPrev={() => move(-1)} onNext={() => move(1)} onRandom={goRandom} />
    </div>
  );
}
