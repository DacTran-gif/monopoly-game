# Tượng linh vật đứng có đế — Kế hoạch thực hiện

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Quân cờ thành tượng linh vật vẽ SVG đứng trên đế màu người chơi. Mọi chỗ đang hiện emoji linh vật chuyển sang hình vẽ.

**Architecture:**
- 8 file SVG trong `src/assets/mascots/`. Bảng `characters` mang `art` (URL ảnh) thay cho `emoji`.
- Hàm `pawn()` dựng sprite tượng khi có `art`. Sprite luôn quay về camera như quân cũ.
- Component `MascotIcon` hiện hình nhỏ ở bảng người chơi, phòng chờ, kết quả và ô chọn nhân vật.
- Màu lạ quay về quân cột màu và số ghế.

**Tech Stack:** Vite 6, React 19, TypeScript, Vitest, Playwright (script kiểm tra trong scratchpad).

**Spec:** `docs/superpowers/specs/2026-12-24-tuong-linh-vat-design.md`

## Global Constraints

- Mọi chữ hiển thị viết bằng tiếng Việt.
- Không thêm thư viện. Không đổi `GameState`, `Session`, `saveVersion` hay giao thức online.
- SVG: `viewBox="0 0 100 120"`, viền `stroke="#3a220c"`, nét `2.6`, chân chạm đáy khung. Cùng kiểu với `rong-vang.svg` và `ho-con.svg` trong `/tmp/claude-0/s/202766560364/scratchpad/spike/`.
- Ảnh linh vật luôn `alt=""` (chỉ để trang trí). Mỗi chỗ có ảnh phải có chữ đi kèm: tên nhân vật, tên người chơi, hoặc `aria-label` của radio.
- Vite có thể nhập SVG nhỏ dưới dạng `data:image/svg+xml,...` (đã thử trong vitest). Code không được giả định URL kết thúc bằng `.svg`.
- Trước khi hoàn tất phải chạy sạch `npm run build` và `npm test`.

## Review Focus

- **Màu lạ** (ví dụ `#123456` trong ván lưu bị sửa tay): quân cờ là cột màu cũ, bảng người chơi hiện số ghế, không lỗi console. Kiểm ở Task 2 và Task 3, script với ván gieo sẵn.
- **Tượng che chữ trên ô:** ở 1280px và 390px, tên ô Xuất Phát và giá đất ô kế bên vẫn đọc được trong ảnh chụp (Task 2).
- **Ảnh nằm trong `url("...")` của CSS:** data URI có dấu `'` và `%23`. Phải bọc bằng ngoặc kép, nếu không ảnh trống. Kiểm ở Task 2 bằng unit test và bằng kích thước ảnh đã tải trong trình duyệt.
- **Bốn quân chung một ô ở 390px:** tượng rộng hơn quân cũ, vẫn phải phân biệt được từng con. Kiểm ở Task 2 bằng ảnh chụp ván 4 người.
- **Chơi offline (PWA):** ảnh nằm trong bundle hoặc khớp `globPatterns` (đã có `svg`). Kiểm ở Task 3 bằng `npm run build` và xem `dist`.

---

### Task 1: Vẽ 8 linh vật và gắn vào bảng nhân vật

**Files:**
- Create: `src/assets/mascots/{rong-vang,rua-than,ho-con,trau-vang,meo-than-tai,ca-chep,ga-trong,voi-ban-don}.svg`. `rong-vang` và `ho-con` chép từ bản thử.
- Modify: `src/shared/characters.ts`, `src/shared/characters.test.ts`, `src/vite-env.d.ts` nếu chưa có khai báo `*.svg` (vite/client đã có).

**Interfaces:**
- Produces: `interface Character { color: string; name: string; emoji: string; art: string }`. Trường `emoji` giữ tạm đến Task 3.

- [ ] **Step 1: Viết test hỏng** trong `describe('Linh vật')`:
  - `new Set(characters.map(c => c.art)).size` là 8.
  - Mọi `art` khớp `/^data:image\/svg\+xml|\.svg$/`.
  - Test mới `'mọi ảnh linh vật dùng khung 100×120 và viền nâu'`: đọc 8 file bằng `node:fs` và kiểm mỗi file có `viewBox="0 0 100 120"` và `stroke="#3a220c"`.
