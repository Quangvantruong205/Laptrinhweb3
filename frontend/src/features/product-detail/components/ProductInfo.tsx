import { useState } from 'react'
import { useNavigate } from 'react-router'
import { useCart } from '@/features/cart/CartContext'
import { findVariant, MAX_QUANTITY } from '@/features/cart/quantity'
import type { FlashSaleCampaign, FlashSaleItem } from '@/features/flash-sale/api/flashSaleApi'
import { pad2, useCountdown } from '@/features/flash-sale/useCountdown'
import { BoltIcon, ChevronRightIcon, MapPinIcon } from '@/shared/components/icons'
import { Modal } from '@/shared/components/ui/Modal'
import { QuantityStepper } from '@/shared/components/ui/QuantityStepper'
import { BUTTON_OUTLINE, BUTTON_SOLID } from '@/shared/components/ui/styles'
import { useCurrency } from '@/shared/context/CurrencyContext'
import { useToast } from '@/shared/context/ToastContext'
import type { ProductDetail } from '@/shared/types/product'
import { cn } from '@/shared/utils/cn'
import { ProductImage } from '@/shared/components/ui/ProductImage'

const FLASH_LIMIT = 2
const INFO_SPECS = 4

export interface FlashInfo {
  campaign: FlashSaleCampaign
  item: FlashSaleItem
}

export function ProductInfo({
  product,
  color,
  size,
  onColorChange,
  onSizeChange,
  flash,
  onShowStores,
}: {
  product: ProductDetail
  color?: string
  size?: string
  onColorChange: (color: string) => void
  onSizeChange: (size: string) => void
  flash?: FlashInfo | null
  onShowStores: () => void
}) {
  const { format } = useCurrency()
  const { add } = useCart()
  const notify = useToast()
  const navigate = useNavigate()
  const [quantity, setQuantity] = useState(1)
  const [sizeGuideOpen, setSizeGuideOpen] = useState(false)

  const variant = findVariant(product.variants, color, size)
  const flashActive = flash?.campaign.status === 'ACTIVE'
  const price = flashActive ? flash!.item.flashPrice : (variant?.price ?? product.salePrice ?? product.price)
  const originalPrice = variant?.originalPrice ?? product.price
  const discounted = price < originalPrice
  const maxQuantity = flashActive ? FLASH_LIMIT : MAX_QUANTITY

  const addToCart = (only = false) => {
    if (!variant) return false
    add(
      {
        variantId: variant.id,
        slug: product.slug,
        name: product.name,
        image: product.colors.find((c) => c.name === variant.color)?.image ?? product.image,
        price,
        originalPrice,
        color: product.colors.length > 0 ? variant.color : undefined,
        size: product.sizes.length > 0 ? variant.size : undefined,
        colors: product.colors,
        sizes: product.sizes,
        variants: product.variants,
      },
      Math.min(quantity, maxQuantity),
      { only },
    )
    return true
  }

  return (
    <div className="flex w-full flex-col gap-4 lg:w-[540px]">
      <h1 className="text-xl leading-[30px] font-bold">{product.name}</h1>

      {product.specs.length > 0 && (
        <dl className="grid grid-cols-2 gap-x-6 gap-y-3 py-1.5">
          {product.specs.slice(0, INFO_SPECS).map((spec) => (
            <div key={spec.label}>
              <dt className="mb-1 text-[11px] leading-[13.2px] font-medium tracking-[1.54px] text-black/45 uppercase">{spec.label}</dt>
              <dd className="text-[15px] leading-[20.25px] font-medium">{spec.value}</dd>
            </div>
          ))}
        </dl>
      )}

      {flash && <FlashBanner flash={flash} />}

      <div className="flex flex-wrap items-baseline gap-x-3">
        <span className={cn('text-xl leading-[30px] font-bold', discounted ? 'text-sale' : 'text-[#171717]')}>{format(price)}</span>
        {discounted && <span className="text-sm text-[#9e9e9e] line-through">{format(originalPrice)}</span>}
      </div>

      {product.colors.length > 0 && (
        <div className="flex flex-col gap-4">
          <p className="text-base">
            <span className="font-semibold">Màu sắc :</span> {color}
          </p>
          <div className="flex flex-wrap gap-3">
            {product.colors.map((c) => (
              <button
                key={c.name}
                type="button"
                aria-label={`Màu ${c.name}`}
                aria-pressed={c.name === color}
                onClick={() => {
                  onColorChange(c.name)
                  setQuantity(1)
                }}
                className={cn(
                  'size-[58px] overflow-hidden rounded-lg border-[0.8px] bg-[#f6f6f6] transition-colors',
                  c.name === color ? 'border-black' : 'border-transparent hover:border-black/30',
                )}
              >
                {c.image ? (
                  <ProductImage url={c.image} width={100} className="size-full object-cover" />
                ) : (
                  <span className="block size-full" style={{ backgroundColor: c.hex }} />
                )}
              </button>
            ))}
          </div>
        </div>
      )}

      {product.sizes.length > 0 && (
        <div className="flex flex-col gap-4">
          <p className="text-base font-semibold">Size</p>
          <div className="flex flex-wrap gap-3">
            {product.sizes.map((s) => {
              const unavailable = !findVariant(product.variants, color, s)
              return (
                <button
                  key={s}
                  type="button"
                  disabled={unavailable}
                  aria-pressed={s === size}
                  onClick={() => {
                    onSizeChange(s)
                    setQuantity(1)
                  }}
                  className={cn(
                    'flex h-6 min-w-10 items-center justify-center rounded-2xl border-[0.8px] bg-white px-2.5 text-sm leading-6 uppercase',
                    s === size ? 'border-black font-bold' : 'border-transparent shadow-[0_0_0_0.8px_#e5e5e5]',
                    unavailable && 'text-black/35 line-through',
                  )}
                >
                  {s}
                </button>
              )
            })}
          </div>
          <button type="button" onClick={() => setSizeGuideOpen(true)} className="flex w-fit items-center gap-1 text-base underline underline-offset-2">
            Hướng dẫn chọn size
            <ChevronRightIcon strokeWidth={1.5} className="size-5" />
          </button>
        </div>
      )}

      {!variant && <p className="text-sm text-[#ff0000]">Phân loại này hiện không bán</p>}

      <div className="flex items-center gap-6">
        <span className="text-base leading-5">Số lượng</span>
        <QuantityStepper value={Math.min(quantity, maxQuantity)} max={maxQuantity} onChange={setQuantity} />
      </div>

      <div className="flex gap-4">
        <button
          type="button"
          disabled={!variant}
          onClick={() => addToCart() && notify('Đã thêm vào giỏ hàng')}
          className={cn(BUTTON_OUTLINE, 'h-12 w-40 shrink-0')}
        >
          Thêm vào giỏ
        </button>
        <button
          type="button"
          disabled={!variant}
          onClick={() => addToCart(true) && navigate('/checkout')}
          className={cn(BUTTON_SOLID, 'h-12 flex-1 sm:max-w-[220px]')}
        >
          Mua ngay
        </button>
      </div>

      <button type="button" onClick={onShowStores} className="flex w-fit items-center gap-2 text-sm font-medium underline underline-offset-2">
        <MapPinIcon className="size-[19px]" />
        Hệ thống cửa hàng
      </button>

      <Modal open={sizeGuideOpen} title="Hướng dẫn chọn size" onClose={() => setSizeGuideOpen(false)}>
        <SizeTable />
      </Modal>
    </div>
  )
}

