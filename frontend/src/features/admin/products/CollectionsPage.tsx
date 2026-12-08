import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useMemo, useState, type FormEvent } from 'react'
import { ApiError, errorMessage, fieldErrors } from '@/shared/api/errors'
import { ChevronDownIcon, CloseIcon, PencilIcon, PlusIcon, SearchIcon } from '@/shared/components/icons'
import { Field } from '@/shared/components/ui/Field'
import { Modal } from '@/shared/components/ui/Modal'
import { useToast } from '@/shared/context/ToastContext'
import { useDebouncedValue } from '@/shared/hooks/useDebouncedValue'
import { useDocumentTitle } from '@/shared/hooks/useDocumentTitle'
import { cn } from '@/shared/utils/cn'
import { ProductImage } from '@/shared/components/ui/ProductImage'
import { AdminPageHeader } from '../components/AdminPageHeader'
import { LoadError, LoadingRows } from '../components/QueryState'
import { StatusBadge } from '../components/StatusBadge'
import {
  ADMIN_BUTTON,
  ADMIN_BUTTON_OUTLINE,
  ADMIN_INPUT,
  ADMIN_TEXTAREA,
  ICON_BUTTON,
  TABLE,
  TABLE_WRAP,
  TD,
  TH,
} from '../components/styles'
import { COLLECTION_TYPES, PRODUCT_STATUS } from './labels'
import {
  adminKeys,
  createCollection,
  listCollections,
  listProducts,
  replaceCollectionProducts,
  SLUG_MESSAGE,
  SLUG_PATTERN,
  updateCollection,
  type AdminCollection,
  type CollectionType,
  type ProductRow,
} from './productAdminApi'

const MAX_PRODUCTS = 200
const URL_PATTERN = /^https?:\/\/\S+$/
const LOOKUP_PAGE_SIZE = 100
const LOOKUP_MAX_PAGES = 10

type Dialog = { kind: 'create' } | { kind: 'edit'; collection: AdminCollection } | { kind: 'products'; collection: AdminCollection }

