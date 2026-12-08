import { Link, Navigate, Outlet, useLocation } from 'react-router'
import { useAuth } from '@/features/auth/AuthContext'
import { BUTTON_SOLID } from '@/shared/components/ui/styles'
import { useDocumentTitle } from '@/shared/hooks/useDocumentTitle'

/** Chỉ chặn ở giao diện; API quản trị vẫn kiểm tra quyền ADMIN trong JWT. */
export function RequireAdmin() {
  const { user } = useAuth()
  const { pathname, search } = useLocation()
  if (!user) return <Navigate to={`/login?redirect=${encodeURIComponent(pathname + search)}`} replace />
  if (!user.isAdmin) return <Forbidden />
  return <Outlet />
}

function Forbidden() {
  useDocumentTitle('Không có quyền truy cập')

  return (
    <main className="grid min-h-dvh place-items-center bg-page px-4">
      <div className="w-full max-w-md rounded-2xl bg-white p-8 text-center">
        <p className="font-display text-6xl leading-none font-bold text-[#202020]">403</p>
        <h1 className="mt-5 text-lg font-bold">Bạn không có quyền vào trang quản trị</h1>
        <p className="mt-2 text-sm text-[#707070]">Trang này chỉ dành cho tài khoản quản trị viên.</p>
        <Link to="/" className={`${BUTTON_SOLID} mt-6 h-11 px-6`}>
          Về trang chủ
        </Link>
      </div>
    </main>
  )
}
