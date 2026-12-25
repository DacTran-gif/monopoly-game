import type { ReactNode } from 'react'
import { Landmark } from 'lucide-react'
import './home.css'

/** Khung chung của màn hình chính và phòng chờ: nền phong cảnh, thanh nút, tên trò chơi. */
export function HomeFrame({ toolbar, children }: { toolbar: ReactNode; children: ReactNode }) {
  return (
    <main className="home-screen">
      <div className="home-toolbar">{toolbar}</div>
      <div className="home-content">
        <header className="home-brand">
          <span className="home-logo" aria-hidden="true"><Landmark size={34} strokeWidth={1.8} /></span>
          <div>
            <h1>Cờ Tỷ Phú Việt Nam</h1>
            <p>Mua đất, xây nhà, thu tiền thuê khắp dải đất hình chữ S</p>
          </div>
        </header>
        {children}
      </div>
    </main>
  )
}
