# Cờ Tỷ Phú Việt Nam

Cờ Tỷ Phú Việt Nam là trò chơi mua bán bất động sản dành cho 2–6 người chơi. Bạn có thể chơi cùng bạn bè hoặc đấu với máy, mua đất ở các địa danh Việt Nam, xây nhà và thu tiền thuê để tăng tổng tài sản. [Chơi ngay trên trình duyệt](https://monopoly-game-ruddy.vercel.app).

## Bàn cờ 3D

Bàn cờ hiển thị dạng 3D với trống đồng, ruộng lúa và các công trình theo miền. Bấm vào một ô để xem thông tin chi tiết.

- Kéo ngang để xoay tự do, kéo dọc để thay đổi góc nghiêng từ 22° đến 68°.
- Bấm **Xoay trái** hoặc **Xoay phải** để xoay 90° mỗi lần. Bấm **Đặt lại** để trở về hướng ban đầu và góc nghiêng 42°.

## Nhân vật

Mỗi người chơi chọn một linh vật Việt Nam ở màn hình chính. Mỗi linh vật gắn với một màu quân, nên hai người không thể trùng nhau. Trên bàn cờ, linh vật là quân cờ: một tượng đứng trên đế mang màu người chơi. Hình linh vật cũng hiện trong bảng người chơi, phòng chờ và màn hình kết quả.

| Linh vật | | Màu quân |
|---|---|---|
| <img src="src/assets/mascots/rong-vang.svg" width="40" alt=""> | Rồng Vàng | Đỏ son |
| <img src="src/assets/mascots/rua-than.svg" width="40" alt=""> | Rùa Thần | Xanh lam |
| <img src="src/assets/mascots/ho-con.svg" width="40" alt=""> | Hổ Con | Vàng hổ phách |
| <img src="src/assets/mascots/trau-vang.svg" width="40" alt=""> | Trâu Vàng | Xanh lục |
| <img src="src/assets/mascots/meo-than-tai.svg" width="40" alt=""> | Mèo Thần Tài | Tím |
| <img src="src/assets/mascots/ca-chep.svg" width="40" alt=""> | Cá Chép | Xanh ngọc |
| <img src="src/assets/mascots/ga-trong.svg" width="40" alt=""> | Gà Trống | Hồng |
| <img src="src/assets/mascots/voi-ban-don.svg" width="40" alt=""> | Voi Bản Đôn | Xám than |

## Trong ván

Thẻ Cơ Hội hoặc Khí Vận vừa rút được lật giữa bàn cờ, rồi giữ lại trong bảng người chơi đến hết lượt để bạn kịp đọc. Bấm vào một ô trên bàn cờ để xem giá, tiền thuê hoặc ô đó làm gì.

Bấm **Menu** ở thanh đầu trang để tạm dừng ván: đồng hồ và bot đều chờ cho đến khi bạn đóng menu. Từ menu bạn có thể:

- xem **Luật chơi** (cũng mở được từ màn hình chính);
- đổi **Nền bàn cờ** giữa **Mây giấy** và **Phong cảnh**; lựa chọn được ghi nhớ cho lần sau;
- **Kết thúc ván sớm**: sau một bước xác nhận, người còn chơi có tổng tài sản cao nhất thắng. Chỉ có ở ván trên máy này;
- **Về màn hình chính**; ván được lưu để chơi tiếp.

## Kết thúc ván

Khi ván kết thúc, màn hình kết quả hiện lý do thắng, bảng xếp hạng theo tổng tài sản, số vòng, thời gian chơi và số khách sạn của người thắng. Biểu đồ bên cạnh vẽ tổng tài sản của từng người qua các vòng. Rê chuột hoặc dùng phím mũi tên trên biểu đồ để xem số liệu từng vòng, hoặc mở **Xem bảng số liệu**. Bấm **Chơi ván mới** để chơi lại với cùng người chơi và thời lượng. Đóng màn hình kết quả để xem bàn cờ, rồi bấm **Xem kết quả** để mở lại.

## Cài đặt và chạy

Cài Node.js và npm, sau đó mở terminal tại thư mục gốc của dự án.

| Lệnh | Công dụng |
| --- | --- |
| `npm install` | Cài các thư viện của dự án. |
| `npm run dev` | Khởi động máy chủ phát triển. Mở địa chỉ Vite hiển thị trong terminal để chơi thử. |
| `npm test` | Chạy bộ kiểm thử bằng Vitest. |
| `npm run build` | Kiểm tra kiểu dữ liệu TypeScript và tạo bản phát hành trong thư mục `dist/`. |

## Chơi online

Sao chép `.env.example` thành `.env.local`. Điền `VITE_SUPABASE_URL` và `VITE_SUPABASE_PUBLISHABLE_KEY` của dự án Supabase cho phép kênh Realtime công khai. Chỉ dùng khóa publishable vì Vite đưa các biến này vào mã trình duyệt. Khởi động lại Vite hoặc build lại sau khi cấu hình. Thiếu một trong hai biến thì trò chơi chỉ hiện chế độ trên cùng thiết bị.

Chọn **Tạo phòng**, rồi trong phòng chờ bấm **Sao chép mã** hoặc **Chia sẻ** để gửi mã sáu ký tự cho bạn bè. Người khác nhập mã rồi chọn **Vào phòng**. Phòng chờ hiện đủ 6 ghế, kể cả ghế trống. Chủ phòng có thể thêm hoặc bớt ghế bot và bấm **Bắt đầu ván** để chốt 2–6 ghế. Chủ phòng xử lý thao tác, chạy bot và lưu ván riêng trên trình duyệt của mình. Khách nhận trạng thái qua Realtime và chỉ thao tác khi được quyền. Người vào sau khi chốt ghế chỉ có thể xem. Không có hoàn tác trong ván online.

Tải lại cùng tab để kết nối lại và khôi phục ghế. Khi chủ phòng mất kết nối, khách tạm dừng cho đến khi chủ phòng trở lại. Chọn **Rời phòng** để xóa thông tin phòng khỏi tab.

Phòng dùng Supabase Presence và Broadcast công khai, phù hợp để chơi với người quen. Mã phòng và mã trình duyệt không xác thực danh tính hay cấp quyền phía máy chủ.

## Cấu trúc thư mục

- [`src/engine/`](src/engine/) chứa luật chơi, logic điều khiển máy và các bài kiểm thử.
- [`src/data/`](src/data/) định nghĩa các ô trên bàn cờ, giá mua, mức thuê và các thẻ Cơ Hội, Khí Vận.
- [`src/components/`](src/components/) chứa màn hình thiết lập ván, bàn cờ và bảng điều khiển người chơi.

## Luật riêng của game

| Quy tắc | Cách áp dụng |
| --- | --- |
| Tiền khởi đầu | Mỗi người nhận **1.000.000.000đ** khi bắt đầu ván. |
| Lương qua Xuất Phát | Nhận **100.000.000đ** khi đi qua hoặc dừng tại ô Xuất Phát. |
| Tiền phạt ra tù | Người chơi có thể nộp **100.000.000đ** để ra tù. |
| Điều kiện thắng | Bạn thắng ngay khi tổng tài sản chạm mốc theo số người lúc bắt đầu ván: **1,8 tỷ** khi chơi 2 người, **2,2 tỷ** khi chơi 3 người, **2,5 tỷ** khi chơi từ 4 người trở lên. Bạn cũng thắng khi là người cuối cùng chưa phá sản. Tổng tài sản gồm tiền mặt, giá mua các tài sản chưa thế chấp và chi phí xây các công trình hiện có. |
| Thời lượng ván | Khi thiết lập ván, chọn **20, 30, 45, 60 phút** hoặc **Không giới hạn**. Đồng hồ chỉ chạy khi ván đang mở trên màn hình. Hết giờ, người còn chơi có tổng tài sản cao nhất thắng; bằng nhau thì người ngồi trước thắng. Ván online không giới hạn thời gian. |
| Kết thúc sớm | Ở ván trên máy này, mở **Menu** và chọn **Kết thúc ván sớm**. Người còn chơi có tổng tài sản cao nhất thắng; bằng nhau thì người ngồi trước thắng. |
| Vòng | Ván bắt đầu ở vòng 1 và sang vòng mới mỗi khi lượt quay lại người ngồi đầu. Lượt tung thêm vì ra đôi không tính là vòng mới. |
| Xây nhà | Có thể xây ngay khi mua đất, dù chưa sở hữu đủ bộ màu. Nếu sở hữu nhiều ô cùng màu, bạn phải xây đều bằng cách chọn ô có ít nhà nhất trong số đó. Các ô cùng màu bạn sở hữu đều phải chưa thế chấp. |
| Tiền thuê đất trống | Khi bạn sở hữu trọn bộ màu và tất cả các ô trong bộ đều chưa xây, tiền thuê mỗi ô bằng **1,5 lần** mức thuê đất trống. |
| Quỹ Bãi Đỗ Xe | Tiền thuế, tiền phạt nộp ngân hàng theo thẻ và phí bảo trì theo thẻ được cộng vào quỹ. Người dừng tại ô Bãi Đỗ Xe Miễn Phí nhận toàn bộ số tiền trong quỹ, sau đó quỹ trở về **0đ**. |

Các mức tiền và điều kiện áp dụng được định nghĩa trong [`boardData.ts`](src/data/boardData.ts) và [`gameEngine.ts`](src/engine/gameEngine.ts).