- [ ] **Step 2: Chạy** `npx vitest run src/shared/characters.test.ts`. Expected: FAIL vì chưa có `art` và chưa có file.
- [ ] **Step 3: Vẽ 6 SVG còn lại, nhập 8 ảnh vào `characters.ts`, thêm `art` vào từng mục `mascots`.** Gợi ý hình dáng:
  - Rùa Thần: mai xanh có vân lục giác, viền mai vàng.
  - Trâu Vàng: sừng cong, mũi to có vòng.
  - Mèo Thần Tài: một tay giơ lên, có đồng xu vàng.
  - Cá Chép: đứng trên đuôi, vảy đỏ cam, râu.
  - Gà Trống: mào đỏ, đuôi cong nhiều màu.
  - Voi Bản Đôn: tai to, vòi cong lên.
- [ ] **Step 4: Chạy lại.** Expected: PASS. Sau đó `npm test`: đạt hết.
- [ ] **Step 5: Xem bằng mắt.** Dựng trang tờ mẫu trong scratchpad với 8 ảnh ở 200px và 45px, chụp ảnh, xem lại. Expected: 8 con cùng kiểu và nhận ra được ở 45px. Con nào không đạt thì vẽ lại trước khi commit.
- [ ] **Step 6: Commit** `Vẽ 8 linh vật và gắn vào bảng nhân vật`.

### Task 2: Quân cờ là tượng đứng có đế

**Files:**
- Modify: `src/components/board3d/models.ts`, `models.test.ts`, `Pawn3D.tsx`, `Board3D.tsx`, `board3d.css`
- Test: `/tmp/claude-0/s/202766560364/scratchpad/char-check.cjs` (phần `STAGE >= 3`)

**Interfaces:**
- Consumes: `characterOf(color)?.art` từ Task 1.
- Produces:
  - `pawn(xc: number, yc: number, color: string, uu: number, art?: string): Part[]`.
  - `Pawn3D` nhận prop `art?: string` thay cho `emoji`.

- [ ] **Step 1: Viết test hỏng** trong `models.test.ts`, tên `'quân có ảnh linh vật dựng tượng trên đế màu'`:
  - `const [shadow, figure] = pawn(50, 82, '#aa3545', 60, "data:image/svg+xml,%3csvg%20a='1'%3e")`.
  - `figure.faces` có 2 mặt.
  - `figure.faces[1].style.background` chứa `url("data:image/svg+xml,%3csvg%20a='1'%3e")`.
  - `figure.faces[0].style.background` chứa `#aa3545`.
  - `figure.style.width` lớn hơn của `pawn(50, 82, '#aa3545', 60)[1].style.width`. So sánh `parseFloat`.
  - `pawn(50, 82, '#aa3545', 60)[1].faces` vẫn có 4 mặt như cũ.
  - `JSON.stringify(...)` không chứa `NaN|undefined|Infinity`.
- [ ] **Step 2: Chạy** `npx vitest run src/components/board3d/models.test.ts`. Expected: FAIL.
- [ ] **Step 3: Sửa `pawn()`.**
  - Khi có `art`:
    - mặt đế: elip ở `top 84%`, cao `15%`, rộng `88%`, gradient màu người chơi;
    - mặt ảnh: `url("<art>") center bottom / contain no-repeat`, cao `93%`;
    - sprite rộng `s*1.15`, cao `s*1.55`;
    - bóng rộng `s`, cao `s*0.44`.
  - Bản thử đã chạy đúng với các số này.
- [ ] **Step 4: Chạy lại.** Expected: PASS.
- [ ] **Step 5: Sửa script kiểm tra cho RED.** Đổi phần `STAGE >= 3` của `char-check.cjs`:
  - Không còn `.b3-badge`.
  - Có 2 mặt `.b3-figure` mang `background-image` chứa `svg`.
  - Mỗi ảnh tải được: dùng `new Image()` với URL lấy từ style và kiểm `naturalWidth > 0`.
  - Sau khi đi vẫn đủ 2 tượng.
  - Màu lạ: còn đúng 1 tượng có ảnh, quân kia là cột cũ (4 mặt).
  - Chạy `STAGE=3 node char-check.cjs` trên server 5174 với code hiện tại. Expected: FAIL ở các dòng tượng.
