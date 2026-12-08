import { keepPreviousData, useQuery } from '@tanstack/react-query'
import { useEffect, useMemo, useState } from 'react'
import { Link, useSearchParams } from 'react-router'
import { PencilIcon, PlusIcon, SearchIcon } from '@/shared/components/icons'
import { Pagination } from '@/shared/components/ui/Pagination'
import { useDebouncedValue } from '@/shared/hooks/useDebouncedValue'
import { useDocumentTitle } from '@/shared/hooks/useDocumentTitle'
import { cn } from '@/shared/utils/cn'
import { formatVND } from '@/shared/utils/format'
import { ProductImage } from '@/shared/components/ui/ProductImage'
import { AdminPageHeader } from '../components/AdminPageHeader'
import { LoadError, LoadingRows } from '../components/QueryState'
import { StatusBadge } from '../components/StatusBadge'
import { ADMIN_BUTTON, ADMIN_CONTROL, ADMIN_INPUT, ICON_BUTTON, TABLE, TABLE_WRAP, TD, TH } from '../components/styles'
import { formatDateTime } from '../format'
import { PRODUCT_STATUS } from './labels'
import { adminKeys, flattenCategories, listCategories, listProducts, type ProductStatus } from './productAdminApi'

const PAGE_SIZE = 20

const isStatus = (value: string | null): value is ProductStatus => value !== null && value in PRODUCT_STATUS

