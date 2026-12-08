import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'
import { Link } from 'react-router'
import { errorMessage } from '@/shared/api/errors'
import { useToast } from '@/shared/context/ToastContext'
import { cn } from '@/shared/utils/cn'
import { ConfirmDialog } from '../../components/ConfirmDialog'
import { StatusBadge } from '../../components/StatusBadge'
import { ADMIN_BUTTON, ADMIN_INPUT } from '../../components/styles'
import { COLLECTION_TYPES, NEXT_PRODUCT_STATUSES, PRODUCT_STATUS } from '../labels'
import {
  adminKeys,
  replaceCollectionProducts,
  updateProduct,
  type AdminCollection,
  type AdminProduct,
  type CollectionType,
  type ProductStatus,
} from '../productAdminApi'

const MAX_COLLECTION_PRODUCTS = 200
const TYPE_ORDER: CollectionType[] = ['BEST_SELLER', 'FEATURED', 'NEW_ARRIVALS', 'MANUAL']

export function StatusSection({ product }: { product: AdminProduct }) {
  const notify = useToast()
  const queryClient = useQueryClient()
  const options = NEXT_PRODUCT_STATUSES[product.status]
  const [target, setTarget] = useState<ProductStatus | ''>('')
  const [confirming, setConfirming] = useState(false)
  const hasActiveVariant = product.variants.some((v) => v.status === 'ACTIVE')

  const change = useMutation({
    mutationFn: (status: ProductStatus) =>
      updateProduct(product.id, {
        categoryId: product.categoryId,
        name: product.name,
        slug: product.slug,
        description: product.description ?? undefined,
        status,
      }),
    onSuccess: async (updated) => {
      notify(`Đã chuyển sang "${PRODUCT_STATUS[updated.status].label}"`)
      setTarget('')
      setConfirming(false)
      queryClient.setQueryData(adminKeys.product(product.id), updated)
      await queryClient.invalidateQueries({ queryKey: adminKeys.products })
    },
    onError: (e) => {
      setConfirming(false)
      notify(errorMessage(e))
    },
  })

  const apply = () => {
    if (!target) return
    if (target === 'ARCHIVED') setConfirming(true)
    else change.mutate(target)
  }

  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-center justify-between gap-3">
        <span className="text-sm text-[#707070]">Hiện tại</span>
        <StatusBadge tone={PRODUCT_STATUS[product.status].tone}>{PRODUCT_STATUS[product.status].label}</StatusBadge>
      </div>
      {options.length === 0 ? (
        <p className="text-xs text-[#707070]">Sản phẩm đã lưu trữ nên không đổi trạng thái hay chỉnh sửa được nữa.</p>
      ) : (
        <>
          <select
            aria-label="Trạng thái mới"
            className={ADMIN_INPUT}
            value={target}
            onChange={(e) => setTarget(e.target.value as ProductStatus | '')}
          >
            <option value="">Chọn trạng thái mới</option>
            {options.map((status) => (
              <option key={status} value={status}>
                {PRODUCT_STATUS[status].label}
              </option>
            ))}
          </select>
          {target === 'ACTIVE' && !hasActiveVariant && (
            <p className="text-xs text-sale">Cần ít nhất một biến thể đang bán trước khi mở bán.</p>
          )}
          <button type="button" className={cn(ADMIN_BUTTON, 'h-10')} disabled={!target || change.isPending} onClick={apply}>
            {change.isPending ? 'Đang cập nhật…' : 'Đổi trạng thái'}
          </button>
        </>
      )}

      <ConfirmDialog
        open={confirming}
        title="Lưu trữ sản phẩm"
        confirmLabel="Lưu trữ"
        danger
        pending={change.isPending}
        onConfirm={() => change.mutate('ARCHIVED')}
        onClose={() => setConfirming(false)}
      >
        <p>
          Sản phẩm <strong>{product.name}</strong> sẽ bị gỡ khỏi cửa hàng và <strong>không chỉnh sửa được nữa</strong>. Đơn hàng cũ vẫn giữ
          thông tin sản phẩm.
        </p>
      </ConfirmDialog>
    </div>
  )
}

export function CollectionMembership({ product, collections }: { product: AdminProduct; collections: AdminCollection[] }) {
  const notify = useToast()
  const queryClient = useQueryClient()
  const sorted = [...collections].sort((a, b) => TYPE_ORDER.indexOf(a.type) - TYPE_ORDER.indexOf(b.type) || a.sortOrder - b.sortOrder)

  const toggle = useMutation({
    mutationFn: ({ collection, include }: { collection: AdminCollection; include: boolean }) =>
      replaceCollectionProducts(
        collection.id,
        include ? [...collection.productIds, product.id] : collection.productIds.filter((id) => id !== product.id),
      ),
    onSuccess: async (updated, { include }) => {
      notify(include ? `Đã thêm vào "${updated.name}"` : `Đã bỏ khỏi "${updated.name}"`)
      await queryClient.invalidateQueries({ queryKey: adminKeys.collections })
    },
    onError: (e) => notify(errorMessage(e)),
  })

  if (sorted.length === 0) {
    return (
      <p className="text-xs text-[#707070]">
        Chưa có bộ sưu tập nào.{' '}
        <Link to="/admin/collections" className="font-semibold text-[#141414] underline">
          Tạo bộ sưu tập
        </Link>
      </p>
    )
  }

  return (
    <ul className="flex flex-col gap-1">
      {sorted.map((collection) => {
        const included = collection.productIds.includes(product.id)
        const full = !included && collection.productIds.length >= MAX_COLLECTION_PRODUCTS
        const busy = toggle.isPending && toggle.variables?.collection.id === collection.id
        return (
          <li key={collection.id}>
            <label
              className={cn(
                'flex cursor-pointer items-start gap-3 rounded-xl px-2 py-2 hover:bg-black/3',
                (full || busy) && 'cursor-not-allowed opacity-60',
              )}
            >
              <input
                type="checkbox"
                className="mt-0.5 size-4 accent-[#434343]"
                checked={included}
                disabled={full || toggle.isPending || product.status === 'ARCHIVED'}
                onChange={(e) => toggle.mutate({ collection, include: e.target.checked })}
              />
              <span className="min-w-0 text-sm">
                <span className="block font-medium">{collection.name}</span>
                <span className="block text-xs text-[#9e9e9e]">
                  {COLLECTION_TYPES[collection.type].label}
                  {!collection.active && ' · đang ẩn'}
                  {full && ' · đã đủ 200 sản phẩm'}
                </span>
              </span>
            </label>
          </li>
        )
      })}
    </ul>
  )
}
