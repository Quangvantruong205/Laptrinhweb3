import type { ReactNode } from 'react'
import { BagIcon } from '../icons'

export function EmptyState({
  title,
  description,
  action,
  icon,
}: {
  title: string
  description?: string
  action?: ReactNode
  icon?: ReactNode
}) {
  return (
    <div className="flex flex-col items-center justify-center px-4 py-16 text-center">
      <div className="mb-4 grid size-24 place-items-center rounded-full bg-[#f6f6f6] text-[#434343]">
        {icon ?? <BagIcon className="size-10" />}
      </div>
      <p className="text-base font-bold">{title}</p>
      {description && <p className="mt-1 max-w-[420px] text-sm text-[#707070]">{description}</p>}
      {action && <div className="mt-6">{action}</div>}
    </div>
  )
}
