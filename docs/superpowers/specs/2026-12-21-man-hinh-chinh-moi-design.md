# Màn hình chính mới

## Mục đích

Người chơi gửi ảnh mẫu một màn hình chính: nền tranh vẽ, ở giữa là một khung tối bo góc để nhập tên, chọn nhân vật, nhập mã phòng, và hai nút **Vào phòng**, **Tạo phòng**. Họ muốn game có màn hình như vậy, nhưng nền là phong cảnh Việt Nam: ruộng lúa miền Tây, núi đồi Tây Bắc, cột cờ Lũng Cú, biển Phan Thiết. Đây là màn hình đầu tiên trong đợt làm lại giao diện theo ý người chơi.

Ảnh mẫu là của một sản phẩm khác (tên "Phanopoly"). Chỉ lấy bố cục và phong cách, không lấy tên, logo hay tranh của sản phẩm đó.

## Mục tiêu

- Thay màn hình chính hiện tại (tiêu đề lớn, hình minh họa, form thiết lập) bằng bố cục theo ảnh mẫu:
  - Đầu trang: biểu tượng, tên **Cờ Tỷ Phú Việt Nam**, một dòng giới thiệu ngắn.
  - Một khung tối bo góc ở giữa, có hai thẻ:
    - **Chơi cùng bạn bè** (đã chốt): tên của bạn, chọn quân, mã phòng, nút **Vào phòng** màu vàng, nút **Tạo phòng**, dòng ghi chú "2–6 người, mỗi người dùng thiết bị riêng.", và nút **Vào lại phòng XXXXXX** khi trình duyệt còn nhớ phòng cũ.
    - **Chơi trên máy này** (người chơi chọn "Thêm tab một máy"): số người, người hay máy, tên, màu quân, thời lượng ván, **Bắt đầu**, và **Chơi tiếp** khi có ván đã lưu.
- Nền là tranh phong cảnh Việt Nam ở các góc màn hình, giữa để trống cho khung.
- Mọi chữ bằng tiếng Việt. Ưu tiên màn hình dọc: trên điện thoại khung chiếm hết chiều ngang, các ô xếp một cột, nền chỉ hiện dải cảnh trên và dưới.

## Không làm ở bước này

- Nhân vật (Ông Chủ, Ninja…). Bước này giữ màu quân, chỉ trình bày các ô chọn màu theo kiểu lưới như ảnh mẫu. Nhân vật là bước sau, vì phải hiện trên quân 3D, bảng người chơi và qua phòng online, đồng thời đổi cấu trúc ván đã lưu.
- Không đổi luật chơi, `GameState`, `saveVersion`, giao thức online, số người tối đa (6) hay dạng mã phòng (6 ký tự).
- Không làm lại phòng chờ, màn hình chơi hay màn hình kết quả.

## Điều không được xảy ra

- Không vào được phòng online, hoặc không tạo được ván một máy như trước.
- Tải lại trang khi đang ở trong phòng thì bị văng ra (hiện game tự đưa người chơi về phòng).
- Mất ván đã lưu, hoặc mất hộp thoại hỏi trước khi ghi đè ván đang dở.
- Bản không bật online (thiếu khóa Supabase) hiện thẻ online không dùng được.
- Nền tranh làm chữ trong khung khó đọc, hoặc làm trang tải chậm rõ rệt trên điện thoại.

## Các cách đã cân nhắc

**Hình nền**
1. Tranh tạo bằng công cụ tạo ảnh (Canva), nén WebP. Giống kiểu tranh vẽ trong ảnh mẫu. Nặng hơn (ước khoảng 150–300 KB) và cần tải ảnh gốc về. **Đã chọn** (quyết định của Claude, người chơi có thể sửa).
2. Tự vẽ SVG phong cách phẳng. Nhẹ, sắc nét mọi cỡ, nhưng không ra được kiểu tranh vẽ như ảnh mẫu.
3. Người chơi tự cung cấp ảnh. Đúng ý nhất nhưng phải chờ ảnh.

**Bố cục thẻ**: hai thẻ trong cùng một khung (người chơi chọn), thay cho hai màn hình riêng hoặc bỏ chơi một máy.

## Quyết định của Claude

- Thẻ mở sẵn: **Chơi cùng bạn bè** nếu bản này bật online, nếu không thì chỉ có **Chơi trên máy này** và ẩn thanh thẻ.
- Tải lại trang trong phòng vẫn tự vào lại phòng như hiện nay. Nút **Vào lại phòng** dành cho lúc đã rời phòng mà trình duyệt vẫn nhớ phòng đó.
- Phông chữ tiêu đề: tự lưu phông "Baloo 2" (giấy phép OFL, có tiếng Việt) trong dự án, không dùng thư viện. Phần chữ thường giữ phông hiện tại.
- Ảnh nền là ảnh trang trí, `aria-hidden`, có màu nền dự phòng nếu ảnh chưa tải xong.
- Dùng lại thẻ màu vàng và khung tối của ảnh mẫu, nhưng phải đạt độ tương phản chữ tối thiểu 4.5:1.

## Phần để người làm tự quyết

Tên lớp CSS, cách chia component (ví dụ tách `HomeScreen`, `OnlineEntry`, `LocalSetup`), cách lưu "phòng đã nhớ" để hiện nút **Vào lại phòng**, và kích thước, điểm cắt ảnh nền cho từng khổ màn hình.
