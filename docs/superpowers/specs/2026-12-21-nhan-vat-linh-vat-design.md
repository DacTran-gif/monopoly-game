# Nhân vật linh vật Việt Nam

## Mục đích

Người chơi muốn chọn một nhân vật thay cho việc chỉ chọn màu quân, giống lưới nhân vật trong ảnh mẫu màn hình chính. Họ chọn bộ **linh vật Việt Nam**. Nhân vật giúp nhận ra từng người nhanh hơn và hợp với chủ đề Cờ Tỷ Phú Việt Nam.

## Mục tiêu

- Có 8 nhân vật, mỗi nhân vật gắn cố định với một màu trong `palette` (đã chốt với người chơi):

  | Nhân vật | Emoji | Màu |
  |---|---|---|
  | Rồng Vàng | 🐉 | Đỏ son `#aa3545` |
  | Rùa Thần | 🐢 | Xanh lam `#2a5eb2` |
  | Hổ Con | 🐯 | Vàng hổ phách `#a9550e` |
  | Trâu Vàng | 🐃 | Xanh lục `#267143` |
  | Mèo Thần Tài | 😺 | Tím `#7d499e` |
  | Cá Chép | 🐟 | Xanh ngọc `#166c71` |
  | Gà Trống | 🐓 | Hồng `#aa3f77` |
  | Voi Bản Đôn | 🐘 | Xám than `#485766` |

- Chọn nhân vật cũng là chọn màu, nên dữ liệu vẫn chỉ lưu màu.
- **Màn hình chính:** cả hai thẻ dùng ô nhân vật (emoji, tên, viền màu) thay cho chấm màu. Thẻ online có dòng "Nếu trùng, phòng sẽ chọn nhân vật còn trống cho bạn."
- **Trên bàn cờ 3D:** mỗi quân có huy hiệu tròn mang emoji nhân vật phía trên quân, theo quân khi di chuyển và xoay bàn.
- **Bảng người chơi, màn hình kết quả, phòng chờ:** hiện emoji nhân vật trong vòng tròn màu cạnh tên, thay cho số ghế.

## Không làm

- Không đổi `GameState`, `Session`, `saveVersion` hay giao thức online. Ván cũ và người chơi bản cũ trong cùng phòng vẫn chơi được, vì nhân vật suy ra từ màu.
- Không thêm nhân vật thứ 9 trở đi, không vẽ hình riêng (dùng emoji của hệ máy).
- Biểu đồ tài sản giữ số ghế ở đầu đường.

## Điều không được xảy ra

- Hai người cùng một nhân vật trong một ván.
- Màu lạ không có trong bảng (ví dụ ván cũ bị sửa tay) làm sập giao diện. Khi đó hiện số ghế như trước.
- Emoji là thông tin duy nhất để nhận ra người chơi: tên nhân vật hoặc tên người chơi phải luôn có chữ đi kèm cho trình đọc màn hình.

## Các cách đã cân nhắc

1. **Gắn nhân vật với màu** (đã chọn): không đổi dữ liệu hay giao thức, ván cũ có nhân vật ngay. Đổi lại chỉ có 8 nhân vật, mỗi nhân vật một màu cố định.
2. Lưu nhân vật riêng trong ván và gửi qua phòng online: chọn tự do hơn, có thể nhiều hơn 8, nhưng phải tăng `saveVersion`, chuyển đổi ván cũ, đổi giao thức và xử lý người chơi bản cũ.
3. Hình vẽ riêng thay cho emoji: đồng đều giữa các máy nhưng tốn công vẽ 8 hình, để sau nếu cần.

## Quyết định của Claude

- Danh sách nhân vật nằm ở `src/shared/characters.ts`, thứ tự trùng `palette`.
- Emoji luôn `aria-hidden`; trình đọc màn hình đọc tên nhân vật ở ô chọn và tên người chơi ở các chỗ khác.
- Ô chọn nhân vật trong thẻ chơi một máy vẫn đổi chỗ khi hai người chọn trùng (như đổi màu hiện nay).

## Phần để người làm tự quyết

Kích thước huy hiệu trên quân 3D, vị trí so với nhãn tên người đang đi, và kiểu viền màu của ô chọn.
