import { useQuery, useQueryClient } from '@tanstack/react-query'
import { useMemo, type ReactNode } from 'react'
import { Link, useParams } from 'react-router'
import { ApiError } from '@/shared/api/errors'
import { ArrowLeftIcon, LinkIcon } from '@/shared/components/icons'
import { useToast } from '@/shared/context/ToastContext'
import { useDocumentTitle } from '@/shared/hooks/useDocumentTitle'
import { cn } from '@/shared/utils/cn'
import { LoadError, LoadingRows } from '../components/QueryState'
import { StatusBadge } from '../components/StatusBadge'
import { ADMIN_BUTTON_OUTLINE, ADMIN_CARD } from '../components/styles'
import { formatDateTime } from '../format'
import { ImageSection } from './components/ImageSection'
import { ProductInfoForm } from './components/ProductInfoForm'
import { toProductInput } from './productForm'
import { CollectionMembership, StatusSection } from './components/StatusSection'
import { VariantSection } from './components/VariantSection'
import { PRODUCT_STATUS } from './labels'
import { adminKeys, flattenCategories, getProduct, listCategories, listCollections, updateProduct } from './productAdminApi'

function Card({ title, aside, children }: { title: string; aside?: ReactNode; children: ReactNode }) {
  return (
    <section className={ADMIN_CARD}>
      <div className="mb-4 flex items-center justify-between gap-3">
        <h2 className="text-base font-bold">{title}</h2>
        {aside}
      </div>
      {children}
    </section>
  )
}

export function ProductEditPage() {
  const { productId = '' } = useParams()
  const notify = useToast()
  const queryClient = useQueryClient()
  const product = useQuery({ queryKey: adminKeys.product(productId), queryFn: ({ signal }) => getProduct(productId, signal) })
  const categories = useQuery({ queryKey: adminKeys.categories, queryFn: ({ signal }) => listCategories(signal) })
  const collections = useQuery({ queryKey: adminKeys.collections, queryFn: ({ signal }) => listCollections(signal) })
  const categoryOptions = useMemo(() => flattenCategories(categories.data ?? []), [categories.data])
  useDocumentTitle(product.data?.name ?? 'Sửa sản phẩm')

  const back = (
    <Link to="/admin/products" className="mb-3 inline-flex items-center gap-1.5 text-sm text-[#707070] hover:text-[#141414]">
      <ArrowLeftIcon className="size-4" />
      Danh sách sản phẩm
    </Link>
  )

  if (product.isPending || categories.isPending) {
    return (
      <>
        {back}
        <LoadingRows />
      </>
    )
  }
  if (product.isError || categories.isError) {
    const notFound = product.error instanceof ApiError && product.error.status === 404
    return (
      <>
        {back}
        {notFound ? (
          <p className="py-16 text-center text-sm text-[#707070]">Không tìm thấy sản phẩm</p>
        ) : (
          <LoadError error={product.error ?? categories.error} onRetry={() => Promise.all([product.refetch(), categories.refetch()])} />
        )}
      </>
    )
  }

  const data = product.data
  const archived = data.status === 'ARCHIVED'

  return (
    <>
      {back}
      <div className="mb-5 flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-xl font-bold md:text-2xl">{data.name}</h1>
            <StatusBadge tone={PRODUCT_STATUS[data.status].tone}>{PRODUCT_STATUS[data.status].label}</StatusBadge>
          </div>
          <p className="mt-1 text-xs text-[#9e9e9e]">
            Tạo {formatDateTime(data.createdAt)} · Cập nhật {formatDateTime(data.updatedAt)}
          </p>
        </div>
        {data.status === 'ACTIVE' && (
          <a href={`/products/${data.slug}`} target="_blank" rel="noreferrer" className={cn(ADMIN_BUTTON_OUTLINE, 'h-10 px-4')}>
            <LinkIcon className="size-4" />
            Xem trên cửa hàng
          </a>
        )}
      </div>

      {archived && (
        <p role="status" className="mb-5 rounded-2xl bg-[#ffecec] px-4 py-3 text-sm text-[#c0262d]">
          Sản phẩm đã lưu trữ: chỉ xem được, không chỉnh sửa được nữa.
        </p>
      )}

      <div className="grid items-start gap-5 2xl:grid-cols-[minmax(0,1fr)_320px]">
        <div className="flex min-w-0 flex-col gap-5">
          <Card title="Thông tin chung">
            <ProductInfoForm
              key={data.updatedAt}
              initial={{
                name: data.name,
                slug: data.slug,
                categoryId: data.categoryId,
                description: data.description ?? '',
                attributes: data.attributes,
              }}
              categories={categoryOptions}
              submitLabel="Lưu thông tin"
              disabled={archived}
              slugHint="Đổi slug thì đường dẫn cũ trên cửa hàng không còn dùng được"
              onSubmit={async (values) => {
                const updated = await updateProduct(data.id, toProductInput(values))
                queryClient.setQueryData(adminKeys.product(data.id), updated)
                await queryClient.invalidateQueries({ queryKey: adminKeys.products })
                notify('Đã lưu thông tin sản phẩm')
              }}
            />
          </Card>
          <Card title={`Biến thể (${data.variants.length})`}>
            <VariantSection product={data} disabled={archived} />
          </Card>
          <Card title={`Ảnh (${data.images.length})`}>
            <ImageSection product={data} disabled={archived} />
          </Card>
        </div>

        <div className="grid items-start gap-5 md:grid-cols-2 2xl:sticky 2xl:top-24 2xl:grid-cols-1">
          <Card title="Trạng thái">
            <StatusSection product={data} />
          </Card>
          <Card title="Bộ sưu tập">
            {collections.isPending ? (
              <LoadingRows />
            ) : collections.isError ? (
              <LoadError error={collections.error} onRetry={() => collections.refetch()} />
            ) : (
              <CollectionMembership product={data} collections={collections.data} />
            )}
          </Card>
        </div>
      </div>
    </>
  )
}
