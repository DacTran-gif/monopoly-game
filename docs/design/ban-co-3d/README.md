# Bàn cờ 3D trống đồng và ruộng lúa: tài liệu tham chiếu

Thư mục này mô tả thiết kế bàn cờ 3D đã chốt cho Cờ Tỷ Phú Việt Nam. Bản mẫu gốc là canvas "Bàn cờ 3D Cờ Tỷ Phú Việt Nam" trên claude.ai. Codex dùng các file ở đây làm chuẩn khi dựng giao diện.

- `builders.js`: các hàm dựng hình khối 3D bằng CSS (hộp, mái nhà, cây, quân cờ, công trình). Đây là code tham chiếu, viết cho môi trường bản mẫu. Khi chuyển sang dự án thì viết lại bằng TypeScript và React, giữ nguyên tỷ lệ và màu.
- `ban-co-mau.dc.html`: mã nguồn bản mẫu, gồm bố cục bàn cờ, phần giữa bàn cờ (SVG ruộng lúa và trống đồng), xúc xắc, thanh nút xoay và ô thông tin lượt chơi. File này chạy trong trình soạn thiết kế của claude.ai, không mở trực tiếp bằng trình duyệt được. Hãy đọc nó như tài liệu.

## Kỹ thuật

Toàn bộ bàn cờ dựng bằng CSS 3D (`perspective`, `transform-style: preserve-3d`, `rotateX`, `rotateZ`). Dự án không dùng thư viện 3D nào.

- Khung chứa bàn cờ có `perspective: 3.2 × S` (S là cạnh bàn cờ, tính bằng px) và `perspective-origin: 50% 30%`.
- Bàn cờ được xoay bằng `transform: rotateX(tilt) rotateZ(spin)`. Mặc định tilt là 42° và spin là 0°. Tilt giới hạn từ 22° đến 68°.
- Đế bàn cờ dày 0,035 × S, gồm bốn mặt bên và một bóng mờ bên dưới.
- Lưới 11 × 11 dùng `grid-template-columns: 1.6fr repeat(9, minmax(0, 1fr)) 1.6fr` (hàng cũng vậy).
- Đơn vị ô: u = (S − 12) / 12,2. Chiều dài ô c = 1,6u. Cạnh khung chứa mô hình trên một ô: f = 0,7u.
- Khối hộp gồm 5 mặt: nóc và bốn mặt bên. Mặt bên đổ bóng chuyển dần từ chân lên đỉnh và có viền mảnh `inset 0 0 0 0.6px rgba(40,25,10,0.32)`.
- Mái nhà gấp hai đoạn mỗi bên, đoạn dưới thoải và đoạn trên dốc, có bờ nóc. Hai đầu hồi cắt bằng `clip-path`.
- Billboard (quân cờ, cây, đèn lồng, biển P, đồng tiền) luôn quay mặt về phía người xem: `rotateZ(-(spin + gócKhungChứa)) rotateX(-tilt)`, gốc xoay ở đáy.
- Mỗi mô hình có bóng đổ mềm dưới chân, vẽ bằng `radial-gradient` trên một mặt phẳng nằm sát mặt bàn.

## Bảng màu

| Vai trò | Màu |
| --- | --- |
| Nền trang | #efe6d2, họa tiết mây #8a6a3c độ mờ 8% |
| Mặt ô thường | #fffaf0 |
| Ô góc | #f4e7cc (Xuất Phát #b3261e) |
| Viền bàn cờ | #b99c62, chỉ vàng #e8c46a |
| Đế bàn cờ | #7a5c34 |
| Ô Cơ Hội | nền #fcebd6, viền rgba(181,86,15,0.55), chữ #8a3f0a |
| Ô Khí Vận | nền #e4edf8, viền rgba(42,86,168,0.5), chữ #1f4386 |
| Ô thuế | nền #f1ebdd, viền rgba(107,74,46,0.45) |
| Nhóm đất | nâu #8a5a3c, xanh nhạt #5fa8c4, hồng #c8668f, cam #d9822b, đỏ #c0392b, vàng #e0b23a, xanh lá #4f8a4b, xanh đậm #2f4f8f |
| Viền ô đang tới lượt | #e8b33b |

Màu người chơi lấy từ `tokenColors` của game, không cố định.

## Mô hình trên từng ô

| Loại ô | Mô hình | Hàm trong builders.js |
| --- | --- | --- |
| Đất chưa xây (0 nhà) | Nhà cổ theo miền, có cờ chủ nếu đã có người mua | `village(miền, f, màuChủ, góc)` |
| Đất 1 đến 2 nhà | Một căn nhà phố 3 đến 4 tầng | `town(số nhà, f, màuChủ)` |
| Đất 3 đến 4 nhà | Hai căn nhà phố liền nhau | `town(số nhà, f, màuChủ)` |
| Đất khách sạn | Cao ốc kính, chân đế màu chủ, đỉnh vàng | `hotel(f, màuChủ)` |
| 5 ô đặc biệt khi lên khách sạn | Công trình đặc trưng, khung chứa 0,86u | `landmark(tên, 0.86u, góc)` + `flag` |
| Bãi biển | Chòi lá trên bãi cát, cây dừa | `beachHut` |
| Công ty | Tòa nhà kính | `tower` |
| Cơ Hội | Cột tre treo đèn lồng đỏ có dấu hỏi | `lanternPost` |
| Khí Vận | Rương gỗ đai vàng, đồng tiền lơ lửng | `chest` |
| Thuế Thu Nhập (ô 4) | Trụ sở thuế, biển "THUẾ", chồng tiền | `taxOffice` |
| Thuế Đặc Biệt (ô 38) | Két sắt trên bệ gỗ | `safeBox` |
| Xuất Phát (ô 0) | Cổng làng, băng rôn "XUẤT PHÁT" | `villageGate` |
| Thăm Tù / Ở Tù (ô 10) | Nhà tù đá có chòi canh | `jailHouse` |
| Bãi Đỗ Xe (ô 20) | Sân đỗ, hai ô tô, biển P | `parking` |
| Vào Tù (ô 30) | Chốt cảnh sát, thanh chắn | `policeBooth` |

