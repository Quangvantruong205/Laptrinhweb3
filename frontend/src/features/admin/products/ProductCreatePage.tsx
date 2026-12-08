import { useQuery, useQueryClient } from '@tanstack/react-query'
import { useMemo } from 'react'
import { Link, useNavigate } from 'react-router'
import { ArrowLeftIcon } from '@/shared/components/icons'
import { useToast } from '@/shared/context/ToastContext'
import { useDocumentTitle } from '@/shared/hooks/useDocumentTitle'
import { AdminPageHeader } from '../components/AdminPageHeader'
import { LoadError, LoadingRows } from '../components/QueryState'
import { ADMIN_CARD } from '../components/styles'
import { ProductInfoForm } from './components/ProductInfoForm'
import { toProductInput } from './productForm'
import { adminKeys, createProduct, flattenCategories, listCategories } from './productAdminApi'

const EMPTY = { name: '', slug: '', categoryId: '', description: '', attributes: [] }

export function ProductCreatePage() {
  useDocumentTitle('Thêm sản phẩm')
  const navigate = useNavigate()
  const notify = useToast()
  const queryClient = useQueryClient()
  const categories = useQuery({ queryKey: adminKeys.categories, queryFn: ({ signal }) => listCategories(signal) })
  const options = useMemo(() => flattenCategories(categories.data ?? []), [categories.data])

  return (
    <div className="mx-auto max-w-3xl">
      <Link to="/admin/products" className="mb-3 inline-flex items-center gap-1.5 text-sm text-[#707070] hover:text-[#141414]">
        <ArrowLeftIcon className="size-4" />
        Danh sách sản phẩm
      </Link>
      <AdminPageHeader title="Thêm sản phẩm" description="Lưu xong sẽ chuyển sang trang sửa để thêm biến thể, ảnh rồi mở bán." />
      <section className={ADMIN_CARD}>
        {categories.isPending ? (
          <LoadingRows />
        ) : categories.isError ? (
          <LoadError error={categories.error} onRetry={() => categories.refetch()} />
        ) : (
          <ProductInfoForm
            initial={EMPTY}
            categories={options}
            submitLabel="Tạo sản phẩm nháp"
            slugHint="Để trống thì tự tạo từ tên sản phẩm"
            onSubmit={async (values) => {
              const product = await createProduct(toProductInput(values))
              await queryClient.invalidateQueries({ queryKey: adminKeys.products })
              notify('Đã tạo sản phẩm nháp')
              await navigate(`/admin/products/${product.id}`, { replace: true })
            }}
          />
        )}
      </section>
    </div>
  )
}
