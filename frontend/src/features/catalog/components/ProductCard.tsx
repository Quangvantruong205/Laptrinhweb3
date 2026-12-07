import { Link } from 'react-router'
import { useState, type ReactNode } from 'react'
import { CartIcon, HeartIcon } from '@/shared/components/icons'
import { useCurrency } from '@/shared/context/CurrencyContext'
import type { Product, ProductBadge } from '@/shared/types/product'
import { cn } from '@/shared/utils/cn'
import { ProductImage } from '@/shared/components/ui/ProductImage'

const BADGE_COLORS: Record<ProductBadge, string> = {
  New: 'bg-[#85a1fc]',
  'Best Seller': 'bg-[#8dc960]',
}

const MAIN_IMAGE_SIZES = '(min-width: 1024px) 330px, 50vw'

export function ProductCard({ product, footer }: { product: Product; footer?: ReactNode }) {
  const { format } = useCurrency()
  const [activeColor, setActiveColor] = useState<number | null>(null)
  const [liked, setLiked] = useState(false)
  const href = `/products/${product.slug}`
  const image = (activeColor != null ? product.colors[activeColor]?.image : undefined) ?? product.image

  return (
    <article className="relative flex h-full flex-col rounded-[20px] border-[0.8px] border-[#ece9e9] bg-white p-2 shadow-[0_8px_22px_rgba(26,20,20,0.08)] md:p-3.5">
      {product.badge && (
        <span
          className={cn(
            'absolute top-2.5 left-2.5 z-[2] flex min-h-6 items-center rounded px-2 py-1 text-[10px] leading-3 font-bold text-white md:top-[18px] md:left-[18px]',
            BADGE_COLORS[product.badge],
          )}
        >
          {product.badge}
        </span>
      )}

      <button
        type="button"
        aria-label={liked ? 'Bỏ khỏi danh sách yêu thích' : 'Thêm vào danh sách yêu thích'}
        aria-pressed={liked}
        onClick={() => setLiked((v) => !v)}
        className={cn(
          'absolute top-4 right-[18px] z-[2] grid size-9 place-items-center rounded-full border-[0.8px] border-white/90 bg-white/96 shadow-[0_3px_12px_rgba(35,28,24,0.1)] transition-[background-color,box-shadow,transform,color] duration-200 hover:-translate-y-px hover:bg-white hover:shadow-[0_6px_16px_rgba(35,28,24,0.16)] md:top-[22px] md:right-[22px] md:size-[42px]',
          liked ? 'text-sale' : 'text-[#47423f]',
        )}
      >
        <HeartIcon filled={liked} className="size-[21px]" />
      </button>

      <Link to={href} className="zoom-in block rounded-[14px] bg-[#f0eff2]">
        <div className="aspect-square bg-[#f5f5f5] md:min-h-[200px]">
          <ProductImage
            url={image}
            width={600}
            sizes={MAIN_IMAGE_SIZES}
            alt={product.name}
            loading="lazy"
            className="size-full rounded-[14px] object-cover"
          />
        </div>
      </Link>

      <div className="mt-2 flex flex-1 flex-col px-0.5 md:mt-4">
        <h3 className="line-clamp-2 min-h-[37.8px] text-sm leading-[1.35] font-normal text-[#171717]">
          <Link to={href}>{product.name}</Link>
        </h3>

        <div className="mt-1.5 flex flex-wrap items-baseline gap-x-1.5 md:mt-3">
          {product.salePrice != null ? (
            <>
              <span className="text-base leading-5 font-bold text-sale">{format(product.salePrice)}</span>
              <span className="text-xs text-[#9e9e9e] line-through">{format(product.price)}</span>
            </>
          ) : (
            <span className="text-base leading-5 font-bold text-black">{format(product.price)}</span>
          )}
        </div>

        {product.colors.length > 0 && (
          <div className="mt-1.5 p-1 md:mt-3">
            <div className="no-scrollbar flex overflow-x-auto px-[3px] pt-1.5 pb-[7px]">
              {product.colors.map((color, i) => (
                <button
                  key={color.name}
                  type="button"
                  aria-label={`Xem màu ${color.name}`}
                  aria-pressed={i === activeColor}
                  onClick={() => setActiveColor(i)}
                  style={{ backgroundColor: color.image ? undefined : color.hex }}
                  className={cn(
                    'mr-2 size-[30px] shrink-0 overflow-hidden rounded-full bg-[#f5f5f5] transition-[box-shadow,opacity] duration-[180ms]',
                    i === activeColor
                      ? 'shadow-[0_2px_8px_rgba(36,29,25,0.2)]'
                      : 'shadow-[0_1px_4px_rgba(36,29,25,0.12)]',
                  )}
                >
                  {color.image && (
                    <ProductImage url={color.image} width={80} loading="lazy" className="size-full object-cover" />
                  )}
                </button>
              ))}
            </div>
          </div>
        )}

        {footer}

        <div className="mt-auto pt-1 md:pt-2">
          <Link
            to={href}
            className="flex h-8 w-full items-center justify-center gap-1.5 rounded-full bg-[#202020] px-3 py-2 text-sm font-semibold text-white transition-colors hover:bg-black md:h-11 md:px-4"
          >
            Mua ngay
            <CartIcon className="size-4" />
          </Link>
        </div>
      </div>
    </article>
  )
}