- [ ] **Step 6: Sửa `Pawn3D`, `Board3D` và CSS.**
  - `Pawn3D`: nhận `art`, truyền vào `pawn()`, bỏ huy hiệu. Tên đặt ở `lift = art ? unit*0.54*1.55 + 2 : unit*0.64 + 2`.
  - `Board3D`: truyền `art={characterOf(tokenColors[id])?.art}`.
  - `board3d.css`: xóa `.b3-badge` khỏi CSS và khỏi quy tắc transition.
- [ ] **Step 7: Chạy** `STAGE=3` ở cả hai server, 5174 và 5175. Expected: PASS hết. Chạy `npm test`: đạt hết.
- [ ] **Step 8: Chụp ảnh và xem.** Ván 4 người ở 1280px và 390px, thêm một ảnh đã xoay bàn. Expected: từng con phân biệt được, tên ô Xuất Phát và giá ô kế bên đọc được.
- [ ] **Step 9: Commit** `Đổi quân cờ thành tượng linh vật đứng có đế`.

### Task 3: Hình linh vật thay emoji ở mọi nơi

**Files:**
- Create: `src/components/MascotIcon.tsx`
- Modify:
  - `src/components/LocalSetup.tsx`, `OnlineEntry.tsx`, `PlayerPanel.tsx`, `GameResults.tsx`, `src/online/OnlineLobby.tsx`;
  - `src/components/home.css`, `player-panel.css`, `game-results.css`;
  - `src/shared/characters.ts`, `characters.test.ts`, `README.md`.
- Test: `char-check.cjs`

**Interfaces:**
- Consumes: `characterOf`, `characters` từ Task 1.
- Produces:
  - `MascotIcon({ color, fallback }: { color: string; fallback?: ReactNode })`.
  - Có linh vật thì hiện `<img className="mascot-icon" src={art} alt="" draggable={false}>`.
  - Màu lạ thì hiện `fallback`.
  - `Character` bỏ trường `emoji`.

- [ ] **Step 1: Sửa test cho RED.**
  - `characters.test.ts`: bỏ kiểm emoji, thêm `expect(characters.every(c => !('emoji' in c))).toBe(true)`.
  - `char-check.cjs`:
    - mỗi nhóm chọn nhân vật có 8 `img.mascot-icon`;
    - `.panel-token img.mascot-icon` có ở bảng người chơi;
    - màu lạ vẫn hiện số ghế `2`;
    - không còn emoji 🐢 trong `.panel-token`.
  - Chạy cả hai. Expected: FAIL.
- [ ] **Step 2: Viết `MascotIcon` và thay emoji ở 5 chỗ.** CSS: ảnh `width: 100%; height: 100%; object-fit: contain`, nằm trong các vòng tròn hiện có. Bỏ `.has-emoji` nếu không còn dùng.
- [ ] **Step 3: Bỏ `emoji` khỏi `characters.ts`.** Chạy `npm test` và `npm run build`. Expected: đạt hết, không lỗi kiểu.
- [ ] **Step 4: Chạy** `STAGE=3 node char-check.cjs` trên cả hai server, rồi chạy `home-check.cjs` trên cả hai. Expected: PASS hết.
- [ ] **Step 5: Sửa README.** Bảng "Nhân vật" dùng `<img src="src/assets/mascots/<tên>.svg" width="40" alt="">` kèm tên, bỏ emoji. Đổi câu "hiện trên đầu quân cờ" thành "là quân cờ trên bàn".
- [ ] **Step 6: Kiểm offline.** Chạy `npm run build`, rồi kiểm ảnh linh vật nằm trong JS dưới dạng data URI hoặc có file `.svg` trong `dist/assets` được liệt kê trong `dist/sw.js`. Expected: có.
- [ ] **Step 7: Commit** `Dùng hình linh vật thay emoji ở mọi nơi`.

## Kiểm tra cuối

- `npm run build` sạch, `npm test` đạt hết.
- Quét import thừa bằng lệnh `tsc --noUnusedLocals` trong ghi chú dự án. Expected: chỉ còn lỗi `virtual:pwa-register/react` đã biết.
- Chụp ảnh màn hình chính và ván chơi để gửi người dùng.
