import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useState, type FormEvent } from 'react'
import { NO_COLOR, NO_SIZE } from '@/features/catalog/api/catalogApi'
import { errorMessage, fieldErrors } from '@/shared/api/errors'
import { Field } from '@/shared/components/ui/Field'
import { useToast } from '@/shared/context/ToastContext'
import { cn } from '@/shared/utils/cn'
import { formatVND } from '@/shared/utils/format'
import { StatusBadge } from '../../components/StatusBadge'
import { ADMIN_BUTTON, ADMIN_BUTTON_OUTLINE, ADMIN_CONTROL, ADMIN_INPUT, TABLE, TD, TH } from '../../components/styles'
import { VARIANT_STATUS } from '../labels'
import { addVariant, adminKeys, updateVariant, type AdminProduct, type AdminVariant, type VariantStatus } from '../productAdminApi'

const SKU_PATTERN = /^[A-Za-z0-9][A-Za-z0-9._-]{0,79}$/
const HEX_PATTERN = /^#[0-9A-Fa-f]{6}$/
const MAX_PRICE = 1_000_000_000
const COMMON_SIZES = ['XS', 'S', 'M', 'L', 'XL', 'XXL', 'FREESIZE']

const digits = (value: string) => value.replace(/\D/g, '').slice(0, 10)
const toNumber = (value: string) => (value === '' ? undefined : Number(value))

const colorLabel = (color: string) => (color === NO_COLOR ? 'Không phân màu' : color)
const sizeLabel = (size: string) => (size === NO_SIZE ? 'Một size' : size)

/** Lỗi giá theo đúng ràng buộc của product-service (giá gốc không nhỏ hơn giá bán). */
function priceError(price: string, compareAtPrice: string): string | undefined {
  const value = toNumber(price)
  if (value === undefined || value <= 0) return 'Giá bán phải lớn hơn 0'
  if (value > MAX_PRICE) return 'Giá bán quá lớn'
  const original = toNumber(compareAtPrice)
  if (original !== undefined && original < value) return 'Giá gốc phải lớn hơn hoặc bằng giá bán'
  return undefined
}

export function VariantSection({ product, disabled }: { product: AdminProduct; disabled: boolean }) {
  const colors = [...new Set(product.variants.map((v) => v.color).filter((c) => c !== NO_COLOR))]

  return (
    <div className="flex flex-col gap-5">
      {product.variants.length === 0 ? (
        <p className="rounded-xl bg-[#fafafa] px-4 py-6 text-center text-sm text-[#707070]">
          Chưa có biến thể. Thêm ít nhất một biến thể (màu, size, giá) để mở bán sản phẩm.
        </p>
      ) : (
        <div className="overflow-x-auto">
          <table className={cn(TABLE, 'min-w-[860px]')}>
            <thead>
              <tr>
                <th className={TH}>SKU / Màu / Size</th>
                <th className={TH}>Giá bán</th>
                <th className={TH}>Giá gốc</th>
                <th className={TH}>Mã màu</th>
                <th className={TH}>Thứ tự</th>
                <th className={TH}>Trạng thái</th>
                <th className={TH}>
                  <span className="sr-only">Lưu</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {product.variants.map((variant) => (
                <VariantRow
                  key={[variant.id, variant.price, variant.compareAtPrice, variant.colorHex, variant.sortOrder, variant.status].join(':')}
                  productId={product.id}
                  variant={variant}
                  disabled={disabled}
                />
              ))}
            </tbody>
          </table>
        </div>
      )}
      {!disabled && (
        <NewVariantForm
          productId={product.id}
          colors={colors}
          hexOf={(color) => product.variants.find((v) => v.color === color)?.colorHex ?? ''}
        />
      )}
    </div>
  )
}

