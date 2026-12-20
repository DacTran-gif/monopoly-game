import { useEffect, useState } from 'react'
import { useRegisterSW } from 'virtual:pwa-register/react'

export function UpdateNotice() {
  const [ready, setReady] = useState(false)
  const [registration, setRegistration] = useState<ServiceWorkerRegistration>()
  useRegisterSW({
    onNeedReload: () => setReady(true),
    onRegisteredSW: (_, worker) => setRegistration(worker),
  })

  useEffect(() => {
    if (!registration || ready) return
    function checkUpdate() {
      if (!document.hidden && navigator.onLine) {
        void registration?.update().catch(() => {
          // Thử lại khi ứng dụng trở về màn hình hoặc đến lần kiểm tra sau.
        })
      }
    }
    document.addEventListener('visibilitychange', checkUpdate)
    const timer = window.setInterval(checkUpdate, 60 * 60 * 1000)
    return () => {
      document.removeEventListener('visibilitychange', checkUpdate)
      window.clearInterval(timer)
    }
  }, [registration, ready])

  if (!ready) return null
  return (
    <div role="status" className="fixed inset-x-0 top-2 z-50 mx-auto flex w-fit max-w-[95vw] items-center gap-3 rounded-xl bg-[var(--evergreen)] px-4 py-2 text-sm text-white shadow-lg">
      Đã có bản mới
      <button type="button" className="min-h-11 rounded-lg bg-[var(--paper)] px-3 font-bold text-[var(--evergreen)]"
        onClick={() => window.location.reload()}>
        Tải lại
      </button>
    </div>
  )
}