Năm công trình đặc trưng: Cố Đô Huế (ô 13) `hue` là Ngọ Môn, Phố Cổ Hội An (ô 14) `hoian` là Chùa Cầu, Chợ Bến Thành (ô 34) `benthanh` là tháp đồng hồ, Hồ Hoàn Kiếm (ô 37) `hoankiem` là Tháp Rùa, Phố Đi Bộ Nguyễn Huệ (ô 39) `nguyenhue` là trụ sở Ủy ban Nhân dân Thành phố.

## Miền của từng ô đất

| Miền | Ô |
| --- | --- |
| Bắc (`bac`): nhà ba gian tường vàng đất, mái ngói đỏ | Hà Giang, Cao Bằng, Ninh Bình, Sa Pa, Hải Phòng, Phố Cổ Hà Nội, Hồ Tây, Hồ Hoàn Kiếm |
| Trung (`trung`): nhà rường gỗ, mái xám, đầu đao vàng | Buôn Ma Thuột, Cố Đô Huế, Phố Cổ Hội An, Quy Nhơn, Đà Lạt, Đà Nẵng |
| Nam (`nam`): nhà ba gian tường trắng, mái ngói nung, hiên cột | Vũng Tàu, Bình Dương, Thủ Đức, Phú Mỹ Hưng, Chợ Bến Thành, Phố Đi Bộ Nguyễn Huệ |
| Tây Nam Bộ (`tnb`): nhà sàn mái lá bên mép nước, cây dừa | Mỹ Tho, Cần Thơ |

## Vị trí và hướng

- Mô hình đặt ở đầu ô, phía dải màu, cách mép trong 0,05u. Khung chứa xoay theo cạnh: hàng dưới 0°, cột trái 90°, hàng trên 180°, cột phải −90°. Nhờ vậy nhà luôn quay mặt ra mép ngoài.
- Ô góc: khung chứa 0,74c, dời vào trong 0,09c theo đường chéo. Hai góc gần (Xuất Phát, Thăm Tù) xoay 0°, hai góc xa (Bãi Đỗ Xe, Vào Tù) xoay 180°.
- Chữ trên ô xoay theo cạnh như bàn cờ thật. Cạnh xa bị ngược chữ: giữ nguyên như vậy.
- Quân cờ đứng ở 82% chiều dài ô tính từ mép trong, nhiều quân thì dàn ngang cách nhau 24%. Nhãn tên người đang tới lượt nằm phía trên quân cờ, cũng là billboard.

## Phần giữa bàn cờ

- Nền là ruộng lúa 4 ô so le (luống ngang và luống dọc), ngăn bằng bờ đất #c9b27a. Ba vòng ruộng bậc thang ôm lấy mặt trống đồng.
- Mặt trống đồng có ánh kim (radial-gradient), sao 14 cánh và vòng 10 chim Lạc. SVG đầy đủ nằm trong `ban-co-mau.dc.html`, viewBox 200 × 200.
- Chữ "Cờ Tỷ Phú / VIỆT NAM" ở phía trên. Hai bộ thẻ Cơ Hội (#b5560f) và Khí Vận (#2a56a8) ở hai góc dưới. Bảng "Quỹ Bãi Đỗ Xe" ở giữa cạnh dưới. Hai xúc xắc là khối lập phương nằm trên mặt trống.

## Ngoài bàn cờ

- Thanh nút ở giữa cạnh dưới: "Xoay trái", "Xoay phải" (mỗi lần 90°), "Đặt lại". Kéo ngang trên bàn cờ để xoay tự do, kéo dọc để đổi góc nghiêng. Hiệu ứng chuyển 0,7 giây, tắt khi bật giảm chuyển động.
- Ô thông tin ở góc trên bên trái (chỉ trên màn hình rộng từ 600px): "ĐANG TỚI LƯỢT", tên người chơi, diễn biến mới nhất. Ô này thay cho khung giữa bàn cờ của bản cũ.
- Trên điện thoại (S khoảng 340px): ẩn tên và giá khi S nhỏ hơn 420, thay bằng vạch màu chủ sở hữu ở mép ngoài. Thanh nút chỉ còn ba nút biểu tượng 44px.

## Hiệu năng

Bàn cờ đầy đủ có khoảng 1.240 mặt phẳng 3D. Khi chuyển sang React phải tránh vẽ lại toàn bộ bàn cờ mỗi lần xoay hoặc mỗi thao tác. Prompt 6.6 trong tài liệu hướng dẫn mô tả cách làm.
