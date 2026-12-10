/**
 * Chuẩn hoá thuật ngữ CBAP/BABOK trong bản dịch tiếng Việt (vốn là máy dịch
 * từ Google Sheets). File này được DÙNG CHUNG bởi:
 *  - scripts/import-questions.mjs (chạy lúc build dữ liệu, kết quả nằm trong JSON)
 *  - src/lib/translate.ts (hậu xử lý bản dịch máy của phần giải thích tại runtime)
 * Khi sửa từ điển ở đây thì chạy lại `npm run import:questions` để dữ liệu đồng bộ.
 *
 * Lưu ý trung thực: đây là chuẩn hoá thuật ngữ tự động, KHÔNG phải biên tập
 * lại toàn bộ 249 câu bằng người. Người dùng vẫn nên đánh dấu "dịch khó hiểu"
 * trong app và tự lưu bản dịch của mình.
 */

// [pattern, replacement] — thứ tự quan trọng: cụm dài/đặc thù trước, cụm chung sau.
const RULES = [
  // Lỗi lẫn tiếng Nga trong sheet gốc (câu 2 và 56): "заинтересованных bên"
  [/các nhóm\s+заинтересованных\s+bên/gi, 'các bên liên quan'],
  [/nhóm\s+заинтересованных\s+bên/gi, 'bên liên quan'],

  // Vai trò BA
  [/nhà phân tích kinh doanh/gi, 'chuyên viên phân tích nghiệp vụ (BA)'],
  [/chuyên viên phân tích kinh doanh/gi, 'chuyên viên phân tích nghiệp vụ (BA)'],
  [/nhà phân tích/gi, 'chuyên viên phân tích (BA)'],

  // Giao tiếp (communication) trong BABOK không phải "truyền thông" (media)
  [/kế hoạch truyền thông/gi, 'kế hoạch giao tiếp'],
  [/nhu cầu truyền thông/gi, 'nhu cầu giao tiếp'],
  [/truyền thông phân tích/gi, 'giao tiếp cho phân tích'],

  // Phân tích nghiệp vụ
  [/phân tích kinh doanh/gi, 'phân tích nghiệp vụ (BA)'],

  // Elicitation hay bị dịch cứng thành "khêu gợi/gợi ra"
  [/kỹ thuật khêu gợi/gi, 'kỹ thuật khơi gợi (elicitation)'],
  [/kỹ thuật gợi ra/gi, 'kỹ thuật khơi gợi (elicitation)'],
  [/khêu gợi/gi, 'khơi gợi'],

  // Traceability
  [/truy tìm yêu cầu/gi, 'truy vết yêu cầu'],
  [/"tìm kiếm một yêu cầu"/gi, '"truy vết một yêu cầu (trace)"'],

  // Business solution / SME / business case
  [/giải pháp kinh doanh/gi, 'giải pháp nghiệp vụ'],
  [/chuyên gia về chủ đề/gi, 'chuyên gia nghiệp vụ (SME)'],
  [/chuyên gia chủ đề/gi, 'chuyên gia nghiệp vụ (SME)'],
  [/trường hợp kinh doanh/gi, 'luận chứng kinh tế (Business Case)'],
  [/luận chứng kinh doanh/gi, 'luận chứng kinh tế (Business Case)'],

  // Tài chính / cấu trúc công việc
  [/lợi tức đầu tư/gi, 'lợi nhuận đầu tư (ROI)'],
  [/cấu trúc phân tích công việc/gi, 'cấu trúc phân rã công việc (WBS)'],

  // Cụm vụn do máy dịch
  [/các bên liên quan chung/gi, 'các bên liên quan'],
  [/mức độ trang trọng/gi, 'mức độ hình thức'],

  // Elicitation trong ngữ cảnh BABOK là "khơi gợi", không phải thu thập hồ sơ
  [/thu thập yêu cầu/gi, 'khơi gợi yêu cầu (elicitation)'],
];

export function refineVietnamese(text) {
  if (!text) return '';
  let t = String(text).normalize('NFC');
  for (const [pattern, replacement] of RULES) {
    t = t.replace(pattern, replacement);
  }
  // Dọn dấu vết còn sót: từ tiếng Nga lẻ, khoảng trắng thừa, dòng trống >2.
  t = t.replace(/[а-яёА-ЯЁ]{2,}/g, '').replace(/[ \t]{2,}/g, ' ').replace(/\n{3,}/g, '\n\n');
  // Nguồn đã có sẵn "(BA)"/"(SME)" đứng sau cụm vừa thay -> tránh lặp "(BA) (BA)"
  t = t.replace(/\(BA\)\s*\(BA\)/g, '(BA)').replace(/\(SME\)\s*\(SME\)/g, '(SME)');
  return t.trim();
}
