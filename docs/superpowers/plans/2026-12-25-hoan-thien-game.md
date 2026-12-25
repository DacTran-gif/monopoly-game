# Hoàn thiện Cờ Tỷ Phú Việt Nam — Kế hoạch thực hiện

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Thêm kết thúc ván sớm, luật chơi, menu trong ván, nền bàn cờ; sửa lỗi nhỏ; chơi thử dò lỗi; đưa lên `main`.

**Architecture:**
- Engine thêm `endEarly` và `endReason`.
- `savedGame` lên phiên bản 7.
- Giao diện thêm `RulesDialog` và `GameMenu`, dùng `<dialog>` giống `GameResults`.
- Cài đặt nền bàn cờ lưu cùng `monopoly_settings_v1`.

**Tech Stack:** Vite 6, React 19, TypeScript, Vitest, lucide-react, Playwright (script trong scratchpad).

**Spec:** `docs/superpowers/specs/2026-12-25-hoan-thien-game-design.md`

## Global Constraints

- Mọi chữ hiển thị viết bằng tiếng Việt.
- Không thêm thư viện.
- Đổi `GameState` thì phải nâng `saveVersion`, sửa `isGameState` và thêm bước nâng cấp. Đổi luật thì phải có test trong `src/engine/__tests__/`.
- Hành động không hợp lệ phải trả lại đúng object trạng thái cũ.
- Trước khi xong: `npm run build` sạch, `npm test` đạt, chạy lại toàn bộ script trình duyệt.

## Review Focus

- **Ván lưu bản 6 đã kết thúc** được nâng cấp thành bản 7 với đúng lý do thắng. Test ở Task 1.
- **`endEarly` khi ván đã kết thúc**, hoặc khi đang đấu giá hay giao dịch: ván kết thúc thì trả lại trạng thái cũ; đang đấu giá hay giao dịch thì hủy chúng rồi kết thúc. Test ở Task 1.
- **Khách online gửi `endEarly`** thì máy chủ từ chối. Test ở Task 1.
- **Menu mở đúng lúc bot đang đi hay hoạt ảnh đang chạy:** "Kết thúc ván sớm" vẫn dùng được và ván dừng hẳn, bot không đi tiếp. Kiểm ở Task 2 bằng script.
- **Hộp thoại luật chơi ở 390px:** cuộn được, đóng được bằng Esc và bằng nút "Đóng". Kiểm ở Task 2 bằng script.

---

### Task 1: Kết thúc ván sớm trong engine

**Files:** `src/engine/types.ts`, `src/engine/gameEngine.ts`, `src/engine/__tests__/` (thêm test), `src/savedGame.ts`, `src/savedGame.test.ts`, `src/results.ts`, `src/results.test.ts`, `src/online/protocol.test.ts`

- [ ] **Test hỏng:**
  - `endEarly` chọn người còn chơi giàu nhất; bằng nhau thì người ngồi trước thắng.
  - `endReason` là `'early'`; mốc cuối của `worthHistory` được ghi.
  - Ván đã kết thúc thì trả lại đúng object cũ.
  - Đang đấu giá thì hủy đấu giá rồi kết thúc.
  - `endReason` của ba cách thắng còn lại: `'target'`, `'lastStanding'`, `'time'`.
  - Ván bản 6 đã kết thúc nâng cấp thành bản 7 với lý do suy ra đúng; ván chưa kết thúc thì `endReason` là `null`.
  - `winHeadline` của ván kết thúc sớm là `'Kết thúc sớm'`.
  - `hostAction` với `endEarly` trả lại phiên cũ.
- [ ] **Làm:**
  - `type EndReason`; `declareWinner(state, winner, reason)`.
  - `endByWorth(state, reason, message)` dùng chung cho hết giờ và kết thúc sớm.
  - `case 'endEarly'`.
  - `isGameState` kiểm `endReason` khớp với `turnPhase`.
  - `migrateSession` thêm bước 6 → 7.
  - `winHeadline` đọc `endReason`.
- [ ] Chạy `npm test` và `npm run build`. Commit `Thêm kết thúc ván sớm và lý do kết thúc ván`.

### Task 2: Thương hiệu, menu trong ván, luật chơi

**Files:**
- Tạo: `src/components/RulesDialog.tsx`, `src/components/GameMenu.tsx`, `src/components/dialogs.css`
- Sửa: `src/App.tsx`, `index.html`, `vite.config.ts` (manifest), README
- Test: `/tmp/claude-0/s/202766560364/scratchpad/menu-check.cjs`

- [ ] **Script hỏng:**
  - Thanh đầu trang ghi "Cờ Tỷ Phú Việt Nam" và có nút "Menu".
  - Menu có đủ 5 mục.
  - "Luật chơi" mở hộp thoại có tiêu đề "Luật chơi", đóng được bằng Esc và bằng "Đóng".
  - Ở màn hình chính có nút "Luật chơi".
  - "Kết thúc ván sớm" hỏi xác nhận, rồi mở màn kết quả với "Kết thúc sớm". Thử cả khi đang đến lượt bot.
  - "Về màn hình chính" quay về màn hình chính.
  - 390px không cuộn ngang. Không lỗi console.
- [ ] **Làm:**
  - `App` truyền `onEndEarly`, `onHome` và cài đặt nền cho `GameMenu`.
  - `endEarly` gọi thẳng `dispatchAction` (bỏ qua kiểm "người đang đi là bot") và dừng hàng đợi bot.
  - Sửa `char-check.cjs`: thay nút "Màn hình chính" bằng Menu → "Về màn hình chính".
- [ ] Chạy mọi script và `npm test`. Commit `Thêm menu trong ván và màn hình luật chơi`.

### Task 3: Nền bàn cờ

**Files:** `src/App.tsx`, `src/components/GameMenu.tsx`, `src/components/board3d/board3d.css` hoặc `src/index.css`, `src/online/OnlineGame.tsx` nếu cần

- [ ] **Script hỏng:** chọn "Phong cảnh" thì nền `.app-shell` dùng ảnh phong cảnh; tải lại trang vẫn giữ lựa chọn; chọn "Mây giấy" thì quay về như cũ.
- [ ] **Làm:** cài đặt `boardBackground: 'clouds' | 'landscape'`, gắn `data-board-bg` lên `.app-shell`.
- [ ] Commit `Thêm lựa chọn nền bàn cờ`.

### Task 4: Lỗi nhỏ

- [ ] **Ô Xuất Phát:** tượng không che "+100tr" ở 390px. Đặt quân ô góc cao hơn, có test `pawnPoint` cho ô 0, và kiểm bằng ảnh chụp.
- [ ] **Phòng chờ:** bỏ nhãn "Bot". Sửa `lobby.test.ts` và `lobby-check.cjs`.
- [ ] Commit `Sửa tượng che chữ ô Xuất Phát và nhãn bot lặp`.

### Task 5: Chơi thử và sửa lỗi

- [ ] Script `full-game.cjs`: ván 4 bot, tốc độ nhanh nhất, chờ đến màn kết quả (tối đa vài phút), ghi lỗi console và lỗi trang.
- [ ] Script ván online giả lập: chủ phòng cùng 1 bot chơi vài lượt.
- [ ] Mỗi lỗi tìm thấy: viết test tái hiện, sửa, rồi chạy lại.

## Kiểm tra cuối và đưa lên

- `npm run build` sạch, `npm test` đạt, chạy lại toàn bộ script (home, char, lobby, menu, full-game), quét import thừa.
- Mở PR vào `main`, gộp, rồi đóng #5–#9 kèm ghi chú.
