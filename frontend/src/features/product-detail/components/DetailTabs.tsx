import { useId, useState } from 'react'
import { Link } from 'react-router'
import type { ProductDetail } from '@/shared/types/product'
import { cn } from '@/shared/utils/cn'

const TABS = ['Chi tiết sản phẩm', 'Thông tin bổ sung'] as const

export function DetailTabs({ product }: { product: ProductDetail }) {
  const [active, setActive] = useState(0)
  const baseId = useId()
  const description = (product.description ?? '')
    .split(/\n+/)
    .map((p) => p.trim())
    .filter(Boolean)

  return (
    <section className="mt-10">
      <div role="tablist" aria-label="Thông tin sản phẩm" className="flex justify-center border-b-[0.8px] border-[#ececec]">
        {TABS.map((label, i) => (
          <button
            key={label}
            id={`${baseId}-tab-${i}`}
            role="tab"
            type="button"
            aria-selected={active === i}
            aria-controls={`${baseId}-panel`}
            onClick={() => setActive(i)}
            className={cn(
              'relative px-4 py-3 text-base leading-6',
              active === i
                ? 'font-bold after:absolute after:bottom-0 after:left-1/2 after:h-0.5 after:w-20 after:-translate-x-1/2 after:rounded-[128px] after:bg-black'
                : 'opacity-50',
            )}
          >
            {label}
          </button>
        ))}
      </div>

      <div id={`${baseId}-panel`} role="tabpanel" aria-labelledby={`${baseId}-tab-${active}`} className="px-2 py-6 text-sm leading-6">
        {active === 0 ? (
          <div className="flex flex-col gap-4">
            {description.map((paragraph, i) => (
              <p key={i}>{paragraph}</p>
            ))}
            <ul className="flex flex-col gap-1">
              {product.specs.map((spec) => (
                <li key={spec.label}>
                  - {spec.label}: {spec.value}
                </li>
              ))}
              <li>- Bảng màu: {product.colors.map((c) => c.name).join(', ') || 'Một màu'}</li>
              <li>- Size: {product.sizes.join(', ') || 'Freesize'}</li>
            </ul>
          </div>
        ) : (
          <ul className="flex flex-col gap-1">
            <li>- Giao hàng toàn quốc, miễn phí vận chuyển cho đơn từ 500.000₫.</li>
            <li>- Hỗ trợ đổi size hoặc đổi mẫu trong 5 ngày kể từ khi nhận hàng, sản phẩm còn nguyên tem mác.</li>
            <li>- Kiểm tra hàng trước khi thanh toán với đơn COD.</li>
            <li>
              - Xem thêm{' '}
              <Link to="/policies/ban-hang" className="underline">
                chính sách bán hàng
              </Link>{' '}
              và{' '}
              <Link to="/policies/van-chuyen" className="underline">
                chính sách vận chuyển
              </Link>
              .
            </li>
          </ul>
        )}
      </div>
    </section>
  )
}
