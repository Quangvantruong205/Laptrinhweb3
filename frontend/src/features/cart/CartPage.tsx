import { Link, useNavigate } from 'react-router'
import { ArrowLeftIcon, CheckCircleIcon, ChevronDownIcon, CloseIcon } from '@/shared/components/icons'
import { EmptyState } from '@/shared/components/ui/EmptyState'
import { QuantityStepper } from '@/shared/components/ui/QuantityStepper'
import { BUTTON_OUTLINE, BUTTON_SOLID } from '@/shared/components/ui/styles'
import { useCurrency } from '@/shared/context/CurrencyContext'
import { useToast } from '@/shared/context/ToastContext'
import { useDocumentTitle } from '@/shared/hooks/useDocumentTitle'
import { cn } from '@/shared/utils/cn'
import { ProductImage } from '@/shared/components/ui/ProductImage'
import { useCart, type CartItem } from './CartContext'
import { findVariant, MAX_QUANTITY, sizesInColor } from './quantity'

export function CartPage() {
  const { items, toggleAll } = useCart()
  const { format } = useCurrency()
  const notify = useToast()
  const navigate = useNavigate()
  useDocumentTitle('Giỏ hàng')

  const selected = items.filter((i) => i.selected)
  const allSelected = items.length > 0 && selected.length === items.length
  const subtotal = selected.reduce((sum, i) => sum + i.price * i.quantity, 0)

  const checkout = () => {
    if (selected.length === 0) {
      notify('Vui lòng chọn ít nhất một sản phẩm')
      return
    }
    if (selected.some((i) => !findVariant(i.variants, i.color, i.size))) {
      notify('Có phân loại không còn bán, vui lòng đổi phân loại hoặc bỏ chọn')
      return
    }
    navigate('/checkout')
  }

  return (
    <main className="flex flex-1 justify-center bg-page">
      <div className="m-4 w-full md:m-6">
        <Link to="/products" className={cn(BUTTON_OUTLINE, 'mb-6 h-10 px-3 text-xs font-normal')}>
          <ArrowLeftIcon className="-ml-1 size-5" />
          Tiếp tục mua sắm
        </Link>

        <section className="rounded-2xl bg-white p-4 md:p-6">
          <h1 className="text-2xl leading-[28.8px] font-bold">Giỏ hàng</h1>
          <p className="mt-4 text-sm">
            Có <strong>{items.length}</strong> sản phẩm trong giỏ hàng
          </p>
          <hr className="my-6 border-[#e7e7e7]" />

          {items.length === 0 ? (
            <EmptyState
              title="Giỏ hàng của bạn đang trống"
              description="Khám phá các sản phẩm mới nhất và thêm món bạn yêu thích vào giỏ nhé."
              action={
                <Link to="/products" className={cn(BUTTON_SOLID, 'h-11 px-6')}>
                  Mua sắm ngay
                </Link>
              }
            />
          ) : (
            <>
              <ul className="flex flex-col gap-2">
                {items.map((item) => (
                  <CartRow key={item.key} item={item} />
                ))}
              </ul>

              <button type="button" onClick={() => toggleAll(!allSelected)} className="flex items-center px-4 py-4 md:px-6">
                <CheckCircleIcon checked={allSelected} className="size-6" />
                <span className="ml-2 text-sm">Chọn tất cả</span>
              </button>

              <hr className="my-6 border-[#e7e7e7]" />

              <div className="flex flex-col gap-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <Link to="/products" className={cn(BUTTON_OUTLINE, 'h-10 w-full sm:w-80')}>
                    Chọn thêm sản phẩm
                  </Link>
                  <p className="text-sm">
                    Tạm tính ({selected.reduce((n, i) => n + i.quantity, 0)} sản phẩm):{' '}
                    <span className="text-lg font-bold">{format(subtotal)}</span>
                  </p>
                </div>
                <button type="button" onClick={checkout} className={cn(BUTTON_SOLID, 'h-10 w-full')}>
                  Thanh toán
                </button>
              </div>
            </>
          )}
        </section>
      </div>
    </main>
  )
}

