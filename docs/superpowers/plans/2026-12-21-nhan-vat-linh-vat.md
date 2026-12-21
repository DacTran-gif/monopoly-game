# Nhân vật linh vật Việt Nam — Kế hoạch thực hiện

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Mỗi màu quân thành một linh vật Việt Nam. Người chơi chọn linh vật ở màn hình chính, và linh vật hiện trên quân 3D, bảng người chơi, màn hình kết quả, phòng chờ.

**Architecture:** Một bảng `characters` gắn mỗi màu trong `palette` với tên và emoji, cùng hàm `characterOf(color)`. Dữ liệu ván và giao thức online vẫn chỉ lưu màu; giao diện tra nhân vật từ màu. Màu lạ không có trong bảng thì hiện số ghế như trước.

**Tech Stack:** Vite 6, React 19, TypeScript, Vitest, Playwright (script kiểm tra trong scratchpad).

**Spec:** `docs/superpowers/specs/2026-12-21-nhan-vat-linh-vat-design.md`

## Global Constraints

- Mọi chữ hiển thị viết bằng tiếng Việt.
- Không thêm thư viện. Không đổi `GameState`, `Session`, `saveVersion` hay giao thức online.
- Emoji luôn `aria-hidden="true"`; mỗi chỗ có emoji phải có chữ đi kèm (tên nhân vật hoặc tên người chơi).
- Trước khi hoàn tất phải chạy sạch `npm run build` và `npm test`.

## Review Focus

- Màu không có trong bảng (ván cũ bị sửa tay, ví dụ `#123456`): giao diện không sập, hiện số ghế (Task 3, script trình duyệt với ván gieo sẵn).
- Hai người chơi một máy chọn trùng linh vật: hai người đổi linh vật cho nhau, không bao giờ trùng (Task 2, script).
- Quân đứng chung ô hoặc đang nhảy: huy hiệu đi theo đúng quân (Task 3, script đếm huy hiệu và xem ảnh chụp).
- Ở 390px, lưới linh vật trong thẻ một máy với 6 người không tràn ngang (Task 2, script).
- Bảng người chơi và màn hình kết quả vẫn đọc được tên khi emoji không hiện được trên máy cũ: tên người chơi vẫn là chữ (Task 3, đọc code).

---

### Task 1: Bảng linh vật

**Files:**
- Create: `src/shared/characters.ts`
- Test: `src/shared/characters.test.ts`

**Interfaces:**
- Produces:
  - `interface Character { color: string; name: string; emoji: string }`
  - `characters: readonly Character[]`, đúng thứ tự `palette`, giá trị như bảng trong spec.
  - `characterOf(color: string): Character | undefined`, so màu không phân biệt hoa thường.

- [ ] **Step 1: Viết test hỏng** `describe('Linh vật')`:
  - `characters.map(c => c.color)` bằng `palette.map(p => p.value)`.
  - 8 tên khác nhau và 8 emoji khác nhau.
  - `characterOf('#AA3545')` có tên `Rồng Vàng` và emoji `🐉`.
  - `characterOf('#2a5eb2')?.name` là `Rùa Thần`; `characterOf('#485766')?.emoji` là `🐘`.
  - `characterOf('#123456')` là `undefined`.
- [ ] **Step 2: Chạy** `npx vitest run src/shared/characters.test.ts`. Expected: FAIL vì chưa có module.
- [ ] **Step 3: Viết `characters.ts`.**
- [ ] **Step 4: Chạy lại.** Expected: PASS. Sau đó `npm test`: đạt hết.
- [ ] **Step 5: Commit** `Thêm bảng linh vật Việt Nam`.

### Task 2: Chọn linh vật ở màn hình chính

**Files:**
- Modify: `src/components/LocalSetup.tsx`, `src/components/OnlineEntry.tsx`, `src/components/home.css`, `src/index.css` (CSS `.color-picker`/`.color-option` nếu không còn ai dùng)
- Test: `/tmp/claude-0/s/202766560364/scratchpad/char-check.cjs`

**Interfaces:**
- Consumes: `characters` từ Task 1.
- Produces:
  - **Thẻ online:** `fieldset` legend `Chọn nhân vật`, 8 radio có tên truy cập là tên linh vật. Mỗi ô hiện emoji, tên, và vòng màu. Dòng `Nếu trùng, phòng sẽ chọn nhân vật còn trống cho bạn.`
  - **Thẻ một máy:** mỗi người chơi có `fieldset` (legend ẩn `Nhân vật của người chơi {n}`) gồm 8 radio có tên truy cập là tên linh vật. Ô gọn: emoji trong vòng màu, chữ tên dưới emoji. Chọn trùng thì đổi chỗ như logic `changeColor` hiện nay.

