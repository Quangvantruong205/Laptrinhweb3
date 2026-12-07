import { Link } from 'react-router'
import { Breadcrumbs, type Crumb } from '@/shared/components/ui/Breadcrumbs'
import { EmptyState } from '@/shared/components/ui/EmptyState'
import { BUTTON_OUTLINE } from '@/shared/components/ui/styles'
import { useDocumentTitle } from '@/shared/hooks/useDocumentTitle'
import { useCategories, useProducts } from '../api/queries'
import { categoryHref, findCategory, findSubCategory } from '../categories'
import { CategoryNav } from '../components/CategoryNav'
import { ProductFilters } from '../components/ProductFilters'
import { NoProducts, ProductResults } from '../components/ProductResults'
import { SortSelect } from '../components/SortSelect'
import { priceRange, readFilters } from '../filters'
import { useListParams } from '../hooks/useListParams'

export function ProductListPage() {
  const { params, page, sort, update } = useListParams()
  const categorySlug = params.get('category') ?? undefined
  const subSlug = params.get('sub') ?? undefined
  const filters = readFilters(params)
  const filtered = filters.colors.length > 0 || filters.sizes.length > 0 || !!filters.price
  const { data: categories } = useCategories()
  const category = findCategory(categories, categorySlug)
  const sub = findSubCategory(category, subSlug)

  const products = useProducts({
    category: subSlug ?? categorySlug,
    colors: filters.colors,
    sizes: filters.sizes,
    ...priceRange(filters.price),
    sort,
    page: page - 1,
  })

  const title = sub?.name ?? category?.name ?? 'Tất cả sản phẩm'
  useDocumentTitle(title)

  const crumbs: Crumb[] = [{ label: 'Trang chủ', to: '/' }, { label: 'Sản phẩm', to: '/products' }]
  if (category) crumbs.push({ label: category.name, to: categoryHref(category.slug) })
  if (sub) crumbs.push({ label: sub.name })

  return (
    <main className="flex-1 bg-white">
      <div className="mx-auto max-w-[1280px] px-4">
        <Breadcrumbs items={crumbs} />
      </div>
      <h1 className="sr-only">{title}</h1>
      <CategoryNav categorySlug={categorySlug} subSlug={subSlug} />

      <section className="mx-auto flex max-w-[1280px] flex-col px-4 pt-2 pb-8 md:py-8">
        <ProductFilters filters={filters} onChange={update}>
          <SortSelect value={sort} onChange={(value) => update({ sort: value })} className="my-0" />
        </ProductFilters>
        <ProductResults
          data={products.data}
          loading={products.isPending || products.isPlaceholderData}
          error={products.error}
          onRetry={() => products.refetch()}
          page={page}
          onPageChange={(next) => update({ page: next })}
          empty={
            filtered ? (
              <EmptyState
                title="Không có sản phẩm phù hợp"
                description="Thử bỏ bớt màu, size hoặc khoảng giá đã chọn."
                action={
                  <button
                    type="button"
                    onClick={() => update({ colors: undefined, sizes: undefined, price: undefined })}
                    className={`${BUTTON_OUTLINE} h-10 px-6`}
                  >
                    Xoá bộ lọc
                  </button>
                }
              />
            ) : (
              <NoProducts
                action={
                  <Link to="/products" className={`${BUTTON_OUTLINE} h-10 px-6`}>
                    Xem tất cả sản phẩm
                  </Link>
                }
              />
            )
          }
        />
      </section>
    </main>
  )
}
