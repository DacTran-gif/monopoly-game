import { useEffect, useRef } from 'react'
import { BookOpen, X } from 'lucide-react'
import './dialogs.css'

const sections: { title: string; items: string[] }[] = [
  {
    title: 'Mục tiêu',
    items: [
      'Mua đất, xây nhà và thu tiền thuê để làm giàu. Mỗi người bắt đầu với 1 tỷ đồng.',
      'Bạn thắng ngay khi tổng tài sản chạm mốc: 1,8 tỷ khi chơi 2 người, 2,2 tỷ khi chơi 3 người, 2,5 tỷ khi chơi từ 4 người.',
      'Bạn cũng thắng khi là người cuối cùng chưa phá sản, hoặc khi có tổng tài sản cao nhất lúc hết giờ hay lúc ván được kết thúc sớm.',
      'Tổng tài sản gồm tiền mặt, giá mua các ô chưa thế chấp và chi phí các công trình đã xây.',
    ],
  },
  {
    title: 'Lượt chơi',
    items: [
      'Tung hai xúc xắc và đi theo tổng điểm. Ra đôi được tung thêm; ra đôi ba lần liên tiếp phải vào tù.',
      'Đi qua hoặc dừng ở ô Xuất Phát nhận 100 triệu.',
      'Ván sang vòng mới mỗi khi lượt quay lại người ngồi đầu.',
    ],
  },
  {
    title: 'Mua đất và đấu giá',
    items: [
      'Dừng ở ô chưa có chủ, bạn được mua theo giá ghi trên ô.',
      'Nếu bạn không mua, ô được đem đấu giá cho mọi người còn chơi. Mỗi lần trả giá phải cao hơn ít nhất 10 triệu.',
    ],
  },
  {
    title: 'Tiền thuê',
    items: [
      'Dừng ở ô của người khác thì trả tiền thuê cho chủ ô. Ô đang thế chấp không thu tiền thuê.',
      'Sở hữu trọn bộ màu mà chưa xây gì thì tiền thuê đất trống tăng 1,5 lần.',
      'Bãi biển thu 15, 30, 60 hoặc 120 triệu tùy chủ ô có 1 đến 4 bãi biển.',
      'Công ty thu tổng điểm xúc xắc nhân 2 triệu, hoặc nhân 5 triệu khi chủ ô có cả hai công ty.',
    ],
  },
  {
    title: 'Xây nhà',
    items: [
      'Được xây ngay trên đất của mình, không cần đủ bộ màu. Mỗi ô xây tối đa 4 nhà rồi lên khách sạn.',
      'Có nhiều ô cùng màu thì phải xây đều: chỉ xây ở ô đang ít nhà nhất, và các ô cùng màu đều phải chưa thế chấp.',
      'Bán nhà lại cho ngân hàng được một nửa giá xây.',
    ],
  },
  {
    title: 'Thế chấp',
    items: [
      'Thế chấp ô để nhận ngay tiền thế chấp. Ô có đất cùng màu đang có nhà thì chưa thế chấp được.',
      'Chuộc lại phải trả 110% số tiền thế chấp.',
    ],
  },
  {
    title: 'Nhà tù',
    items: [
      'Vào tù khi dừng ở ô Vào Tù, rút phải thẻ vào tù, hoặc ra đôi ba lần liên tiếp.',
      'Ra tù bằng cách nộp 100 triệu, dùng thẻ ra tù, hoặc tung được đôi.',
      'Sau ba lần tung không ra đôi, bạn nộp phạt 100 triệu rồi đi tiếp.',
    ],
  },
  {
    title: 'Cơ Hội, Khí Vận và Bãi Đỗ Xe',
    items: [
      'Dừng ở ô Cơ Hội hoặc Khí Vận thì rút một thẻ: nhận hoặc trả tiền, di chuyển, vào tù hoặc giữ thẻ ra tù.',
      'Tiền thuế, cùng tiền phạt và phí bảo trì theo thẻ, được cộng vào quỹ Bãi Đỗ Xe. Ai dừng ở ô Bãi Đỗ Xe Miễn Phí nhận cả quỹ.',
    ],
  },
  {
    title: 'Hết tiền và phá sản',
    items: [
      'Thiếu tiền trả nợ, bạn tự động bán nhà rồi thế chấp đất để trả.',
      'Vẫn không đủ thì phá sản: tiền và tài sản còn lại chuyển cho chủ nợ, hoặc về ngân hàng.',
    ],
  },
  {
    title: 'Giao dịch',
    items: ['Trong lượt của mình, bạn có thể đề nghị đổi đất, tiền và thẻ ra tù với người khác. Người kia chấp nhận hoặc từ chối.'],
  },
  {
    title: 'Ván trên máy này',
    items: [
      'Chọn thời lượng 20, 30, 45, 60 phút hoặc không giới hạn. Đồng hồ chỉ chạy khi ván đang mở trên màn hình.',
      'Có thể hoàn tác nước đi nếu bật khi thiết lập ván.',
      'Mở Menu để tạm dừng, xem luật, đổi nền bàn cờ hoặc kết thúc ván sớm.',
    ],
  },
]

export function RulesDialog({ onClose }: { onClose: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    const element = dialog.current
    if (element && !element.open) element.showModal()
  }, [])

  return (
    <dialog ref={dialog} className="game-dialog rules-dialog" aria-labelledby="rules-title"
      // Sự kiện close của React lan lên cây component: chặn để không đóng luôn menu chứa hộp thoại này.
      onClose={event => { event.stopPropagation(); onClose() }}>
      <header className="game-dialog-head">
        <span className="game-dialog-icon" aria-hidden="true"><BookOpen size={22} /></span>
        <h2 id="rules-title">Luật chơi</h2>
        <button type="button" className="game-dialog-close" aria-label="Đóng luật chơi" onClick={() => dialog.current?.close()}>
          <X size={18} aria-hidden="true" />
        </button>
      </header>
      <div className="rules-body">
        {sections.map(section => (
          <section key={section.title}>
            <h3>{section.title}</h3>
            <ul>
              {section.items.map(item => <li key={item}>{item}</li>)}
            </ul>
          </section>
        ))}
      </div>
      <footer className="game-dialog-foot">
        <button type="button" className="button-primary" onClick={() => dialog.current?.close()}>Đóng</button>
      </footer>
    </dialog>
  )
}
