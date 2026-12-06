import type { ReactNode } from 'react'

export function BannerSlot({ children }: { children: ReactNode }) {
  return <section className="overflow-x-clip py-2 md:py-4">{children}</section>
}
