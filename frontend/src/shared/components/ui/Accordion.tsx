import { useId, type ReactNode } from 'react'
import { cn } from '@/shared/utils/cn'
import { ChevronDownIcon } from '../icons'

export function AccordionItem({
  title,
  open,
  onToggle,
  children,
  className,
}: {
  title: ReactNode
  open: boolean
  onToggle: () => void
  children: ReactNode
  className?: string
}) {
  const id = useId()
  return (
    <div className={cn('border-b-[0.8px] border-[#e7e7e7] last:border-b-0', className)}>
      <h3>
        <button
          type="button"
          aria-expanded={open}
          aria-controls={id}
          onClick={onToggle}
          className="flex w-full items-center justify-between gap-4 py-4 text-left text-sm font-semibold md:text-base"
        >
          <span className="min-w-0">{title}</span>
          <ChevronDownIcon className={cn('size-5 shrink-0 transition-transform duration-300', open && 'rotate-180')} />
        </button>
      </h3>
      <div
        id={id}
        role="region"
        inert={!open}
        className={cn('grid transition-[grid-template-rows] duration-300', open ? 'grid-rows-[1fr]' : 'grid-rows-[0fr]')}
      >
        <div className="overflow-hidden">
          <div className="pb-4 text-sm leading-6 text-[#434343]">{children}</div>
        </div>
      </div>
    </div>
  )
}
