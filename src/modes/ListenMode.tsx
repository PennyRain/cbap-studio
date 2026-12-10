import { useEffect, useMemo, useState } from 'react';
import type { Question, StudyStore } from '../types';
import { ExplanationPanel, SessionNav, SourceBadge, ViReference } from '../components/ui';
import { Icon } from '../components/Icon';
import { GlossaryText } from '../components/GlossaryText';
import { speak, speechSupported, stopSpeaking } from '../lib/speech';
import { gradeLabel, mainSentence, wordDiff } from '../lib/text';

interface Props {
  pool: Question[];
  store: StudyStore;
  update: (updater: (s: StudyStore) => StudyStore) => void;
  onStudy: (attempts?: number) => void;
}

type SubMode = 'mcq' | 'dictation';
const RATES = [0.8, 0.95, 1.1] as const;

export function ListenMode({ pool, store, update, onStudy }: Props) {
  const [index, setIndex] = useState(0);
  const [sub, setSub] = useState<SubMode>('mcq');
  const [rate, setRate] = useState<number>(0.95);
  const [plays, setPlays] = useState(0);
  const [showTranscript, setShowTranscript] = useState(false);
  const [selected, setSelected] = useState<string | null>(null);
  const [dictation, setDictation] = useState('');
  const [dictationResult, setDictationResult] = useState<ReturnType<typeof wordDiff> | null>(null);
  const [includeOptions, setIncludeOptions] = useState(false);
  const [session, setSession] = useState({ done: 0, mcqCorrect: 0, dictationTotal: 0, dictationPoints: 0 });

  const q = pool[Math.min(index, pool.length - 1)];
  const record = q ? store.quiz[q.id] : undefined;
  const checkedMcq = Boolean(record);
  const targetSentence = q ? mainSentence(q.questionEn) : '';

  useEffect(() => {
    setPlays(0);
    setShowTranscript(false);
    setSelected(store.quiz[q?.id ?? -1]?.selected ?? null);
    setDictation('');
    setDictationResult(null);
    stopSpeaking();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [q?.id, sub]);

  const supported = speechSupported();

  const play = () => {
    if (!q) return;
    let text = q.questionEn;
    if (sub === 'mcq' && includeOptions) {
      text += ' ' + q.options.map((o) => `${o.key}. ${o.textEn}`).join(' ');
    } else if (sub === 'dictation') {
      text = targetSentence;
    }
    if (speak(text, rate)) setPlays((p) => p + 1);
  };

  const move = (dir: number) => {
    stopSpeaking();
    setIndex((v) => Math.min(pool.length - 1, Math.max(0, v + dir)));
  };
  const goRandom = () => {
    if (pool.length <= 1) return;
    let n = index;
    while (n === index) n = Math.floor(Math.random() * pool.length);
    stopSpeaking();
    setIndex(n);
  };

  const checkMcq = () => {
    if (!q || !selected || checkedMcq) return;
    const correct = selected === q.answer;
    update((s) => ({ ...s, quiz: { ...s.quiz, [q.id]: { selected, correct } } }));
    onStudy(1);
    setSession((s) => ({ ...s, done: s.done + 1, mcqCorrect: s.mcqCorrect + (correct ? 1 : 0) }));
    setShowTranscript(true);
  };

  const checkDictation = () => {
    onStudy(1);
    const res = wordDiff(targetSentence, dictation);
    setDictationResult(res);
    setSession((s) => ({ ...s, dictationTotal: s.dictationTotal + 1, dictationPoints: s.dictationPoints + res.percent }));
  };

  const diffNodes = useMemo(() => {
    if (!dictationResult) return null;
    const rawWords = targetSentence.match(/[A-Za-z0-9$%']+/g) ?? [];
    // Căn các từ thô với flags theo thứ tự xuất hiện (bỏ qua ký tự không thuộc từ).
    let flagIdx = 0;
    return rawWords.map((w, i) => {
      const ok = dictationResult.targetFlags[flagIdx++];
      return (
        <span key={i} className={ok ? 'diff-ok' : 'diff-miss'}>
          {w}{' '}
        </span>
      );
    });
  }, [dictationResult, targetSentence]);

  if (!q) return null;

  return (
    <div>
      <div className="card p-5 sm:p-7">
        <div className="flex flex-wrap items-center gap-2">
          <SourceBadge q={q} />
          <span className="ml-auto text-xs text-slate-400">
            {sub === 'mcq' ? 'Nghe câu hỏi (ẩn chữ) rồi chọn đáp án' : 'Nghe và chép lại chính tả'}
          </span>
        </div>

        <div className="mt-4 flex flex-wrap items-center gap-2">
          <div className="segmented" role="tablist" aria-label="Kiểu luyện nghe">
            <button type="button" className={sub === 'mcq' ? 'seg-on' : ''} onClick={() => setSub('mcq')}>
              <Icon name="ear" size={14} /> Nghe → trả lời trắc nghiệm
            </button>
            <button type="button" className={sub === 'dictation' ? 'seg-on' : ''} onClick={() => setSub('dictation')}>
              <Icon name="pen" size={14} /> Chép chính tả
            </button>
          </div>
          <div className="segmented" aria-label="Tốc độ đọc">
            {RATES.map((r) => (
              <button key={r} type="button" className={rate === r ? 'seg-on' : ''} onClick={() => setRate(r)}>
                {r}×
              </button>
            ))}
          </div>
        </div>

        {!supported ? (
          <p className="mt-5 rounded-xl bg-amber-50 px-4 py-3 text-sm text-amber-800 ring-1 ring-amber-200">
            Trình duyệt này không hỗ trợ đọc văn bản (TTS). Hãy dùng Chrome/Edge để luyện nghe, hoặc dùng chế độ Trắc nghiệm/Dịch ở trên.
          </p>
        ) : (
          <div className="listen-stage">
            <button type="button" className="listen-play" onClick={play} aria-label="Phát câu hỏi">
              <Icon name="play" size={30} />
            </button>
            <div>
              <p className="font-semibold text-ink">Nghe câu hỏi{plays > 0 ? ` (đã phát ${plays} lần)` : ''}</p>
              <p className="mt-0.5 text-sm text-slate-500">
                {showTranscript
                  ? 'Transcript đang hiện bên dưới — hãy tự kiểm tra lại điều mình đã nghe được.'
                  : 'Mặt chữ đang được ẩn để bạn tập nghe hiểu, không đọc trộm. Nghe xong mới mở transcript.'}
                {plays === 0 && ' Bấm nút phát để bắt đầu.'}
              </p>
              {sub === 'mcq' && (
                <label className="mt-2 flex cursor-pointer items-center gap-2 text-[13px] font-medium text-slate-600">
                  <input type="checkbox" checked={includeOptions} onChange={(e) => setIncludeOptions(e.target.checked)} className="accent-indigo-600" />
                  Đọc luôn cả các lựa chọn A–D khi phát
                </label>
              )}
            </div>
            <button type="button" className="btn-ghost btn-ghost-sm ml-auto shrink-0" onClick={() => setShowTranscript((v) => !v)}>
              <Icon name={showTranscript ? 'eyeOff' : 'eye'} size={14} /> {showTranscript ? 'Ẩn transcript' : 'Hiện transcript'}
            </button>
          </div>
        )}

        {showTranscript && (
          <div className="mt-4">
            <p className="panel-label">Transcript (EN)</p>
            <p className="text-[17px] leading-relaxed font-medium whitespace-pre-line text-ink">
              {sub === 'dictation' ? <GlossaryText text={targetSentence} /> : <GlossaryText text={q.questionEn} />}
            </p>
            {q.contextEn && sub !== 'dictation' && (
              <p className="mt-2 whitespace-pre-line text-[14px] leading-relaxed text-slate-600 italic">
                <GlossaryText text={q.contextEn} />
              </p>
            )}
            <ViReference
              questionId={q.id}
              textVi={q.questionVi}
              flagged={Boolean(store.flaggedVi[q.id])}
              onToggleFlag={(id) => update((s) => ({ ...s, flaggedVi: { ...s.flaggedVi, [id]: !s.flaggedVi[id] } }))}
            />
          </div>
        )}

        {sub === 'mcq' ? (
          <>
            <div className="mt-5 flex flex-col gap-2.5" role="radiogroup" aria-label="Các lựa chọn đáp án">
              {q.options.map((opt) => {
                const isSelected = (checkedMcq ? record?.selected : selected) === opt.key;
                const isAnswer = opt.key === q.answer;
                let cls = 'option-card';
                if (checkedMcq && isAnswer) cls += ' option-correct';
                else if (checkedMcq && isSelected && !isAnswer) cls += ' option-wrong';
                else if (isSelected) cls += ' option-selected';
                return (
                  <button key={opt.key} type="button" role="radio" aria-checked={isSelected} disabled={checkedMcq} onClick={() => setSelected(opt.key)} className={cls}>
                    <span className="option-letter">{opt.key}</span>
                    <span className="min-w-0 flex-1 text-left text-[15px] leading-relaxed font-medium text-ink">{opt.textEn}</span>
                    {checkedMcq && isAnswer && <Icon name="check" size={18} className="shrink-0 text-emerald-600" />}
                    {checkedMcq && isSelected && !isAnswer && <Icon name="x" size={18} className="shrink-0 text-rose-500" />}
                  </button>
                );
              })}
            </div>
            {!checkedMcq && (
              <button type="button" className="btn-primary mt-4" onClick={checkMcq} disabled={!selected || plays === 0 || !supported}>
                <Icon name="check" size={16} /> Kiểm tra đáp án {plays === 0 && <span className="font-normal opacity-80">(nghe ít nhất 1 lần)</span>}
              </button>
            )}
            {checkedMcq && (
              <ExplanationPanel
                q={q}
                cache={store.explanationViCache}
                onCache={(id, vi) =>
                  update((s) => ({ ...s, explanationViCache: { ...s.explanationViCache, [id]: vi } }))
                }
              />
            )}
          </>
        ) : (
          <div className="mt-5">
            <label className="text-sm font-semibold text-ink" htmlFor="dictation-input">
              Chép lại đúng những gì bạn nghe được
            </label>
            <textarea
              id="dictation-input"
              value={dictation}
              onChange={(e) => setDictation(e.target.value)}
              rows={3}
              placeholder="Type exactly what you heard…"
              className="input-textarea mt-1.5"
            />
            <div className="mt-3 flex flex-wrap items-center gap-2">
              <button type="button" className="btn-primary" onClick={checkDictation} disabled={!dictation.trim()}>
                <Icon name="check" size={16} /> Chấm chính tả
              </button>
              {dictationResult && (
                <span className="text-sm font-bold text-ink" aria-live="polite">
                  {dictationResult.percent}% <span className="font-medium text-slate-500">({dictationResult.matched}/{dictationResult.total} từ) — {gradeLabel(dictationResult.percent)}</span>
                </span>
              )}
              {session.dictationTotal > 0 && (
                <span className="ml-auto text-xs text-slate-500">
                  TB chính tả phiên này: {Math.round(session.dictationPoints / session.dictationTotal)}%
                </span>
              )}
            </div>
            {dictationResult && (
              <div className="mt-4 rounded-2xl bg-slate-50 p-4 ring-1 ring-slate-200">
                <p className="panel-label">Đối chiếu từng từ (xanh = nghe đúng, đỏ = bỏ sót/nghe sai)</p>
                <p className="text-[17px] leading-relaxed font-medium">{diffNodes}</p>
                {dictationResult.missedWords.length > 0 && (
                  <p className="mt-2 text-sm text-slate-600">
                    Từ cần luyện lại: <strong className="text-rose-600">{[...new Set(dictationResult.missedWords)].join(', ')}</strong>
                  </p>
                )}
              </div>
            )}
            {session.done > 0 && <p className="mt-2 text-xs text-slate-400">Phiên nghe trắc nghiệm: đúng {session.mcqCorrect}/{session.done}</p>}
          </div>
        )}
      </div>

      <SessionNav index={index} total={pool.length} questionId={q.id} onPrev={() => move(-1)} onNext={() => move(1)} onRandom={goRandom} />
    </div>
  );
}