function CartRow({ item }: { item: CartItem }) {
  const { toggle, remove, setQuantity, changeVariant } = useCart()
  const { format } = useCurrency()
  const available = !!findVariant(item.variants, item.color, item.size)
  const href = `/products/${item.slug}`

  return (
    <li className="relative flex items-center justify-between rounded-2xl bg-[#f6f6f6] p-4 md:p-6">
      <div className="flex w-full items-center">
        <button type="button" aria-label={item.selected ? 'Bỏ chọn sản phẩm' : 'Chọn sản phẩm'} aria-pressed={item.selected} onClick={() => toggle(item.key)} className="shrink-0">
          <CheckCircleIcon checked={item.selected} className="size-6" />
        </button>
        <Link to={href} className="ml-3 size-[72px] shrink-0 overflow-hidden rounded-lg bg-[#f5f5f5] md:ml-6">
          <ProductImage url={item.image} width={100} className="size-full object-cover" />
        </Link>

        <div className="ml-3 flex min-w-0 flex-1 flex-col justify-between gap-3 pr-6 md:ml-6 md:flex-row md:items-center md:pr-4">
          <div className="flex min-w-0 flex-col gap-2">
            <Link to={href} className="line-clamp-2 text-xs leading-[19.2px] font-bold">
              {item.name}
            </Link>
            <div className="flex flex-wrap items-center gap-x-6 gap-y-2">
              {item.colors.length > 0 && (
                <VariantSelect
                  label="Màu sắc"
                  value={item.color ?? ''}
                  options={item.colors.map((c) => c.name)}
                  onChange={(color) => changeVariant(item.key, { color })}
                />
              )}
              {item.sizes.length > 0 && (
                <VariantSelect
                  label="Size"
                  value={item.size ?? ''}
                  options={sizesInColor(item.sizes, item.variants, item.color)}
                  onChange={(size) => changeVariant(item.key, { size })}
                />
              )}
            </div>
            {!available && <p className="text-xs text-[#ff0000]">Phân loại này không còn bán</p>}
          </div>

          <div className="flex items-center justify-between gap-6 md:justify-end">
            <QuantityStepper value={item.quantity} max={MAX_QUANTITY} onChange={(q) => setQuantity(item.key, q)} />
            <div className="min-w-[70px] text-right">
              <p className="text-sm font-bold">{format(item.price * item.quantity)}</p>
              {item.price < item.originalPrice && (
                <p className="text-xs text-[#9e9e9e] line-through">{format(item.originalPrice * item.quantity)}</p>
              )}
            </div>
          </div>
        </div>
      </div>
      <button type="button" aria-label="Xoá khỏi giỏ hàng" onClick={() => remove(item.key)} className="absolute top-3 right-3 grid size-6 place-items-center rounded-full hover:bg-black/5">
        <CloseIcon className="size-4" />
      </button>
    </li>
  )
}

function VariantSelect({
  label,
  value,
  options,
  onChange,
}: {
  label: string
  value: string
  options: string[]
  onChange: (value: string) => void
}) {
  return (
    <label className="flex items-center gap-2 text-xs leading-[19.2px]">
      {label} :
      <span className="relative">
        <select
          value={value}
          onChange={(e) => onChange(e.target.value)}
          className="h-8 appearance-none rounded-2xl bg-white py-2 pr-9 pl-3 text-xs text-[#262626] outline-none"
        >
          {options.map((option) => (
            <option key={option} value={option}>
              {option}
            </option>
          ))}
        </select>
        <ChevronDownIcon className="pointer-events-none absolute top-1/2 right-2 size-5 -translate-y-1/2 text-[#434343]" />
      </span>
    </label>
  )
}
