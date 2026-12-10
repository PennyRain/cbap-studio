#!/usr/bin/env node
/**
 * Import câu hỏi CBAP từ Google Sheets của bản web gốc -> src/data/questions.json
 *
 * Chạy:  npm run import:questions
 * Tuỳ chọn: SHEET_ID=<id khác> npm run import:questions
 *           node scripts/import-questions.mjs --file=_sheet_raw.json  (dùng file gviz đã tải sẵn, không cần mạng)
 *
 * Xử lý các lỗi dữ liệu đã phát hiện trong sheet gốc:
 *  - Ô đáp án dính cả lời giải ("Đáp án B, (7.1.4.1 ...) ...") -> tách letter + explanation
 *  - Câu 142, 143 thiếu toàn bộ lựa chọn -> giữ câu, đánh dấu needsReview (app sẽ cảnh báo, không bịa đáp án)
 *  - Câu 165: lựa chọn A dính cả B trong 1 ô (kèm ký tự Beta Hy Lạp) -> tách lại
 *  - Câu 27: đáp án ghi A nhưng giải thích nói C -> gắn cờ answerConflict
 *  - Câu 84: ghi chú ở cột H "Chọn C, Đáp án A..." + lời giải dài -> đưa vào explanation, gắn cờ xung đột
 *  - STT dạng float "1.0" -> số nguyên; tiền tố "A. " trong ô lựa chọn -> tách riêng
 *  - Bản dịch VI lẫn tiếng Nga + thuật ngữ cứng -> qua shared/refine-vi.js
 *  - Suy ra lĩnh vực BABOK (domain) từ mã tham chiếu trong lời giải, vd "(7.1.4.1 ..."
 */
import { writeFileSync, existsSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { refineVietnamese } from '../shared/refine-vi.js';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const OUT = join(ROOT, 'src', 'data', 'questions.json');
const SHEET_ID = process.env.SHEET_ID || '1xe7PU7fwnfpWIP7hqSH4ZSSCDHTn5tY7';

// BABOK v3 — tên chương theo số chương suy ra từ mã tham chiếu (vd 7.1.4.1 -> chương 7)
const CHAPTERS = {
  1: '1 · Giới thiệu BABOK',
  2: '2 · Khái niệm cốt lõi BA',
  3: '3 · Lập kế hoạch & giám sát BA',
  4: '4 · Khơi gợi & cộng tác',
  5: '5 · Quản lý vòng đời yêu cầu',
  6: '6 · Phân tích chiến lược',
  7: '7 · Phân tích yêu cầu & thiết kế',
  8: '8 · Đánh giá giải pháp',
  9: '9 · Năng lực nền tảng',
  10: '10 · Kỹ thuật BA',
  11: '11 · Quan điểm (Perspectives)',
  12: '12 · Công cụ & công nghệ BA',
};

function cleanText(s) {
  return String(s ?? '')
    .normalize('NFC')
    .replace(new RegExp(String.fromCharCode(0xf0e0), 'g'), '\u2192') // private-use glyph U+F0E0 trong sheet
    .replace(/\r\n/g, '\n')
    .replace(/[ \t]+\n/g, '\n')
    .replace(/\n{3,}/g, '\n\n')
    // dòng rác "/" đứng riêng cuối câu (câu 142/143)
    .replace(/\n\/\s*$/, '')
    .trim();
}

function cell(row, i) {
  const c = row?.c;
  if (!c || i >= c.length || !c[i]) return '';
  const v = c[i].v;
  return v == null ? '' : String(v);
}

/** Tách "Đáp án B, (7.1... ) lời giải..." -> { letter, explanation } */
function parseAnswer(raw) {
  const text = cleanText(raw);
  const m = text.match(/^[^A-Za-z0-9]{0,3}(?:Đáp\s*[áa]n|Đán\s*[áa]n)?\s*[:]?\s*([A-D])\b/i);
  if (!m) {
    const m2 = text.match(/\b([A-D])\b/);
    return { letter: m2 ? m2[1].toUpperCase() : null, explanation: text };
  }
  const letter = m[1].toUpperCase();
  let explanation = text.slice(m[0].length).replace(/^[\s,.:;)\-–—]+/, '').trim();
  return { letter, explanation };
}

/** Ô lựa chọn có thể dính 2 lựa chọn ("A. $695,448\nΒ. $453,635") -> tách theo marker đầu dòng */
function splitOptions(cells) {
  const out = [];
  for (const rawCell of cells) {
    const text = cleanText(rawCell);
    if (!text) continue;
    const parts = text.split(/\n\s*(?=[A-DΒ]\s*[.)]\s)/);
    for (const part of parts) {
      const p = part.trim();
      if (!p) continue;
      const m = p.match(/^([A-DΒ])\s*[.)]\s*/);
      out.push({ marker: m ? m[1].toUpperCase().replace('Β', 'B') : null, text: m ? p.slice(m[0].length).trim() : p });
    }
  }
  // Gán lại key A-D theo vị trí khi marker thiếu/không theo thứ tự; giữ marker nếu hợp lệ và chưa trùng.
  const used = new Set();
  return out.map((o, i) => {
    let key = o.marker && !used.has(o.marker) ? o.marker : 'ABCD'[i] || String(i + 1);
    used.add(key);
    return { key, text: o.text };
  });
}

