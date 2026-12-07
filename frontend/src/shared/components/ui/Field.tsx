import type { ReactNode } from 'react'
import { cn } from '@/shared/utils/cn'

export function Field({
  label,
  error,
  children,
  className,
}: {
  label: string
  error?: string
  children: ReactNode
  className?: string
}) {
  return (
    <label className={cn('flex flex-col gap-1.5', className)}>
      <span className="text-sm font-medium">{label}</span>
      {children}
      {error && <span className="text-xs text-sale">{error}</span>}
    </label>
  )
}

export function ChoiceCard({
  name,
  checked,
  onChange,
  title,
  description,
  aside,
}: {
  name: string
  checked: boolean
  onChange: () => void
  title: string
  description?: string
  aside?: ReactNode
}) {
  return (
    <label
      className={cn(
        'flex cursor-pointer items-center gap-3 rounded-2xl border-[0.8px] p-4 transition-colors',
        checked ? 'border-[#434343] bg-[#fafafa]' : 'border-[#e5e5e5] hover:border-[#bdbdbd]',
      )}
    >
      <input type="radio" name={name} checked={checked} onChange={onChange} className="size-4 accent-[#434343]" />
      <span className="min-w-0 flex-1">
        <span className="block text-sm font-semibold">{title}</span>
        {description && <span className="mt-0.5 block text-xs text-[#707070]">{description}</span>}
      </span>
      {aside && <span className="shrink-0 text-sm font-semibold">{aside}</span>}
    </label>
  )
}
