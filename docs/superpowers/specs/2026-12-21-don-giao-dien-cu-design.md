# Dọn giao diện cũ và code không dùng

## Mục đích
Chuẩn bị nền cho giao diện mới theo bản thiết kế canvas "Bàn cờ 3D Cờ Tỷ Phú Việt Nam". Bỏ những gì sẽ không còn dùng, để source gọn và game vẫn chơi được trong suốt quá trình làm lại.

## Mục tiêu
- Xóa bàn cờ phẳng: `Board.tsx`, `BoardCenter.tsx`, `spaceIcons.ts`, phần CSS chỉ bàn cờ phẳng dùng, `BoardModeContext`, nút "Bàn cờ: 3D/Phẳng" và cài đặt `boardMode`.
- Giữ hộp thoại thông tin ô, `tilePosition`, `tileInfo` và `spaceAmount` (bàn cờ 3D dùng chung), cùng CSS của chúng.
- Bỏ `export` ở những tên chỉ dùng trong chính file của nó. Giữ export mà test dùng.
- Xóa `docs/design/ban-co-3d/` và cập nhật README (mục Bàn cờ 3D, liên kết tài liệu cũ).

## Không làm trong bước này
- Không đổi giao diện các màn hình còn lại (thiết lập ván, bảng điều khiển, hộp thoại, sảnh online). Chúng sẽ được thay lần lượt theo bản thiết kế ở các bước sau.
- Không đổi luật chơi, `GameState` hay định dạng lưu.

## Không được xảy ra
- Game không chơi được, kể cả ván online.
- Bàn cờ 3D mất hộp thoại thông tin ô hoặc sai vị trí quân.
- Người đã chọn chế độ "Phẳng" trước đây bị lỗi khi mở lại (cài đặt cũ phải bị bỏ qua êm).

## Cách làm đã chọn
Thay dần từng phần (đề xuất đã được duyệt): bước này chỉ xóa bàn cờ phẳng và code thừa, game vẫn chạy bằng bàn cờ 3D. Hướng còn lại là xóa hết giao diện cũ một lần rồi dựng lại, nhưng như vậy game hỏng cho tới khi làm xong và mỗi lần duyệt quá lớn, nên không chọn.

## Phần để người làm tự quyết
Chuyển phần dùng chung ra khỏi `BoardTileDialog.tsx` hay giữ nguyên chỗ cũ; tách CSS hộp thoại ô khỏi `board.css` thế nào cho gọn.

## Kiểm tra
`npm run build` và `npm test` sạch; chạy thử trong trình duyệt: chơi một lượt trên bàn cờ 3D, mở hộp thoại ô, không có lỗi console; cài đặt cũ `boardMode: "Phẳng"` vẫn mở được game.
