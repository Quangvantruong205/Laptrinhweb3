import type { ComponentType, SVGProps } from 'react'
import { Link, NavLink, Outlet, ScrollRestoration, useNavigate, useNavigation } from 'react-router'
import { useAuth } from '@/features/auth/AuthContext'
import { FolderIcon, GridIcon, LayersIcon, LogoutIcon, PackageIcon, StoreIcon, UsersIcon } from '@/shared/components/icons'
import { Logo } from '@/shared/components/layout/Logo'
import { useToast } from '@/shared/context/ToastContext'
import { cn } from '@/shared/utils/cn'
import { ICON_BUTTON } from './components/styles'

interface NavItem {
  to: string
  label: string
  icon: ComponentType<SVGProps<SVGSVGElement>>
  end?: boolean
}

const NAV: NavItem[] = [
  { to: '/admin', label: 'Tổng quan', icon: GridIcon, end: true },
  { to: '/admin/products', label: 'Sản phẩm', icon: PackageIcon },
  { to: '/admin/categories', label: 'Danh mục', icon: FolderIcon },
  { to: '/admin/collections', label: 'Bộ sưu tập', icon: LayersIcon },
  { to: '/admin/users', label: 'Người dùng', icon: UsersIcon },
]

const navLinkClass = ({ isActive }: { isActive: boolean }) =>
  cn(
    'flex shrink-0 items-center gap-3 rounded-xl px-3 py-2.5 text-sm whitespace-nowrap transition-colors',
    isActive ? 'bg-[#f1f1f1] font-semibold text-[#141414]' : 'text-[#434343] hover:bg-black/4',
  )

export function AdminLayout() {
  const { user, logout } = useAuth()
  const navigate = useNavigate()
  const notify = useToast()
  const navigating = useNavigation().state === 'loading'

  // RequireAdmin chỉ hiện layout này khi đã đăng nhập bằng tài khoản admin
  if (!user) return null

  const signOut = async () => {
    await navigate('/', { flushSync: true })
    await logout()
    notify('Đã đăng xuất')
  }

  const links = NAV.map(({ to, label, icon: Icon, end }) => (
    <NavLink key={to} to={to} end={end} className={navLinkClass}>
      <Icon className="size-5 shrink-0" />
      {label}
    </NavLink>
  ))

  return (
    <div className="min-h-dvh bg-page lg:flex">
      {navigating && (
        <div role="progressbar" aria-label="Đang tải trang" className="fixed inset-x-0 top-0 z-[1500] h-0.5 animate-pulse bg-[#434343]" />
      )}
      <aside className="hidden border-r-[0.8px] border-[#e7e7e7] bg-white lg:sticky lg:top-0 lg:flex lg:h-dvh lg:w-60 lg:shrink-0 lg:flex-col">
        <div className="px-6 pt-6 pb-5">
          <Logo className="w-36" />
          <p className="mt-1.5 text-[11px] font-semibold tracking-[0.24em] text-[#9e9e9e] uppercase">Quản trị</p>
        </div>
        <nav aria-label="Quản trị" className="flex flex-col gap-1 px-3">
          {links}
        </nav>
        <div className="mt-auto flex flex-col gap-1 border-t-[0.8px] border-[#e7e7e7] p-3">
          <Link to="/" className={navLinkClass({ isActive: false })}>
            <StoreIcon className="size-5 shrink-0" />
            Về cửa hàng
          </Link>
          <button type="button" onClick={signOut} className={cn(navLinkClass({ isActive: false }), 'text-left')}>
            <LogoutIcon className="size-5 shrink-0" />
            Đăng xuất
          </button>
        </div>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 border-b-[0.8px] border-[#e7e7e7] bg-white">
          <div className="flex h-16 items-center justify-between gap-4 px-4 md:px-6">
            <Logo className="w-28 lg:hidden" />
            <p className="hidden text-sm text-[#707070] lg:block">
              Xin chào, <span className="font-semibold text-[#141414]">{user.name}</span>
            </p>
            <div className="flex items-center gap-2">
              <span className="hidden text-right sm:block">
                <span className="block text-sm font-semibold">{user.name}</span>
                <span className="block text-xs text-[#707070]">{user.email}</span>
              </span>
              <span className="grid size-10 shrink-0 place-items-center rounded-full bg-[#434343] text-sm font-bold text-white uppercase">
                {user.name.charAt(0)}
              </span>
              <Link to="/" aria-label="Về cửa hàng" className={cn(ICON_BUTTON, 'lg:hidden')}>
                <StoreIcon className="size-5" />
              </Link>
              <button type="button" aria-label="Đăng xuất" onClick={signOut} className={cn(ICON_BUTTON, 'lg:hidden')}>
                <LogoutIcon className="size-5" />
              </button>
            </div>
          </div>
          <nav aria-label="Quản trị" className="flex gap-1 overflow-x-auto px-3 pb-2 lg:hidden">
            {links}
          </nav>
        </header>
        <main className="flex-1 p-4 md:p-6">
          <Outlet />
        </main>
      </div>
      <ScrollRestoration />
    </div>
  )
}
