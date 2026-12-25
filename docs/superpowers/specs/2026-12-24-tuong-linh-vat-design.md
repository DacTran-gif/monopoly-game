# Tượng linh vật đứng có đế — Thiết kế

## Ý định

Hiện mỗi người chơi đã có một linh vật Việt Nam (PR #7). Nhưng quân cờ vẫn là cột màu, chỉ có emoji nhỏ trên đầu. Người dùng muốn chính quân cờ là linh vật. Linh vật phải nhận ra ngay trên bàn cờ và trông giống nhau trên mọi máy. Emoji không làm được điều này vì iPhone, Android và Windows mỗi nơi vẽ một kiểu.

## Mục tiêu

- Quân cờ là tượng linh vật vẽ phẳng, đứng trên đế tròn mang màu người chơi. Tượng luôn quay mặt về phía người xem, kể cả khi xoay bàn.
- Đủ 8 linh vật, cùng một kiểu vẽ đã được người dùng duyệt qua bản thử Rồng Vàng và Hổ Con:
  - thân tròn, đầu to, mắt to có chấm sáng;
  - viền nâu đậm `#3a220c`, nét 2.6;
  - khung vẽ `viewBox="0 0 100 120"`, chân chạm đáy khung.
- Mọi chỗ đang hiện emoji linh vật chuyển sang hình vẽ:
  - ô chọn nhân vật ở thẻ một máy và thẻ online;
  - bảng người chơi;
  - ghế phòng chờ;
  - màn hình kết quả.
- Bỏ huy hiệu emoji trên đầu quân. Tên người chơi vẫn hiện phía trên tượng.

## Không làm

- Không dựng mô hình 3D thật. Không thêm thư viện.
- Không đổi `GameState`, `Session`, `saveVersion` hay giao thức online. Linh vật vẫn tra từ màu quân.
- Không đổi kiểu nhảy ô, bóng đổ hay cách xếp nhiều quân chung một ô (`pawnPoint`).

## Phản mục tiêu

- Tượng che mất tên ô hoặc giá đất đến mức không đọc được.
- Màu lạ (ván cũ bị sửa tay) làm sập giao diện. Khi đó phải quay về quân cột màu cũ và số ghế.

## Các cách đã cân nhắc

1. **Tượng đứng có đế (người dùng chọn).** Hình SVG dựng trên sprite có sẵn: quân cũ vốn đã là sprite luôn quay về camera. Rẻ, nhìn giống nhau trên mọi máy.
2. **Xếp từ khối hộp CSS.** Là 3D thật khi xoay bàn. Nhưng mỗi con cần vài chục khối, khó nhận ra ở cỡ nhỏ, nặng trên điện thoại.
3. **Mô hình 3D bằng three.js.** Đẹp nhất. Nhưng phải thêm thư viện, dựng lại bàn cờ, cần 8 mô hình có giấy phép, và ứng dụng nặng hơn nhiều.

## Cách làm đã chốt

- **Ảnh:**
  - 8 file `src/assets/mascots/<tên>.svg`: `rong-vang`, `rua-than`, `ho-con`, `trau-vang`, `meo-than-tai`, `ca-chep`, `ga-trong`, `voi-ban-don`.
  - Vite nhập các file này dưới dạng URL. PWA đã cache `svg`, nên vẫn chơi offline được.
- **Dữ liệu:** `Character` thay trường `emoji` bằng `art: string`, là URL của SVG.
- **Quân cờ:**
  - Hàm `pawn()` nhận thêm `art`. Khi có `art`:
    - sprite rộng `s*1.15`, cao `s*1.55`;
    - đế là elip màu người chơi ở đáy;
    - ảnh căn đáy, `contain`.
  - Bóng đổ rộng hơn quân cũ.
  - Không có `art` thì giữ quân cũ.
  - Tên người chơi nằm ngay trên đỉnh tượng.
- **Biểu tượng nhỏ:**
  - Component `MascotIcon` hiện `<img alt="">` của linh vật theo màu, và hiện `fallback` (số ghế) khi màu lạ.
  - Ảnh chỉ để trang trí. Tên luôn có chữ đi kèm, và radio đã có `aria-label`.
- **README:** bảng "Nhân vật" hiện hình vẽ thay emoji.

## Để người làm tự quyết

- Chi tiết nét vẽ của 6 con còn lại: Rùa Thần, Trâu Vàng, Mèo Thần Tài, Cá Chép, Gà Trống, Voi Bản Đôn. Miễn cùng kiểu với hai con mẫu và nhận ra được ở cỡ khoảng 45px.
- Cỡ và vị trí ảnh trong các vòng tròn biểu tượng.
