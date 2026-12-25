# Phòng chờ mới — Kế hoạch thực hiện

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Phòng chờ online cùng bộ với màn hình chính. Có mã phòng to, nút sao chép và chia sẻ, lưới 6 ghế có ghế trống, nút điều khiển cho chủ phòng, và dòng chờ cho khách.

**Architecture:**
- Khung màn hình chính tách thành `HomeFrame`, dùng chung cho `GameSetup` và `WaitingRoom`.
- `WaitingRoom` giữ nguyên phần kết nối, chỉ đổi phần hiển thị.
- Nhãn ghế và lời mời là hàm thuần trong `lobby.ts`.
- Kiểm tra trình duyệt bằng script Playwright giả lập Supabase Realtime.

**Tech Stack:** Vite 6, React 19, TypeScript, Vitest, lucide-react, Playwright (script trong scratchpad).

**Spec:** `docs/superpowers/specs/2026-12-24-phong-cho-moi-design.md`

## Global Constraints

- Mọi chữ hiển thị viết bằng tiếng Việt, đúng câu chữ trong spec.
- Không thêm thư viện. Không đổi `Member`, `Seat`, `roomSeats`, dữ liệu gửi qua Realtime, `GameState` hay `saveVersion`.
- Màn hình chính (`home-check.cjs`) và màn hình ván online không được đổi.
- Server kiểm tra: `VITE_SUPABASE_URL=https://example.supabase.co VITE_SUPABASE_PUBLISHABLE_KEY=test npx vite --port 5175 --strictPort`. Giả lập WebSocket nằm trong `/tmp/claude-0/s/202766560364/scratchpad/realtime-mock.cjs`.
- Trước khi hoàn tất phải chạy sạch `npm run build` và `npm test`.

## Review Focus

- **Không có `navigator.clipboard`** (trang http qua IP mạng nội bộ): bấm Sao chép hiện "Không chép được, hãy đọc mã cho bạn bè.", không lỗi console. Kiểm ở Task 2 bằng script xóa `navigator.clipboard`.
- **Tên 24 ký tự liền không dấu cách** ở 390px: không cuộn ngang, tên xuống dòng trong ô ghế. Kiểm ở Task 2 bằng script.
- **Khách mất kết nối** (ghế còn trong danh sách nhưng không có trong presence): ghế hiện nhãn "Mất kết nối". Kiểm ở Task 2 bằng unit test `seatTags`.
- **Đủ 6 ghế:** nút + bị tắt. Còn 0 bot: nút − bị tắt. Kiểm ở Task 2 bằng script.
- **Bắt đầu ván** từ phòng chờ: hiện lại thanh đầu trang và bàn cờ. Tải lại trang thì vẫn vào lại ván. Kiểm ở Task 1 bằng script.

---

### Task 1: Khung chung cho phòng chờ

**Files:**
- Create: `src/components/HomeFrame.tsx`
- Modify: `src/components/GameSetup.tsx`, `src/online/OnlineLobby.tsx`
- Test: `/tmp/claude-0/s/202766560364/scratchpad/lobby-check.cjs` (mới, dùng `realtime-mock.cjs`)

**Interfaces:**
- Produces:
  - `HomeFrame({ toolbar, children }: { toolbar: ReactNode; children: ReactNode })`: dựng `main.home-screen` > `.home-toolbar` > `.home-content` > `header.home-brand` rồi đến `children`.
  - `WaitingRoom({ room, onExit, botSpeed, header, toolbar })`.

- [ ] **Step 1: Viết `lobby-check.cjs` cho RED.** Chủ phòng tạo phòng, giả lập thêm khách "Lan Anh". Kiểm ở 1280px và 390px:
  - Có `.home-screen` và `h1` "Cờ Tỷ Phú Việt Nam".
  - Không có `.app-header`.
  - Phòng chờ nằm trong `.home-card`.
  - Bấm Bắt đầu thì có `.app-header` và `.b3-frame`.
  - Tải lại trang thì vẫn thấy `.b3-frame`.
  - Không lỗi console. Bỏ qua lỗi mạng tới supabase.
- [ ] **Step 2: Chạy** `node lobby-check.cjs`. Expected: FAIL ở `.home-screen`, ở `.app-header` không được có, và ở `.home-card`.
- [ ] **Step 3: Tách `HomeFrame` từ `GameSetup`.**
  - `GameSetup` truyền `header` và `toolbar` vào `WaitingRoom`, thôi tự hiện `{header}`.
  - Khi chưa bắt đầu ván, `WaitingRoom` bọc phần hiển thị cũ trong `<HomeFrame toolbar={toolbar}><section className="home-card lobby-card">…</section></HomeFrame>`.
  - Khi đã bắt đầu, `WaitingRoom` trả về `<>{header}<OnlineGame …/></>`.
- [ ] **Step 4: Chạy** `lobby-check.cjs`, rồi `home-check.cjs` ở cả hai chế độ. Expected: PASS hết.
- [ ] **Step 5: Commit** `Dùng khung màn hình chính cho phòng chờ`.

