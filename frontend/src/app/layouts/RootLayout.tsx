import { Outlet, ScrollRestoration, useNavigation, type Location } from 'react-router'
import { FloatingDock } from '@/shared/components/layout/FloatingDock'
import { Footer } from '@/shared/components/layout/Footer'
import { Header } from '@/shared/components/layout/Header'

// Mọi lần tải trang đầu đều có key 'default'; dùng pathname để không lấy nhầm vị trí cuộn của trang trước
const scrollKey = (location: Location) => (location.key === 'default' ? location.pathname : location.key)

export function RootLayout() {
  const navigating = useNavigation().state === 'loading'

  return (
    <>
      {navigating && (
        <div
          role="progressbar"
          aria-label="Đang tải trang"
          className="fixed inset-x-0 top-0 z-[1500] h-0.5 animate-pulse bg-[#434343]"
        />
      )}
      <div className="flex min-h-dvh flex-col">
        <Header />
        <Outlet />
        <Footer />
      </div>
      <FloatingDock />
      <ScrollRestoration getKey={scrollKey} />
    </>
  )
}