function VariantRow({ productId, variant, disabled }: { productId: string; variant: AdminVariant; disabled: boolean }) {
  const notify = useToast()
  const queryClient = useQueryClient()
  const [price, setPrice] = useState(String(variant.price))
  const [compareAtPrice, setCompareAtPrice] = useState(variant.compareAtPrice === null ? '' : String(variant.compareAtPrice))
  const [colorHex, setColorHex] = useState(variant.colorHex ?? '')
  const [sortOrder, setSortOrder] = useState(String(variant.sortOrder))
  const [status, setStatus] = useState<VariantStatus>(variant.status)
  const [error, setError] = useState<string>()

  const dirty =
    price !== String(variant.price) ||
    compareAtPrice !== (variant.compareAtPrice === null ? '' : String(variant.compareAtPrice)) ||
    colorHex !== (variant.colorHex ?? '') ||
    sortOrder !== String(variant.sortOrder) ||
    status !== variant.status

  const save = useMutation({
    mutationFn: () =>
      updateVariant(variant.id, {
        price: Number(price),
        compareAtPrice: toNumber(compareAtPrice),
        colorHex: colorHex || undefined,
        sortOrder: toNumber(sortOrder) ?? 0,
        status,
      }),
    onSuccess: async () => {
      notify(`Đã lưu biến thể ${variant.sku}`)
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: adminKeys.product(productId) }),
        queryClient.invalidateQueries({ queryKey: adminKeys.products }),
      ])
    },
    onError: (e) => {
      const fields = fieldErrors(e)
      setError(fields.price ?? fields.compareAtPrice ?? fields.colorHex ?? errorMessage(e))
    },
  })

  const submit = () => {
    const found = priceError(price, compareAtPrice) ?? (colorHex && !HEX_PATTERN.test(colorHex) ? 'Mã màu có dạng #RRGGBB' : undefined)
    setError(found)
    if (!found) save.mutate()
  }

  return (
    <tr>
      <td className={TD}>
        <span className="block font-mono text-xs font-semibold">{variant.sku}</span>
        <span className="mt-0.5 flex items-center gap-1.5 text-xs text-[#707070]">
          {variant.colorHex && <span className="size-3 rounded-full border border-black/10" style={{ background: variant.colorHex }} />}
          {colorLabel(variant.color)} · {sizeLabel(variant.size)}
        </span>
        {error && <span className="mt-1 block text-xs text-sale">{error}</span>}
      </td>
      <td className={TD}>
        <input
          className={cn(ADMIN_CONTROL, 'w-32')}
          inputMode="numeric"
          aria-label={`Giá bán ${variant.sku}`}
          value={price}
          disabled={disabled}
          onChange={(e) => setPrice(digits(e.target.value))}
        />
        <span className="mt-0.5 block text-[11px] text-[#9e9e9e]">{price ? formatVND(Number(price)) : ' '}</span>
      </td>
      <td className={TD}>
        <input
          className={cn(ADMIN_CONTROL, 'w-32')}
          inputMode="numeric"
          placeholder="Không giảm"
          aria-label={`Giá gốc ${variant.sku}`}
          value={compareAtPrice}
          disabled={disabled}
          onChange={(e) => setCompareAtPrice(digits(e.target.value))}
        />
        <span className="mt-0.5 block text-[11px] text-[#9e9e9e]">{compareAtPrice ? formatVND(Number(compareAtPrice)) : ' '}</span>
      </td>
      <td className={TD}>
        <input
          className={cn(ADMIN_CONTROL, 'w-28 font-mono')}
          placeholder="#RRGGBB"
          aria-label={`Mã màu ${variant.sku}`}
          value={colorHex}
          maxLength={7}
          disabled={disabled}
          onChange={(e) => setColorHex(e.target.value.toUpperCase())}
        />
      </td>
      <td className={TD}>
        <input
          className={cn(ADMIN_CONTROL, 'w-20')}
          inputMode="numeric"
          aria-label={`Thứ tự ${variant.sku}`}
          value={sortOrder}
          disabled={disabled}
          onChange={(e) => setSortOrder(digits(e.target.value).slice(0, 5))}
        />
      </td>
      <td className={TD}>
        {disabled ? (
          <StatusBadge tone={VARIANT_STATUS[variant.status].tone}>{VARIANT_STATUS[variant.status].label}</StatusBadge>
        ) : (
          <select
            className={cn(ADMIN_CONTROL, 'w-36')}
            aria-label={`Trạng thái ${variant.sku}`}
            value={status}
            onChange={(e) => setStatus(e.target.value as VariantStatus)}
          >
            {Object.entries(VARIANT_STATUS).map(([value, { label }]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </select>
        )}
      </td>
      <td className={cn(TD, 'text-right')}>
        {!disabled && (
          <button type="button" className={cn(ADMIN_BUTTON, 'h-9 px-3')} disabled={!dirty || save.isPending} onClick={submit}>
            {save.isPending ? 'Đang lưu…' : 'Lưu'}
          </button>
        )}
      </td>
    </tr>
  )
}

const EMPTY_VARIANT = { sku: '', color: '', colorHex: '', size: '', price: '', compareAtPrice: '' }

function NewVariantForm({ productId, colors, hexOf }: { productId: string; colors: string[]; hexOf: (color: string) => string }) {
  const notify = useToast()
  const queryClient = useQueryClient()
  const [form, setForm] = useState(EMPTY_VARIANT)
  const [errors, setErrors] = useState<Record<string, string | undefined>>({})

  const add = useMutation({
    mutationFn: () =>
      addVariant(productId, {
        sku: form.sku.trim(),
        color: form.color.trim() || undefined,
        colorHex: form.colorHex || undefined,
        size: form.size.trim() || undefined,
        price: Number(form.price),
        compareAtPrice: toNumber(form.compareAtPrice),
      }),
    onSuccess: async (variant) => {
      notify(`Đã thêm biến thể ${variant.sku}`)
      // Giữ màu để nhập nhanh các size còn lại của cùng màu
      setForm({ ...EMPTY_VARIANT, color: form.color, colorHex: form.colorHex, price: form.price, compareAtPrice: form.compareAtPrice })
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: adminKeys.product(productId) }),
        queryClient.invalidateQueries({ queryKey: adminKeys.products }),
      ])
    },
    onError: (e) => {
      const fields = fieldErrors(e)
      setErrors(fields)
      if (Object.keys(fields).length === 0) notify(errorMessage(e))
    },
  })

  const submit = (e: FormEvent) => {
    e.preventDefault()
    const found = {
      sku: SKU_PATTERN.test(form.sku.trim()) ? undefined : 'SKU gồm chữ, số, dấu chấm, gạch ngang, gạch dưới; tối đa 80 ký tự',
      colorHex: form.colorHex && !HEX_PATTERN.test(form.colorHex) ? 'Mã màu có dạng #RRGGBB' : undefined,
      price: priceError(form.price, form.compareAtPrice),
    }
    setErrors(found)
    if (!Object.values(found).some(Boolean)) add.mutate()
  }

  const pickColor = (color: string) => setForm({ ...form, color, colorHex: form.colorHex || hexOf(color) })

  return (
    <form onSubmit={submit} noValidate className="rounded-2xl border-[0.8px] border-dashed border-[#d9d9d9] p-4">
      <p className="mb-3 text-sm font-semibold">Thêm biến thể</p>
      <fieldset disabled={add.isPending} className="grid gap-3 sm:grid-cols-2 lg:grid-cols-6">
        <Field label="SKU" error={errors.sku} className="lg:col-span-2">
          <input
            className={ADMIN_INPUT}
            value={form.sku}
            maxLength={80}
            placeholder="AT-DEN-M"
            aria-invalid={!!errors.sku}
            onChange={(e) => setForm({ ...form, sku: e.target.value.toUpperCase() })}
          />
        </Field>
        <Field label="Màu" error={errors.color}>
          <input
            className={ADMIN_INPUT}
            list="admin-variant-colors"
            value={form.color}
            maxLength={80}
            placeholder="Để trống nếu một màu"
            onChange={(e) => pickColor(e.target.value)}
          />
        </Field>
        <Field label="Mã màu" error={errors.colorHex}>
          <span className="flex gap-2">
            <input
              type="color"
              aria-label="Chọn mã màu"
              className="h-10 w-11 shrink-0 cursor-pointer rounded-xl border-[0.8px] border-[#d9d9d9] bg-white p-1"
              value={HEX_PATTERN.test(form.colorHex) ? form.colorHex : '#000000'}
              onChange={(e) => setForm({ ...form, colorHex: e.target.value.toUpperCase() })}
            />
            <input
              className={cn(ADMIN_INPUT, 'font-mono')}
              value={form.colorHex}
              maxLength={7}
              placeholder="#RRGGBB"
              aria-invalid={!!errors.colorHex}
              onChange={(e) => setForm({ ...form, colorHex: e.target.value.toUpperCase() })}
            />
          </span>
        </Field>
        <Field label="Size" error={errors.size}>
          <input
            className={ADMIN_INPUT}
            list="admin-variant-sizes"
            value={form.size}
            maxLength={30}
            placeholder="Để trống nếu một size"
            onChange={(e) => setForm({ ...form, size: e.target.value.toUpperCase() })}
          />
        </Field>
        <Field label="Giá bán (₫)" error={errors.price ?? errors.compareAtPrice}>
          <input
            className={ADMIN_INPUT}
            inputMode="numeric"
            value={form.price}
            placeholder="350000"
            aria-invalid={!!errors.price}
            onChange={(e) => setForm({ ...form, price: digits(e.target.value) })}
          />
        </Field>
        <Field label="Giá gốc (₫)" className="lg:col-span-2">
          <input
            className={ADMIN_INPUT}
            inputMode="numeric"
            value={form.compareAtPrice}
            placeholder="Để trống nếu không giảm giá"
            onChange={(e) => setForm({ ...form, compareAtPrice: digits(e.target.value) })}
          />
        </Field>
        <div className="flex items-end gap-2 sm:col-span-2 lg:col-span-4 lg:justify-end">
          <button
            type="button"
            className={cn(ADMIN_BUTTON_OUTLINE, 'h-10 px-4')}
            onClick={() => {
              setForm(EMPTY_VARIANT)
              setErrors({})
            }}
          >
            Nhập lại
          </button>
          <button type="submit" className={cn(ADMIN_BUTTON, 'h-10 px-4')}>
            {add.isPending ? 'Đang thêm…' : 'Thêm biến thể'}
          </button>
        </div>
      </fieldset>
      <datalist id="admin-variant-colors">
        {colors.map((color) => (
          <option key={color} value={color} />
        ))}
      </datalist>
      <datalist id="admin-variant-sizes">
        {COMMON_SIZES.map((size) => (
          <option key={size} value={size} />
        ))}
      </datalist>
    </form>
  )
}
