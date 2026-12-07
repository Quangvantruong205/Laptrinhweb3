import { cn } from '@/shared/utils/cn'
import { ChevronLeftIcon, ChevronRightIcon } from '../icons'

type PageToken = number | 'gap-start' | 'gap-end'

function pageTokens(current: number, total: number): PageToken[] {
  if (total <= 7) return Array.from({ length: total }, (_, i) => i + 1)
  if (current <= 4) return [1, 2, 3, 4, 5, 'gap-end', total]
  if (current >= total - 3) return [1, 'gap-start', total - 4, total - 3, total - 2, total - 1, total]
  return [1, 'gap-start', current - 1, current, current + 1, 'gap-end', total]
}

const ITEM = 'grid size-8 place-items-center rounded-lg text-sm transition-colors'

export function Pagination({
  page,
  totalPages,
  onChange,
}: {
  page: number
  totalPages: number
  onChange: (page: number) => void
}) {
  if (totalPages <= 1) return null

  return (
    <nav aria-label="Phân trang" className="mt-8 flex justify-center">
      <ul className="flex flex-wrap items-center gap-y-2">
        <li className="mx-[3px]">
          <button
            type="button"
            aria-label="Trang trước"
            disabled={page <= 1}
            onClick={() => onChange(page - 1)}
            className={cn(ITEM, 'text-[#141414] hover:bg-black/4 disabled:opacity-38')}
          >
            <ChevronLeftIcon strokeWidth={1.5} className="size-5" />
          </button>
        </li>
        {pageTokens(page, totalPages).map((token) => (
          <li key={token} className="mx-[3px]">
            {typeof token === 'number' ? (
              <button
                type="button"
                aria-current={token === page ? 'page' : undefined}
                onClick={() => onChange(token)}
                className={cn(
                  ITEM,
                  token === page ? 'bg-[#434343] text-white' : 'bg-white text-[#141414] hover:bg-black/4',
                )}
              >
                {token}
              </button>
            ) : (
              <span className={cn(ITEM, 'text-[#141414]')}>…</span>
            )}
          </li>
        ))}
        <li className="mx-[3px]">
          <button
            type="button"
            aria-label="Trang sau"
            disabled={page >= totalPages}
            onClick={() => onChange(page + 1)}
            className={cn(ITEM, 'text-[#141414] hover:bg-black/4 disabled:opacity-38')}
          >
            <ChevronRightIcon strokeWidth={1.5} className="size-5" />
          </button>
        </li>
      </ul>
    </nav>
  )
}
