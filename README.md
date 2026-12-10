# CBAP Studio — Học qua câu hỏi trắc nghiệm (CBAP · Y học · Đời sống · IELTS)

Xuất phát từ bản clone [cbap-quiz-practice-2026.web.app](https://cbap-quiz-practice-2026.web.app/),
nay là một app học tập 365 câu thuộc **4 bộ câu hỏi**, luyện đồng thời ngoại ngữ bằng 5 chế độ
(trắc nghiệm, điền khuyết, dịch câu, nghe hiểu, đọc to). Hỗ trợ **nhiều người dùng** với đăng nhập
và **email nhắc học sau 22h** cho người hôm nay chưa học (xem mục Backend ở dưới), giao diện
responsive cho điện thoại.

## 4 bộ câu hỏi

| Bộ | Số câu | Nội dung |
|---|---|---|
| **CBAP / BABOK** | 249 | Câu gốc nhập từ Google Sheets của bản web gốc, kèm giải thích & mã BABOK (xem ghi chú chất lượng dữ liệu ở dưới) |
| **Y học cơ bản** | 40 | Giải phẫu–sinh lý, dược lý, nhiễm trùng/bệnh lý, lâm sàng–cộng đồng, sơ cứu. *Giáo dục, không phải tư vấn y tế.* |
| **Tiếng Anh đời sống** | 36 | Giao tiếp, mua sắm, ăn uống, đường đi, sinh hoạt–công nghệ, công việc: tình huống dùng hằng ngày |
| **Luyện thi IELTS** | 40 | Từ vựng học thuật, ngữ pháp, đọc hiểu (có đoạn văn `contextEn`), nghe/nói/viết |

Mỗi câu của 3 bộ tự soạn nằm ở `src/data/medicine.json`, `daily-life.json`, `ielts.json` theo cùng
định dạng với CBAP (id toàn cục 1001+/2001+/3001+ để tiến trình không va chạm; vị trí đáp án đúng
được xáo cố định theo id khi load — xem `normalize()` trong `src/data/packs.ts`). Bộ đang chọn được
nhớ trong `localStorage`.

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

Phần lõi học tập **không cần backend riêng**: câu hỏi nằm trong file JSON trong repo, tiến trình
học lưu bằng `localStorage`, giọng nói dùng Web Speech API có sẵn trong trình duyệt (không API key).
Vì vậy một SPA tĩnh là lựa chọn nhẹ và rẻ nhất:

- **Vite + React + TypeScript** — build ra thư mục `dist/` toàn file tĩnh, chạy ở mọi nền tảng free.
- **Tailwind CSS v4** — giao diện responsive (đã kiểm tra ở 390px: không tràn ngang, vùng chạm ≥44px, ô nhập ≥16px để iOS không tự zoom).
- `base: './'` trong `vite.config.ts` giúp cùng một bản build chạy được cả ở domain gốc lẫn subpath (GitHub Pages).

**Ngoại lệ duy nhất — nhắc email đa người dùng** — cần một backend nhỏ để (1) biết bạn là ai,
(2) biết hôm nay bạn đã học hay chưa ở bất kỳ thiết bị nào, (3) có nơi chạy lúc 22h kể cả khi bạn
không mở app. Phần này dùng **Supabase (free tier) + Resend (free tier)** và là **tuỳ chọn**:
chưa cấu hình thì app tự chạy offline một người dùng như trước, nút chuông sẽ hướng dẫn cấu hình.
Chi tiết từng bước ở mục [Backend & email nhắc học](#backend--email-nhắc-học-supabase--resend) bên dưới.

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

## Backend & email nhắc học (Supabase + Resend)

Mô hình hoạt động:

```
Người học làm bài (bất kỳ thiết bị nào)
  -> RPC record_activity() cộng lượt vào daily_activity(user_id, ngày địa phương)   [chỉ khi đã đăng nhập]
GitHub Actions cron mỗi giờ
  -> POST Edge Function send-reminders (header x-cron-secret)
       -> từng profile: nếu giờ địa phương >= 22h VÀ hôm nay chưa có lượt nào
          VÀ chưa gửi hôm nay (unique ở reminder_logs)
          -> gửi email qua Resend, ghi log sent/failed
```

Chưa đăng nhập / chưa cấu hình Supabase: hoạt động chỉ ghi ở `localStorage` của thiết bị đó —
khi ấy hệ thống 22h không nhìn thấy bạn, nên sẽ không nhắc (đúng thiết kế: không có tài khoản thì không có email để gửi).

### Cài đặt (một lần, toàn bộ free)

1. **Tạo Supabase project** tại [supabase.com](https://supabase.com) (gói free; lưu ý project free có thể bị tạm dừng sau thời gian không hoạt động — mở lại project trong dashboard là chạy tiếp).
2. Vào **SQL Editor**, dán toàn bộ `supabase/schema.sql` và Run. File gồm: bảng `profiles`, `daily_activity`, `reminder_logs` (unique chống gửi trùng), RLS theo từng người dùng, trigger tự tạo profile khi đăng ký, và RPC `record_activity`.
3. **Authentication**: giữ nguyên nhà cung cấp Email đã bật sẵn. Muốn bỏ bước bấm link xác nhận email khi đăng ký thì tắt "Confirm email" trong Authentication settings (đổi lại dễ bị đăng ký bằng email sai — cân nhắc kỹ).
4. Lấy **Project URL** và **anon key** (Settings → API) → đặt lên hosting frontend:
   `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY` (xem `.env.example`), rồi redeploy.
5. **Resend**: tạo tài khoản ở [resend.com](https://resend.com) (free 3.000 email/tháng), tạo API key.
   - Gửi thử: dùng sẵn `onboarding@resend.dev` — chỉ gửi được tới email chủ tài khoản Resend.
   - Gửi cho người dùng thật: verify một domain của bạn trong Resend rồi đặt `REMINDER_FROM="CBAP Studio <nhac@domain-cua-ban>"`.
6. **Deploy Edge Function** bằng Supabase CLI (máy bạn đã có Node; cài thêm CLI theo [hướng dẫn chính thức](https://supabase.com/docs/guides/cli)):

   ```bash
   supabase link --project-ref <ref-cua-ban>
   supabase secrets set CRON_SECRET=<chuoi-bi-mat-tu-chon>
   supabase secrets set RESEND_API_KEY=re_...
   supabase secrets set REMINDER_FROM="CBAP Studio <onboarding@resend.dev>"
   supabase secrets set APP_URL=https://ten-app-cua-ban.vercel.app
   supabase functions deploy send-reminders
   ```

   `SUPABASE_URL` và `SERVICE_ROLE_KEY` được Supabase tự bơm vào Edge Function; tuyệt đối không đưa service role key lên frontend.
7. **Lịch chạy mỗi giờ**: workflow `.github/workflows/reminders.yml` đã có sẵn trong repo.
   Vào GitHub → Settings → Secrets and variables → Actions, thêm 3 secrets:
   `SUPABASE_URL`, `SUPABASE_ANON_KEY`, `REMINDER_CRON_SECRET` (trùng giá trị `CRON_SECRET` ở bước 6).
   Workflow cron (`0 * * * *`) tự chạy sau khi push; lưu ý cron của GitHub có thể trễ ít phút nhưng vẫn trong buổi tối.
8. **Kiểm thử**: đăng ký 2 tài khoản bằng nút chuông trên app. Tài khoản A làm vài câu, tài khoản B không làm gì.
   Ở thời điểm ≥22h theo múi giờ của họ, chỉ B nhận email. Muốn thử ngay không chờ 22h: đăng nhập → bấm **"Gửi thử email nhắc cho tôi"**
   (hàm gửi bỏ qua kiểm tra giờ/đã học, chỉ gửi cho chính bạn). Nếu backend trả `reason: "no_provider"` nghĩa là chưa đặt `RESEND_API_KEY` (dry-run).

Ghi chú: email chỉ gửi tối đa **1 lần/người/ngày** kể cả khi cron chạy trùng (unique constraint là lưới chặn cuối).
Người dùng tắt/bật nhắc và đổi múi giờ/email nhận nhắc trong modal tài khoản — 22h luôn tính theo múi giờ họ chọn, không theo máy chủ.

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
  App.tsx                  # header, chọn bộ câu hỏi, tabs 5 chế độ, bộ lọc, thống kê, đăng nhập
  data/questions.json      # 249 câu CBAP (sinh bởi script import)
  data/medicine.json       # 40 câu Y học   |  daily-life.json  # 36 câu Đời sống
  data/ielts.json          # 40 câu IELTS (kèm passage cho Reading)
  data/packs.ts            # registry 4 bộ câu hỏi + xáo vị trí đáp án cho bộ tự soạn
  data/glossary.ts         # thuật ngữ BABOK
  lib/text.ts              # chấm từ (LCS), điền khuyết, bao phủ thuật ngữ, tách câu
  lib/speech.ts            # TTS + SpeechRecognition (Web Speech API)
  lib/translate.ts         # dịch giải thích EN->VI theo yêu cầu + cache
  lib/store.ts             # tiến trình học trong localStorage
  lib/supabase.ts          # client Supabase (tuỳ chọn) + cấu hình nhắc email
  lib/activity.ts          # ghi nhận "đã học hôm nay": local + RPC record_activity
  modes/                   # QuizMode, ClozeMode, TranslateMode, ListenMode, SpeakMode
  components/              # GlossaryText, panel giải thích, điều hướng phiên, icon, AuthModal
supabase/schema.sql        # bảng profiles/daily_activity/reminder_logs + RLS + RPC
supabase/functions/send-reminders/index.ts   # job 22h: lọc người chưa học -> gửi email Resend
.github/workflows/reminders.yml              # cron mỗi giờ gọi Edge Function
shared/refine-vi.js        # từ điển chuẩn hoá thuật ngữ VI (dùng chung cho import + runtime)
scripts/import-questions.mjs
```

## Hướng đi tiếp theo (chưa làm, nếu muốn mở rộng)

- **Timed exam**: bấm giờ kiểu thi thật (CBAP: 120 câu/4 giờ) với nút đánh dấu câu để xem lại.
- **Spaced repetition**: lên lịch ôn câu sai/câu điền khuyết sai theo khoảng cách giãn (SM-2/FSRS) thay vì chỉ "chỉ câu sai".
- **Đồng bộ tiến trình** nhiều thiết bị: hoạt động theo ngày đã đồng bộ qua Supabase khi đăng nhập (phục vụ nhắc email); đồng bộ toàn bộ đáp án/bản dịch giữa các thiết bị là bước tiếp theo có thể làm trên cùng hạ tầng đó.
- **Chấm phát âm sâu hơn**: điểm % hiện tại đo độ khớp từ với transcript, không đo ngữ điệu/âm vị; muốn đo chi tiết cần dịch vụ trả phí (vd Azure Speech) — không đưa vào bản free này.
- **PWA/offline**: cài đặt như app và học không mạng (phần trắc nghiệm/điền khuyết đã offline-ready vì dữ liệu nằm trong bundle).

---
BABOK® là nhãn hiệu của IIBA. Đây là dự án học tập cá nhân, không thuộc IIBA.
