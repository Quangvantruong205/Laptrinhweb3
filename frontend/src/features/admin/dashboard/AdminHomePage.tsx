import { useQueries } from '@tanstack/react-query'
import type { ComponentType, SVGProps } from 'react'
import { Link } from 'react-router'
import { useAuth } from '@/features/auth/AuthContext'
import { ArrowRightIcon, FolderIcon, LayersIcon, PackageIcon, PlusIcon, UsersIcon } from '@/shared/components/icons'
import { useDocumentTitle } from '@/shared/hooks/useDocumentTitle'
import { AdminPageHeader } from '../components/AdminPageHeader'
import { ADMIN_CARD } from '../components/styles'
import { adminKeys, listProducts, type ProductStatus } from '../products/productAdminApi'
import { listUsers, usersKey, type UserStatus } from '../users/usersApi'

interface Stat {
  label: string
  to: string
  total?: number
  failed: boolean
}

const productCount = (status: ProductStatus) => ({
  queryKey: [...adminKeys.products, { status, count: true }],
  queryFn: ({ signal }: { signal: AbortSignal }) => listProducts({ status, size: 1 }, signal),
})

const userCount = (status?: UserStatus) => ({
  queryKey: [...usersKey, { status, count: true }],
  queryFn: ({ signal }: { signal: AbortSignal }) => listUsers({ status, size: 1 }, signal),
})

const SHORTCUTS: { to: string; label: string; description: string; icon: ComponentType<SVGProps<SVGSVGElement>> }[] = [
  { to: '/admin/products/new', label: 'Thêm sản phẩm', description: 'Tạo nháp rồi thêm biến thể, ảnh và mở bán', icon: PlusIcon },
  { to: '/admin/products', label: 'Sản phẩm', description: 'Sửa thông tin, giá, trạng thái, ảnh theo màu', icon: PackageIcon },
  { to: '/admin/categories', label: 'Danh mục', description: 'Sắp xếp menu hai cấp, ẩn hoặc hiện danh mục', icon: FolderIcon },
  { to: '/admin/collections', label: 'Bộ sưu tập', description: 'Lookbook, mục nổi bật, hàng mới và bán chạy', icon: LayersIcon },
  { to: '/admin/users', label: 'Người dùng', description: 'Tìm tài khoản, khoá hoặc mở khoá', icon: UsersIcon },
]

export function AdminHomePage() {
  useDocumentTitle('Quản trị')
  const { user } = useAuth()
  const [active, drafts, users, locked] = useQueries({
    queries: [productCount('ACTIVE'), productCount('DRAFT'), userCount(), userCount('LOCKED')],
  })

  const stats: Stat[] = [
    { label: 'Sản phẩm đang bán', to: '/admin/products?status=ACTIVE', total: active.data?.totalElements, failed: active.isError },
    { label: 'Sản phẩm nháp', to: '/admin/products?status=DRAFT', total: drafts.data?.totalElements, failed: drafts.isError },
    { label: 'Tài khoản', to: '/admin/users', total: users.data?.totalElements, failed: users.isError },
    { label: 'Tài khoản bị khoá', to: '/admin/users?status=LOCKED', total: locked.data?.totalElements, failed: locked.isError },
  ]

  return (
    <>
      <AdminPageHeader title={`Xin chào, ${user?.name ?? ''}`} description="Tổng quan cửa hàng và lối tắt tới các mục quản trị." />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {stats.map((stat) => (
          <Link
            key={stat.label}
            to={stat.to}
            className={`${ADMIN_CARD} group transition-shadow hover:shadow-[0_4px_16px_rgba(0,0,0,0.06)]`}
          >
            <p className="text-sm text-[#707070]">{stat.label}</p>
            <p className="mt-2 text-3xl font-bold tabular-nums">
              {stat.total !== undefined ? stat.total.toLocaleString('vi-VN') : stat.failed ? '—' : '…'}
            </p>
            <p className="mt-3 inline-flex items-center gap-1 text-xs font-semibold text-[#434343] group-hover:underline">
              Xem chi tiết <ArrowRightIcon className="size-3.5" />
            </p>
          </Link>
        ))}
      </div>

      <h2 className="mt-8 mb-3 text-base font-bold">Lối tắt</h2>
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {SHORTCUTS.map(({ to, label, description, icon: Icon }) => (
          <Link key={to} to={to} className={`${ADMIN_CARD} flex items-start gap-4 transition-colors hover:bg-[#fcfcfc]`}>
            <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-[#f3f3f3] text-[#434343]">
              <Icon className="size-5" />
            </span>
            <span className="min-w-0">
              <span className="block font-semibold">{label}</span>
              <span className="mt-0.5 block text-sm text-[#707070]">{description}</span>
            </span>
          </Link>
        ))}
      </div>
    </>
  )
}
