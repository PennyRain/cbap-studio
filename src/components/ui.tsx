import { useEffect, useState, type ReactNode } from 'react';
import type { Question } from '../types';
import { speak, speechSupported, stopSpeaking } from '../lib/speech';
import { translateEnToVi } from '../lib/translate';
import { Icon } from './Icon';
import { GlossaryText } from './GlossaryText';

/* ---------------- Nút nghe (TTS) ---------------- */

export function SpeakButton({
  text,
  label = 'Nghe',
  rate = 0.95,
  className = '',
  small = false,
}: {
  text: string;
  label?: string;
  rate?: number;
  className?: string;
  small?: boolean;
}) {
  const [playing, setPlaying] = useState(false);
  useEffect(() => () => stopSpeaking(), []);
  if (!speechSupported()) {
    return (
      <span className="inline-flex items-center gap-1 text-xs text-slate-400" title="Trình duyệt không hỗ trợ đọc văn bản (TTS)">
        <Icon name="volume" size={14} /> TTS không khả dụng
      </span>
    );
  }
  return (
    <button
      type="button"
      className={`btn-ghost ${small ? 'btn-ghost-sm' : ''} ${playing ? 'btn-ghost-active' : ''} ${className}`}
      onClick={() => {
        if (playing) {
          stopSpeaking();
          setPlaying(false);
          return;
        }
        speak(text, rate);
        setPlaying(true);
        const est = Math.min(15000, Math.max(1500, (text.length / (13 * rate)) * 1000));
        window.setTimeout(() => setPlaying(false), est);
      }}
      aria-pressed={playing}
    >
      <Icon name={playing ? 'pause' : 'volume'} size={small ? 14 : 16} />
      {label}
    </button>
  );
}

/* ---------------- Khối bản dịch tham khảo (VI) + cờ báo khó hiểu ---------------- */

export function ViReference({
  questionId,
  textVi,
  flagged,
  onToggleFlag,
  show = true,
}: {
  questionId: number;
  textVi: string;
  flagged: boolean;
  onToggleFlag: (id: number) => void;
  show?: boolean;
}) {
  if (!show) return null;
  return (
    <div className="vi-ref">
      <div className="flex items-start justify-between gap-3">
        <p className="vi-ref-label">Bản dịch tham khảo (VI)</p>
        <button
          type="button"
          onClick={() => onToggleFlag(questionId)}
          className={`flag-btn ${flagged ? 'flag-btn-on' : ''}`}
          title="Đánh dấu để ôn lại/biên tập sau — tiến trình lưu trên máy bạn"
        >
          <Icon name="flag" size={12} />
          {flagged ? 'Đã báo khó hiểu' : 'Dịch khó hiểu'}
        </button>
      </div>
      <p className="whitespace-pre-line">{textVi || 'Chưa có bản dịch trong dữ liệu nguồn.'}</p>
    </div>
  );
}

/** Nút gập/mở bản dịch — mặc định ẩn để người học tự đọc EN trước. */
export function ViToggle({ open, onToggle, labelOpen = 'Hiện bản dịch VI', labelClose = 'Ẩn bản dịch' }: { open: boolean; onToggle: () => void; labelOpen?: string; labelClose?: string }) {
  return (
    <button type="button" onClick={onToggle} className="btn-ghost btn-ghost-sm" aria-expanded={open}>
      <Icon name={open ? 'eyeOff' : 'eye'} size={14} />
      {open ? labelClose : labelOpen}
    </button>
  );
}

/* ---------------- Panel giải thích sau khi chấm ---------------- */

