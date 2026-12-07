import { ChevronDownIcon, SortIcon } from '@/shared/components/icons'
import { cn } from '@/shared/utils/cn'
import type { ProductSort } from '../api/catalogApi'
import { parseSort, SORT_OPTIONS } from '../sort'

export function SortSelect({
  value,
  onChange,
  className = 'my-6',
}: {
  value: ProductSort
  onChange: (value: ProductSort) => void
  className?: string
}) {
  return (
    <div className={cn('flex items-center gap-4', className)}>
      <SortIcon className="size-6 shrink-0" />
      <label htmlFor="product-sort" className="text-sm">
        Sắp xếp theo
      </label>
      <div className="relative">
        <select
          id="product-sort"
          value={value}
          onChange={(e) => onChange(parseSort(e.target.value))}
          className="h-[34px] appearance-none rounded-2xl border-[0.8px] border-[rgba(67,67,67,0.7)] bg-white py-2 pr-9 pl-3 text-xs font-medium text-[#434343] outline-none focus-visible:border-[#141414]"
        >
          {SORT_OPTIONS.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
        <ChevronDownIcon className="pointer-events-none absolute top-1/2 right-2 size-5 -translate-y-1/2 text-[#434343]" />
      </div>
    </div>
  )
}
