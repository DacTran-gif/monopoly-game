# Màn hình chính mới — Kế hoạch thực hiện

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Thay màn hình chính bằng bố cục theo ảnh mẫu: đầu trang thương hiệu, một khung tối có hai thẻ **Chơi cùng bạn bè** và **Chơi trên máy này**, và nền tranh phong cảnh Việt Nam.

**Architecture:** `GameSetup` thành vỏ màn hình chính: đầu trang, thanh công cụ (âm thanh, tốc độ bot), thanh thẻ và khung. Nội dung hai thẻ tách thành `OnlineEntry` (thay form `OnlineLobby` cũ) và `LocalSetup` (form ván một máy hiện tại, giữ nguyên hành vi). Phòng đã vào được ghi thêm vào localStorage để hiện nút **Vào lại phòng**. Phần nhìn nằm trong `home.css`, kèm phông Baloo 2 tự lưu và ảnh nền WebP.

**Tech Stack:** Vite 6, React 19, TypeScript, Tailwind CSS 4, Vitest, Playwright (đã cài sẵn, chỉ dùng cho script kiểm tra trong scratchpad).

**Spec:** `docs/superpowers/specs/2026-12-21-man-hinh-chinh-moi-design.md`

## Global Constraints

- Mọi chữ hiển thị cho người chơi viết bằng tiếng Việt.
- Không thêm thư viện mới. Phông chữ là file `.woff2` lưu trong dự án, không phải gói npm.
- Không đổi luật chơi, `GameState`, `saveVersion`, giao thức online, `maxSeats` (6) hay dạng mã phòng (6 ký tự).
- Ưu tiên màn hình dọc: ở 390px không được cuộn ngang.
- Chữ trong khung đạt tương phản tối thiểu 4.5:1.
- Trước khi hoàn tất phải chạy sạch `npm run build` và `npm test`.

## Review Focus

- Tải lại trang khi đang ở trong phòng (sessionStorage còn phòng) phải tự vào lại phòng như trước, không dừng ở màn hình chính (Task 2, script trình duyệt).
- Bản không cấu hình Supabase không được hiện thanh thẻ hay thẻ online (Task 2, chạy script với server không có biến môi trường).
- Có ván một máy đang dở: **Bắt đầu ván chơi** vẫn phải hỏi trước khi ghi đè, **Chơi tiếp** vẫn mở lại ván (Task 2, script trình duyệt).
- Bản ghi "phòng cũ" trong localStorage bị hỏng hoặc thuộc máy khác thì bỏ qua, không làm sập trang (Task 1, unit test `parseRoom`).
- Ảnh nền chưa tải xong hoặc thiếu ảnh thì chữ vẫn đọc được trên màu nền dự phòng (Task 3, script kiểm tra màu khung và tương phản).

---

### Task 1: Nhớ phòng cũ

**Files:**
- Modify: `src/online/room.ts`
- Modify: `src/online/OnlineLobby.tsx`
- Test: `src/online/room.test.ts`

**Interfaces:**
- Produces:
  - `parseRoom(raw: string | null, clientId: string): Room | null` trong `room.ts`. Trả `Room` khi `raw` là JSON hợp lệ có `code` qua `validCode`, `me` qua `validMember` và `me.id === clientId`; mọi trường hợp khác (null, JSON hỏng, sai kiểu, máy khác) trả `null`, không ném lỗi.
  - Trong `OnlineLobby.tsx`: `restoreRoom(): Room | null` (đọc sessionStorage `monopoly_online_room_v1`, như cũ nhưng dùng `parseRoom`), `lastRoom(): Room | null` (đọc localStorage `monopoly_last_room_v1`), `saveRoom(room: Room): boolean` (ghi cả hai, trả `false` nếu trình duyệt không cho lưu). Mọi chỗ đang `sessionStorage.setItem(roomKey, …)` chuyển sang `saveRoom`. `leave()` chỉ xóa sessionStorage, giữ localStorage.

