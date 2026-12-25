# Phòng chờ mới — Thiết kế

## Ý định

Phòng chờ online đang là khung sáng đơn giản. Phía trên còn thanh "Monopoly Game" của màn hình trong ván, nên lệch hẳn với màn hình chính mới. Người dùng muốn phòng chờ cùng bộ với màn hình chính. Chủ phòng cần mời bạn bè nhanh, và mọi người cần thấy rõ ai đã vào, còn bao nhiêu ghế.

## Mục tiêu

- **Khung chung với màn hình chính:** cùng nền phong cảnh, cùng thanh nút âm thanh và tốc độ, cùng tên "Cờ Tỷ Phú Việt Nam" và thẻ tối.
- **Không có thanh "Monopoly Game" trong phòng chờ.** Thanh này vẫn hiện khi ván online đã bắt đầu, như bây giờ.
- **Đầu thẻ:**
  - Tiêu đề "Phòng chờ".
  - Mã phòng, mỗi ký tự một ô vàng. Đọc màn hình đọc thành "Mã phòng ABC234".
  - Nút "Sao chép mã". Bấm xong hiện "Đã chép mã" trong 2 giây. Không chép được thì hiện "Không chép được, hãy đọc mã cho bạn bè."
  - Nút "Chia sẻ", chỉ hiện khi trình duyệt có `navigator.share`. Gửi lời mời "Vào chơi Cờ Tỷ Phú Việt Nam với mình! Mã phòng: ABC234".
- **Dòng trạng thái:** "Đang chờ người chơi · 3/6 ghế".
- **Lưới 6 ghế:** 3 cột khi màn rộng từ 720px, 2 cột khi hẹp hơn.
  - Ghế có người: hình linh vật lớn trong vòng tròn viền màu người chơi, tên, và các nhãn. Nhãn gồm "Chủ phòng", "Bạn", "Bot", "Mất kết nối". Nhãn "Đã vào" bỏ đi, vì có người ngồi là đã vào.
  - Ghế trống: khung nét đứt ghi "Ghế trống".
- **Chủ phòng thấy:**
  - Hàng "Ghế bot" với nút − và + (nhãn đọc "Bớt ghế bot" và "Thêm ghế bot"), số bot ở giữa.
  - Nút vàng "Bắt đầu ván". Khi chưa đủ 2 ghế, nút mờ và có dòng "Cần ít nhất 2 người".
- **Khách thấy:** dòng "Chờ chủ phòng bắt đầu…".
- **Cuối thẻ:** nút phụ "Rời phòng".
- **Báo lỗi trong cùng thẻ:** các trạng thái "Đang kết nối…", "Chưa thấy chủ phòng…", "Phòng đã đủ ghế.", "Phòng đã bắt đầu." hiện ngay dưới mã phòng, kèm nút Rời phòng.

## Không làm

- Không có nút "Sẵn sàng", không đổi nhân vật trong phòng. Người dùng đã chọn "chỉ ngồi chờ".
- Không đổi dữ liệu các máy gửi cho nhau, không đổi `Member`, `Seat` hay cách chia ghế (`roomSeats`).
- Không đổi màn hình ván online.

## Phản mục tiêu

- Tên dài (tối đa 24 ký tự) làm vỡ ô ghế hoặc làm trang cuộn ngang ở 390px.
- Mở trang qua địa chỉ http không bảo mật (ví dụ IP mạng nội bộ), trình duyệt không có `navigator.clipboard`, và nút Sao chép ném lỗi hoặc im lặng.

## Các cách đã cân nhắc

1. **Tách khung màn hình chính thành `HomeFrame` và dùng lại cho phòng chờ (chọn).** Một nguồn cho nền, thanh nút và tên trò chơi, nên hai màn hình không lệch nhau về sau.
2. **Chép lại khung vào phòng chờ.** Nhanh hơn một chút, nhưng hai bản sẽ trôi khỏi nhau.
3. **Chỉ đổi màu khung cũ.** Không giải quyết được nền, thanh "Monopoly Game" và ghế trống.

## Cách làm đã chốt

- **`HomeFrame`** (`src/components/HomeFrame.tsx`): nhận `toolbar` và `children`, dựng `main.home-screen`, thanh nút và phần tên trò chơi. `GameSetup` và phòng chờ cùng dùng.
- **`WaitingRoom`** nhận thêm `header` và `toolbar`:
  - khi chưa bắt đầu ván: dựng phòng chờ trong `HomeFrame`;
  - khi đã bắt đầu: hiện `header` rồi `OnlineGame`.
  - `GameSetup` thôi tự hiện `header` phía trên phòng chờ.
- **Hàm thuần** trong `src/online/lobby.ts`, có test:
  - `seatTags(seat, { meId, hostId, connected })` trả về danh sách nhãn của một ghế;
  - `inviteText(code)` trả về lời mời.
- **CSS** trong `src/online/lobby.css`, dùng biến màu của `.home-screen`. Vòng sáng focus màu vàng trong thẻ đã có sẵn.
- **Kiểm tra trình duyệt:** dùng `page.routeWebSocket` của Playwright để giả lập Supabase Realtime, chỉ trong script, không đụng code ứng dụng.
- **README:** câu hướng dẫn online nhắc nút Sao chép mã và Chia sẻ.

## Để người làm tự quyết

- Kích thước ô mã phòng, hình linh vật, khoảng cách lưới. Miễn đọc rõ ở 390px và không cuộn ngang.
- Biểu tượng lucide cho các nút Sao chép, Chia sẻ, −, +.