### Task 2: Nội dung phòng chờ mới

**Files:**
- Create: `src/online/lobby.ts`, `src/online/lobby.test.ts`, `src/online/lobby.css`
- Modify: `src/online/OnlineLobby.tsx`, `README.md`
- Test: `lobby-check.cjs`

**Interfaces:**
- Consumes: `HomeFrame`, `WaitingRoom` từ Task 1.
- Produces:
  - `seatTags(seat: Seat, ctx: { meId: string; hostId?: string; connected: ReadonlySet<string> }): string[]`. Thứ tự nhãn: "Chủ phòng", "Bạn", "Bot", "Mất kết nối".
  - `inviteText(code: string): string`.

- [ ] **Step 1: Viết test hỏng** `lobby.test.ts`, `describe('Phòng chờ')`:
  - Chủ phòng là mình: `['Chủ phòng', 'Bạn']`.
  - Bot: `['Bot']`. Không gắn "Mất kết nối" cho bot dù bot không có trong presence.
  - Khách có kết nối: `[]`.
  - Khách không có trong `connected`: `['Mất kết nối']`.
  - Chủ phòng không có trong `connected`: `['Chủ phòng', 'Mất kết nối']`.
  - `inviteText('ABC234')` bằng `'Vào chơi Cờ Tỷ Phú Việt Nam với mình! Mã phòng: ABC234'`.
- [ ] **Step 2: Chạy** `npx vitest run src/online/lobby.test.ts`. Expected: FAIL vì chưa có module.
- [ ] **Step 3: Viết `lobby.ts`.** Chạy lại. Expected: PASS.
- [ ] **Step 4: Mở rộng `lobby-check.cjs` cho RED.**
  - **Chủ phòng** (giả lập 1 khách):
    - tiêu đề "Phòng chờ";
    - `aria-label` "Mã phòng XXXXXX" với 6 ô ký tự;
    - trạng thái "Đang chờ người chơi · 2/6 ghế";
    - 6 ô ghế, trong đó 4 ô ghi "Ghế trống";
    - 2 `img.mascot-icon`;
    - nhãn "Chủ phòng" và "Bạn".
  - **Nút bot:**
    - bấm "Thêm ghế bot" thì có ghế mang nhãn "Bot" và số bot là 1;
    - bấm "Bớt ghế bot" thì về 0 và nút − bị tắt;
    - thêm đến đủ 6 ghế thì nút + bị tắt.
  - **Chủ phòng một mình** (không giả lập khách): "Bắt đầu ván" bị tắt và có "Cần ít nhất 2 người".
  - **Sao chép:** cấp quyền clipboard, bấm "Sao chép mã", kiểm clipboard bằng mã phòng và thấy "Đã chép mã". Xóa `navigator.clipboard` bằng `addInitScript` thì thấy "Không chép được, hãy đọc mã cho bạn bè.".
  - **Khách** (giả lập chủ phòng `host: true`, khách vào bằng mã): thấy "Chờ chủ phòng bắt đầu…", không có nút "Bắt đầu ván".
  - **Không có chủ phòng:** thấy "Chưa thấy chủ phòng" trong `.lobby-card`, và có nút "Rời phòng".
  - **390px:** tên 24 ký tự liền không gây cuộn ngang.
  - Chạy. Expected: FAIL ở các dòng mới.
- [ ] **Step 5: Dựng lại phần hiển thị của `WaitingRoom` theo spec, viết `lobby.css`.**
  - `connected` là tập id trong `members`.
  - Sao chép dùng `navigator.clipboard?.writeText` trong `try`.
  - Nút Chia sẻ chỉ hiện khi `typeof navigator.share === 'function'`. Hủy chia sẻ (`AbortError`) không báo lỗi.
  - Thông báo "Đã chép mã" dùng `role="status"`.
- [ ] **Step 6: Chạy** `lobby-check.cjs`, `home-check.cjs` ở hai chế độ, `char-check.cjs STAGE=3` ở hai chế độ, và `npm test`. Expected: PASS hết.
- [ ] **Step 7: Sửa README** mục "Chơi online": đổi "**Tạo phòng online**" thành "**Tạo phòng**", nhắc "bấm **Sao chép mã** hoặc **Chia sẻ** để gửi mã", và đổi "**Bắt đầu**" thành "**Bắt đầu ván**".
- [ ] **Step 8: Chụp ảnh** phòng chờ của chủ phòng và khách ở 1440px và 390px. Xem bằng mắt: chữ không chồng nhau, ghế trống nhìn ra là trống.
- [ ] **Step 9: Commit** `Làm lại nội dung phòng chờ`.

## Kiểm tra cuối

- `npm run build` sạch, `npm test` đạt hết.
- Quét import thừa bằng lệnh `tsc --noUnusedLocals`. Expected: chỉ còn lỗi `virtual:pwa-register/react` đã biết.
