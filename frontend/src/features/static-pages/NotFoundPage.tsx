import { Link } from 'react-router'
import { BUTTON_SOLID } from '@/shared/components/ui/styles'
import { useDocumentTitle } from '@/shared/hooks/useDocumentTitle'

export function NotFoundPage() {
  useDocumentTitle('Không tìm thấy trang')

  return (
    <main className="flex flex-1 flex-col items-center justify-center bg-page px-4 py-24 text-center">
      <p className="font-display text-[88px] leading-none font-bold tracking-[-4px] text-[#202020] md:text-[140px]">404</p>
      <h1 className="mt-6 text-2xl font-bold">Không tìm thấy trang</h1>
      <p className="mt-2 max-w-md text-sm text-[#707070]">
        Trang bạn tìm có thể đã được đổi tên, tạm ẩn hoặc không còn tồn tại.
      </p>
      <Link to="/" className={`${BUTTON_SOLID} mt-8 h-11 px-6`}>
        Về trang chủ
      </Link>
    </main>
  )
}
