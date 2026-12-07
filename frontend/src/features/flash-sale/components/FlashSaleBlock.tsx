import { useEffect } from 'react'
import { ProductCard } from '@/features/catalog/components/ProductCard'
import { BoltIcon } from '@/shared/components/icons'
import { cn } from '@/shared/utils/cn'
import type { FlashSaleCampaign, FlashSaleItem } from '../api/flashSaleApi'
import { pad2, useCountdown } from '../useCountdown'

/** `onEnd` chạy khi đếm ngược về 0 (chiến dịch bắt đầu hoặc kết thúc) để tải lại trạng thái. */
export function FlashSaleBlock({ campaign, onEnd }: { campaign: FlashSaleCampaign; onEnd: () => void }) {
  const active = campaign.status === 'ACTIVE'
  const countdown = useCountdown(active ? campaign.endsAt : campaign.startsAt)
  const ended = countdown.remaining === 0

  useEffect(() => {
    if (ended) onEnd()
  }, [ended, onEnd])

  return (
    <section
      aria-labelledby="flash-sale-title"
      className="rounded-3xl bg-[linear-gradient(135deg,#fdeee9_0%,#fff7f3_55%,#fdf2f2_100%)] p-4 shadow-[0_8px_24px_rgba(225,37,27,0.06)] md:p-6"
    >
      <div className="flex flex-col gap-4 md:flex-row md:items-start md:justify-between">
        <div>
          <div className="flex flex-wrap items-center gap-3">
            <h2 id="flash-sale-title" className="flex items-center gap-2 text-2xl font-bold md:text-[30px] md:leading-[38px]">
              <BoltIcon className="size-7 text-[#e1251b]" />
              {active ? 'Flash Sale đang diễn ra' : 'Flash Sale sắp diễn ra'}
            </h2>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[#ffe1dc] px-2.5 py-1 text-[10px] font-bold tracking-wide text-[#e1251b] uppercase">
              <span className={cn('size-1.5 rounded-full bg-[#e1251b]', active && 'animate-pulse')} />
              {active ? 'Đang diễn ra' : 'Sắp diễn ra'} · Flash Sale
            </span>
          </div>
          <p className="mt-2 text-sm text-[#434343]">
            Giảm đến 30% cho các mẫu bán chạy. Số lượng mỗi sản phẩm có hạn, mỗi khách mua tối đa 2 sản phẩm.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <span className="text-sm text-[#434343]">{active ? 'Kết thúc sau' : 'Bắt đầu sau'}</span>
          <div className="flex items-center gap-1.5" aria-live="off">
            {[countdown.hours, countdown.minutes, countdown.seconds].map((value, i) => (
              <span key={i} className="flex items-center gap-1.5">
                {i > 0 && <span className="font-bold text-[#202020]">:</span>}
                <span className="grid h-9 min-w-9 place-items-center rounded-lg bg-[#202020] px-1.5 text-base font-bold text-white tabular-nums">
                  {pad2(value)}
                </span>
              </span>
            ))}
          </div>
        </div>
      </div>

      <ul className="mt-6 grid grid-cols-2 gap-3 md:gap-6 lg:grid-cols-4">
        {campaign.items.map((item) => (
          <li key={item.product.id} className="min-w-0">
            <ProductCard
              product={active ? { ...item.product, salePrice: item.flashPrice } : item.product}
              footer={<FlashProgress item={item} active={active} />}
            />
          </li>
        ))}
      </ul>
    </section>
  )
}

function FlashProgress({ item, active }: { item: FlashSaleItem; active: boolean }) {
  const percent = Math.round((item.sold / item.quota) * 100)
  return (
    <div className="mt-2 mb-1 md:mt-3">
      <div className="relative h-5 overflow-hidden rounded-full bg-[#ffd9d3]">
        <div
          className="absolute inset-y-0 left-0 rounded-full bg-[linear-gradient(90deg,#ff7a59,#e1251b)]"
          style={{ width: `${active ? Math.max(percent, 8) : 0}%` }}
        />
        <span className="relative z-[1] grid h-full place-items-center text-[11px] font-semibold text-white [text-shadow:0_1px_2px_rgba(0,0,0,0.25)]">
          {active ? `Đã bán ${item.sold}/${item.quota}` : `Giá sốc chỉ còn ${new Intl.NumberFormat('vi-VN').format(item.flashPrice)}₫`}
        </span>
      </div>
    </div>
  )
}
