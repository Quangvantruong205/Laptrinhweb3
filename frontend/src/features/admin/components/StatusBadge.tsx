import type { ReactNode } from 'react'
import { cn } from '@/shared/utils/cn'

export type BadgeTone = 'green' | 'amber' | 'red' | 'gray' | 'blue'

const TONES: Record<BadgeTone, string> = {
  green: 'bg-[#e8f6ee] text-[#1d7a46]',
  amber: 'bg-[#fff4e0] text-[#9a5b00]',
  red: 'bg-[#ffecec] text-[#c0262d]',
  gray: 'bg-[#f0f0f0] text-[#5c5c5c]',
  blue: 'bg-[#e9f0ff] text-[#2450b8]',
}

export function StatusBadge({ tone, children }: { tone: BadgeTone; children: ReactNode }) {
  return (
    <span className={cn('inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold whitespace-nowrap', TONES[tone])}>
      {children}
    </span>
  )
}
