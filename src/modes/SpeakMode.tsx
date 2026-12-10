import { useEffect, useMemo, useState } from 'react';
import type { Question, StudyStore } from '../types';
import { GlossaryText, TermChips } from '../components/GlossaryText';
import { ScoreRing, SessionNav, SourceBadge, SpeakButton, ViReference, ViToggle } from '../components/ui';
import { Icon } from '../components/Icon';
import { useSpeechRecognition } from '../lib/speech';
import { gradeLabel, mainSentence, wordDiff, type WordDiffResult } from '../lib/text';

interface Props {
  pool: Question[];
  store: StudyStore;
  update: (updater: (s: StudyStore) => StudyStore) => void;
  onStudy: (attempts?: number) => void;
}

type Target = 'question' | 'answer';

/**
 * ĐỌC TO & SHADOWING: nghe mẫu (TTS) -> tự đọc -> SpeechRecognition (en-US) -> chấm % khớp từng từ.
 * Trình duyệt không hỗ trợ STT (Firefox) hoặc bị từ chối quyền mic -> fallback gõ văn bản, vẫn chấm như cũ.
 */
export function SpeakMode({ pool, store, update, onStudy }: Props) {
  const [index, setIndex] = useState(0);
  const [targetKind, setTargetKind] = useState<Target>('question');
  const [showVi, setShowVi] = useState(false);
  const [result, setResult] = useState<WordDiffResult | null>(null);
  const [fallbackText, setFallbackText] = useState('');
  const [session, setSession] = useState({ attempts: 0, points: 0 });

  const rec = useSpeechRecognition('en-US');
  const q = pool[Math.min(index, pool.length - 1)];
  const correctOpt = q?.options.find((o) => o.key === q.answer);

  const target = useMemo(() => {
    if (!q) return '';
    if (targetKind === 'answer' && correctOpt) {
      const flat = correctOpt.textEn.replace(/\s+/g, ' ').trim();
      return flat.length > 260 ? mainSentence(flat) : flat;
    }
    return mainSentence(q.questionEn);
  }, [q, targetKind, correctOpt]);

  const storeKey = q ? `${q.id}:${targetKind}` : '';
  const best = store.speakBest[storeKey];

  useEffect(() => {
    rec.reset();
    setResult(null);
    setFallbackText('');
    setShowVi(false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [q?.id, targetKind]);

  const move = (dir: number) => {
    rec.stop();
    setIndex((v) => Math.min(pool.length - 1, Math.max(0, v + dir)));
  };
  const goRandom = () => {
    if (pool.length <= 1) return;
    let n = index;
    while (n === index) n = Math.floor(Math.random() * pool.length);
    rec.stop();
    setIndex(n);
  };

  const spokenText = rec.supported ? (rec.transcript || rec.interim).trim() : fallbackText.trim();
  const listening = rec.status === 'listening';

  const grade = () => {
    const text = spokenText;
    if (!text) return;
    const res = wordDiff(target, text);
    onStudy(1);
    setResult(res);
    setSession((s) => ({ attempts: s.attempts + 1, points: s.points + res.percent }));
    if (best === undefined || res.percent > best) {
      update((s) => ({
        ...s,
        speakBest: { ...s.speakBest, [storeKey]: Math.max(s.speakBest[storeKey] ?? 0, res.percent) },
      }));
    }
  };

  const retry = () => {
    rec.reset();
    setResult(null);
    setFallbackText('');
  };

  const diffNodes = useMemo(() => {
    if (!result) return null;
    const rawWords = target.match(/[A-Za-z0-9$%']+/g) ?? [];
    let flagIdx = 0;
    return rawWords.map((w, i) => {
      const ok = result.targetFlags[flagIdx++];
      return (
        <span key={i} className={ok ? 'diff-ok' : 'diff-miss'}>
          {w}{' '}
        </span>
      );
    });
  }, [result, target]);

  if (!q) return null;

  return (
    <div>
      <div className="card p-5 sm:p-7">
        <div className="flex flex-wrap items-center gap-2">
          <SourceBadge q={q} />
          {best !== undefined && (
            <span className="badge badge-ref">Kỷ lục đọc câu này: {best}%</span>
          )}
          <span className="ml-auto flex items-center gap-1.5">
            <SpeakButton text={target} label="Nghe mẫu" rate={0.9} small />
            <ViToggle open={showVi} onToggle={() => setShowVi((v) => !v)} />
          </span>
        </div>

        <div className="mt-4 flex flex-wrap items-center gap-2">
          <div className="segmented" role="tablist" aria-label="Câu để đọc">
            <button type="button" className={targetKind === 'question' ? 'seg-on' : ''} onClick={() => setTargetKind('question')}>
              Câu hỏi
            </button>
            <button type="button" className={targetKind === 'answer' && correctOpt ? 'seg-on' : ''} onClick={() => correctOpt && setTargetKind('answer')} disabled={!correctOpt}>
              Đáp án đúng
            </button>
          </div>
          <span className="text-[13px] text-slate-500">Quy trình: <strong>Nghe mẫu → đọc theo → bấm mic → đọc to</strong></span>
        </div>

        <div className="mt-4 rounded-2xl bg-slate-50 p-4 ring-1 ring-slate-200/80">
          <p className="panel-label">Đọc to câu này (shadowing):</p>
          <p className="text-[19px] leading-relaxed font-semibold text-ink">
            <GlossaryText text={target} />
          </p>
          <TermChips textEn={target} />
        </div>

        <ViReference
          questionId={q.id}
          textVi={targetKind === 'answer' ? (correctOpt?.textVi ?? '') : q.questionVi}
          show={showVi}
          flagged={Boolean(store.flaggedVi[q.id])}
          onToggleFlag={(id) => update((s) => ({ ...s, flaggedVi: { ...s.flaggedVi, [id]: !s.flaggedVi[id] } }))}
        />

        {rec.supported ? (
          <div className="mt-5">
            <div className="flex flex-wrap items-center gap-2">
              {!listening ? (
                <button
                  type="button"
                  className="btn-primary btn-mic"
                  onClick={() => {
                    rec.reset();
                    setResult(null);
                    rec.start();
                  }}
                >
                  <Icon name="mic" size={18} /> Bắt đầu đọc ({target.split(/\s+/).length} từ)
                </button>
              ) : (
                <button type="button" className="btn-danger" onClick={() => rec.stop()}>
                  <span className="mic-dot" /> Đang nghe… bấm để dừng
                </button>
              )}
              {spokenText && !listening && (
                <button type="button" className="btn-ghost" onClick={retry}>
                  <Icon name="refresh" size={15} /> Đọc lại
                </button>
              )}
            </div>

            {(rec.transcript || rec.interim) && (
              <div className="mt-3 rounded-2xl bg-indigo-50/70 p-4 ring-1 ring-indigo-100">
                <p className="panel-label">Máy nghe được:</p>
                <p className="text-[15px] leading-relaxed text-ink">
                  {rec.transcript}
                  {rec.interim && <span className="text-slate-400 italic"> {rec.interim}</span>}
                </p>
              </div>
            )}

            {rec.status === 'denied' && (
              <p className="mt-3 rounded-xl bg-rose-50 px-4 py-2.5 text-sm text-rose-700 ring-1 ring-rose-200">
                Trình duyệt đang chặn micro. Hãy cho phép quyền mic trong thanh địa chỉ rồi thử lại — hoặc dùng ô gõ dự phòng bên dưới.
              </p>
            )}
            {rec.status === 'network' && (
              <p className="mt-3 rounded-xl bg-amber-50 px-4 py-2.5 text-sm text-amber-800 ring-1 ring-amber-200">
                Nhận diện giọng nói cần kết nối mạng (Chrome gửi âm thanh đến máy chủ nhận dạng). Kiểm tra mạng rồi thử lại.
              </p>
            )}
            {rec.status === 'error' && (
              <p className="mt-3 rounded-xl bg-amber-50 px-4 py-2.5 text-sm text-amber-800 ring-1 ring-amber-200">
                Không nhận diện được giọng nói (có thể do ồn hoặc đọc quá nhanh). Nghe mẫu chậm ở tốc độ 0.8× rồi đọc lại.
              </p>
            )}
          </div>
        ) : (
          <div className="mt-5 rounded-2xl bg-amber-50 p-4 ring-1 ring-amber-200">
            <p className="font-semibold text-amber-900">Trình duyệt này chưa hỗ trợ nhận diện giọng nói</p>
            <p className="mt-1 text-sm leading-relaxed text-amber-800">
              Chế độ đọc to cần <strong>Chrome hoặc Edge</strong> (Firefox hiện chưa hỗ trợ SpeechRecognition).
              Tạm thời bạn có thể đọc to rồi gõ lại những gì mình vừa đọc vào ô dưới — cách chấm từng từ vẫn như nhau.
            </p>
          </div>
        )}

        <div className="mt-4">
          <label className="text-sm font-semibold text-ink" htmlFor="speak-fallback">
            {rec.supported ? 'Hoặc gõ văn bản (dự phòng khi không có mic):' : 'Gõ lại những gì bạn vừa đọc to:'}
          </label>
          <textarea
            id="speak-fallback"
            value={fallbackText}
            onChange={(e) => setFallbackText(e.target.value)}
            rows={2}
            placeholder="Type what you just read aloud…"
            className="input-textarea mt-1.5"
          />
        </div>

        <div className="mt-3 flex flex-wrap items-center gap-2">
          <button
            type="button"
            className="btn-primary"
            onClick={grade}
            disabled={!(rec.supported ? spokenText || fallbackText.trim() : fallbackText.trim())}
          >
            <Icon name="target" size={16} /> Chấm điểm đọc
          </button>
          <SpeakButton text={target} label="Nghe mẫu chậm 0.75×" rate={0.75} small />
          <span className="ml-auto text-xs text-slate-400">
            {session.attempts > 0
              ? `Phiên này: ${session.attempts} lần đọc · TB ${Math.round(session.points / session.attempts)}%`
              : 'Micro chỉ dùng để nhận diện giọng nói ngay trên trình duyệt — không ghi âm/lưu lại.'}
          </span>
        </div>

        {result && (
          <div className="mt-5 flex flex-col gap-4 rounded-2xl bg-white p-4 ring-1 ring-slate-200 sm:flex-row sm:items-center" aria-live="polite">
            <ScoreRing percent={result.percent} />
            <div className="min-w-0 flex-1">
              <p className="font-bold text-ink">{gradeLabel(result.percent)}</p>
              <p className="mt-0.5 text-sm text-slate-500">
                Khớp {result.matched}/{result.total} từ
                {result.extra > 0 && ` · thừa ${result.extra} từ`} — điểm này đo độ khớp từ với transcript, không đo ngữ điệu.
              </p>
              <p className="panel-label mt-3">Đối chiếu từng từ:</p>
              <p className="text-[16px] leading-relaxed font-medium">{diffNodes}</p>
              {result.missedWords.length > 0 && (
                <p className="mt-2 text-sm text-slate-600">
                  Từ đọc thiếu/sai: <strong className="text-rose-600">{[...new Set(result.missedWords)].join(', ')}</strong> — nghe mẫu chậm rồi đọc riêng các từ này.
                </p>
              )}
              <button type="button" className="btn-ghost btn-ghost-sm mt-3" onClick={retry}>
                <Icon name="refresh" size={14} /> Đọc lại câu này
              </button>
            </div>
          </div>
        )}
      </div>

      <SessionNav index={index} total={pool.length} questionId={q.id} onPrev={() => move(-1)} onNext={() => move(1)} onRandom={goRandom}>
        <p className="mt-2 text-right text-xs text-slate-400">Mẹo: đọc từng cụm 3–5 từ (chunking) sẽ được nhận diện chính xác hơn đọc liền cả câu dài.</p>
      </SessionNav>
    </div>
  );
}