- [ ] **Step 1: Viết test hỏng** trong `room.test.ts`, `describe('Nhớ phòng cũ')`:
  - `parseRoom(JSON.stringify({ code: 'ABCDEF', me: { ...host, id: 'An' } }), 'An')` trả đúng phòng đó.
  - Trả `null` với: `null`, `'{'`, `'42'`, mã `'ABCDE'`, `me` thiếu tên, và đúng phòng nhưng `clientId` là `'Binh'`.
- [ ] **Step 2: Chạy** `npx vitest run src/online/room.test.ts`. Expected: FAIL vì `parseRoom` chưa có.
- [ ] **Step 3: Viết `parseRoom`** rồi cho `restoreRoom`, `lastRoom`, `saveRoom` dùng nó như mục Interfaces.
- [ ] **Step 4: Chạy** `npx vitest run src/online/room.test.ts`. Expected: PASS. Sau đó `npm test`: tất cả đạt.
- [ ] **Step 5: Commit** `Nhớ phòng online cũ để vào lại`.

### Task 2: Bố cục màn hình chính và hai thẻ

**Files:**
- Create: `src/components/OnlineEntry.tsx`, `src/components/LocalSetup.tsx`
- Modify: `src/components/GameSetup.tsx`, `src/online/OnlineLobby.tsx` (bỏ form `OnlineLobby` cũ), `src/App.tsx`
- Delete: phần không còn dùng sau khi đổi (`SetupIllustration`, `DiceFace.tsx` nếu không còn ai dùng, CSS `setup-intro`, `setup-art`, `art-*`)
- Test: `/tmp/claude-0/s/202766560364/scratchpad/home-check.cjs`

**Interfaces:**
- Consumes: `restoreRoom`, `lastRoom`, `saveRoom` từ Task 1.
- Produces:
  - `OnlineEntry({ onEnter }: { onEnter: (room: Room) => void })`. Ô **Tên của bạn** (tối đa 24 ký tự), lưới chọn màu quân (`palette`, legend **Chọn màu quân**), ô **Mã phòng** (placeholder `Mã phòng · 6 chữ/số`), nút **Vào phòng** và **Tạo phòng**, dòng `2–6 người, mỗi người dùng thiết bị riêng.`, và nút **Vào lại phòng {code}** khi `lastRoom()` khác null. Lỗi giữ nguyên chữ hiện tại: `Vui lòng nhập tên.`, `Mã gồm 6 chữ hoặc số, không dùng O, 0, I, 1.`. **Tạo phòng** không cần mã.
  - `LocalSetup`: nhận đúng các prop của form ván một máy hiện tại, giữ nguyên mọi hành vi (số người, người/bot, tên, màu, thời lượng, hoàn tác, **Chơi tiếp**, hộp thoại ghi đè).
  - `GameSetup` thêm prop `toolbar: ReactNode`. `App` chỉ hiện `<header className="app-header">` khi đang trong ván; ở màn hình chính truyền nút âm thanh và tốc độ bot vào `toolbar`.
  - Thanh thẻ: `role="tablist"`, hai `role="tab"` có `aria-selected`, nội dung `role="tabpanel"`. Mở sẵn **Chơi cùng bạn bè** khi `onlineEnabled`; khi không bật online thì không có thanh thẻ, chỉ có nội dung ván một máy.
  - Đầu trang: `h1` **Cờ Tỷ Phú Việt Nam**, dòng phụ `Mua đất, xây nhà, thu tiền thuê khắp dải đất hình chữ S`.

