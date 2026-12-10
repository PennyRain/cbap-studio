import { findTermMatches, stripDiacritics, GLOSSARY } from '../data/glossary';

/* ---------------- Chuẩn hoá & so khớp ---------------- */

export function normalizeWords(text: string): string[] {
  return stripDiacritics(text.toLowerCase())
    .replace(/[^a-z0-9\s']/g, ' ')
    .split(/\s+/)
    .filter(Boolean);
}

export function normalizeForCompare(text: string): string {
  return normalizeWords(text).join(' ');
}

export function levenshtein(a: string, b: string): number {
  const m = a.length;
  const n = b.length;
  const dp = Array.from({ length: m + 1 }, (_, i) => [i, ...Array(n).fill(0)]);
  for (let j = 1; j <= n; j++) dp[0][j] = j;
  for (let i = 1; i <= m; i++) {
    for (let j = 1; j <= n; j++) {
      dp[i][j] = Math.min(
        dp[i - 1][j] + 1,
        dp[i][j - 1] + 1,
        dp[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1),
      );
    }
  }
  return dp[m][n];
}

/** Chấp nhận sai 1 ký tự với từ dài, và chấp nhận số nhiều/số ít (stakeholder ~ stakeholders). */
export function clozeMatch(input: string, answer: string): boolean {
  const a = normalizeForCompare(input);
  const b = normalizeForCompare(answer);
  if (!a) return false;
  if (a === b) return true;
  if (a === `${b}s` || a === `${b}es` || b === `${a}s` || b === `${a}es`) return true;
  if (b.length >= 6 && levenshtein(a, b) <= 1) return true;
  return false;
}

/* ---------------- Word diff cho đọc to / chính tả (LCS) ---------------- */

export interface WordDiffResult {
  /** % từ của câu gốc được nói/đọc đúng (matched / total target words) */
  percent: number;
  matched: number;
  total: number;
  extra: number;
  /** Với mỗi từ trong câu gốc: true nếu khớp */
  targetFlags: boolean[];
  /** Từ gốc bị thiếu/sai (để luyện lại) */
  missedWords: string[];
  /** Transcript đã chuẩn hoá (để hiển thị) */
  spokenNormalized: string;
}

export function wordDiff(target: string, spoken: string): WordDiffResult {
  const t = normalizeWords(target);
  const s = normalizeWords(spoken);
  const m = t.length;
  const n = s.length;
  // Bảng LCS
  const dp: number[][] = Array.from({ length: m + 1 }, () => Array(n + 1).fill(0));
  for (let i = m - 1; i >= 0; i--) {
    for (let j = n - 1; j >= 0; j--) {
      dp[i][j] = t[i] === s[j] ? dp[i + 1][j + 1] + 1 : Math.max(dp[i + 1][j], dp[i][j + 1]);
    }
  }
  const targetFlags = Array(m).fill(false);
  let i = 0;
  let j = 0;
  let matched = 0;
  while (i < m && j < n) {
    if (t[i] === s[j]) {
      targetFlags[i] = true;
      matched++;
      i++;
      j++;
    } else if (dp[i + 1][j] >= dp[i][j + 1]) {
      i++;
    } else {
      j++;
    }
  }
  const rawTargetWords = target.match(/[A-Za-z0-9']+/g) ?? [];
  const missedWords = rawTargetWords.filter((_, idx) => !targetFlags[idx]);
  return {
    percent: m === 0 ? 0 : Math.round((matched / m) * 100),
    matched,
    total: m,
    extra: Math.max(0, n - matched),
    targetFlags,
    missedWords,
    spokenNormalized: s.join(' '),
  };
}

export function gradeLabel(percent: number): string {
  if (percent >= 90) return 'Xuất sắc — phát âm & độ chính xác rất tốt';
  if (percent >= 75) return 'Khá tốt — còn vài từ cần luyện lại';
  if (percent >= 55) return 'Đạt yêu cầu tối thiểu — hãy nghe mẫu và đọc lại';
  if (percent > 0) return 'Chưa ổn — đọc chậm lại, nghe mẫu rồi thử lại';
  return 'Chưa nhận diện được giọng nói';
}

/* ---------------- Kiểm tra đã dịch đủ thuật ngữ then chốt ---------------- */

export interface CoverageItem {
  term: string;
  vi: string;
  covered: boolean;
}

/** EN->VI: thuật ngữ EN xuất hiện trong câu gốc; kiếm bản dịch của người học có chứa nghĩa VI tương ứng không. */
export function translationCoverage(enSource: string, userVi: string): CoverageItem[] {
  const matches = findTermMatches(enSource);
  const seen = new Set<string>();
  const items: CoverageItem[] = [];
  const userNorm = stripDiacritics(userVi.toLowerCase());
  for (const mt of matches) {
    const key = mt.term.term;
    if (seen.has(key)) continue;
    seen.add(key);
    const covered = mt.term.viKeywords.some((kw) => userNorm.includes(kw));
    items.push({ term: mt.surface, vi: mt.term.vi, covered });
  }
  return items;
}

/** VI->EN: kiểm tra các thuật ngữ EN then chốt đã xuất hiện trong bản dịch của người học chưa. */
export function reverseCoverage(enRef: string, userEn: string): CoverageItem[] {
  const matches = findTermMatches(enRef);
  const seen = new Set<string>();
  const items: CoverageItem[] = [];
  const user = ` ${normalizeForCompare(userEn)} `;
  for (const mt of matches) {
    const key = mt.term.term;
    if (seen.has(key)) continue;
    seen.add(key);
    const needle = normalizeForCompare(mt.term.term);
    items.push({ term: mt.surface, vi: mt.term.vi, covered: user.includes(` ${needle} `) || user.includes(` ${needle}s `) });
  }
  return items;
}

/* ---------------- Tách câu / chọn câu chính ---------------- */

export function splitSentences(text: string): string[] {
  const flat = text.replace(/\s+/g, ' ').trim();
  const parts = flat.match(/[^.!?]+[.!?]+["')]?|[^.!?]+$/g) ?? [flat];
  return parts.map((p) => p.trim()).filter((p) => p.length > 12);
}

/** Câu dùng cho luyện nghe/đọc/dịch: ưu tiên câu vừa độ dài (40–220 ký tự), tránh câu cụt quá ngắn. */
export function mainSentence(text: string): string {
  const sentences = splitSentences(text);
  if (sentences.length === 0) return text.trim();
  const usable = sentences.filter((s) => s.length >= 40 && s.length <= 240);
  const pool = usable.length ? usable : sentences;
  return pool.reduce((best, s) => (s.length > best.length ? s : best), pool[0]);
}

/* ---------------- Chọn từ điền khuyết ---------------- */

const STOPWORDS = new Set(
  'the a an and or of to in is are was were be been being for on at by with as it its this that these those from then than so such if when while which who whom whose what where why how do does did can could should would will shall may might must not no nor but also very more most other some any each either neither both all few only own same too just now i you he she we they me him her us them my your his their our mine yours ours theirs am'.split(/\s+/),
);

export interface ClozeBlank {
  /** Vị trí (index trong mảng word tokens) */
  tokenIndex: number;
  answer: string;
  /** Thuật ngữ glossary nếu từ thuộc cụm thuật ngữ */
  term?: string;
  kind: 'term' | 'content';
}

export interface ClozePlan {
  /** Các token của câu (giữ nguyên dấu câu tách riêng khi render) */
  tokens: { text: string; start: number; end: number }[];
  blanks: ClozeBlank[];
}

function seededRandom(seed: number) {
  let s = seed >>> 0 || 1;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

/**
 * Chọn `count` chỗ trống: ưu tiên thuật ngữ BABOK trong câu, sau đó là từ nội dung dài.
 * Không chọn từ đầu câu và không chọn 2 từ kề nhau.
 */
export function pickCloze(sentence: string, count: number, seed: number): ClozePlan {
  const tokens: ClozePlan['tokens'] = [];
  const re = /[A-Za-z][A-Za-z'-]*/g;
  let m: RegExpExecArray | null;
  while ((m = re.exec(sentence)) !== null) {
    tokens.push({ text: m[0], start: m.index, end: m.index + m[0].length });
  }
  const rnd = seededRandom(seed);
  const termMatches = findTermMatches(sentence);
  const termByToken = new Map<number, { term: string; tokenCount: number }>();
  tokens.forEach((tok, idx) => {
    const hit = termMatches.find((tm) => tok.start >= tm.start && tok.start < tm.end);
    if (hit) termByToken.set(idx, { term: hit.term.term, tokenCount: normalizeWords(hit.term.term).length });
  });

  interface Candidate {
    tokenIndex: number;
    answer: string;
    term?: string;
    kind: 'term' | 'content';
    weight: number;
  }
  const candidates: Candidate[] = [];
  tokens.forEach((tok, idx) => {
    if (idx === 0) return;
    const word = tok.text.toLowerCase().replace(/'s$/, '');
    const termInfo = termByToken.get(idx);
    if (termInfo && idx + termInfo.tokenCount <= tokens.length) {
      // Chỉ trống hoá token đầu của cụm thuật ngữ nếu cụm ≥2 từ; cụm 1 từ trống cả từ.
      const isFirstOfTerm = tokens[idx].start === termMatches.find((tm) => tm.term.term === termInfo.term && tok.start >= tm.start && tok.start < tm.end)?.start;
      if (isFirstOfTerm || termInfo.tokenCount === 1) {
        const g = GLOSSARY.find((x) => x.term === termInfo.term);
        candidates.push({
          tokenIndex: idx,
          answer: tokens.slice(idx, idx + termInfo.tokenCount).map((t) => t.text).join(' '),
          term: termInfo.term,
          kind: 'term',
          weight: 2 + (g?.clozeWeight ?? 3) + rnd() * 2,
        });
      }
      return;
    }
    if (word.length >= 4 && !STOPWORDS.has(word)) {
      candidates.push({ tokenIndex: idx, answer: tok.text, kind: 'content', weight: 1 + rnd() * 2 + word.length / 10 });
    }
  });

  candidates.sort((a, b) => b.weight - a.weight);
  const chosen: Candidate[] = [];
  const usedTokens = new Set<number>();
  for (const c of candidates) {
    if (chosen.length >= count) break;
    const span = [c.tokenIndex, c.tokenIndex + 1];
    if (span.some((t) => usedTokens.has(t) || usedTokens.has(t - 1) || usedTokens.has(t + 1))) continue;
    chosen.push(c);
    span.forEach((t) => usedTokens.add(t));
  }
  chosen.sort((a, b) => a.tokenIndex - b.tokenIndex);
  return {
    tokens,
    blanks: chosen.map((c) => ({ tokenIndex: c.tokenIndex, answer: c.answer, term: c.term, kind: c.kind })),
  };
}

/* ---------------- Tiện ích phiên học ---------------- */

export function shuffle<T>(arr: T[], seed?: number): T[] {
  const out = [...arr];
  const rnd = seed !== undefined ? seededRandom(seed) : Math.random;
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(rnd() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

export function hashString(s: string): number {
  let h = 0;
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0;
  return h;
}
