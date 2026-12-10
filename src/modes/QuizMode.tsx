import { useEffect, useMemo, useState } from 'react';
import type { Question, StudyStore } from '../types';
import { GlossaryText, TermChips } from '../components/GlossaryText';
import { ExplanationPanel, SessionNav, SourceBadge, SpeakButton, ViReference, ViToggle } from '../components/ui';
import { Icon } from '../components/Icon';

interface Props {
  pool: Question[];
  store: StudyStore;
  update: (updater: (s: StudyStore) => StudyStore) => void;
  onStudy: (attempts?: number) => void;
}

export function QuizMode({ pool, store, update, onStudy }: Props) {
  const [index, setIndex] = useState(0);
  const [showVi, setShowVi] = useState(false);
  const [selected, setSelected] = useState<string | null>(null);
  const [session, setSession] = useState<{ answered: number; correct: number; counted: Set<number> }>({
    answered: 0,
    correct: 0,
    counted: new Set(),
  });
  const [showResult, setShowResult] = useState(false);

  const q = pool[Math.min(index, pool.length - 1)];
  const record = q ? store.quiz[q.id] : undefined;
  const checked = Boolean(record);
  const isCorrect = record?.correct ?? false;

  // Reset trạng thái theo câu hiện tại
  useEffect(() => {
    setSelected(store.quiz[q.id]?.selected ?? null);
    setShowVi(false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [q?.id]);

  const goRandom = () => {
    if (pool.length <= 1) return;
    let next = index;
    while (next === index) next = Math.floor(Math.random() * pool.length);
    setIndex(next);
  };

  const check = () => {
    if (!q || checked || !selected) return;
    const correct = selected === q.answer;
    update((s) => ({ ...s, quiz: { ...s.quiz, [q.id]: { selected, correct } } }));
    onStudy(1);
    setSession((prev) => {
      if (prev.counted.has(q.id)) return prev;
      const counted = new Set(prev.counted);
      counted.add(q.id);
      return { answered: prev.answered + 1, correct: prev.correct + (correct ? 1 : 0), counted };
    });
  };

  // Phím tắt: 1-4 / A-D chọn, Enter kiểm tra
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement;
      if (/INPUT|TEXTAREA|SELECT/.test(target.tagName)) return;
      if (checked || !q) return;
      const key = e.key.toLowerCase();
      const map: Record<string, string> = { '1': 'A', '2': 'B', '3': 'C', '4': 'D', a: 'A', b: 'B', c: 'C', d: 'D' };
      if (map[key] && q.options.some((o) => o.key === map[key])) {
        setSelected(map[key]);
      } else if (e.key === 'Enter' && selected) {
        check();
      }
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [q, selected, checked]);

  const accuracy = session.answered ? Math.round((session.correct / session.answered) * 100) : 0;
  const globalAnswered = Object.keys(store.quiz).length;
  const globalWrong = Object.values(store.quiz).filter((r) => !r.correct).length;

  const resultMessage = useMemo(() => {
    if (!session.answered) return 'Hãy làm ít nhất một câu để xem kết quả phiên này.';
    if (accuracy >= 80) return 'Rất vững — duy trì nhịp này là đạt chuẩn CBAP. Đừng quên luyện nghe/đọc để nhớ lâu hơn.';
    if (accuracy >= 50) return 'Khá tốt. Xem lại phần giải thích của các câu sai rồi bật "Chỉ câu sai" để ôn lại.';
    return 'Chưa đạt — hãy đọc kỹ giải thích, dùng Glossary để hiểu thuật ngữ, rồi làm lại các câu sai.';
  }, [session.answered, accuracy]);

  if (!q) return null;

  return (
    <div>
      <div className="card p-5 sm:p-7">
        <div className="flex flex-wrap items-center gap-2">
          <SourceBadge q={q} />
          <span className="ml-auto flex items-center gap-1.5">
            <SpeakButton text={q.questionEn} label="Nghe câu hỏi" small />
            <ViToggle open={showVi} onToggle={() => setShowVi((v) => !v)} />
          </span>
        </div>

        {q.contextEn && (
          <div className="context-box">
            <p className="panel-label">Đoạn văn (passage)</p>
            <p className="whitespace-pre-line text-[15px] leading-relaxed text-slate-700">
              <GlossaryText text={q.contextEn} />
            </p>
            {showVi && q.contextVi && (
              <p className="mt-2 whitespace-pre-line text-[13px] leading-relaxed text-emerald-800 italic">{q.contextVi}</p>
            )}
          </div>
        )}

        <h2 className="mt-4 text-[19px] leading-relaxed font-semibold text-ink sm:text-[21px]">
          <GlossaryText text={q.questionEn} />
        </h2>
        <TermChips textEn={q.questionEn} />

        <ViReference
          questionId={q.id}
          textVi={q.questionVi}
          show={showVi}
          flagged={Boolean(store.flaggedVi[q.id])}
          onToggleFlag={(id) =>
            update((s) => ({ ...s, flaggedVi: { ...s.flaggedVi, [id]: !s.flaggedVi[id] } }))
          }
        />

        {q.needsReview && (
          <p className="mt-4 rounded-xl bg-rose-50 px-3.5 py-2.5 text-sm font-medium text-rose-700 ring-1 ring-rose-200">
            {q.needsReview} Bạn vẫn có thể luyện dịch/nghe/đọc câu hỏi này ở các chế độ khác.
          </p>
        )}

        <div className="mt-5 flex flex-col gap-2.5" role="radiogroup" aria-label="Các lựa chọn đáp án">
          {q.options.map((opt) => {
            const isSelected = (checked ? record?.selected : selected) === opt.key;
            const isAnswer = opt.key === q.answer;
            let cls = 'option-card';
            if (checked && isAnswer) cls += ' option-correct';
            else if (checked && isSelected && !isAnswer) cls += ' option-wrong';
            else if (isSelected) cls += ' option-selected';
            return (
              <button
                key={opt.key}
                type="button"
                role="radio"
                aria-checked={isSelected}
                disabled={checked}
                onClick={() => setSelected(opt.key)}
                className={cls}
              >
                <span className="option-letter">{opt.key}</span>
                <span className="min-w-0 flex-1 text-left">
                  <span className="block text-[15px] leading-relaxed font-medium text-ink">{opt.textEn}</span>
                  {showVi && opt.textVi && <span className="mt-0.5 block text-[13px] leading-relaxed text-emerald-700 italic">{opt.textVi}</span>}
                </span>
                {checked && isAnswer && <Icon name="check" size={18} className="shrink-0 text-emerald-600" />}
                {checked && isSelected && !isAnswer && <Icon name="x" size={18} className="shrink-0 text-rose-500" />}
              </button>
            );
          })}
        </div>

        {checked && (
          <p className={`mt-4 rounded-xl px-4 py-2.5 text-sm font-bold ${isCorrect ? 'bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200' : 'bg-rose-50 text-rose-600 ring-1 ring-rose-200'}`} aria-live="polite">
            {isCorrect ? 'Chính xác. Đọc phần giải thích để nhớ rationale, không chỉ đáp án.' : `Chưa đúng — đáp án đúng là ${q.answer}. Hãy xem vì sao các lựa chọn khác sai.`}
          </p>
        )}

        <div className="mt-4 flex flex-wrap items-center gap-2">
          {!checked && (
            <button type="button" className="btn-primary" onClick={check} disabled={!selected}>
              <Icon name="check" size={16} /> Kiểm tra <span className="kbd">Enter</span>
            </button>
          )}
          {checked && index < pool.length - 1 && (
            <button type="button" className="btn-primary" onClick={() => setIndex(index + 1)}>
              Câu tiếp theo <Icon name="chevR" size={16} />
            </button>
          )}
          <button type="button" className="btn-ghost" onClick={() => setShowResult(true)} disabled={!session.answered}>
            <Icon name="award" size={16} /> Kết quả phiên ({session.correct}/{session.answered})
          </button>
          <span className="ml-auto hidden text-xs text-slate-400 sm:block">Phím 1–4 hoặc A–D để chọn đáp án</span>
        </div>

        {checked && (
          <ExplanationPanel
            q={q}
            cache={store.explanationViCache}
            onCache={(id, vi) => update((s) => ({ ...s, explanationViCache: { ...s.explanationViCache, [id]: vi } }))}
          />
        )}
      </div>

      <SessionNav
        index={index}
        total={pool.length}
        questionId={q.id}
        onPrev={() => setIndex(Math.max(0, index - 1))}
        onNext={() => setIndex(Math.min(pool.length - 1, index + 1))}
        onRandom={goRandom}
      />

      {showResult && (
        <div className="modal-backdrop" onClick={() => setShowResult(false)}>
          <div className="modal-card" onClick={(e) => e.stopPropagation()} role="dialog" aria-modal="true" aria-label="Kết quả phiên trắc nghiệm">
            <h3 className="text-xl font-extrabold text-ink">Kết quả phiên này</h3>
            <div className="score-circle-lg">{accuracy}%</div>
            <div className="stats-grid">
              <div className="stat-box"><span>Đúng</span><strong className="text-emerald-600">{session.correct}</strong></div>
              <div className="stat-box"><span>Sai</span><strong className="text-rose-500">{session.answered - session.correct}</strong></div>
              <div className="stat-box"><span>Tổng tiến trình</span><strong>{globalAnswered}/249</strong></div>
              <div className="stat-box"><span>Câu đang sai</span><strong className="text-amber-600">{globalWrong}</strong></div>
            </div>
            <p className="text-sm leading-relaxed text-slate-600">{resultMessage}</p>
            <div className="mt-5 flex flex-wrap justify-center gap-2">
              <button type="button" className="btn-primary" onClick={() => setShowResult(false)}>Tiếp tục làm</button>
              <button type="button" className="btn-ghost" onClick={() => setShowResult(false)}>Đóng</button>
            </div>
            <p className="mt-3 text-xs text-slate-400">Mẹo: bật bộ lọc "Chỉ câu sai" ở thanh công cụ phía trên để ôn lại đúng các câu đã sai.</p>
          </div>
        </div>
      )}
    </div>
  );
}