- [ ] **Step 1: Viết script kiểm tra** `home-check.cjs`. Script nhận `BASE_URL` và `ONLINE=1|0`, chạy ở 1280px và 390px, in `PASS`/`FAIL` từng mục và thoát mã 1 nếu có FAIL. Các mục:
  - Khi `ONLINE=1`:
    - `h1` là `Cờ Tỷ Phú Việt Nam`.
    - Có `tablist` với hai tab; **Chơi cùng bạn bè** đang chọn.
    - Có ô **Tên của bạn**, ô **Mã phòng**, nút **Vào phòng**, nút **Tạo phòng** và dòng ghi chú 2–6 người.
    - Chưa có nút **Vào lại phòng**.
    - **Vào phòng** khi chưa có tên thì hiện `Vui lòng nhập tên.`; có tên mà mã `ABC` thì hiện lỗi mã.
    - Sau khi ghi `monopoly_last_room_v1` là một phòng hợp lệ của `monopoly_client_id_v1` rồi tải lại, nút **Vào lại phòng ABCDEF** hiện ra; bấm vào thì thấy tiêu đề `Phòng ABCDEF`.
    - Ghi `monopoly_online_room_v1` vào sessionStorage rồi tải lại thì thấy ngay `Phòng ABCDEF`.
    - Ghi chuỗi hỏng vào `monopoly_last_room_v1` thì trang vẫn mở, không có nút vào lại.
  - Cả hai chế độ:
    - Mở thẻ **Chơi trên máy này** (khi `ONLINE=0` thì không có `tablist`).
    - Bấm **Bắt đầu ván chơi** thì thấy `.b3-frame`.
    - Có ván dở: về màn hình chính, nút **Chơi tiếp** hiện ra; **Bắt đầu ván chơi** mở hộp thoại `Ván đang lưu sẽ bị xóa. Bắt đầu ván mới?`.
    - Có nút **Âm thanh** ở màn hình chính.
    - Ở 390px `scrollWidth <= clientWidth`.
    - Không có lỗi console.
- [ ] **Step 2: Chạy RED.** Hai server:
  - `npx vite --port 5174 --strictPort`
  - `VITE_SUPABASE_URL=https://example.supabase.co VITE_SUPABASE_PUBLISHABLE_KEY=test npx vite --port 5175 --strictPort`

  Chạy `BASE_URL=http://localhost:5175 ONLINE=1 node …/home-check.cjs` và bản `5174 ONLINE=0`.
  Expected: FAIL ở `h1`, `tablist`, các ô và nút của thẻ online, **Vào lại phòng**. PASS ở phần ván một máy, khôi phục phòng từ sessionStorage và lỗi console.
- [ ] **Step 3: Viết `OnlineEntry`, `LocalSetup`, sửa `GameSetup` và `App`** như mục Interfaces. Xóa phần không còn ai dùng, dùng `python3 -I /tmp/claude-0/s/202766560364/scratchpad/unused-exports.py /home/user/monopoly-game` và quét lớp CSS thừa để xác nhận.
- [ ] **Step 4: Chạy GREEN** cả hai lệnh của Step 2. Expected: mọi mục PASS. Sau đó `npm run build && npm test`. Expected: build sạch, test đạt hết.
- [ ] **Step 5: Commit** `Làm lại bố cục màn hình chính với hai thẻ`.

### Task 3: Giao diện khung tối, phông chữ và nền

**Files:**
- Create: `src/components/home.css`, `src/assets/fonts/baloo2-vietnamese.woff2`, `baloo2-latin.woff2`, `baloo2-latin-ext.woff2`, `src/assets/fonts/OFL.txt`
- Modify: `src/components/GameSetup.tsx`, `src/components/OnlineEntry.tsx`, `src/components/LocalSetup.tsx` (tên lớp), `src/index.css` (bỏ quy tắc cũ của màn hình chính), `vite.config.ts` (thêm `woff2` và `webp` vào `workbox.globPatterns` cùng `js,css,html,svg,png` để chơi offline)
- Test: `/tmp/claude-0/s/202766560364/scratchpad/home-check.cjs` (thêm mục)

Phông tải từ fonts.gstatic.com (bản v23, một file biến thiên dùng cho cả 700 và 800):
- vietnamese: `https://fonts.gstatic.com/s/baloo2/v23/wXKrE3kTposypRyd51fcANwr.woff2`
- latin: `https://fonts.gstatic.com/s/baloo2/v23/wXKrE3kTposypRyd51jcAA.woff2`
- latin-ext: `https://fonts.gstatic.com/s/baloo2/v23/wXK0E3kTposypRydzVT08TS3JnAmtdj9yppm_led7Q.woff2`

Mỗi file có một `@font-face` với `unicode-range` đúng như CSS của Google Fonts. `OFL.txt` lấy từ `https://raw.githubusercontent.com/google/fonts/main/ofl/baloo2/OFL.txt`.