export function CollectionsPage() {
  useDocumentTitle('Bộ sưu tập')
  const collections = useQuery({ queryKey: adminKeys.collections, queryFn: ({ signal }) => listCollections(signal) })
  const [dialog, setDialog] = useState<Dialog | null>(null)

  return (
    <>
      <AdminPageHeader
        title="Bộ sưu tập"
        description="Lookbook hiện ở trang Bộ sưu tập; các loại Nổi bật, Hàng mới, Bán chạy dùng cho các mục ở trang chủ."
        actions={
          <button type="button" className={cn(ADMIN_BUTTON, 'h-10 px-4')} onClick={() => setDialog({ kind: 'create' })}>
            <PlusIcon className="size-4" />
            Thêm bộ sưu tập
          </button>
        }
      />

      <div className={TABLE_WRAP}>
        {collections.isPending ? (
          <LoadingRows />
        ) : collections.isError ? (
          <LoadError error={collections.error} onRetry={() => collections.refetch()} />
        ) : collections.data.length === 0 ? (
          <p className="py-16 text-center text-sm text-[#707070]">Chưa có bộ sưu tập</p>
        ) : (
          <table className={TABLE}>
            <thead>
              <tr>
                <th className={TH}>Bộ sưu tập</th>
                <th className={TH}>Loại</th>
                <th className={TH}>Hiển thị</th>
                <th className={TH}>Sản phẩm</th>
                <th className={TH}>Thứ tự</th>
                <th className={TH}>
                  <span className="sr-only">Thao tác</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {collections.data.map((collection) => (
                <tr key={collection.id}>
                  <td className={TD}>
                    <div className="flex items-center gap-3">
                      <span className="size-12 shrink-0 overflow-hidden rounded-lg bg-[#f1f1f1]">
                        {collection.coverImageUrl && (
                          <ProductImage url={collection.coverImageUrl} width={96} loading="lazy" className="size-full object-cover" />
                        )}
                      </span>
                      <span className="min-w-0">
                        <span className="block font-semibold">{collection.name}</span>
                        <span className="block text-xs text-[#9e9e9e]">{collection.slug}</span>
                      </span>
                    </div>
                  </td>
                  <td className={TD}>
                    <StatusBadge tone={collection.type === 'BEST_SELLER' ? 'amber' : collection.type === 'MANUAL' ? 'gray' : 'blue'}>
                      {COLLECTION_TYPES[collection.type].label}
                    </StatusBadge>
                  </td>
                  <td className={TD}>
                    <StatusBadge tone={collection.active ? 'green' : 'gray'}>{collection.active ? 'Đang hiện' : 'Đang ẩn'}</StatusBadge>
                  </td>
                  <td className={TD}>
                    <button
                      type="button"
                      className={cn(ADMIN_BUTTON_OUTLINE, 'h-8 px-3 text-xs')}
                      onClick={() => setDialog({ kind: 'products', collection })}
                    >
                      {collection.productIds.length} sản phẩm
                    </button>
                  </td>
                  <td className={TD}>{collection.sortOrder}</td>
                  <td className={cn(TD, 'text-right')}>
                    <button
                      type="button"
                      aria-label={`Sửa ${collection.name}`}
                      className={cn(ICON_BUTTON, 'inline-grid')}
                      onClick={() => setDialog({ kind: 'edit', collection })}
                    >
                      <PencilIcon className="size-4" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {dialog?.kind === 'create' && <CollectionDialog onClose={() => setDialog(null)} />}
      {dialog?.kind === 'edit' && <CollectionDialog collection={dialog.collection} onClose={() => setDialog(null)} />}
      {dialog?.kind === 'products' && <CollectionProductsDialog collection={dialog.collection} onClose={() => setDialog(null)} />}
    </>
  )
}

function CollectionDialog({ collection, onClose }: { collection?: AdminCollection; onClose: () => void }) {
  const notify = useToast()
  const queryClient = useQueryClient()
  const [form, setForm] = useState({
    name: collection?.name ?? '',
    slug: collection?.slug ?? '',
    type: collection?.type ?? ('MANUAL' as CollectionType),
    description: collection?.description ?? '',
    coverImageUrl: collection?.coverImageUrl ?? '',
    active: collection?.active ?? true,
    sortOrder: String(collection?.sortOrder ?? 0),
  })
  const [errors, setErrors] = useState<Record<string, string | undefined>>({})

  const save = useMutation({
    mutationFn: () => {
      const input = {
        name: form.name.trim(),
        slug: form.slug.trim() || undefined,
        type: form.type,
        description: form.description.trim() || undefined,
        coverImageUrl: form.coverImageUrl.trim() || undefined,
        active: form.active,
        sortOrder: Number(form.sortOrder) || 0,
      }
      return collection ? updateCollection(collection.id, input) : createCollection(input)
    },
    onSuccess: async () => {
      notify(collection ? 'Đã lưu bộ sưu tập' : 'Đã thêm bộ sưu tập')
      await queryClient.invalidateQueries({ queryKey: adminKeys.collections })
      onClose()
    },
    onError: (e) => {
      const fields = fieldErrors(e)
      if (e instanceof ApiError && e.code === 'SLUG_ALREADY_EXISTS') fields.slug = e.message
      setErrors(fields)
      if (Object.keys(fields).length === 0) notify(errorMessage(e))
    },
  })

  const submit = (e: FormEvent) => {
    e.preventDefault()
    const found = {
      name: form.name.trim() ? undefined : 'Vui lòng nhập tên bộ sưu tập',
      slug: form.slug && !SLUG_PATTERN.test(form.slug) ? SLUG_MESSAGE : undefined,
      coverImageUrl:
        form.coverImageUrl.trim() && !URL_PATTERN.test(form.coverImageUrl.trim())
          ? 'Đường dẫn ảnh phải bắt đầu bằng http:// hoặc https://'
          : undefined,
    }
    setErrors(found)
    if (!Object.values(found).some(Boolean)) save.mutate()
  }

  return (
    <Modal
      open
      title={collection ? `Sửa "${collection.name}"` : 'Thêm bộ sưu tập'}
      onClose={save.isPending ? () => {} : onClose}
      className="max-w-xl"
    >
      <form onSubmit={submit} noValidate>
        <fieldset disabled={save.isPending} className="grid gap-4 sm:grid-cols-2">
          <Field label="Tên bộ sưu tập" error={errors.name} className="sm:col-span-2">
            <input
              className={ADMIN_INPUT}
              value={form.name}
              maxLength={120}
              aria-invalid={!!errors.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
            />
          </Field>
          <Field label="Slug" error={errors.slug}>
            <input
              className={ADMIN_INPUT}
              value={form.slug}
              maxLength={150}
              placeholder="Tự tạo từ tên"
              aria-invalid={!!errors.slug}
              onChange={(e) => setForm({ ...form, slug: e.target.value.toLowerCase() })}
            />
          </Field>
          <Field label="Loại" error={errors.type}>
            <select
              className={ADMIN_INPUT}
              value={form.type}
              onChange={(e) => setForm({ ...form, type: e.target.value as CollectionType })}
            >
              {Object.entries(COLLECTION_TYPES).map(([value, { label }]) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ))}
            </select>
            <span className="text-xs text-[#9e9e9e]">{COLLECTION_TYPES[form.type].hint}</span>
          </Field>
          <Field label="Ảnh bìa (đường dẫn)" error={errors.coverImageUrl} className="sm:col-span-2">
            <input
              className={ADMIN_INPUT}
              type="url"
              value={form.coverImageUrl}
              maxLength={1000}
              placeholder="https://…"
              aria-invalid={!!errors.coverImageUrl}
              onChange={(e) => setForm({ ...form, coverImageUrl: e.target.value })}
            />
          </Field>
          <Field label="Mô tả" error={errors.description} className="sm:col-span-2">
            <textarea
              className={ADMIN_TEXTAREA}
              value={form.description}
              maxLength={500}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
            />
          </Field>
          <Field label="Thứ tự" error={errors.sortOrder}>
            <input
              className={ADMIN_INPUT}
              inputMode="numeric"
              value={form.sortOrder}
              onChange={(e) => setForm({ ...form, sortOrder: e.target.value.replace(/\D/g, '').slice(0, 5) })}
            />
          </Field>
          <label className="flex items-center gap-3 self-end pb-2.5 text-sm">
            <input
              type="checkbox"
              className="size-4 accent-[#434343]"
              checked={form.active}
              onChange={(e) => setForm({ ...form, active: e.target.checked })}
            />
            Hiện trên cửa hàng
          </label>
        </fieldset>
        <div className="mt-6 flex justify-end gap-2">
          <button type="button" className={cn(ADMIN_BUTTON_OUTLINE, 'h-10 px-4')} onClick={onClose} disabled={save.isPending}>
            Huỷ
          </button>
          <button type="submit" className={cn(ADMIN_BUTTON, 'h-10 px-4')} disabled={save.isPending}>
            {save.isPending ? 'Đang lưu…' : collection ? 'Lưu' : 'Thêm bộ sưu tập'}
          </button>
        </div>
      </form>
    </Modal>
  )
}

/** Danh sách admin không trả tên sản phẩm theo id, nên tải hết danh sách sản phẩm (vài trăm dòng) để tra tên. */
async function allProducts(signal: AbortSignal): Promise<Map<string, ProductRow>> {
  const byId = new Map<string, ProductRow>()
  for (let page = 0; page < LOOKUP_MAX_PAGES; page++) {
    const result = await listProducts({ page, size: LOOKUP_PAGE_SIZE }, signal)
    result.items.forEach((row) => byId.set(row.id, row))
    if ((page + 1) * LOOKUP_PAGE_SIZE >= result.totalElements) break
  }
  return byId
}

function CollectionProductsDialog({ collection, onClose }: { collection: AdminCollection; onClose: () => void }) {
  const notify = useToast()
  const queryClient = useQueryClient()
  const [ids, setIds] = useState(collection.productIds)
  const [keyword, setKeyword] = useState('')
  const search = useDebouncedValue(keyword.trim(), 300)
  const lookup = useQuery({ queryKey: [...adminKeys.products, 'lookup'], queryFn: ({ signal }) => allProducts(signal) })
  const results = useQuery({
    queryKey: [...adminKeys.products, { keyword: search, picker: true }],
    queryFn: ({ signal }) => listProducts({ keyword: search, size: 8 }, signal),
    enabled: search.length > 0,
  })
  const selected = useMemo(() => new Set(ids), [ids])
  const dirty = ids.join() !== collection.productIds.join()

  const save = useMutation({
    mutationFn: () => replaceCollectionProducts(collection.id, ids),
    onSuccess: async () => {
      notify(`Đã lưu sản phẩm của "${collection.name}"`)
      await queryClient.invalidateQueries({ queryKey: adminKeys.collections })
      onClose()
    },
    onError: (e) => notify(errorMessage(e)),
  })

  const move = (index: number, offset: number) =>
    setIds((list) => {
      const next = [...list]
      const [item] = next.splice(index, 1)
      next.splice(index + offset, 0, item)
      return next
    })

  return (
    <Modal open title={`Sản phẩm của "${collection.name}"`} onClose={save.isPending ? () => {} : onClose} className="max-w-3xl">
      <p className="mb-4 text-sm text-[#707070]">
        Thứ tự trong danh sách là thứ tự hiển thị trên cửa hàng. Thêm được sản phẩm ở mọi trạng thái, nhưng cửa hàng chỉ hiện sản phẩm đang
        bán.
      </p>

      <label className="relative block">
        <span className="sr-only">Tìm sản phẩm để thêm</span>
        <SearchIcon className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-[#9e9e9e]" />
        <input
          type="search"
          className={cn(ADMIN_INPUT, 'pl-9')}
          placeholder="Tìm sản phẩm để thêm"
          value={keyword}
          maxLength={100}
          onChange={(e) => setKeyword(e.target.value)}
        />
      </label>
      {search && (
        <ul className="mt-2 max-h-56 overflow-auto rounded-xl border-[0.8px] border-[#ececec]">
          {results.isPending ? (
            <li className="px-3 py-3 text-sm text-[#707070]">Đang tìm…</li>
          ) : results.isError ? (
            <li className="px-3 py-3 text-sm text-sale">{errorMessage(results.error)}</li>
          ) : results.data.items.length === 0 ? (
            <li className="px-3 py-3 text-sm text-[#707070]">Không tìm thấy sản phẩm</li>
          ) : (
            results.data.items.map((row) => (
              <li key={row.id} className="flex items-center gap-3 border-t-[0.8px] border-[#f2f2f2] px-3 py-2 first:border-t-0">
                <ProductThumb row={row} />
                <span className="min-w-0 flex-1 text-sm">
                  <span className="line-clamp-1 font-medium">{row.name}</span>
                  <span className="text-xs text-[#9e9e9e]">{PRODUCT_STATUS[row.status].label}</span>
                </span>
                <button
                  type="button"
                  className={cn(ADMIN_BUTTON_OUTLINE, 'h-8 px-3 text-xs')}
                  disabled={selected.has(row.id) || ids.length >= MAX_PRODUCTS}
                  onClick={() => setIds((list) => [...list, row.id])}
                >
                  {selected.has(row.id) ? 'Đã có' : 'Thêm'}
                </button>
              </li>
            ))
          )}
        </ul>
      )}

      <div className="mt-5 mb-2 flex items-center justify-between text-sm">
        <span className="font-semibold">Đang có {ids.length} sản phẩm</span>
        <span className="text-xs text-[#9e9e9e]">Tối đa {MAX_PRODUCTS}</span>
      </div>
      {ids.length === 0 ? (
        <p className="rounded-xl bg-[#fafafa] px-4 py-6 text-center text-sm text-[#707070]">Chưa có sản phẩm nào</p>
      ) : (
        <ol className="flex max-h-[40dvh] flex-col overflow-auto rounded-xl border-[0.8px] border-[#ececec]">
          {ids.map((id, index) => {
            const row = lookup.data?.get(id)
            return (
              <li key={id} className="flex items-center gap-3 border-t-[0.8px] border-[#f2f2f2] px-3 py-2 first:border-t-0">
                <span className="w-6 shrink-0 text-right text-xs text-[#9e9e9e]">{index + 1}</span>
                <ProductThumb row={row} />
                <span className="min-w-0 flex-1 text-sm">
                  <span className="line-clamp-1 font-medium">{row?.name ?? (lookup.isPending ? 'Đang tải…' : id)}</span>
                  {row && <span className="text-xs text-[#9e9e9e]">{PRODUCT_STATUS[row.status].label}</span>}
                </span>
                <button
                  type="button"
                  aria-label="Lên trên"
                  className={cn(ICON_BUTTON, 'size-8')}
                  disabled={index === 0}
                  onClick={() => move(index, -1)}
                >
                  <ChevronDownIcon className="size-4 rotate-180" />
                </button>
                <button
                  type="button"
                  aria-label="Xuống dưới"
                  className={cn(ICON_BUTTON, 'size-8')}
                  disabled={index === ids.length - 1}
                  onClick={() => move(index, 1)}
                >
                  <ChevronDownIcon className="size-4" />
                </button>
                <button
                  type="button"
                  aria-label="Bỏ khỏi bộ sưu tập"
                  className={cn(ICON_BUTTON, 'size-8')}
                  onClick={() => setIds((list) => list.filter((item) => item !== id))}
                >
                  <CloseIcon className="size-4" />
                </button>
              </li>
            )
          })}
        </ol>
      )}

      <div className="mt-6 flex justify-end gap-2">
        <button type="button" className={cn(ADMIN_BUTTON_OUTLINE, 'h-10 px-4')} onClick={onClose} disabled={save.isPending}>
          Huỷ
        </button>
        <button type="button" className={cn(ADMIN_BUTTON, 'h-10 px-4')} disabled={!dirty || save.isPending} onClick={() => save.mutate()}>
          {save.isPending ? 'Đang lưu…' : 'Lưu thay đổi'}
        </button>
      </div>
    </Modal>
  )
}

function ProductThumb({ row }: { row?: ProductRow }) {
  return (
    <span className="size-10 shrink-0 overflow-hidden rounded-lg bg-[#f1f1f1]">
      {row?.thumbnailUrl && <ProductImage url={row.thumbnailUrl} width={80} loading="lazy" className="size-full object-cover" />}
    </span>
  )
}
