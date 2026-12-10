/**
 * Thuật ngữ BABOK cốt lõi xuất hiện xuyên suốt bộ câu hỏi.
 * - `defEn`: định nghĩa tiếng Anh ngắn gọn (viết lại để học, không trích nguyên văn BABOK).
 * - `viKeywords`: các cách diễn đạt tiếng Việt được chấp nhận khi chấm "đã dịch đủ thuật ngữ".
 * GlossaryText trong UI tự nhận diện các thuật ngữ này trong câu hỏi và cho bấm để xem nghĩa.
 */
export interface GlossaryTerm {
  term: string;
  vi: string;
  defEn: string;
  viKeywords: string[];
  /** Ưu tiên khi điền khuyết: số càng cao càng dễ được chọn làm chỗ trống */
  clozeWeight: number;
}

export const GLOSSARY: GlossaryTerm[] = [
  { term: 'business analyst', vi: 'chuyên viên phân tích nghiệp vụ (BA)', defEn: 'The person who analyses needs and recommends solutions that deliver value to stakeholders.', viKeywords: ['chuyen vien phan tich', 'phan tich nghiep vu'], clozeWeight: 5 },
  { term: 'stakeholder', vi: 'bên liên quan (stakeholder)', defEn: 'A person or group that affects, or is affected by, a change or a solution.', viKeywords: ['ben lien quan'], clozeWeight: 5 },
  { term: 'requirement', vi: 'yêu cầu', defEn: 'A condition or capability needed by stakeholders to solve a problem or achieve an objective.', viKeywords: ['yeu cau'], clozeWeight: 4 },
  { term: 'business requirements', vi: 'yêu cầu nghiệp vụ/kinh doanh', defEn: 'Goals and objectives that describe why a change is needed.', viKeywords: ['yeu cau nghiep vu', 'yeu cau kinh doanh'], clozeWeight: 4 },
  { term: 'stakeholder requirements', vi: 'yêu cầu của các bên liên quan', defEn: 'Needs, wants and expectations that stakeholders have.', viKeywords: ['ben lien quan'], clozeWeight: 4 },
  { term: 'solution requirements', vi: 'yêu cầu giải pháp', defEn: 'Capabilities and qualities a solution must have.', viKeywords: ['giai phap'], clozeWeight: 4 },
  { term: 'transition requirement', vi: 'yêu cầu chuyển đổi (transition)', defEn: 'Temporary capabilities needed to move from the current state to the future state.', viKeywords: ['chuyen doi'], clozeWeight: 4 },
  { term: 'elicitation', vi: 'khơi gợi (elicitation)', defEn: 'Learning about stakeholder needs through activities such as interviews and workshops.', viKeywords: ['khoi goi', 'thu thap'], clozeWeight: 5 },
  { term: 'traceability', vi: 'khả năng truy vết (traceability)', defEn: 'Tracking relationships between requirements and designs from need to implemented solution.', viKeywords: ['truy vet', 'theo doi', 'lien ket'], clozeWeight: 5 },
  { term: 'current state', vi: 'trạng thái hiện tại (current state)', defEn: 'How the enterprise operates now — its processes, capabilities and gaps.', viKeywords: ['hien tai'], clozeWeight: 4 },
  { term: 'future state', vi: 'trạng thái tương lai (future state)', defEn: 'The desired conditions once the change has been implemented.', viKeywords: ['tuong lai'], clozeWeight: 4 },
  { term: 'change strategy', vi: 'chiến lược thay đổi (change strategy)', defEn: 'An approach for making the transition and achieving the future state.', viKeywords: ['chien luoc thay doi', 'chien luoc'], clozeWeight: 4 },
  { term: 'business case', vi: 'luận chứng kinh tế (Business Case)', defEn: 'A justification for a change based on costs, benefits and risks.', viKeywords: ['luan chung', 'kinh te'], clozeWeight: 4 },
  { term: 'solution scope', vi: 'phạm vi giải pháp', defEn: 'The part of the solution that will be implemented.', viKeywords: ['pham vi giai phap'], clozeWeight: 4 },
  { term: 'validation', vi: 'xác nhận giá trị (validation)', defEn: 'Checking a solution or requirement actually meets stakeholder needs.', viKeywords: ['xac nhan gia tri', 'xac nhan'], clozeWeight: 4 },
  { term: 'verification', vi: 'kiểm tra đúng chuẩn (verification)', defEn: 'Checking work products for correctness, completeness and consistency.', viKeywords: ['kiem tra', 'kiem chung'], clozeWeight: 4 },
  { term: 'gap analysis', vi: 'phân tích khoảng cách (gap analysis)', defEn: 'Comparing current and future states to find what is missing.', viKeywords: ['khoang cach', 'chenh lech'], clozeWeight: 4 },
  { term: 'root cause', vi: 'nguyên nhân gốc rễ (root cause)', defEn: 'The underlying reason a problem or performance variance occurs.', viKeywords: ['nguyen nhan goc'], clozeWeight: 4 },
  { term: 'prioritization', vi: 'ưu tiên hoá (prioritization)', defEn: 'Ranking requirements by relative importance and value.', viKeywords: ['uu tien'], clozeWeight: 4 },
  { term: 'prioritize', vi: 'ưu tiên hoá', defEn: 'To rank requirements by relative importance and value.', viKeywords: ['uu tien'], clozeWeight: 3 },
  { term: 'governance', vi: 'quản trị (governance)', defEn: 'How decisions are made and controlled during business analysis work.', viKeywords: ['quan tri'], clozeWeight: 4 },
  { term: 'collaboration', vi: 'cộng tác', defEn: 'Working together with stakeholders to reach shared understanding.', viKeywords: ['cong tac', 'hop tac'], clozeWeight: 3 },
  { term: 'engagement', vi: 'sự gắn kết/phối hợp (engagement)', defEn: 'Keeping stakeholders involved and committed to the initiative.', viKeywords: ['gan ket', 'phoi hop', 'tham gia'], clozeWeight: 3 },
  { term: 'assumption', vi: 'giả định', defEn: 'Something accepted as true without proof, which may affect the initiative.', viKeywords: ['gia dinh'], clozeWeight: 4 },
  { term: 'constraint', vi: 'ràng buộc', defEn: 'A limitation on what solutions or approaches are possible.', viKeywords: ['rang buoc'], clozeWeight: 4 },
  { term: 'risk tolerance', vi: 'khẩu vị rủi ro (risk tolerance)', defEn: 'How much uncertainty and risk stakeholders are willing to accept.', viKeywords: ['rui ro'], clozeWeight: 4 },
  { term: 'risk', vi: 'rủi ro', defEn: 'An uncertain event that could affect value positively or negatively.', viKeywords: ['rui ro'], clozeWeight: 2 },
  { term: 'capability', vi: 'năng lực (capability)', defEn: 'An ability of the enterprise to achieve an outcome.', viKeywords: ['nang luc'], clozeWeight: 3 },
  { term: 'solution', vi: 'giải pháp', defEn: 'A combination of components people, processes and technology use to meet needs.', viKeywords: ['giai phap'], clozeWeight: 3 },
  { term: 'design option', vi: 'phương án thiết kế (design option)', defEn: 'A way of meeting requirements and achieving the future state.', viKeywords: ['phuong an thiet ke', 'thiet ke'], clozeWeight: 4 },
  { term: 'solution approach', vi: 'cách tiếp cận giải pháp', defEn: 'How a solution will be created, purchased or combined.', viKeywords: ['cach tiep can'], clozeWeight: 4 },
  { term: 'enterprise limitation', vi: 'giới hạn của tổ chức (enterprise limitation)', defEn: 'Internal factors that may limit a solution or its adoption.', viKeywords: ['gioi han'], clozeWeight: 4 },
  { term: 'performance measure', vi: 'chỉ số đo hiệu năng (performance measure)', defEn: 'A metric used to judge whether a solution delivers value.', viKeywords: ['chi so', 'hieu nang', 'do luong'], clozeWeight: 4 },
  { term: 'potential value', vi: 'giá trị tiềm năng', defEn: 'The benefit a solution could deliver if implemented well.', viKeywords: ['gia tri'], clozeWeight: 3 },
  { term: 'business rule', vi: 'quy tắc nghiệp vụ (business rule)', defEn: 'A policy or condition that guides how the enterprise operates.', viKeywords: ['quy tac nghiep vu', 'quy tac'], clozeWeight: 4 },
  { term: 'acceptance criteria', vi: 'tiêu chí nghiệm thu', defEn: 'Conditions a solution must meet to be accepted.', viKeywords: ['tieu chi nghiem thu', 'nghiem thu'], clozeWeight: 4 },
  { term: 'workshop', vi: 'hội thảo/workshop khơi gợi', defEn: 'A facilitated group session to elicit and agree requirements.', viKeywords: ['workshop', 'hoi thao'], clozeWeight: 3 },
  { term: 'interview', vi: 'phỏng vấn', defEn: 'A conversation to elicit needs from one stakeholder at a time.', viKeywords: ['phong van'], clozeWeight: 3 },
  { term: 'survey', vi: 'khảo sát (survey/questionnaire)', defEn: 'A set of questions used to collect information from many people.', viKeywords: ['khao sat'], clozeWeight: 3 },
  { term: 'observation', vi: 'quan sát', defEn: 'Watching how work is actually performed.', viKeywords: ['quan sat'], clozeWeight: 3 },
  { term: 'prototyping', vi: 'tạo mẫu thử (prototyping)', defEn: 'Building a rough model so stakeholders can experience a solution.', viKeywords: ['mau thu', 'nguyen mau'], clozeWeight: 4 },
  { term: 'use case', vi: 'ca sử dụng (use case)', defEn: 'A description of how an actor interacts with a solution to achieve a goal.', viKeywords: ['ca su dung'], clozeWeight: 4 },
  { term: 'process model', vi: 'mô hình quy trình (process model)', defEn: 'A visual representation of workflows and business processes.', viKeywords: ['mo hinh quy trinh', 'quy trinh'], clozeWeight: 3 },
  { term: 'data model', vi: 'mô hình dữ liệu (data model)', defEn: 'A representation of data elements and their relationships.', viKeywords: ['mo hinh du lieu', 'du lieu'], clozeWeight: 3 },
  { term: 'SWOT analysis', vi: 'phân tích SWOT', defEn: 'Evaluating strengths, weaknesses, opportunities and threats.', viKeywords: ['swot'], clozeWeight: 4 },
  { term: 'feasibility', vi: 'tính khả thi', defEn: 'Whether a solution approach can realistically be delivered.', viKeywords: ['kha thi'], clozeWeight: 3 },
  { term: 'deliverable', vi: 'sản phẩm đầu ra (deliverable)', defEn: 'Any work product produced during business analysis.', viKeywords: ['san pham'], clozeWeight: 2 },
  { term: 'benefit', vi: 'lợi ích (benefit)', defEn: 'A positive outcome or value gained from a change.', viKeywords: ['loi ich'], clozeWeight: 2 },
  { term: 'threshold', vi: 'ngưỡng (threshold)', defEn: 'A level at which a measure triggers action or concern.', viKeywords: ['nguong'], clozeWeight: 3 },
  { term: 'variance', vi: 'độ lệch (variance)', defEn: 'The difference between expected and actual performance.', viKeywords: ['do lech', 'chenh lech'], clozeWeight: 3 },
];