Giao diện theo ảnh mẫu:
- Khung nền `#14213d`, bo góc 20px, bóng mềm.
- Ô nhập nền `#24345a`, viền `#3a4c78`, chữ trắng.
- Nút chính vàng `#ffc83d` chữ `#1d1a10`; nút phụ nền `#2c3d66` chữ trắng.
- Ô chọn đang chọn có viền vàng.
- Tiêu đề `h1` phông Baloo 2, màu xanh đậm `#1d4a36`; dòng phụ `#34503f`. Ảnh nền đã duyệt có phần giữa màu kem sáng (khoảng `#dcdec6`), nên chữ vàng như ảnh mẫu sẽ không đọc được.
- Trang có màu nền dự phòng `#dcdec6`, gần màu phần giữa ảnh nền.
- Trên điện thoại khung rộng hết màn hình, mọi ô xếp một cột.

- [ ] **Step 1: Thêm mục vào script:**
  - `h1` tính ra phông có `Baloo 2` và `document.fonts.check('800 32px "Baloo 2"', 'Ếệ')` là true.
  - Nền khung có độ sáng tương đối dưới 0.05.
  - Tương phản giữa chữ nhãn **Tên của bạn** và nền khung ít nhất 4.5.
  - Nút **Vào phòng** có nền vàng (kênh đỏ > 200, kênh xanh dương < 120).
  - Tương phản giữa màu `h1` và màu nền dự phòng của trang ít nhất 4.5.
- [ ] **Step 2: Chạy** script như Task 2. Expected: FAIL ở các mục mới.
- [ ] **Step 3: Tải phông, viết `home.css`, bỏ CSS cũ** như mục Files.
- [ ] **Step 4: Chạy** script ở cả hai server. Expected: mọi mục PASS. Chụp màn hình 1280px và 390px (`deviceScaleFactor: 2`) và tự xem, bảo đảm không đè chữ, không tràn. Sau đó `npm run build && npm test`: sạch.
- [ ] **Step 5: Commit** `Thêm giao diện khung tối và phông Baloo 2 cho màn hình chính`.

### Task 4: Ảnh nền phong cảnh Việt Nam

Ảnh gốc người chơi đã gửi (2000×1129, JPEG): `/root/.claude/projects/-home-user/7ff81df6-8312-50b9-a271-0071ae52ab32/tool-results/image-c8974dd932697fb80d316043ab8a0fa7139ac9fe85bfc621c3462b4a40ac3843.jpg`. Bốn cảnh nằm ở bốn góc: Tây Bắc trên trái, Lũng Cú trên phải, miền Tây dưới trái, Phan Thiết dưới phải.

**Files:**
- Create: `src/assets/home-bg.webp`
- Modify: `src/components/home.css`
- Test: `home-check.cjs` (thêm mục)

- [ ] **Step 1: Thêm mục vào script:** `background-image` của màn hình chính chứa `home-bg` (hoặc `data:image/webp`).
- [ ] **Step 2: Chạy.** Expected: FAIL.
- [ ] **Step 3: Chuyển ảnh** sang WebP rộng 1920px, chất lượng khoảng 72, dưới 350 KB (dùng Pillow có sẵn, hoặc `cwebp` nếu có). Gắn vào màn hình chính với `background-size: cover` trên khổ rộng; trên khổ dọc để lộ cảnh ở đầu và cuối trang, khung nằm giữa.
- [ ] **Step 4: Chạy script và chụp màn hình** như Task 3. Expected: PASS và hai đầu trang thấy cảnh trên điện thoại. Sau đó `npm run build && npm test`.
- [ ] **Step 5: Commit** `Thêm ảnh nền phong cảnh Việt Nam cho màn hình chính`.

### Task 5: Đẩy nhánh và mở Pull Request

- [ ] **Step 1:** `git -c push.negotiate=true push -u origin claude/man-hinh-chinh-moi`
- [ ] **Step 2:** Mở PR với base `claude/don-giao-dien-cu` (nối tiếp PR #5) qua `gh api`, kèm ảnh chụp và kết quả kiểm tra.
