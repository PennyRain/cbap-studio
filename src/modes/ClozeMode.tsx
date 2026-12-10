import { useEffect, useMemo, useState } from 'react';
import type { Question, StudyStore } from '../types';
import { SessionNav, SourceBadge, SpeakButton, ViReference, ViToggle } from '../components/ui';
import { Icon } from '../components/Icon';
import { GLOSSARY } from '../data/glossary';
import { clozeMatch, hashString, mainSentence, normalizeWords, pickCloze } from '../lib/text';

/**
 * ĐỊNH NGHĨA CỦA TỪ BỊ CHE ĐƯỢC TÌM THEO THUẬT NGỮ — dùng để hiện gợi ý nghĩa tiếng Việt
 * cho các chỗ trống là thuật ngữ BABOK (các từ thường khác chỉ hiện chữ cái đầu khi xin gợi ý).
 */

interface Props {
  pool: Question[];
  store: StudyStore;
  update: (updater: (s: StudyStore) => StudyStore) => void;
  onStudy: (attempts?: number) => void;
}

type Source = 'question' | 'answer';

export function ClozeMode({ pool, store, update, onStudy }: Props) {
  const [index, setIndex] = useState(0);
  const [source, setSource] = useState<Source>('question');
  const [blankCount, setBlankCount] = useState(2);
  const [seed, setSeed] = useState(1);
  const [showVi, setShowVi] = useState(false);
  const [inputs, setInputs] = useState<string[]>([]);
  const [checked, setChecked] = useState(false);
  const [revealed, setRevealed] = useState(false);
  const [hintOn, setHintOn] = useState(false);
  const [session, setSession] = useState({ blanks: 0, correct: 0, doneSentences: 0 });

  const q = pool[Math.min(index, pool.length - 1)];
  const correctOpt = q?.options.find((o) => o.key === q.answer);

  const sentence = useMemo(() => {
    if (!q) return '';
    const raw = source === 'answer' ? (correctOpt?.textEn ?? q.questionEn) : q.questionEn;
    const flat = raw.replace(/\s+/g, ' ').trim();
    return flat.length > 340 ? mainSentence(flat) : flat;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [q?.id, source]);

  const plan = useMemo(
    () => (sentence ? pickCloze(sentence, blankCount, hashString(`${q?.id}:${source}:${seed}:${blankCount}`)) : null),
    [sentence, q?.id, source, seed, blankCount],
  );

  useEffect(() => {
    setInputs(plan ? plan.blanks.map(() => '') : []);
    setChecked(false);
    setRevealed(false);
    setHintOn(false);
    setShowVi(false);
  }, [q?.id, source, seed, blankCount, plan?.blanks.length]); // eslint-disable-line react-hooks/exhaustive-deps

  if (!q || !plan) return null;

  const blankByToken = new Map(plan.blanks.map((b, i) => [b.tokenIndex, i]));
  const covered = new Set<number>();
  plan.blanks.forEach((b) => {
    const span = Math.max(1, normalizeWords(b.answer).length);
    for (let t = b.tokenIndex; t < b.tokenIndex + span; t++) covered.add(t);
  });

  const results = inputs.map((v, i) => clozeMatch(v, plan.blanks[i]?.answer ?? ''));
  const correctCount = results.filter(Boolean).length;

  const doCheck = () => {
    if (!plan.blanks.length) return;
    setChecked(true);
    onStudy(plan.blanks.length);
    setSession((s) => ({
      blanks: s.blanks + plan.blanks.length,
      correct: s.correct + correctCount,
      doneSentences: s.doneSentences + 1,
    }));
  };

  const move = (dir: number) =>
    setIndex((v) => Math.min(pool.length - 1, Math.max(0, v + dir)));
  const goRandom = () => {
    if (pool.length <= 1) return;
    let n = index;
    while (n === index) n = Math.floor(Math.random() * pool.length);
    setIndex(n);
  };

  const termHints = plan.blanks
    .map((b) => (b.term ? GLOSSARY.find((g) => g.term === b.term) : undefined))
    .filter(Boolean);

  return (
    <div>
      <div className="card p-5 sm:p-7">
        <div className="flex flex-wrap items-center gap-2">
          <SourceBadge q={q} />
          <span className="ml-auto flex flex-wrap items-center gap-1.5">
            <ViToggle open={showVi} onToggle={() => setShowVi((v) => !v)} />
            <SpeakButton text={sentence} label="Nghe câu gốc" small />
          </span>
        </div>

        <div className="mt-4 flex flex-wrap items-center gap-2">
          <div className="segmented" role="tablist" aria-label="Nguồn câu điền khuyết">
            <button type="button" className={source === 'question' ? 'seg-on' : ''} onClick={() => setSource('question')}>Câu hỏi</button>
            <button type="button" className={source === 'answer' ? 'seg-on' : ''} onClick={() => correctOpt && setSource('answer')} disabled={!correctOpt}>
              Đáp án đúng
            </button>
          </div>
          <div className="segmented" aria-label="Số chỗ trống">
            {[1, 2, 3].map((n) => (
              <button key={n} type="button" className={blankCount === n ? 'seg-on' : ''} onClick={() => setBlankCount(n)}>
                {n} chỗ trống
              </button>
            ))}
          </div>
          <button type="button" className="btn-ghost btn-ghost-sm" onClick={() => setSeed((s) => s + 1)}>
            <Icon name="refresh" size={14} /> Đổi chỗ trống
          </button>
        </div>

        <p className="mt-2 text-[13px] text-slate-500">
          Hệ thống ưu tiên che <strong>thuật ngữ BABOK</strong> (stakeholder, elicitation, traceability…) rồi mới đến từ nội dung — đúng những từ bạn cần thuộc.
        </p>

        {plan.blanks.length === 0 ? (
          <p className="mt-5 rounded-xl bg-amber-50 px-4 py-3 text-sm text-amber-800 ring-1 ring-amber-200">
            Câu này quá ngắn để điền khuyết. Hãy bấm "Đáp án đúng" hoặc chuyển sang câu khác.
          </p>
        ) : (
          <div className="mt-5 text-[19px] leading-[2.2] font-medium text-ink sm:text-[21px]">
            {(() => {
              const nodes: React.ReactNode[] = [];
              let cursor = 0;
              plan.tokens.forEach((tok, ti) => {
                if (cursor < tok.start) nodes.push(sentence.slice(cursor, tok.start));
                const blankIdx = blankByToken.get(ti);
                if (blankIdx !== undefined) {
                  const blank = plan.blanks[blankIdx];
                  const spanLen = Math.max(1, normalizeWords(blank.answer).length);
                  const isCorrect = checked && results[blankIdx];
                  const isWrong = checked && !results[blankIdx];
                  nodes.push(
                    <span key={`b${blankIdx}`} className="inline-flex items-baseline gap-1 align-baseline">
                      {revealed ? (
                        <span className="cloze-revealed">{blank.answer}</span>
                      ) : (
                        <input
                          value={inputs[blankIdx] ?? ''}
                          disabled={checked}
                          onChange={(e) => {
                            const next = [...inputs];
                            next[blankIdx] = e.target.value;
                            setInputs(next);
                          }}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter' && !checked) doCheck();
                          }}
                          placeholder={hintOn && !checked ? `${blank.answer[0]}…` : '…'}
                          aria-label={`Chỗ trống ${blankIdx + 1}${blank.term ? ` (thuật ngữ ${blank.term})` : ''}`}
                          className={`cloze-input ${isCorrect ? 'cloze-ok' : ''} ${isWrong ? 'cloze-bad' : ''}`}
                          style={{ width: `${Math.min(22, Math.max(7, blank.answer.length + 2))}ch` }}
                        />
                      )}
                      {checked && !revealed && (
                        <span className={`text-sm font-bold ${isCorrect ? 'text-emerald-600' : 'text-rose-500'}`}>
                          {isCorrect ? <Icon name="check" size={15} /> : `→ ${blank.answer}`}
                        </span>
                      )}
                    </span>,
                  );
                  cursor = tok.end;
                  // bỏ qua các token còn lại của cụm thuật ngữ
                  for (let k = 1; k < spanLen; k++) {
                    const extra = plan.tokens[ti + k];
                    if (extra) cursor = extra.end;
                  }
                } else if (!covered.has(ti)) {
                  nodes.push(<span key={`t${ti}`}>{tok.text}</span>);
                  cursor = tok.end;
                }
              });
              if (cursor < sentence.length) nodes.push(sentence.slice(cursor));
              return nodes;
            })()}
          </div>
        )}

        {termHints.length > 0 && (hintOn || checked) && (
          <div className="mt-3 flex flex-wrap gap-1.5">
            {termHints.map((t) => (
              <span key={t!.term} className="rounded-full border border-indigo-200 bg-indigo-50 px-2.5 py-1 text-xs font-semibold text-indigo-700">
                {t!.term} = {t!.vi}
              </span>
            ))}
          </div>
        )}

        <ViReference
          questionId={q.id}
          textVi={source === 'answer' ? (correctOpt?.textVi ?? '') : q.questionVi}
          show={showVi}
          flagged={Boolean(store.flaggedVi[q.id])}
          onToggleFlag={(id) => update((s) => ({ ...s, flaggedVi: { ...s.flaggedVi, [id]: !s.flaggedVi[id] } }))}
        />

        <div className="mt-5 flex flex-wrap items-center gap-2">
          {!checked ? (
            <>
              <button type="button" className="btn-primary" onClick={doCheck} disabled={!plan.blanks.length}>
                <Icon name="check" size={16} /> Kiểm tra ({inputs.filter((v) => v.trim()).length}/{plan.blanks.length} đã điền)
              </button>
              <button type="button" className="btn-ghost" onClick={() => setHintOn((v) => !v)}>
                <Icon name="lightbulb" size={15} /> {hintOn ? 'Ẩn gợi ý' : 'Gợi ý chữ đầu + nghĩa thuật ngữ'}
              </button>
              <button type="button" className="btn-ghost" onClick={() => { setChecked(true); setRevealed(true); }}>
                <Icon name="eye" size={15} /> Xem đáp án
              </button>
            </>
          ) : (
            <>
              <p className="text-sm font-bold text-ink" aria-live="polite">
                Đúng {correctCount}/{plan.blanks.length} chỗ trống
                {session.blanks > 0 && <span className="ml-2 font-medium text-slate-500">· Cả phiên: {session.correct}/{session.blanks}</span>}
              </p>
              <button type="button" className="btn-primary" onClick={() => move(1)} disabled={index >= pool.length - 1}>
                Câu tiếp <Icon name="chevR" size={15} />
              </button>
              <button type="button" className="btn-ghost" onClick={() => setSeed((s) => s + 1)}>
                <Icon name="refresh" size={14} /> Che từ khác trong câu này
              </button>
            </>
          )}
        </div>
        <p className="mt-3 text-xs text-slate-400">
          Chấp nhận sai 1 ký tự với từ dài ≥6 chữ và số nhiều/số ít (stakeholder ↔ stakeholders) để tập trung vào từ vựng, không phải chính tả tuyệt đối.
        </p>
      </div>

      <SessionNav index={index} total={pool.length} questionId={q.id} onPrev={() => move(-1)} onNext={() => move(1)} onRandom={goRandom}>
        <p className="mt-2 text-right text-xs text-slate-400">Đã luyện điền khuyết: {session.doneSentences} câu</p>
      </SessionNav>
    </div>
  );
}