export function ProductListPage() {
  useDocumentTitle('Sản phẩm')
  const [params, setParams] = useSearchParams()
  const statusParam = params.get('status')
  const status = isStatus(statusParam) ? statusParam : undefined
  const categoryId = params.get('category') ?? undefined
  const page = Math.max(1, Number(params.get('page')) || 1)
  const [keyword, setKeyword] = useState(params.get('q') ?? '')
  const keywordFilter = useDebouncedValue(keyword.trim(), 400)

  useEffect(() => {
    setParams(
      (current) => {
        if ((current.get('q') ?? '') === keywordFilter) return current
        const next = new URLSearchParams(current)
        if (keywordFilter) next.set('q', keywordFilter)
        else next.delete('q')
        next.delete('page')
        return next
      },
      { replace: true },
    )
  }, [keywordFilter, setParams])

  const categories = useQuery({ queryKey: adminKeys.categories, queryFn: ({ signal }) => listCategories(signal) })
  const categoryOptions = useMemo(() => flattenCategories(categories.data ?? []), [categories.data])
  const categoryName = useMemo(() => new Map(categoryOptions.map((c) => [c.id, c.name])), [categoryOptions])

  const products = useQuery({
    queryKey: [...adminKeys.products, { keyword: keywordFilter, status, categoryId, page }],
    queryFn: ({ signal }) =>
      listProducts({ keyword: keywordFilter || undefined, status, categoryId, page: page - 1, size: PAGE_SIZE }, signal),
    placeholderData: keepPreviousData,
  })

  const update = (changes: Record<string, string | undefined>) =>
    setParams((current) => {
      const next = new URLSearchParams(current)
      for (const [key, value] of Object.entries(changes)) {
        if (value) next.set(key, value)
        else next.delete(key)
      }
      return next
    })

  const totalPages = products.data ? Math.ceil(products.data.totalElements / PAGE_SIZE) : 0

  return (
    <>
      <AdminPageHeader
        title="Sản phẩm"
        description="Sản phẩm mới tạo ở trạng thái nháp; cần ít nhất một biến thể đang bán mới mở bán được."
        actions={
          <Link to="/admin/products/new" className={cn(ADMIN_BUTTON, 'h-10 px-4')}>
            <PlusIcon className="size-4" />
            Thêm sản phẩm
          </Link>
        }
      />

      <div className="mb-4 flex flex-wrap gap-3">
        <label className="relative w-full sm:w-80">
          <span className="sr-only">Tìm theo tên hoặc slug</span>
          <SearchIcon className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-[#9e9e9e]" />
          <input
            type="search"
            className={cn(ADMIN_INPUT, 'pl-9')}
            placeholder="Tìm theo tên hoặc slug"
            value={keyword}
            maxLength={100}
            onChange={(e) => setKeyword(e.target.value)}
          />
        </label>
        <select
          aria-label="Lọc theo trạng thái"
          className={cn(ADMIN_CONTROL, 'min-w-40')}
          value={status ?? ''}
          onChange={(e) => update({ status: e.target.value || undefined, page: undefined })}
        >
          <option value="">Tất cả trạng thái</option>
          {Object.entries(PRODUCT_STATUS).map(([value, { label }]) => (
            <option key={value} value={value}>
              {label}
            </option>
          ))}
        </select>
        <select
          aria-label="Lọc theo danh mục"
          className={cn(ADMIN_CONTROL, 'min-w-48')}
          value={categoryId ?? ''}
          onChange={(e) => update({ category: e.target.value || undefined, page: undefined })}
        >
          <option value="">Tất cả danh mục</option>
          {categoryOptions.map((category) => (
            <option key={category.id} value={category.id}>
              {category.parentId ? `— ${category.name}` : category.name}
            </option>
          ))}
        </select>
        {products.data && (
          <p className="ml-auto self-center text-sm text-[#707070]">{products.data.totalElements.toLocaleString('vi-VN')} sản phẩm</p>
        )}
      </div>

      <div className={TABLE_WRAP}>
        {products.isPending ? (
          <LoadingRows />
        ) : products.isError ? (
          <LoadError error={products.error} onRetry={() => products.refetch()} />
        ) : products.data.items.length === 0 ? (
          <p className="py-16 text-center text-sm text-[#707070]">Không có sản phẩm phù hợp</p>
        ) : (
          <table className={cn(TABLE, products.isPlaceholderData && 'opacity-60')}>
            <thead>
              <tr>
                <th className={TH}>Sản phẩm</th>
                <th className={TH}>Danh mục</th>
                <th className={TH}>Trạng thái</th>
                <th className={TH}>Biến thể</th>
                <th className={TH}>Giá từ</th>
                <th className={TH}>Cập nhật</th>
                <th className={TH}>
                  <span className="sr-only">Thao tác</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {products.data.items.map((product) => (
                <tr key={product.id} className="hover:bg-[#fafafa]">
                  <td className={TD}>
                    <Link to={`/admin/products/${product.id}`} className="flex items-center gap-3">
                      <span className="size-12 shrink-0 overflow-hidden rounded-lg bg-[#f1f1f1]">
                        {product.thumbnailUrl && (
                          <ProductImage url={product.thumbnailUrl} width={96} loading="lazy" className="size-full object-cover" />
                        )}
                      </span>
                      <span className="min-w-0">
                        <span className="line-clamp-2 font-semibold hover:underline">{product.name}</span>
                        <span className="block max-w-[320px] truncate text-xs text-[#9e9e9e]">{product.slug}</span>
                      </span>
                    </Link>
                  </td>
                  <td className={cn(TD, 'text-[#434343]')}>{categoryName.get(product.categoryId) ?? '—'}</td>
                  <td className={TD}>
                    <StatusBadge tone={PRODUCT_STATUS[product.status].tone}>{PRODUCT_STATUS[product.status].label}</StatusBadge>
                  </td>
                  <td className={cn(TD, 'whitespace-nowrap')}>
                    {product.activeVariantCount}/{product.variantCount}
                    <span className="text-[#9e9e9e]"> đang bán</span>
                  </td>
                  <td className={cn(TD, 'whitespace-nowrap')}>{product.minPrice === null ? '—' : formatVND(product.minPrice)}</td>
                  <td className={cn(TD, 'whitespace-nowrap text-[#707070]')}>{formatDateTime(product.updatedAt)}</td>
                  <td className={cn(TD, 'text-right')}>
                    <Link
                      to={`/admin/products/${product.id}`}
                      aria-label={`Sửa ${product.name}`}
                      className={cn(ICON_BUTTON, 'inline-grid')}
                    >
                      <PencilIcon className="size-4" />
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      <Pagination page={page} totalPages={totalPages} onChange={(next) => update({ page: next > 1 ? String(next) : undefined })} />
    </>
  )
}
