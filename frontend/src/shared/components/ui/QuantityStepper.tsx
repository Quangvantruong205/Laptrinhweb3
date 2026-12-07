import { MinusIcon, PlusIcon } from '../icons'

const STEP_BUTTON =
  'grid h-6 w-8 place-items-center rounded-lg text-black transition-colors hover:bg-black/5 disabled:cursor-not-allowed disabled:opacity-30'

export function QuantityStepper({
  value,
  max,
  min = 1,
  onChange,
}: {
  value: number
  max: number
  min?: number
  onChange: (value: number) => void
}) {
  return (
    <div className="flex items-center gap-4">
      <button type="button" aria-label="Giảm số lượng" disabled={value <= min} onClick={() => onChange(value - 1)} className={STEP_BUTTON}>
        <MinusIcon className="size-4" />
      </button>
      <span
        aria-live="polite"
        className="grid h-6 w-12 place-items-center rounded-2xl border-[0.8px] border-black bg-white text-sm"
      >
        {value}
      </span>
      <button type="button" aria-label="Tăng số lượng" disabled={value >= max} onClick={() => onChange(value + 1)} className={STEP_BUTTON}>
        <PlusIcon className="size-4" />
      </button>
    </div>
  )
}
