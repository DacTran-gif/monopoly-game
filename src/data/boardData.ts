import type { BoardSpace, Card, Color, Deck, Land, Property } from '../engine/types'

export const STARTING_CASH = 1_000_000_000
export const START_SALARY = 100_000_000
export const JAIL_FINE = 100_000_000
/** Mốc tổng tài sản để thắng, theo số người lúc bắt đầu ván. */
export function winNetWorth(playerCount: number): number {
  if (playerCount <= 2) return 1_800_000_000
  if (playerCount === 3) return 2_200_000_000
  return 2_500_000_000
}
export const JAIL_POSITION = 10
export const FREE_PARKING_POSITION = 20

function land(
  index: number, name: string, color: Color, price: number, houseCost: number,
  region: Land['region'], landmark?: Land['landmark'],
): Land {
  return {
    index,
    name,
    type: 'property',
    color,
    region,
    ...(landmark && { landmark }),
    price,
    houseCost,
    rentTiers: [price / 10, price / 2, price * 1.5, price * 2.75, price * 4, price * 5.5],
    mortgageValue: price / 2,
  }
}

function service(index: number, name: string, type: 'beach' | 'company'): Property {
  const price = type === 'beach' ? 100_000_000 : 75_000_000
  return { index, name, type, price, mortgageValue: price / 2 }
}

export const board: readonly BoardSpace[] = [
  { index: 0, name: 'Xuất Phát', type: 'go' },
  land(1, 'Hà Giang', 'brown', 30_000_000, 25_000_000, 'bac'),
  { index: 2, name: 'Khí Vận', type: 'community_chest' },
  land(3, 'Cao Bằng', 'brown', 35_000_000, 25_000_000, 'bac'),
  { index: 4, name: 'Thuế Thu Nhập', type: 'tax', amount: 100_000_000 },
  service(5, 'Biển Cát Bà', 'beach'),
  land(6, 'Buôn Ma Thuột', 'light_blue', 50_000_000, 25_000_000, 'trung'),
  { index: 7, name: 'Cơ Hội', type: 'chance' },
  land(8, 'Mỹ Tho', 'light_blue', 50_000_000, 25_000_000, 'tnb'),
  land(9, 'Cần Thơ', 'light_blue', 60_000_000, 25_000_000, 'tnb'),
  { index: JAIL_POSITION, name: 'Thăm Tù / Ở Tù', type: 'jail' },
  land(11, 'Ninh Bình', 'pink', 70_000_000, 50_000_000, 'bac'),
  service(12, 'Vin Group', 'company'),
  land(13, 'Cố Đô Huế', 'pink', 70_000_000, 50_000_000, 'trung', 'hue'),
  land(14, 'Phố Cổ Hội An', 'pink', 80_000_000, 50_000_000, 'trung', 'hoian'),
  service(15, 'Biển Mỹ Khê', 'beach'),
  land(16, 'Quy Nhơn', 'orange', 90_000_000, 50_000_000, 'trung'),
  { index: 17, name: 'Khí Vận', type: 'community_chest' },
  land(18, 'Sa Pa', 'orange', 90_000_000, 50_000_000, 'bac'),
  land(19, 'Đà Lạt', 'orange', 100_000_000, 50_000_000, 'trung'),
  { index: FREE_PARKING_POSITION, name: 'Bãi Đỗ Xe Miễn Phí', type: 'free_parking' },
  land(21, 'Vũng Tàu', 'red', 110_000_000, 75_000_000, 'nam'),
  { index: 22, name: 'Cơ Hội', type: 'chance' },
  land(23, 'Bình Dương', 'red', 110_000_000, 75_000_000, 'nam'),
  land(24, 'Hải Phòng', 'red', 120_000_000, 75_000_000, 'bac'),
  service(25, 'Biển Nha Trang', 'beach'),
  land(26, 'Đà Nẵng', 'yellow', 130_000_000, 75_000_000, 'trung'),
  land(27, 'Thủ Đức', 'yellow', 130_000_000, 75_000_000, 'nam'),
  service(28, 'FPT', 'company'),
  land(29, 'Phú Mỹ Hưng', 'yellow', 140_000_000, 75_000_000, 'nam'),
  { index: 30, name: 'Vào Tù', type: 'go_to_jail' },
  land(31, 'Phố Cổ Hà Nội', 'green', 150_000_000, 100_000_000, 'bac'),
  land(32, 'Hồ Tây', 'green', 150_000_000, 100_000_000, 'bac'),
  { index: 33, name: 'Khí Vận', type: 'community_chest' },
  land(34, 'Chợ Bến Thành', 'green', 160_000_000, 100_000_000, 'nam', 'benthanh'),
  service(35, 'Biển Phú Quốc', 'beach'),
  { index: 36, name: 'Cơ Hội', type: 'chance' },
  land(37, 'Hồ Hoàn Kiếm', 'dark_blue', 175_000_000, 100_000_000, 'bac', 'hoankiem'),
  { index: 38, name: 'Thuế Đặc Biệt', type: 'tax', amount: 50_000_000 },
  land(39, 'Phố Đi Bộ Nguyễn Huệ', 'dark_blue', 200_000_000, 100_000_000, 'nam', 'nguyenhue'),
]

