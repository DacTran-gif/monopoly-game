# Dọn giao diện cũ và code không dùng — Kế hoạch thực hiện

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Xóa bàn cờ phẳng cùng nút chuyển chế độ và bỏ export thừa, để game chỉ còn bàn cờ 3D và source gọn hơn.

**Architecture:** `GameBoard` luôn render `Board3D`. Phần dùng chung còn lại của bàn cờ phẳng (hộp thoại thông tin ô, `tilePosition`, `tileInfo`, `spaceAmount`) ở nguyên `BoardTileDialog.tsx`. CSS của hộp thoại tách sang file riêng, CSS lật thẻ chuyển về `board3d.css`, phần CSS còn lại của bàn cờ phẳng bị xóa.

**Tech Stack:** Vite 6, React 19, TypeScript, Tailwind CSS 4, Vitest.

**Spec:** `docs/superpowers/specs/2026-12-21-don-giao-dien-cu-design.md`

## Global Constraints

- Mọi chữ hiển thị cho người chơi viết bằng tiếng Việt.
- Không thêm thư viện mới.
- Không đổi luật chơi, `GameState` hay `saveVersion`.
- Trước khi hoàn tất phải chạy sạch `npm run build` và `npm test`.

## Review Focus

- Cài đặt cũ trong localStorage `monopoly_settings_v1` có `boardMode: "Phẳng"`: game phải mở bình thường bằng bàn cờ 3D (kiểm tra ở Task 1, bước trình duyệt).
- Hộp thoại thông tin ô trên bàn cờ 3D vẫn có đủ kiểu dáng và bảng tiền thuê sau khi tách CSS (Task 1, bước trình duyệt).
- Hiệu ứng lật thẻ Cơ Hội/Khí Vận trên bàn cờ 3D vẫn có CSS sau khi bỏ `board.css` (Task 1, bước trình duyệt).
- Nền mây của bàn cờ 3D vẫn hiện sau khi bỏ thuộc tính `data-board-mode` (Task 1, bước trình duyệt).
- Ván online vẫn render bàn cờ 3D, vì `OnlineGame` không bọc `BoardModeContext` (Task 1, kiểm tra build và đọc code).

---

### Task 1: Xóa bàn cờ phẳng và nút chuyển chế độ

