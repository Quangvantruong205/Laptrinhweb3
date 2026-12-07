import type { ReactNode } from 'react'
import { Breadcrumbs, type Crumb } from '@/shared/components/ui/Breadcrumbs'
import { CONTAINER } from '@/shared/components/ui/styles'
import { cn } from '@/shared/utils/cn'

export function StaticPage({
  crumbs,
  title,
  description,
  center,
  className,
  children,
}: {
  crumbs: Crumb[]
  title: string
  description?: ReactNode
  center?: boolean
  className?: string
  children: ReactNode
}) {
  return (
    <main className="flex-1 bg-page pb-16">
      <div className={cn(CONTAINER, className)}>
        <Breadcrumbs items={[{ label: 'Trang chủ', to: '/' }, ...crumbs]} />
        <header className={cn('mt-6 mb-8', center && 'text-center')}>
          <h1 className="text-[28px] leading-9 font-bold md:text-[40px] md:leading-[48px]">{title}</h1>
          {description && (
            <p className={cn('mt-3 max-w-2xl text-sm leading-6 text-[#5c5c5c] md:text-base', center && 'mx-auto')}>{description}</p>
          )}
        </header>
        {children}
      </div>
    </main>
  )
}

export function SectionHeading({ title, description, className }: { title: string; description?: string; className?: string }) {
  return (
    <div className={cn('mb-6', className)}>
      <h2 className="text-xl leading-8 font-bold md:text-[28px] md:leading-9">{title}</h2>
      {description && <p className="mt-1 text-sm text-[#707070] md:text-base">{description}</p>}
    </div>
  )
}
