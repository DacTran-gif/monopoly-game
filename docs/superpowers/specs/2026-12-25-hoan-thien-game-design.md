# Hoàn thiện Cờ Tỷ Phú Việt Nam — Thiết kế

## Ý định

Người dùng giao toàn quyền thiết kế, quyết định và hoàn thiện game, sau đó sẽ chơi và gửi yêu cầu sửa riêng. Đợt này lấp các phần còn thiếu so với danh sách việc ban đầu, sửa các lỗi nhỏ còn tồn, chơi thử để dò lỗi, rồi đưa toàn bộ lên `main` để bản trên Vercel chơi được ngay.

Phát hiện khi rà soát:
- PR #4 (màn kết quả) được gộp vào nhánh của PR #3 sau khi PR #3 đã vào `main`, nên `main` thiếu mọi thứ từ #4 đến #9.
- Đợt này gom tất cả vào một PR vào `main`.

## Mục tiêu

1. **Thương hiệu trong ván.**
   - Thanh đầu trang ghi "Cờ Tỷ Phú Việt Nam" thay "Monopoly Game", biểu tượng giống màn hình chính.
   - Tiêu đề trang và tên ứng dụng PWA cũng đổi nếu còn tên cũ.
2. **Menu trong ván (ván trên máy này).**
   - Nút "Menu" ở thanh đầu trang mở hộp thoại "Menu" gồm:
     - "Tiếp tục chơi";
     - "Luật chơi";
     - "Nền bàn cờ" (chọn nền);
     - "Kết thúc ván sớm";
     - "Về màn hình chính".
   - Nút "Màn hình chính" cũ trên thanh đầu trang bỏ đi, vì đã có trong menu.
3. **Luật chơi.**
   - Hộp thoại "Luật chơi" tóm tắt luật bằng tiếng Việt, đúng với engine:
     - mục tiêu và cách thắng (mốc theo số người, người cuối cùng, hết giờ, kết thúc sớm);
     - lượt đi và ô Xuất Phát;
     - mua đất và đấu giá;
     - tiền thuê, bộ màu x1,5, bãi biển, công ty;
     - xây nhà đều;
     - thế chấp và chuộc lại 110%;
     - nhà tù;
     - thẻ Cơ Hội và Khí Vận;
     - quỹ Bãi Đỗ Xe;
     - phá sản;
     - giao dịch.
   - Mở được từ màn hình chính (nút "Luật chơi" trên thanh nút) và từ menu trong ván. Trong ván online, mở từ nút "Luật chơi" trên thanh đầu trang.
4. **Kết thúc ván sớm.**
   - Hành động engine `{ kind: 'endEarly' }`: người còn chơi có tổng tài sản cao nhất thắng; bằng nhau thì người ngồi trước thắng.
   - `GameState` thêm `endReason: 'lastStanding' | 'target' | 'time' | 'early' | null`.
   - `saveVersion` lên 7, kèm bước nâng cấp suy ra lý do cho ván cũ đã kết thúc.
   - Màn kết quả ghi "Kết thúc sớm".
   - Chỉ có ở ván trên máy này, cần xác nhận một bước: "Kết thúc ván ngay? Người có tổng tài sản cao nhất sẽ thắng."
   - Máy chủ online từ chối hành động này.
5. **Nền bàn cờ.**
   - Hai lựa chọn lưu trong cài đặt: "Mây giấy" (như hiện nay) và "Phong cảnh" (ảnh nền màn hình chính, làm nhạt cho bàn cờ nổi).
   - Áp dụng cho cả ván trên máy này và ván online.
6. **Lỗi nhỏ.**
   - Ở 390px, bốn tượng chung ô Xuất Phát che chữ "+100tr".
   - Phòng chờ: ghế bot ghi "Bot 1" kèm nhãn "Bot" bị lặp, nên bỏ nhãn "Bot".
7. **Chơi thử và sửa lỗi.**
   - Script chơi trọn một ván toàn bot ở tốc độ nhanh nhất đến màn kết quả, không lỗi console.
   - Ván online giả lập: chủ phòng cùng bot chơi vài lượt.
   - Mọi lỗi tìm thấy đều được sửa, có test.
8. **Đưa lên `main`.**
   - Một PR từ nhánh này vào `main` rồi gộp.
   - Đóng các PR xếp chồng #5–#9 kèm ghi chú đã gom vào PR mới.

## Không làm

- Không thêm thư viện. Không đổi giao thức online, ngoài việc từ chối `endEarly`.
- Không làm lại giao diện bàn cờ hay bảng người chơi.

## Quyết định thay người dùng

- Kết thúc sớm chỉ có ở ván trên máy này. Ván online đã có "Rời phòng". Nếu cho kết thúc sớm online thì phải có biểu quyết, mà thiếu nó thì chủ phòng có thể kết thúc ván khi đang dẫn.
- Gộp vào `main` thuộc phạm vi "hoàn thiện" người dùng đã giao. Cần thì có thể hoàn tác bằng revert.
