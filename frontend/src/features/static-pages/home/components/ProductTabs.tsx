import { Link } from 'react-router'
import { useId, useState } from 'react'
import { ProductGrid } from '@/features/catalog/components/ProductGrid'
import { ProductGridSkeleton } from '@/features/catalog/components/ProductResults'
import { ArrowRightIcon } from '@/shared/components/icons'
import { cn } from '@/shared/utils/cn'
import type { HomeSection } from '../useHomeProducts'
import { SaleEmptyState } from './SaleEmptyState'
import { BOX_CONTAINER, TABS_BOX } from './sectionBox'

type TabKey = 'new' | 'best' | 'sale'

const TABS: { key: TabKey; label: string }[] = [
  { key: 'new', label: 'NEW ARRIVALS' },
  { key: 'best', label: 'Best Seller' },
  { key: 'sale', label: 'ON SALE' },
]

const VIEW_ALL_HREF: Record<TabKey, string> = {
  new: '/products?sort=newest',
  best: '/products?sort=best-seller',
  sale: '/sale',
}

interface ProductTabsProps {
  newArrivals: HomeSection
  bestSellers: HomeSection
  onSale: HomeSection
  saleEmptyImage?: string
}

export function ProductTabs({ newArrivals, bestSellers, onSale, saleEmptyImage }: ProductTabsProps) {
  const [tab, setTab] = useState<TabKey>('new')
  const baseId = useId()
  const { products, loading } = tab === 'new' ? newArrivals : tab === 'best' ? bestSellers : onSale

  return (
    <section className="my-4 md:my-8">
      <div className={TABS_BOX}>
        <div className={BOX_CONTAINER}>
          <div role="tablist" aria-label="Danh sách sản phẩm" className="mb-4 flex justify-between">
            {TABS.map((item) => {
              const selected = item.key === tab
              return (
                <button
                  key={item.key}
                  id={`${baseId}-tab-${item.key}`}
                  type="button"
                  role="tab"
                  aria-selected={selected}
                  aria-controls={`${baseId}-panel`}
                  onClick={() => setTab(item.key)}
                  className={cn(
                    'tab-underline text-sm leading-8 md:text-[22px]',
                    selected ? 'font-bold text-black' : 'font-normal text-black/50',
                  )}
                >
                  {item.label}
                </button>
              )
            })}
          </div>

          <div id={`${baseId}-panel`} role="tabpanel" aria-labelledby={`${baseId}-tab-${tab}`}>
            {products.length > 0 ? (
              <>
                <ProductGrid products={products} className="gap-2 md:gap-6" />
                <Link
                  to={VIEW_ALL_HREF[tab]}
                  className="mx-auto mt-6 flex h-10 w-full max-w-[220px] items-center md:mt-12 md:max-w-[328px] justify-center gap-2 rounded-2xl border-[0.8px] border-[#434343] px-3 py-2 text-sm text-[#434343] transition-colors hover:border-[#141414] hover:bg-[rgba(20,20,20,0.04)]"
                >
                  Xem tất cả
                  <ArrowRightIcon className="size-6" />
                </Link>
              </>
            ) : loading ? (
              <ProductGridSkeleton count={4} />
            ) : (
              <SaleEmptyState image={saleEmptyImage} />
            )}
          </div>
        </div>
      </div>
    </section>
  )
}