- [ ] **Step 1: Viết script** `char-check.cjs`. Script nhận `BASE_URL`, `ONLINE`, `STAGE` (2 hoặc 3), chạy ở 1280px và 390px. Các mục cho Task 2:
  - Khi `ONLINE=1`:
    - Thẻ online có nhóm `Chọn nhân vật` với 8 radio, tên lần lượt như spec, `Rồng Vàng` được chọn sẵn.
    - Ô `Rùa Thần` có chữ `🐢`.
    - Có dòng ghi chú về nhân vật trùng.
  - Thẻ một máy:
    - Người chơi 1 có nhóm `Nhân vật của người chơi 1` với 8 radio.
    - Người chơi 1 chọn `Rùa Thần` thì người chơi 2 (vốn là Rùa Thần) chuyển sang `Rồng Vàng`.
    - Bắt đầu ván thì `tokenColors` trong `monopoly_game_save_1b_v1` là `['#2a5eb2', '#aa3545']`.
  - Với 6 người ở 390px, không cuộn ngang.
  - Không có lỗi console.
- [ ] **Step 2: Chạy RED** trên server `5174` (`ONLINE=0`) và `5175` (`ONLINE=1`, biến Supabase giả như kế hoạch trước). Expected: FAIL ở nhóm `Chọn nhân vật`, `Nhân vật của người chơi 1`, chữ emoji và ghi chú; PASS ở phần đổi chỗ, `tokenColors` và không cuộn ngang nếu tên truy cập cũ khớp.
- [ ] **Step 3: Sửa hai component và CSS** như mục Interfaces.
- [ ] **Step 4: Chạy GREEN** cả hai server, rồi `npm run build && npm test`. Chụp màn hình 1280px và 390px để tự xem.
- [ ] **Step 5: Commit** `Chọn linh vật thay cho màu quân ở màn hình chính`.

### Task 3: Linh vật trong ván

**Files:**
- Modify: `src/components/board3d/Pawn3D.tsx`, `src/components/board3d/Board3D.tsx`, `src/components/board3d/board3d.css`, `src/components/PlayerPanel.tsx`, `src/components/player-panel.css`, `src/components/GameResults.tsx`, `src/components/game-results.css`, `src/online/OnlineLobby.tsx`
- Test: `char-check.cjs` (`STAGE=3`)

**Interfaces:**
- Consumes: `characterOf` từ Task 1.
- Produces:
  - `Pawn3D` thêm prop `emoji?: string`. Khi có thì vẽ `<span className="b3-badge" aria-hidden="true">` trên đầu quân, cùng phép biến đổi với nhãn tên (`b3-name`), và nằm dưới nhãn tên khi cả hai cùng hiện.
  - `Board3D` truyền `characterOf(tokenColors[id])?.emoji`.
  - `.panel-token` (PlayerPanel), `.results-token` (GameResults) và chấm màu ghế trong phòng chờ hiện emoji nếu có, nếu không thì số ghế như cũ. Vòng tròn vẫn mang màu quân.

- [ ] **Step 1: Thêm mục cho `STAGE=3`:**
  - Vào ván 2 người: số `.b3-badge` bằng 2, chữ là `🐉` và `🐢`.
  - `.panel-token` đầu tiên chứa `🐉`.
  - Tung xúc xắc rồi chờ 3 giây: vẫn còn 2 huy hiệu.
  - Gieo sẵn một ván có `tokenColors: ['#aa3545', '#123456']` (lấy ván vừa lưu, sửa màu thứ hai) rồi **Chơi tiếp**: trang không sập, chỉ còn 1 huy hiệu, và có một `.panel-token` có chữ `2`.
- [ ] **Step 2: Chạy.** Expected: FAIL ở các mục huy hiệu và emoji.
- [ ] **Step 3: Sửa các file** như mục Interfaces.
- [ ] **Step 4: Chạy** `STAGE=3` trên cả hai server, chụp bàn cờ ở 1280px và 390px để tự xem huy hiệu khi quân đứng chung ô. Sau đó `npm run build && npm test`.
- [ ] **Step 5: Commit** `Hiện linh vật trên quân cờ, bảng người chơi và kết quả`.

### Task 4: README và Pull Request

- [ ] **Step 1:** Thêm mục **Nhân vật** vào README, có bảng 8 linh vật với màu, và một câu nói nhân vật gắn với màu quân.
- [ ] **Step 2:** Chạy `npm run build && npm test`. Expected: sạch. Commit `Thêm bảng linh vật vào README`.
- [ ] **Step 3:** `git -c push.negotiate=true push -u origin claude/nhan-vat-linh-vat`, rồi mở PR với base `claude/man-hinh-chinh-moi` (nối tiếp PR #6) qua `gh api`.
