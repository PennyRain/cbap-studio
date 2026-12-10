import { useMemo, useState, type ReactNode } from 'react';
import { findTermMatches, type GlossaryTerm } from '../data/glossary';
import { Icon } from './Icon';

/**
 * Hiển thị text tiếng Anh với các thuật ngữ BABOK được gạch chân chấm.
 * Bấm vào thuật ngữ -> mở hộp nghĩa ngắn (VI + định nghĩa EN) ngay bên dưới.
 * Đây là "lớp hỗ trợ dịch" giúp người học hiểu câu mà không cần dịch thô toàn câu.
 */
export function GlossaryText({ text, className = '' }: { text: string; className?: string }) {
  const [active, setActive] = useState<GlossaryTerm | null>(null);
  const matches = useMemo(() => findTermMatches(text), [text]);

  const nodes: ReactNode[] = [];
  let cursor = 0;
  matches.forEach((mt, i) => {
    if (mt.start > cursor) nodes.push(text.slice(cursor, mt.start));
    const isActive = active?.term === mt.term.term;
    nodes.push(
      <button
        key={`${mt.start}-${i}`}
        type="button"
        onClick={() => setActive(isActive ? null : mt.term)}
        title={`${mt.term.term} — ${mt.term.vi}`}
        className={`term-link ${isActive ? 'term-link-active' : ''}`}
      >
        {mt.surface}
      </button>,
    );
    cursor = mt.end;
  });
  if (cursor < text.length) nodes.push(text.slice(cursor));

  return (
    <span className={className}>
      <span className="whitespace-pre-line">{nodes}</span>
      {active && (
        <span className="term-detail">
          <span className="flex items-start justify-between gap-3">
            <span>
              <span className="font-bold text-ink">{active.term}</span>
              <span className="text-accent-strong font-semibold"> — {active.vi}</span>
            </span>
            <button
              type="button"
              aria-label="Đóng giải nghĩa"
              onClick={() => setActive(null)}
              className="shrink-0 rounded-full p-0.5 text-slate-400 hover:text-ink"
            >
              <Icon name="x" size={14} />
            </button>
          </span>
          <span className="mt-0.5 block text-[13px] leading-relaxed text-slate-600">{active.defEn}</span>
        </span>
      )}
    </span>
  );
}

/** Hàng chip các thuật ngữ BABOK xuất hiện trong câu (bấm chip để xem nghĩa ở GlossaryText phía trên vẫn dùng được độc lập). */
export function TermChips({ textEn }: { textEn: string }) {
  const terms = useMemo(() => {
    const seen = new Map<string, GlossaryTerm>();
    for (const m of findTermMatches(textEn)) seen.set(m.term.term, m.term);
    return [...seen.values()];
  }, [textEn]);
  if (!terms.length) return null;
  return (
    <div className="mt-3 flex flex-wrap items-center gap-1.5">
      <span className="text-[11px] font-bold tracking-wide text-slate-400 uppercase">Thuật ngữ BABOK:</span>
      {terms.map((t) => (
        <span
          key={t.term}
          title={`${t.vi} — ${t.defEn}`}
          className="rounded-full border border-indigo-200 bg-indigo-50 px-2 py-0.5 text-[11px] font-semibold text-indigo-700"
        >
          {t.term}
        </span>
      ))}
    </div>
  );
}
