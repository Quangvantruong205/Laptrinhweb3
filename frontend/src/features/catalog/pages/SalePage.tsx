import { useFlashSale } from '@/features/flash-sale/api/flashSaleApi'
import { FlashSaleBlock } from '@/features/flash-sale/components/FlashSaleBlock'
import { SaleEmptyState } from '@/features/static-pages/home/components/SaleEmptyState'
import { HOME_CONTENT } from '@/features/static-pages/home/data'
import { SaleTagIcon } from '@/shared/components/icons'
import { useDocumentTitle } from '@/shared/hooks/useDocumentTitle'
import { useProducts } from '../api/queries'
import { ProductResults } from '../components/ProductResults'
import { SortSelect } from '../components/SortSelect'
import { useListParams } from '../hooks/useListParams'

export function SalePage() {
  const { page, sort, update } = useListParams()
  const products = useProducts({ onSale: true, sort, page: page - 1 })
  const flashSale = useFlashSale()
  const campaign = flashSale.data
  const saleTotal = products.data?.totalElements

  useDocumentTitle('Sale')

  return (
    <main className="flex-1 bg-white">
      <div className="mx-auto max-w-[1232px] px-4 pt-6 pb-12">
        <div className="flex items-center gap-4">
          <SaleTagIcon className="size-8" />
          <h1 className="mb-1.5 text-[40px] leading-[1.15] font-bold md:text-5xl">Sale</h1>
        </div>
        {saleTotal != null && saleTotal > 0 && <SortSelect value={sort} onChange={(value) => update({ sort: value })} />}

        {campaign && (
          <div className="mt-6">
            <FlashSaleBlock campaign={campaign} onEnd={flashSale.refetch} />
          </div>
        )}

        {saleTotal === 0 ? (
          !campaign && !flashSale.isPending && <SaleEmptyState image={HOME_CONTENT.saleEmptyImage} />
        ) : (
          <section aria-label="Sản phẩm giảm giá" className={campaign ? 'mt-10' : undefined}>
            <ProductResults
              data={products.data}
              loading={products.isPending || products.isPlaceholderData}
              error={products.error}
              onRetry={() => products.refetch()}
              page={page}
              onPageChange={(next) => update({ page: next })}
              empty={null}
            />
          </section>
        )}
      </div>
    </main>
  )
}
