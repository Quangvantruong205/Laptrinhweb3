import { useState } from 'react'
import { CartIcon, HeartIcon } from '@/shared/components/icons'
import { useCurrency } from '@/shared/context/CurrencyContext'
import type { Product, ProductBadge } from '@/shared/types/product'
import { cn } from '@/shared/utils/cn'
import { productImage } from '@/shared/utils/image'

const BADGE_COLORS: Record<ProductBadge, string> = {
  New: 'bg-[#85a1fc]',
  'Best Seller': 'bg-[#8dc960]',
}

const MAIN_IMAGE_SIZES = '(min-width: 1024px) 330px, 50vw'

export function ProductCard({ product }: { product: Product }) {
  const { format } = useCurrency()
  const [activeColor, setActiveColor] = useState<number | null>(null)
  const [liked, setLiked] = useState(false)
  const href = `/products/${product.slug}`
  const image = productImage(
    (activeColor != null ? product.colorImages[activeColor] : undefined) ?? product.image,
    600,
  )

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

      <a href={href} className="zoom-in block rounded-[14px] bg-[#f0eff2]">
        <div className="aspect-square bg-[#f5f5f5] md:min-h-[200px]">
          <img
            src={image.src}
            srcSet={image.srcSet}
            sizes={MAIN_IMAGE_SIZES}
            alt={product.name}
            loading="lazy"
            className="size-full rounded-[14px] object-cover"
          />
        </div>
      </a>

      <div className="mt-2 flex flex-1 flex-col px-0.5 md:mt-4">
        <h3 className="line-clamp-2 min-h-[37.8px] text-sm leading-[1.35] font-normal text-[#171717]">
          <a href={href}>{product.name}</a>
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

        {product.colorImages.length > 0 && (
          <div className="mt-1.5 p-1 md:mt-3">
            <div className="no-scrollbar flex overflow-x-auto px-[3px] pt-1.5 pb-[7px]">
              {product.colorImages.map((colorImage, i) => (
                <button
                  key={colorImage}
                  type="button"
                  aria-label={`Xem màu ${i + 1}`}
                  aria-pressed={i === activeColor}
                  onClick={() => setActiveColor(i)}
                  className={cn(
                    'mr-2 size-[30px] shrink-0 overflow-hidden rounded-full bg-[#f5f5f5] transition-[box-shadow,opacity] duration-[180ms]',
                    i === activeColor
                      ? 'shadow-[0_2px_8px_rgba(36,29,25,0.2)]'
                      : 'shadow-[0_1px_4px_rgba(36,29,25,0.12)]',
                  )}
                >
                  <img src={productImage(colorImage, 80).src} alt="" loading="lazy" className="size-full object-cover" />
                </button>
              ))}
            </div>
          </div>
        )}

        <div className="mt-auto pt-1 md:pt-2">
          <button
            type="button"
            className="flex h-8 w-full items-center justify-center gap-1.5 rounded-full bg-[#202020] px-3 py-2 text-sm font-semibold text-white transition-colors hover:bg-black md:h-11 md:px-4"
          >
            Mua ngay
            <CartIcon className="size-4" />
          </button>
        </div>
      </div>
    </article>
  )
}
