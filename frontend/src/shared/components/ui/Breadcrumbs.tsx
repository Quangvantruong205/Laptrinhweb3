import { Link } from 'react-router'
import { cn } from '@/shared/utils/cn'
import { ChevronRightIcon } from '../icons'

export interface Crumb {
  label: string
  to?: string
}

export function Breadcrumbs({ items, className }: { items: Crumb[]; className?: string }) {
  return (
    <nav aria-label="Breadcrumb" className={cn('pt-6', className)}>
      <ol className="flex flex-wrap items-center text-sm leading-5 text-black">
        {items.map((item, i) => {
          const last = i === items.length - 1
          return (
            <li key={`${item.label}-${i}`} className="flex min-w-0 items-center">
              {i > 0 && <ChevronRightIcon strokeWidth={1.5} className="mx-2 size-6 shrink-0" />}
              {item.to && !last ? (
                <Link to={item.to} className="hover:underline">
                  {item.label}
                </Link>
              ) : (
                <span aria-current={last ? 'page' : undefined} className="line-clamp-1">
                  {item.label}
                </span>
              )}
            </li>
          )
        })}
      </ol>
    </nav>
  )
}
