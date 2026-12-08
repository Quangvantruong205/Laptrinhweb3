import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useState, type FormEvent } from 'react'
import { NO_COLOR } from '@/features/catalog/api/catalogApi'
import { errorMessage, fieldErrors } from '@/shared/api/errors'
import { TrashIcon } from '@/shared/components/icons'
import { Field } from '@/shared/components/ui/Field'
import { useToast } from '@/shared/context/ToastContext'
import { cn } from '@/shared/utils/cn'
import { ProductImage } from '@/shared/components/ui/ProductImage'
import { ConfirmDialog } from '../../components/ConfirmDialog'
import { ADMIN_BUTTON, ADMIN_INPUT, ICON_BUTTON } from '../../components/styles'
import { addImage, adminKeys, removeImage, type AdminImage, type AdminProduct } from '../productAdminApi'

const URL_PATTERN = /^https?:\/\/\S+$/

export function ImageSection({ product, disabled }: { product: AdminProduct; disabled: boolean }) {
  const notify = useToast()
  const queryClient = useQueryClient()
  const [removing, setRemoving] = useState<AdminImage | null>(null)
  const colors = [...new Set(product.variants.map((v) => v.color).filter((c) => c !== NO_COLOR))]

  const refresh = () =>
    Promise.all([
      queryClient.invalidateQueries({ queryKey: adminKeys.product(product.id) }),
      queryClient.invalidateQueries({ queryKey: adminKeys.products }),
    ])

  const remove = useMutation({
    mutationFn: (image: AdminImage) => removeImage(image.id),
    onSuccess: async () => {
      notify('Đã xoá ảnh')
      setRemoving(null)
      await refresh()
    },
    onError: (e) => notify(errorMessage(e)),
  })

  return (
    <div className="flex flex-col gap-5">
      {product.images.length === 0 ? (
        <p className="rounded-xl bg-[#fafafa] px-4 py-6 text-center text-sm text-[#707070]">
          Chưa có ảnh. Ảnh đầu tiên được dùng làm ảnh đại diện.
        </p>
      ) : (
        <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-4">
          {product.images.map((image, index) => (
            <li key={image.id} className="group relative overflow-hidden rounded-xl border-[0.8px] border-[#ececec] bg-white">
              <div className="aspect-[3/4] bg-[#f6f6f6]">
                <ProductImage url={image.url} width={320} alt={image.altText ?? ''} loading="lazy" className="size-full object-cover" />
              </div>
              <div className="flex items-start justify-between gap-2 p-2.5">
                <span className="min-w-0 text-xs">
                  <span className="block font-semibold">{image.color ?? 'Ảnh chung'}</span>
                  <span className="block text-[#9e9e9e]">
                    {index === 0 ? 'Ảnh đại diện · ' : ''}Thứ tự {image.sortOrder}
                  </span>
                </span>
                {!disabled && (
                  <button type="button" aria-label="Xoá ảnh" className={cn(ICON_BUTTON, 'size-8')} onClick={() => setRemoving(image)}>
                    <TrashIcon className="size-4" />
                  </button>
                )}
              </div>
            </li>
          ))}
        </ul>
      )}

      {!disabled && <NewImageForm productId={product.id} colors={colors} onAdded={refresh} />}

      <ConfirmDialog
        open={removing !== null}
        title="Xoá ảnh"
        confirmLabel="Xoá ảnh"
        danger
        pending={remove.isPending}
        onConfirm={() => removing && remove.mutate(removing)}
        onClose={() => setRemoving(null)}
      >
        <p>Ảnh sẽ bị gỡ khỏi sản phẩm và không khôi phục được.</p>
      </ConfirmDialog>
    </div>
  )
}

const EMPTY_IMAGE = { url: '', altText: '', color: '', sortOrder: '' }

function NewImageForm({ productId, colors, onAdded }: { productId: string; colors: string[]; onAdded: () => Promise<unknown> }) {
  const notify = useToast()
  const [form, setForm] = useState(EMPTY_IMAGE)
  const [errors, setErrors] = useState<Record<string, string | undefined>>({})

  const add = useMutation({
    mutationFn: () =>
      addImage(productId, {
        url: form.url.trim(),
        altText: form.altText.trim() || undefined,
        color: form.color || undefined,
        sortOrder: form.sortOrder === '' ? undefined : Number(form.sortOrder),
      }),
    onSuccess: async () => {
      notify('Đã thêm ảnh')
      setForm({ ...EMPTY_IMAGE, color: form.color })
      await onAdded()
    },
    onError: (e) => {
      const fields = fieldErrors(e)
      setErrors(fields)
      if (Object.keys(fields).length === 0) notify(errorMessage(e))
    },
  })

  const submit = (e: FormEvent) => {
    e.preventDefault()
    const url = URL_PATTERN.test(form.url.trim()) ? undefined : 'Đường dẫn ảnh phải bắt đầu bằng http:// hoặc https://'
    setErrors({ url })
    if (!url) add.mutate()
  }

  const preview = URL_PATTERN.test(form.url.trim()) ? form.url.trim() : null

  return (
    <form
      onSubmit={submit}
      noValidate
      className="flex flex-col gap-4 rounded-2xl border-[0.8px] border-dashed border-[#d9d9d9] p-4 sm:flex-row"
    >
      <div className="aspect-[3/4] w-full shrink-0 overflow-hidden rounded-xl bg-[#f6f6f6] sm:w-28">
        {preview && <ProductImage url={preview} width={240} alt="Xem trước" className="size-full object-cover" />}
      </div>
      <fieldset disabled={add.isPending} className="grid flex-1 gap-3 sm:grid-cols-2">
        <p className="text-sm font-semibold sm:col-span-2">Thêm ảnh</p>
        <Field label="Đường dẫn ảnh" error={errors.url} className="sm:col-span-2">
          <input
            className={ADMIN_INPUT}
            type="url"
            value={form.url}
            maxLength={1000}
            placeholder="https://…"
            aria-invalid={!!errors.url}
            onChange={(e) => setForm({ ...form, url: e.target.value })}
          />
        </Field>
        <Field label="Mô tả ảnh (alt)" error={errors.altText}>
          <input
            className={ADMIN_INPUT}
            value={form.altText}
            maxLength={255}
            onChange={(e) => setForm({ ...form, altText: e.target.value })}
          />
        </Field>
        <Field label="Thuộc màu" error={errors.color}>
          <select className={ADMIN_INPUT} value={form.color} onChange={(e) => setForm({ ...form, color: e.target.value })}>
            <option value="">Ảnh chung</option>
            {colors.map((color) => (
              <option key={color} value={color}>
                {color}
              </option>
            ))}
          </select>
        </Field>
        <Field label="Thứ tự" error={errors.sortOrder}>
          <input
            className={ADMIN_INPUT}
            inputMode="numeric"
            value={form.sortOrder}
            placeholder="Để trống thì xếp cuối"
            onChange={(e) => setForm({ ...form, sortOrder: e.target.value.replace(/\D/g, '').slice(0, 5) })}
          />
        </Field>
        <div className="flex items-end justify-end">
          <button type="submit" className={cn(ADMIN_BUTTON, 'h-10 px-4')}>
            {add.isPending ? 'Đang thêm…' : 'Thêm ảnh'}
          </button>
        </div>
      </fieldset>
    </form>
  )
}
