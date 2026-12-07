import { useState, type FormEvent } from 'react'
import { SearchIcon } from '@/shared/components/icons'
import { Breadcrumbs } from '@/shared/components/ui/Breadcrumbs'
import { EmptyState } from '@/shared/components/ui/EmptyState'
import { BUTTON_SOLID } from '@/shared/components/ui/styles'
import { useDocumentTitle } from '@/shared/hooks/useDocumentTitle'
import { useProducts } from '../api/queries'
import { ProductResults } from '../components/ProductResults'
import { SortSelect } from '../components/SortSelect'
import { useListParams } from '../hooks/useListParams'

export function SearchPage() {
  const { params, page, sort, update } = useListParams()
  const keyword = params.get('q')?.trim() ?? ''
  const [draft, setDraft] = useState(keyword)
  // Đồng bộ ô nhập khi từ khoá đổi từ bên ngoài (SearchDrawer, nút Back)
  const [syncedKeyword, setSyncedKeyword] = useState(keyword)
  if (syncedKeyword !== keyword) {
    setSyncedKeyword(keyword)
    setDraft(keyword)
  }

  const products = useProducts({ keyword, sort, page: page - 1 }, { enabled: keyword !== '' })
  const data = keyword ? products.data : undefined

  useDocumentTitle(keyword ? `Tìm kiếm “${keyword}”` : 'Tìm kiếm')

  const onSubmit = (e: FormEvent) => {
    e.preventDefault()
    update({ q: draft.trim() || undefined })
  }

  return (
    <main className="flex-1 bg-white">
      <div className="mx-auto max-w-[1280px] px-4">
        <Breadcrumbs items={[{ label: 'Trang chủ', to: '/' }, { label: 'Tìm kiếm' }]} />
      </div>

      <section className="mx-auto max-w-[1280px] px-4 py-8">
        <h1 className="text-2xl font-bold md:text-[32px] md:leading-10">
          {keyword ? (
            <>
              Kết quả tìm kiếm cho “<span className="break-words">{keyword}</span>”
            </>
          ) : (
            'Tìm kiếm sản phẩm'
          )}
        </h1>
        {data && keyword && <p className="mt-2 text-sm text-[#707070]">Tìm thấy {data.totalElements} sản phẩm</p>}

        <form role="search" onSubmit={onSubmit} className="mt-6 flex max-w-xl gap-3">
          <label className="flex h-12 min-w-0 flex-1 items-center gap-2 rounded-2xl bg-[#f5f5f5] px-4">
            <SearchIcon className="size-5 shrink-0 text-[#9e9e9e]" />
            <input
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              placeholder="Nhập tên sản phẩm"
              aria-label="Từ khoá tìm kiếm"
              className="min-w-0 flex-1 bg-transparent text-sm outline-none"
            />
          </label>
          <button type="submit" className={`${BUTTON_SOLID} h-12 px-6`}>
            Tìm kiếm
          </button>
        </form>

        {keyword && (
          <>
            <SortSelect value={sort} onChange={(value) => update({ sort: value })} />
            <ProductResults
              data={data}
              loading={products.isPending || products.isPlaceholderData}
              error={products.error}
              onRetry={() => products.refetch()}
              page={page}
              onPageChange={(next) => update({ page: next })}
              empty={
                <EmptyState
                  icon={<SearchIcon className="size-10" />}
                  title="Không tìm thấy sản phẩm phù hợp"
                  description="Thử lại với từ khoá ngắn hơn hoặc không dấu, ví dụ: “ao thun”, “chan vay”."
                />
              }
            />
          </>
        )}
      </section>
    </main>
  )
}