function inferDomain(explanation) {
  // Ưu tiên theo độ tin cậy: "BABOK 6.2..." > "(7.1.4.1 ..." > mã đầu đoạn > mã bất kỳ trong lời giải.
  const patterns = [
    /BABOK(?:\s*v3)?[^0-9]{0,15}(\d{1,2})\.(\d{1,2})/i,
    /\((\d{1,2})\.(\d{1,2})/,
    /^\s*\(?(\d{1,2})\.(\d{1,2})(?:\.\d{1,3}){1,2}\b/,
    /\b(\d{1,2})\.(\d{1,2})(?:\.\d{1,3}){1,2}\b/,
  ];
  for (const p of patterns) {
    const m = explanation.match(p);
    if (m && CHAPTERS[Number(m[1])]) {
      return { domainKey: String(Number(m[1])), domainLabel: CHAPTERS[Number(m[1])] };
    }
  }
  return { domainKey: 'unknown', domainLabel: 'Chưa phân loại' };
}

function extractRef(explanation) {
  const m = explanation.match(/\(?\b(\d{1,2}\.\d{1,2}(?:\.\d{1,3}){0,2}(?:\s*[—\-:]\s*[^)\n]{2,60})?)\s*\)?/);
  return m ? m[1].trim() : null;
}

async function loadRows() {
  const fileArg = process.argv.find((a) => a.startsWith('--file='));
  if (fileArg) {
    const p = fileArg.slice('--file='.length);
    if (!existsSync(p)) throw new Error(`Không tìm thấy file: ${p}`);
    return JSON.parse(readFileSync(p, 'utf8')).table.rows;
  }
  const url = `https://docs.google.com/spreadsheets/d/${SHEET_ID}/gviz/tq?tqx=out:json`;
  const res = await fetch(url);
  if (!res.ok) throw new Error(`Tải sheet thất bại: HTTP ${res.status}`);
  const text = await res.text();
  const m = text.match(/\((.*)\);?\s*$/s);
  if (!m) throw new Error('Định dạng phản hồi gviz không như mong đợi');
  return JSON.parse(m[1]).table.rows;
}

const rows = await loadRows();
const questions = [];
const report = { total: 0, needsReview: [], answerConflict: [], missingOptions: [], domains: {} };

for (const row of rows) {
  const id = Math.round(Number(cell(row, 0)));
  const questionEn = cleanText(cell(row, 1));
  if (!questionEn || Number.isNaN(id)) continue;

  const optPairs = splitOptions([cell(row, 2), cell(row, 3), cell(row, 4), cell(row, 5)]);
  const viOptTexts = [cell(row, 9), cell(row, 10), cell(row, 11), cell(row, 12)].map(cleanText);
  // Dịch VI của lựa chọn cũng có thể dính nhau như bản EN (câu 165) -> tách tương tự rồi ghép theo thứ tự
  const viSplit = splitOptions(viOptTexts);

  const { letter, explanation: rawExplanation } = parseAnswer(cell(row, 6));
  const colH = cleanText(cell(row, 7)); // cột phụ chứa ghi chú/lời giải ở vài câu (vd câu 84)
  let explanation = cleanText(rawExplanation);
  const noteParts = [];
  if (colH && colH !== explanation) {
    if (/chọn\s*[A-D]/i.test(colH) && letter && new RegExp(`chọn\\s*${letter === 'A' ? 'C' : 'A'}`, 'i').test(colH)) {
      noteParts.push(colH.split('\n')[0]);
    }
    if (colH.length > explanation.length) explanation = colH;
  }

  const conflictMatch = explanation.match(/giải thích là\s*([A-D])/i);
  const answerConflict = Boolean(
    (conflictMatch && conflictMatch[1].toUpperCase() !== letter) || noteParts.length > 0,
  );

  const options = optPairs.map((o, i) => ({
    key: o.key,
    textEn: o.text,
    textVi: refineVietnamese(viSplit[i]?.text || ''),
  }));

  const { domainKey, domainLabel } = inferDomain(explanation);
  report.domains[domainLabel] = (report.domains[domainLabel] || 0) + 1;
  if (options.length === 0) report.missingOptions.push(id);
  if (answerConflict) report.answerConflict.push(id);

  const q = {
    id,
    packId: 'cbap',
    questionEn,
    questionVi: refineVietnamese(cleanText(cell(row, 8))),
    options,
    answer: letter,
    explanationEn: explanation,
    babokRef: extractRef(explanation),
    domainKey,
    domainLabel,
  };
  if (options.length === 0) q.needsReview = 'Thiếu lựa chọn trong nguồn gốc — cần bổ sung đáp án trước khi luyện trắc nghiệm.';
  if (answerConflict) q.answerConflict = true;
  if (noteParts.length) q.note = noteParts.join(' · ');
  if (!letter) q.needsReview = (q.needsReview ? q.needsReview + ' ' : '') + 'Không đọc được đáp án trong nguồn.';
  questions.push(q);
}

questions.sort((a, b) => a.id - b.id);
report.total = questions.length;
report.needsReview = questions.filter((q) => q.needsReview).map((q) => q.id);

writeFileSync(OUT, JSON.stringify(questions, null, 1) + '\n', 'utf8');
console.log(`✓ Đã ghi ${OUT}`);
console.log(`  Tổng câu: ${report.total}`);
console.log(`  Thiếu lựa chọn (needsReview): ${report.missingOptions.join(', ') || 'không có'}`);
console.log(`  Xung đột đáp án/giải thích (answerConflict): ${report.answerConflict.join(', ') || 'không có'}`);
console.log('  Phân bố theo lĩnh vực BABOK:', report.domains);