**Files:**
- Delete: `src/components/Board.tsx`, `src/components/BoardCenter.tsx`, `src/components/spaceIcons.ts`, `src/components/board.css`
- Create: `src/components/tile-dialog.css` (các rule `.board-tile-dialog*`, `.rent-table*`, `.rent-note` chuyển nguyên từ `board.css`)
- Modify: `src/components/BoardTileDialog.tsx` (import `./tile-dialog.css` thay cho `./board.css`)
- Modify: `src/components/board3d/board3d.css` (thêm các rule `.card-scene`, `.card-turn`, `.card-turn > *`, `.card-turn .drawn-card`, `.card-back`, `.card-back[data-deck='chance']`, `@keyframes card-flip` và khối `prefers-reduced-motion` đi kèm, chuyển nguyên từ `board.css`; đổi selector `.app-shell[data-board-mode='3D']:has(.b3-frame)` thành `.app-shell:has(.b3-frame)`)
- Modify: `src/components/GameBoard.tsx` (bỏ `BoardMode`, `BoardModeContext`, `Board`, `BoardCenter`; luôn render `Board3D`; bỏ prop `changes` và `pot` nếu `Board3D` không dùng)
- Modify: `src/App.tsx` (bỏ state `boardMode`, nút `mode-toggle`, `BoardModeContext.Provider`, thuộc tính `data-board-mode`; khi ghi cài đặt, bỏ khóa `boardMode` cũ)
- Modify: `src/online/OnlineGame.tsx` (chỉ khi prop của `GameBoard` đổi)
- Modify: `src/index.css` (xóa rule có selector chỉ chứa các class: `board-hub`, `board-tile`, `drawn-card-title`, `hub-context`, `hub-dice`, `hub-parking`, `hub-selection`, `hub-status`, `hub-turn-row`, `hub-updates`, `mode-toggle`)
- Modify: `README.md` (mục "Bàn cờ 3D": bỏ câu về **Bàn cờ: 3D**/**Phẳng**)

**Interfaces:**
- Produces: `GameBoard(props: { game: GameState; tokenColors: readonly string[]; positions: readonly number[]; playing: boolean; locked?: boolean; onAction: (action: GameAction) => void; currentEffect: GameEffect | null })`. Giữ `changes`/`pot` nếu `Board3D` cần.
- `BoardTileDialog`, `tilePosition`, `tileInfo`, `spaceAmount` giữ nguyên chữ ký và vị trí.

- [ ] **Step 1: Ghi lại đường cơ sở**
Run: `npm run build && npm test`
Expected: build xong; `Tests 223 passed`.

- [ ] **Step 2: Xóa file, chuyển CSS, sửa `GameBoard`, `App`, `OnlineGame`, `index.css`, README như mục Files**
Các rule được giữ chép nguyên văn, không đổi giá trị.

- [ ] **Step 3: Kiểm tra không còn tham chiếu**
Run: `grep -rn "BoardCenter\|spaceIcons\|BoardModeContext\|boardMode\|board.css\|data-board-mode\|hub-\|mode-toggle" src README.md`
Expected: không có dòng nào.

- [ ] **Step 4: Build và test**
Run: `npm run build && npm test`
Expected: build không lỗi; `Tests 223 passed`.

- [ ] **Step 5: Kiểm tra trong trình duyệt (Playwright, 1280px và 390px)**
Đặt `localStorage.monopoly_settings_v1 = '{"boardMode":"Phẳng"}'`, tải lại, bắt đầu ván 2 người. Kiểm tra:
1. Có `.b3-frame`, không có nút "Bàn cờ:".
2. Nền `.app-shell` có ảnh mây.
3. Tung xúc xắc được.
4. Bấm một ô đất thì hộp thoại `.board-tile-dialog` mở, có `.rent-table`, `getComputedStyle` cho thấy viền hoặc nền khác mặc định.
5. Ép một lá Cơ Hội (sửa bản lưu cho quân đứng cách ô Cơ Hội đúng số bước) thì `.card-scene` có `perspective` khác `none`.
6. Không có lỗi console.
7. Sau khi chơi, `monopoly_settings_v1` không còn khóa `boardMode`.

- [ ] **Step 6: Commit**
```bash
git add -A src README.md
git commit -m "Xóa bàn cờ phẳng và nút chuyển chế độ bàn cờ"
```

### Task 2: Bỏ export thừa và tài liệu thiết kế cũ

**Files:**
- Modify: `src/components/board3d/models.ts` (bỏ `export` ở `tree`, `beachHut`, `tower`, `lanternPost`, `villageGate`, `jailHouse`, `policeBooth`, `taxOffice`, `safeBox`; giữ `flag`, `village`, `town` vì test dùng)
- Modify: `src/audio/sounds.ts` (bỏ `export` ở `playDice`, `playStep`, `playCash`, `playCard`, `playJail`)
- Modify: `src/animation/timeline.ts` (bỏ `export` ở `defaultDurations`)
- Delete: `docs/design/ban-co-3d/` (README.md, ban-co-mau.dc.html, builders.js)
- Modify: `README.md` (xóa câu liên kết "Xem tài liệu thiết kế bàn cờ 3D…")

Giữ export của các kiểu nằm trong chữ ký hàm đã export (`GameOptions`, `Standing`, `Durations`, `TimelineStep`, `TurnPhase`, `Auction`) và các hàm engine mà test dùng.

- [ ] **Step 1: Sửa các file như mục Files**

- [ ] **Step 2: Kiểm tra lại danh sách export thừa**
Run: `python3 -I /tmp/claude-0/s/202766560364/scratchpad/unused-exports.py /home/user/monopoly-game`
Expected: không còn tên nào ở mục Files trên; chỉ còn các kiểu và hàm engine được giữ có chủ đích.

- [ ] **Step 3: Build và test**
Run: `npm run build && npm test`
Expected: build không lỗi; `Tests 223 passed`.

- [ ] **Step 4: Commit**
```bash
git add -A src docs/design README.md
git commit -m "Bỏ export thừa và tài liệu thiết kế bàn cờ cũ"
```

### Task 3: Đẩy nhánh và mở Pull Request

- [ ] **Step 1:** `git push -u origin claude/don-giao-dien-cu`
- [ ] **Step 2:** Mở PR với base `claude/man-hinh-thang-cuoc` (nối tiếp PR #4), mô tả theo mục tiêu của spec và kết quả kiểm tra.