export const cards: Readonly<Record<Deck, readonly Card[]>> = {
  community_chest: [
    { kind: 'cash', amount: 35_000_000, text: 'Nhận tiền thưởng từ hội chợ địa phương.' },
    { kind: 'cash', amount: -20_000_000, text: 'Đóng phí vệ sinh khu phố.' },
    { kind: 'cash', amount: 60_000_000, text: 'Nhận lợi tức từ hợp tác xã.' },
    { kind: 'move', destination: 0, text: 'Về Xuất Phát và nhận 100.000.000đ.' },
    { kind: 'cash', amount: -40_000_000, text: 'Thanh toán viện phí.' },
    { kind: 'jailCard', text: 'Giữ thẻ miễn phí ra tù.' },
    { kind: 'cash', amount: 15_000_000, text: 'Nhận giải cuộc thi nấu ăn.' },
    {
      kind: 'repairs', perHouse: 10_000_000, perHotel: 30_000_000,
      text: 'Bảo trì tài sản: Trả 10.000.000đ mỗi nhà và 30.000.000đ mỗi khách sạn.',
    },
    { kind: 'cash', amount: 25_000_000, text: 'Nhận tiền bán đồ cũ.' },
    { kind: 'jail', text: 'Vào tù ngay.' },
    { kind: 'cash', amount: -10_000_000, text: 'Đóng quỹ trồng cây.' },
    { kind: 'cash', amount: 50_000_000, text: 'Nhận học bổng nghề.' },
  ],
  chance: [
    {
      kind: 'collect_from_all', amount: 20_000_000,
      text: 'Mừng tân gia: Mỗi người chơi khác mừng bạn 20.000.000đ.',
    },
    {
      kind: 'pay_to_all', amount: 15_000_000,
      text: 'Khao cả nhóm đi du lịch biển: Trả cho mỗi người chơi khác 15.000.000đ.',
    },
    {
      kind: 'collect_from_richest', amount: 40_000_000,
      text: 'Kiểm toán tài chính: Người chơi có tiền mặt nhiều nhất (nếu không phải bạn) phải chuyển cho bạn 40.000.000đ.',
    },
    {
      kind: 'choose_destination',
      text: 'Chuyên cơ riêng: Chọn di chuyển tới bất kỳ ô nào trên bàn cờ (đi qua Xuất Phát được nhận 100.000.000đ).',
    },
    {
      kind: 'move_and_double_rent', destination: 35,
      text: 'Kỳ nghỉ vàng tại Phú Quốc: Tiến thẳng tới Biển Phú Quốc (Ô 35). Nếu đã có chủ, trả gấp đôi tiền phí du lịch!',
    },
    { kind: 'move', destination: 26, text: 'Tiến đến Đà Nẵng.' },
    { kind: 'back', spaces: 3, text: 'Lùi ba ô.' },
    { kind: 'cash', amount: 100_000_000, text: 'Nhận tiền thưởng dự án.' },
    { kind: 'cash', amount: -15_000_000, text: 'Trả phí đổi vé.' },
    { kind: 'jailCard', text: 'Giữ thẻ miễn phí ra tù.' },
    { kind: 'jail', text: 'Vào tù ngay.' },
    {
      kind: 'repairs', perHouse: 10_000_000, perHotel: 30_000_000,
      text: 'Sửa tài sản sau mưa lớn: Trả 10.000.000đ mỗi nhà và 30.000.000đ mỗi khách sạn.',
    },
    { kind: 'cash', amount: 30_000_000, text: 'Nhận khoản hoàn tiền.' },
    { kind: 'cash', amount: -35_000_000, text: 'Nộp phạt vi phạm giao thông.' },
  ],
}
