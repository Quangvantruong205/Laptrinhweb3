import type { ReactNode } from 'react'
import { ApiError } from '@/shared/api/errors'
import { EmptyState } from '@/shared/components/ui/EmptyState'
import { Pagination } from '@/shared/components/ui/Pagination'
import { BUTTON_OUTLINE } from '@/shared/components/ui/styles'
import type { Page, Product } from '@/shared/types/product'
import { ProductGrid } from './ProductGrid'

const GRID_GAP = 'gap-3 md:gap-6'

export function ProductGridSkeleton({ count = 8 }: { count?: number }) {
  return (
    <ul aria-hidden="true" className={`grid grid-cols-2 lg:grid-cols-4 ${GRID_GAP}`}>
      {Array.from({ length: count }, (_, i) => (
        <li key={i} className="animate-pulse rounded-[20px] border-[0.8px] border-[#ece9e9] bg-white p-2 md:p-3.5">
          <div className="aspect-square rounded-[14px] bg-[#f0f0f0]" />
          <div className="mt-4 h-3.5 w-4/5 rounded bg-[#f0f0f0]" />
          <div className="mt-2 h-3.5 w-1/2 rounded bg-[#f0f0f0]" />
          <div className="mt-4 h-8 rounded-full bg-[#f0f0f0] md:h-11" />
        </li>
      ))}
    </ul>
  )
}

export function LoadError({
  error,
  onRetry,
  title = 'Chưa tải được sản phẩm',
}: {
  error: unknown
  onRetry: () => void
  title?: string
}) {
  return (
    <EmptyState
      title={title}
      description={error instanceof ApiError ? error.message : 'Có lỗi xảy ra, vui lòng thử lại'}
      action={
        <button type="button" onClick={onRetry} className={`${BUTTON_OUTLINE} h-10 px-6`}>
          Thử lại
        </button>
      }
    />
  )
}

export function ProductResults({
  data,
  loading,
  error,
  onRetry,
  page,
  onPageChange,
  empty,
}: {
  data?: Page<Product>
  loading: boolean
  error?: unknown
  onRetry: () => void
  page: number
  onPageChange: (page: number) => void
  empty: ReactNode
}) {
  if (error && !data) return <LoadError error={error} onRetry={onRetry} />
  if (loading && !data) return <ProductGridSkeleton />
  if (!data || data.items.length === 0) return <>{empty}</>

  return (
    <div className={loading ? 'opacity-60 transition-opacity' : 'transition-opacity'}>
      <ProductGrid products={data.items} className={GRID_GAP} />
      <Pagination page={page} totalPages={Math.ceil(data.totalElements / data.size)} onChange={onPageChange} />
    </div>
  )
}

export const NoProducts = ({ action }: { action?: ReactNode }) => (
  <EmptyState title="Chưa có sản phẩm" description="Danh mục này đang được cập nhật, bạn quay lại sau nhé." action={action} />
)
