import { useEffect, useRef, useState, type FormEvent } from 'react'
import { createPortal } from 'react-dom'
import { Link, useNavigate } from 'react-router'
import { useProducts } from '@/features/catalog/api/queries'
import { useCurrency } from '@/shared/context/CurrencyContext'
import { useDebouncedValue } from '@/shared/hooks/useDebouncedValue'
import { useLockBodyScroll } from '@/shared/hooks/useLockBodyScroll'
import { cn } from '@/shared/utils/cn'
import { ProductImage } from '@/shared/components/ui/ProductImage'
import { ArrowLeftIcon, CloseIcon, SearchIcon } from '../icons'
import { BUTTON_OUTLINE } from '../ui/styles'

const SUGGESTED_KEYWORDS = ['Áo thun', 'Sơ mi', 'Chân váy', 'Đầm', 'Quần jeans', 'Set bộ']
const RESULT_LIMIT = 5
const DEBOUNCE_MS = 250

export function SearchDrawer({ open, onClose }: { open: boolean; onClose: () => void }) {
  const [keyword, setKeyword] = useState('')
  const inputRef = useRef<HTMLInputElement>(null)
  const navigate = useNavigate()
  const { format } = useCurrency()
  useLockBodyScroll(open)

  useEffect(() => {
    if (!open) return
    inputRef.current?.focus()
    const onKeyDown = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [open, onClose])

  const query = useDebouncedValue(keyword.trim(), DEBOUNCE_MS)
  const search = useProducts({ keyword: query, size: RESULT_LIMIT }, { enabled: open && query !== '' })
  const results = keyword.trim() && query ? search.data : undefined

  const goToResults = (text: string) => {
    if (!text.trim()) return
    onClose()
    navigate(`/search?q=${encodeURIComponent(text.trim())}`)
  }

  const onSubmit = (e: FormEvent) => {
    e.preventDefault()
    goToResults(keyword)
  }

  return createPortal(
    <div aria-hidden={!open} className={cn('fixed inset-0 z-[1250]', !open && 'pointer-events-none')}>
      <div
        onClick={onClose}
        className={cn('absolute inset-0 bg-black/50 transition-opacity duration-200', open ? 'opacity-100' : 'opacity-0')}
      />
      <aside
        role="dialog"
        aria-modal="true"
        aria-label="Tìm kiếm sản phẩm"
        className={cn(
          'absolute inset-y-0 right-0 flex w-full max-w-[445px] flex-col bg-white px-6 pt-5 pb-6 transition-transform duration-300',
          open ? 'translate-x-0' : 'translate-x-full',
        )}
      >
        <button type="button" aria-label="Đóng tìm kiếm" onClick={onClose} className="mb-4 grid size-8 place-items-center rounded-full hover:bg-black/5">
          <ArrowLeftIcon className="size-5" />
        </button>

        <form role="search" onSubmit={onSubmit} className="flex h-10 items-center gap-2 rounded-2xl bg-[#f5f5f5] px-3">
          <SearchIcon className="size-5 shrink-0 text-[#9e9e9e]" />
          <input
            ref={inputRef}
            value={keyword}
            onChange={(e) => setKeyword(e.target.value)}
            placeholder="Tìm kiếm sản phẩm"
            aria-label="Từ khoá tìm kiếm"
            className="min-w-0 flex-1 bg-transparent text-sm outline-none placeholder:text-[#9e9e9e]"
          />
          {keyword && (
            <button type="button" aria-label="Xoá từ khoá" onClick={() => setKeyword('')} className="grid size-6 place-items-center text-[#707070]">
              <CloseIcon className="size-4" />
            </button>
          )}
        </form>

        <div className="mt-5 min-h-0 flex-1 overflow-y-auto">
          {search.isError && !results && keyword.trim() && (
            <p className="py-8 text-center text-sm text-[#707070]">Chưa tìm được sản phẩm, vui lòng thử lại.</p>
          )}

          {!results && !(search.isError && keyword.trim()) && (
            <>
              <p className="text-xs font-bold">Từ khóa được đề xuất</p>
              <div className="mt-3 flex flex-wrap gap-2">
                {SUGGESTED_KEYWORDS.map((word) => (
                  <button
                    key={word}
                    type="button"
                    onClick={() => setKeyword(word)}
                    className="rounded-2xl border-[0.8px] border-[#d9d9d9] px-3 py-1 text-xs text-[#434343] hover:border-[#434343]"
                  >
                    {word}
                  </button>
                ))}
              </div>
            </>
          )}

          {results && results.items.length === 0 && (
            <p className="py-8 text-center text-sm text-[#707070]">Không tìm thấy sản phẩm phù hợp với “{keyword}”.</p>
          )}

          {results && results.items.length > 0 && (
            <>
              <ul>
                {results.items.map((product) => (
                  <li key={product.id} className="border-b-[0.8px] border-[#ececec] last:border-0">
                    <Link to={`/products/${product.slug}`} onClick={onClose} className="flex items-center gap-4 py-3">
                      <ProductImage
                        url={product.image}
                        width={100}
                        className="h-[50px] w-12 shrink-0 rounded bg-[#f5f5f5] object-cover"
                      />
                      <span className="min-w-0">
                        <span className="line-clamp-2 text-xs leading-[18px]">{product.name}</span>
                        <span className="mt-0.5 block text-xs font-bold">{format(product.salePrice ?? product.price)}</span>
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
              {results.totalElements > results.items.length && (
                <div className="mt-4 flex justify-center">
                  <button type="button" onClick={() => goToResults(keyword)} className={cn(BUTTON_OUTLINE, 'h-8 w-36 rounded-[20px] font-normal')}>
                    Xem thêm
                  </button>
                </div>
              )}
            </>
          )}
        </div>
      </aside>
    </div>,
    document.body,
  )
}
