import { useId, useState, type ReactNode } from 'react'
import { ChevronDownIcon } from '@/shared/components/icons'
import { useCurrency } from '@/shared/context/CurrencyContext'
import { cn } from '@/shared/utils/cn'
import { COLOR_FILTERS, PRICE_FILTERS, SIZE_FILTERS, toggleValue, type ListFilters } from '../filters'

type FilterPatch = Partial<Record<'colors' | 'sizes' | 'price', string | undefined>>

const CHIP =
  'flex h-9 items-center rounded-[32px] border-[0.8px] px-3 text-sm transition-colors hover:border-black disabled:opacity-40'

export function ProductFilters({
  filters,
  onChange,
  children,
}: {
  filters: ListFilters
  onChange: (patch: FilterPatch) => void
  children?: ReactNode
}) {
  const { format } = useCurrency()
  const [open, setOpen] = useState(false)
  const panelId = useId()
  const count = filters.colors.length + filters.sizes.length + (filters.price ? 1 : 0)
  const setList = (key: 'colors' | 'sizes', values: string[]) => onChange({ [key]: values.join(',') || undefined })

  const priceLabel = ({ min, max }: { min?: number; max?: number }) => {
    if (min == null) return `Dưới ${format((max ?? 0) + 1)}`
    if (max == null) return `Từ ${format(min)}`
    return `${format(min)} – ${format(max + 1)}`
  }

  return (
    <>
      <div className="my-6 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <button
            type="button"
            aria-expanded={open}
            aria-controls={panelId}
            onClick={() => setOpen((v) => !v)}
            className={cn(CHIP, 'gap-1 border-black font-semibold')}
          >
            Bộ lọc{count > 0 && ` (${count})`}
            <ChevronDownIcon className={cn('size-5 transition-transform', open && 'rotate-180')} />
          </button>
          {count > 0 && (
            <button
              type="button"
              onClick={() => onChange({ colors: undefined, sizes: undefined, price: undefined })}
              className="text-sm underline underline-offset-2"
            >
              Xoá bộ lọc
            </button>
          )}
        </div>
        {children}
      </div>

      <div id={panelId} hidden={!open} className="mb-6 grid gap-6 rounded-2xl border-[0.8px] border-[#ececec] p-4 md:grid-cols-3 md:p-6">
        <fieldset>
          <legend className="mb-3 text-sm font-semibold">Màu sắc</legend>
          <div className="flex flex-wrap gap-2">
            {COLOR_FILTERS.map((color) => {
              const active = filters.colors.includes(color.name)
              return (
                <button
                  key={color.name}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setList('colors', toggleValue(filters.colors, color.name))}
                  className={cn(CHIP, 'gap-2', active ? 'border-black font-bold' : 'border-[#d9d9d9]')}
                >
                  <span aria-hidden="true" className="size-4 rounded-full border-[0.8px] border-black/15" style={{ backgroundColor: color.hex }} />
                  {color.name}
                </button>
              )
            })}
          </div>
        </fieldset>

        <fieldset>
          <legend className="mb-3 text-sm font-semibold">Size</legend>
          <div className="flex flex-wrap gap-2">
            {SIZE_FILTERS.map((size) => {
              const active = filters.sizes.includes(size)
              return (
                <button
                  key={size}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setList('sizes', toggleValue(filters.sizes, size))}
                  className={cn(CHIP, 'min-w-12 justify-center', active ? 'border-black font-bold' : 'border-[#d9d9d9]')}
                >
                  {size}
                </button>
              )
            })}
          </div>
        </fieldset>

        <fieldset>
          <legend className="mb-3 text-sm font-semibold">Khoảng giá</legend>
          <div className="flex flex-wrap gap-2">
            {PRICE_FILTERS.map((range) => {
              const active = filters.price === range.key
              return (
                <button
                  key={range.key}
                  type="button"
                  aria-pressed={active}
                  onClick={() => onChange({ price: active ? undefined : range.key })}
                  className={cn(CHIP, active ? 'border-black font-bold' : 'border-[#d9d9d9]')}
                >
                  {priceLabel(range)}
                </button>
              )
            })}
          </div>
        </fieldset>
      </div>
    </>
  )
}
