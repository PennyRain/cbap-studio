# CBAP Studio — Học CBAP bằng tiếng Anh

Bản clone + nâng cấp từ [cbap-quiz-practice-2026.web.app](https://cbap-quiz-practice-2026.web.app/):
cùng bộ câu hỏi (249 câu, nhập từ Google Sheets của bản gốc), nhưng thay vì chỉ làm trắc nghiệm
rồi đọc bản dịch máy cứng, app luyện **đồng thời tiếng Anh** trên chính các câu CBAP đó.

## 5 chế độ luyện

| Chế độ | Cách luyện |
|---|---|
| **Trắc nghiệm** | Làm như bản gốc nhưng 1 câu/màn hình, hiện/ẩn bản dịch VI theo ý muốn, nghe câu hỏi (TTS), bấm thuật ngữ BABOK để xem nghĩa, xem giải thích + mã BABOK, lưu câu sai để ôn lại. Phím tắt `1–4`/`A–D`, `Enter` để kiểm tra. |
| **Điền khuyết** | Hệ thống che **thuật ngữ BABOK** (stakeholder, elicitation, traceability…) hoặc từ nội dung ngẫu nhiên trong câu hỏi/đáp án đúng — bạn tự điền. Chọn 1–3 chỗ trống, xin gợi ý chữ đầu, nghe câu gốc. |
| **Dịch câu** | Tự dịch Anh→Việt hoặc Việt→Anh trước, sau đó đối chiếu. App kiểm tra các **thuật ngữ then chốt** đã được giữ đúng chưa (VI↔EN), cho tự chấm "đúng ý/chưa đúng", và **lưu bản dịch của chính bạn** thành tham khảo cho lần sau. |
| **Nghe hiểu** | Câu hỏi bị ẩn chữ, chỉ phát giọng đọc (chỉnh tốc độ 0.8×/0.95×/1.1×) rồi chọn đáp án; hoặc luyện **chep chính tả** và được chấm từng từ. Mở transcript khi cần. |
| **Đọc to** | Nghe mẫu → đọc to → trình duyệt nhận diện giọng nói (SpeechRecognition) và **chấm % từ khớp**, tô màu từ sai/thiếu, lưu kỷ lục từng câu. |

Bộ lọc dùng chung: lĩnh vực BABOK suy ra từ mã tham chiếu trong lời giải, khoảng số thứ tự,
tìm kiếm EN/VI, số câu/phiên (10/20/50/tất cả), trộn câu, và **chỉ ôn câu đã làm sai**.

## Vì sao chọn Vite + React + TypeScript (deploy free 100%)

Ứng dụng này **không cần backend**: câu hỏi nằm trong file JSON trong repo, tiến trình học lưu
bằng `localStorage`, giọng nói dùng Web Speech API có sẵn trong trình duyệt (không API key).
Vì vậy một SPA tĩnh là lựa chọn nhẹ và rẻ nhất:

- **Vite + React + TypeScript** — build ra thư mục `dist/` toàn file tĩnh, chạy ở mọi nền tảng free.
- **Tailwind CSS v4** — giao diện, không cần thêm UI kit.
- *Không* dùng Next.js/server vì không có SSR, database hay đăng nhập nào cần đến; Next chỉ tăng độ phức tạp khi deploy Pages.
- `base: './'` trong `vite.config.ts` giúp cùng một bản build chạy được cả ở domain gốc lẫn subpath (GitHub Pages).

### Deploy free — chọn 1 trong các cách sau

Cả 4 cách đều **không tốn tiền** ở mức dùng cá nhân (giới hạn băng thông của các gói free đều dư sức cho app tĩnh này):

**Vercel (nhanh nhất)**
1. Đẩy repo lên GitHub → vào [vercel.com/new](https://vercel.com/new) → Import repo.
2. Framework **Vite** được nhận diện tự động → bấm Deploy. Xong.

**Netlify**
1. [app.netlify.com](https://app.netlify.com) → Add new site → Import an existing project → chọn repo.
2. Build command: `npm run build`, Publish directory: `dist` → Deploy.

**Cloudflare Pages**
1. [dash.cloudflare.com](https://dash.cloudflare.com) → Workers & Pages → Create → Pages → Connect to Git.
2. Build command `npm run build`, Output `dist` → Deploy.

**GitHub Pages (có sẵn workflow trong repo)**
1. Đẩy repo lên GitHub.
2. Settings → Pages → Source: **GitHub Actions**.
3. Workflow `.github/workflows/deploy.yml` sẽ tự build & publish mỗi lần push lên `main`.

**Firebase Hosting** (giống bản gốc): `npm run build` rồi `firebase deploy --only hosting` với thư mục public là `dist`.

## Chạy ở máy local

Yêu cầu Node ≥ 20.

```bash
npm install
npm run dev        # http://localhost:5173
npm run build      # kiểm tra TypeScript + build thư mục dist/
npm run preview    # xem thử bản build
```

> Tính năng **đọc to (micro)** chỉ hoạt động khi trang chạy ở `https://` hoặc `http://localhost`
> (quy định bảo mật của trình duyệt về micro). Khi deploy lên Vercel/Netlify/Cloudflare/GitHub Pages đều là HTTPS nên dùng được ngay.

## Giới hạn trình duyệt của giọng nói

| Tính năng | Chrome/Edge | Safari | Firefox |
|---|---|---|---|
| Đọc mẫu (TTS tiếng Anh) | ✅ | ✅ (giọng chọn theo máy) | ✅ |
| Nhận giọng nói (STT) để chấm đọc | ✅ (cần mạng — Chrome gửi âm thanh tới dịch vụ nhận dạng của Google) | ⚠️ không ổn định | ❌ chưa hỗ trợ |

Firefox/không có micro: chế độ Đọc to tự hiện ô "gõ lại những gì bạn vừa đọc" để chấm theo cùng một thuật toán từng từ.

## Dữ liệu câu hỏi & chuyện bản dịch

### Nguồn dữ liệu

`src/data/questions.json` (249 câu) được sinh bởi script, **đừng sửa tay trực tiếp** (lần import sau sẽ ghi đè)
— hãy sửa từ điển thuật ngữ trong `shared/refine-vi.js` rồi chạy lại:

```bash
npm run import:questions
# hoặc dùng sheet khác:
SHEET_ID=<id-cua-ban> npm run import:questions
# hoặc dùng file gviz đã tải sẵn (không cần mạng):
node scripts/import-questions.mjs --file=_sheet_raw.json
```

Script xử lý các lỗi đã phát hiện trong sheet gốc:

- Ô đáp án dính cả lời giải (`Đáp án B, (7.1.4.1 ...) ...`) → tách đáp án + giải thích.
- **Câu 142, 143 thiếu toàn bộ lựa chọn** → giữ nguyên câu, gắn nhãn "Thiếu lựa chọn ở nguồn", loại khỏi chế độ trắc nghiệm/nghe trắc nghiệm (app không tự bịa đáp án).
- Câu 165: lựa chọn A dính cả B trong một ô (kèm ký tự Beta) → tách lại thành 4 lựa chọn.
- Câu 27 (đáp án A nhưng giải thích nói C) và câu 84 (ghi chú "Chọn C, Đáp án A") → gắn nhãn "Nguồn mâu thuẫn", hiển thị cảnh báo trong app.
- 128/249 câu không có mã BABOK trong lời giải → lĩnh vực ghi "Chưa phân loại" thay vì đoán mò.

### Chất lượng bản dịch — nói thật

Bản dịch VI của câu hỏi/lựa chọn trong sheet gốc là **máy dịch**. Script này chỉ chuẩn hoá thuật ngữ
BABOK theo từ điển trong `shared/refine-vi.js`, ví dụ:

- `chuyên viên phân tích kinh doanh` → `chuyên viên phân tích nghiệp vụ (BA)`
- `kỹ thuật khêu gợi` → `kỹ thuật khơi gợi (elicitation)`, `thu thập yêu cầu` → `khơi gợi yêu cầu (elicitation)`
- `nhu cầu truyền thông` → `nhu cầu giao tiếp`, `truy tìm yêu cầu` → `truy vết yêu cầu`
- Sửa lỗi lẫn tiếng Nga ở câu 2 và 56 (`заинтересованных bên` → `bên liên quan`)

**Đây chưa phải bản dịch do người biên tập toàn bộ.** Cách app giúp bạn cải thiện dần:

1. Bấm **"Dịch khó hiểu"** trên bất kỳ bản dịch tham khảo nào để đánh dấu (bộ đếm ở đầu trang).
2. Ở chế độ Dịch câu, **lưu bản dịch của chính bạn** — những lần sau câu đó hiện bản dịch của bạn trước.
3. Phần *giải thích* (sheet gốc chỉ có tiếng Anh) có nút dịch máy theo yêu cầu lúc học, đã hậu xử lý cùng từ điển thuật ngữ và lưu cache trên máy bạn; UI ghi rõ đó là dịch máy.

Muốn bản dịch tốt hơn nữa về lâu dài: sửa `shared/refine-vi.js` (thêm quy tắc thuật ngữ) rồi `npm run import:questions`;
hoặc biên tập trực tiếp các câu trong `questions.json` và chấp nhận rằng lần import sau sẽ ghi đè (hãy tách PR/khoá file đó).

### Thuật ngữ BABOK (Glossary)

`src/data/glossary.ts` chứa ~50 thuật ngữ cốt lõi kèm nghĩa tiếng Việt, định nghĩa tiếng Anh ngắn gọn
và các cách hiểu tiếng Việt được chấp nhận. Glossary dùng cho: gạch chân thuật ngữ trong câu hỏi để
bấm xem nghĩa, ưu tiên chỗ trống ở chế độ Điền khuyết, và kiểm tra "đã dịch đủ thuật ngữ" ở chế độ Dịch câu.

## Cấu trúc thư mục

```
src/
  App.tsx                  # header, tabs 5 chế độ, bộ lọc phiên, thống kê
  data/questions.json      # 249 câu (sinh bởi script import)
  data/glossary.ts         # thuật ngữ BABOK
  lib/text.ts              # chấm từ (LCS), điền khuyết, bao phủ thuật ngữ, tách câu
  lib/speech.ts            # TTS + SpeechRecognition (Web Speech API)
  lib/translate.ts         # dịch giải thích EN->VI theo yêu cầu + cache
  lib/store.ts             # tiến trình học trong localStorage
  modes/                   # QuizMode, ClozeMode, TranslateMode, ListenMode, SpeakMode
  components/              # GlossaryText, panel giải thích, điều hướng phiên, icon
shared/refine-vi.js        # từ điển chuẩn hoá thuật ngữ VI (dùng chung cho import + runtime)
scripts/import-questions.mjs
```

## Hướng đi tiếp theo (chưa làm, nếu muốn mở rộng)

- **Timed exam**: bấm giờ kiểu thi thật (CBAP: 120 câu/4 giờ) với nút đánh dấu câu để xem lại.
- **Spaced repetition**: lên lịch ôn câu sai/câu điền khuyết sai theo khoảng cách giãn (SM-2/FSRS) thay vì chỉ "chỉ câu sai".
- **Đồng bộ tiến trình** nhiều thiết bị: cần backend nhẹ (vd Supabase free) + đăng nhập — phần localStorage hiện tại đã tách sẵn trong `lib/store.ts` để thay thế.
- **Chấm phát âm sâu hơn**: điểm % hiện tại đo độ khớp từ với transcript, không đo ngữ điệu/âm vị; muốn đo chi tiết cần dịch vụ trả phí (vd Azure Speech) — không đưa vào bản free này.
- **PWA/offline**: cài đặt như app và học không mạng (phần trắc nghiệm/điền khuyết đã offline-ready vì dữ liệu nằm trong bundle).

---
BABOK® là nhãn hiệu của IIBA. Đây là dự án học tập cá nhân, không thuộc IIBA.