export function ExplanationPanel({
  q,
  cache,
  onCache,
}: {
  q: Question;
  cache: Record<number, string>;
  onCache: (id: number, vi: string) => void;
}) {
  const [vi, setVi] = useState<string>(cache[q.id] ?? '');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [showVi, setShowVi] = useState(false);

  useEffect(() => {
    setVi(cache[q.id] ?? '');
    setShowVi(false);
    setError(null);
  }, [q.id, cache]);

  const correctOpt = q.options.find((o) => o.key === q.answer);

  const handleTranslate = async () => {
    setLoading(true);
    setError(null);
    try {
      const out = await translateEnToVi(q.explanationEn);
      onCache(q.id, out);
      setVi(out);
      setShowVi(true);
    } catch {
      setError('Không dịch được lúc này (mạng hoặc trình duyệt chặn). Hãy thử lại hoặc đọc bản EN bên dưới.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="explanation-panel" aria-live="polite">
      <div className="flex flex-wrap items-center gap-2">
        <span className="badge badge-answer">
          Đáp án {q.answer ?? '?'}
          {correctOpt ? ` — ${correctOpt.textEn}` : ''}
        </span>
        {q.babokRef && <span className="badge badge-ref">BABOK {q.babokRef}</span>}
        {q.domainKey !== 'unknown' && <span className="badge badge-domain">{q.domainLabel}</span>}
      </div>

      {q.answerConflict && (
        <p className="mt-3 rounded-xl bg-amber-50 px-3 py-2 text-[13px] font-medium text-amber-800 ring-1 ring-amber-200">
          Nguồn gốc mâu thuẫn: đáp án đã ghi là {q.answer}, nhưng phần giải thích/ghi chú lại nhắc khả năng khác
          {q.note ? ` (${q.note})` : ''}. Hãy kiểm chứng với tài liệu BABOK trước khi học thuộc câu này.
        </p>
      )}
      {q.needsReview && (
        <p className="mt-3 rounded-xl bg-rose-50 px-3 py-2 text-[13px] font-medium text-rose-700 ring-1 ring-rose-200">{q.needsReview}</p>
      )}

      <div className="mt-3">
        <p className="panel-label">Giải thích (EN)</p>
        {q.explanationEn ? (
          <p className="whitespace-pre-line text-[15px] leading-relaxed text-slate-700">
            <GlossaryText text={q.explanationEn} />
          </p>
        ) : (
          <p className="text-sm text-slate-500 italic">Nguồn không có phần giải thích cho câu này — chỉ có đáp án.</p>
        )}
      </div>

      {q.explanationEn && (
        <div className="mt-3">
          {showVi && vi ? (
            <div className="vi-ref">
              <p className="vi-ref-label">Giải thích (VI — dịch máy, đã chuẩn hoá thuật ngữ)</p>
              <p className="whitespace-pre-line">{vi}</p>
            </div>
          ) : (
            <button type="button" className="btn-ghost btn-ghost-sm" onClick={handleTranslate} disabled={loading}>
              <Icon name="globe" size={14} />
              {loading ? 'Đang dịch…' : vi ? 'Hiện bản dịch giải thích (VI)' : 'Dịch giải thích sang VI (máy)'}
            </button>
          )}
          {error && <p className="mt-2 text-[13px] text-rose-600">{error}</p>}
          {showVi === false && vi && !error && (
            <span className="ml-2 text-xs text-slate-400">Đã lưu cache trên máy bạn</span>
          )}
          {vi && !showVi && (
            <button
              type="button"
              className="btn-ghost btn-ghost-sm ml-2"
              onClick={() => {
                setShowVi(true);
              }}
            >
              Hiện bản dịch đã lưu
            </button>
          )}
        </div>
      )}
    </div>
  );
}

/* ---------------- Điều hướng phiên học ---------------- */

export function SessionNav({
  index,
  total,
  questionId,
  onPrev,
  onNext,
  onRandom,
  children,
}: {
  index: number;
  total: number;
  questionId: number;
  onPrev: () => void;
  onNext: () => void;
  onRandom: () => void;
  children?: ReactNode;
}) {
  const pct = total ? Math.round(((index + 1) / total) * 100) : 0;
  return (
    <div className="mt-5">
      <div className="flex flex-wrap items-center gap-2">
        <button type="button" className="btn-nav" onClick={onPrev} disabled={index <= 0}>
          <Icon name="chevL" size={16} /> Trước
        </button>
        <button type="button" className="btn-nav" onClick={onNext} disabled={index >= total - 1}>
          Sau <Icon name="chevR" size={16} />
        </button>
        <button type="button" className="btn-nav" onClick={onRandom} disabled={total <= 1}>
          <Icon name="shuffle" size={15} /> Câu ngẫu nhiên
        </button>
        <span className="ml-auto text-sm text-slate-500">
          Câu <strong className="text-ink">{index + 1}/{total}</strong>
          <span className="text-slate-400"> · STT gốc #{questionId}</span>
        </span>
      </div>
      <div className="mt-2.5 h-2 overflow-hidden rounded-full bg-slate-200/80" role="progressbar" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100}>
        <div className="h-full rounded-full bg-gradient-to-r from-indigo-500 to-violet-500 transition-all duration-300" style={{ width: `${pct}%` }} />
      </div>
      {children}
    </div>
  );
}

/* ---------------- Vòng tròn điểm % ---------------- */

export function ScoreRing({ percent, size = 92 }: { percent: number; size?: number }) {
  const color = percent >= 80 ? '#059669' : percent >= 55 ? '#d97706' : '#e11d48';
  return (
    <div
      className="score-ring"
      style={{
        width: size,
        height: size,
        background: `conic-gradient(${color} ${percent}%, #e2e8f0 0)`,
      }}
      role="img"
      aria-label={`Đạt ${percent}%`}
    >
      <div className="score-ring-inner">
        <span className="font-mono text-xl font-bold" style={{ color }}>
          {percent}%
        </span>
      </div>
    </div>
  );
}

export function EmptyPool({ onReset }: { onReset: () => void }) {
  return (
    <div className="card p-8 text-center">
      <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-indigo-50 text-indigo-600">
        <Icon name="layers" size={22} />
      </div>
      <h3 className="text-lg font-bold text-ink">Chưa có câu nào trong bộ lọc này</h3>
      <p className="mx-auto mt-1 max-w-md text-sm text-slate-500">
        Hãy nới lỏng bộ lọc (lĩnh vực, khoảng câu, "chỉ câu sai") — hoặc tắt chế độ "chỉ câu sai" nếu bạn chưa làm sai câu nào.
      </p>
      <button type="button" className="btn-primary mt-4" onClick={onReset}>
        Xoá bộ lọc
      </button>
    </div>
  );
}

export function SourceBadge({ q }: { q: Question }) {
  return (
    <div className="flex flex-wrap items-center gap-1.5">
      {q.domainKey !== 'unknown' ? (
        <span className="badge badge-domain">{q.domainLabel}</span>
      ) : (
        <span className="badge badge-unknown">Chưa phân loại</span>
      )}
      {q.babokRef && <span className="badge badge-ref">BABOK {q.babokRef}</span>}
      {q.answerConflict && <span className="badge badge-warn">Nguồn mâu thuẫn</span>}
      {q.needsReview && <span className="badge badge-warn">Thiếu lựa chọn ở nguồn</span>}
    </div>
  );
}