function FlashBanner({ flash }: { flash: FlashInfo }) {
  const active = flash.campaign.status === 'ACTIVE'
  const { hours, minutes, seconds } = useCountdown(active ? flash.campaign.endsAt : flash.campaign.startsAt)
  const { format } = useCurrency()
  return (
    <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-[linear-gradient(90deg,#e1251b,#ff6a3d)] px-4 py-2.5 text-white">
      <span className="flex items-center gap-2 text-sm font-bold uppercase">
        <BoltIcon className="size-5" />
        {active ? 'Flash Sale' : `Flash Sale sắp diễn ra · ${format(flash.item.flashPrice)}`}
      </span>
      <span className="text-sm">
        {active ? 'Kết thúc sau ' : 'Bắt đầu sau '}
        <b className="tabular-nums">
          {pad2(hours)}:{pad2(minutes)}:{pad2(seconds)}
        </b>
      </span>
    </div>
  )
}

const SIZE_ROWS = [
  ['S', '78 – 82', '62 – 66', '86 – 90', '45 – 50'],
  ['M', '82 – 86', '66 – 70', '90 – 94', '50 – 55'],
  ['L', '86 – 90', '70 – 74', '94 – 98', '55 – 60'],
  ['XL', '90 – 94', '74 – 78', '98 – 102', '60 – 65'],
]

function SizeTable() {
  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[420px] border-collapse text-center text-sm">
        <thead>
          <tr className="bg-[#f6f6f6]">
            {['Size', 'Vòng ngực (cm)', 'Vòng eo (cm)', 'Vòng mông (cm)', 'Cân nặng (kg)'].map((h) => (
              <th key={h} className="border border-[#e7e7e7] px-3 py-2 font-semibold">
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {SIZE_ROWS.map((row) => (
            <tr key={row[0]}>
              {row.map((cell, i) => (
                <td key={i} className={cn('border border-[#e7e7e7] px-3 py-2', i === 0 && 'font-semibold')}>
                  {cell}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
      <p className="mt-3 text-xs text-[#707070]">Số đo mang tính tham khảo, chênh lệch 1–2 cm tuỳ chất liệu và phom dáng.</p>
    </div>
  )
}