/** Chuẩn hoá để so khớp không phân biệt hoa/thường và dấu tiếng Việt. */
export function stripDiacritics(s: string): string {
  return s
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D');
}

export interface TermMatch {
  start: number;
  end: number;
  term: GlossaryTerm;
  surface: string;
}

/** Tìm các thuật ngữ glossary xuất hiện trong texto, ưu tiên cụm dài & không chồng lấn. */
export function findTermMatches(text: string): TermMatch[] {
  const matches: TermMatch[] = [];
  const lower = text.toLowerCase();
  for (const term of GLOSSARY) {
    const needle = term.term.toLowerCase();
    const variants = [needle, `${needle}s`, `${needle}es`];
    for (const v of variants) {
      let i = lower.indexOf(v);
      while (i !== -1) {
        const before = i === 0 ? ' ' : lower[i - 1];
        const afterIdx = i + v.length;
        const after = afterIdx >= lower.length ? ' ' : lower[afterIdx];
        if (!/[a-z0-9]/.test(before) && !/[a-z0-9]/.test(after)) {
          matches.push({ start: i, end: afterIdx, term, surface: text.slice(i, afterIdx) });
        }
        i = lower.indexOf(v, i + 1);
      }
    }
  }
  matches.sort((a, b) => a.start - b.start || b.end - a.end);
  const kept: TermMatch[] = [];
  let lastEnd = -1;
  for (const m of matches) {
    if (m.start >= lastEnd) {
      kept.push(m);
      lastEnd = m.end;
    }
  }
  return kept;
}
