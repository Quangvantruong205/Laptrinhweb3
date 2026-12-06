import type { CSSProperties, ReactNode } from 'react'
import type { ArtVariant } from '@/shared/components/Carousel'
import { SITE } from '@/shared/config/site'
import { cn } from '@/shared/utils/cn'
import { sizedImage, unsplash } from '@/shared/utils/image'

// Kích thước dùng cqw nên khung chứa phải có class @container

export type { ArtVariant }

export interface ArtProps {
  variant: ArtVariant
  priority?: boolean
}

export const cq = (n: number) => `${n}cqw`

interface ArtImageProps {
  id: string
  width: number
  priority?: boolean
  position?: string
  className?: string
}

export function ArtImage({ id, width, priority = false, position = 'center', className }: ArtImageProps) {
  return (
    <img
      src={sizedImage(unsplash(id), width)}
      alt=""
      draggable={false}
      loading={priority ? 'eager' : 'lazy'}
      fetchPriority={priority ? 'high' : 'auto'}
      className={cn('size-full object-cover', className)}
      style={{ objectPosition: position }}
    />
  )
}

export function BrandMark({ style, className }: { style?: CSSProperties; className?: string }) {
  return (
    <span
      className={cn('absolute font-display font-bold tracking-[0.2em] whitespace-nowrap', className)}
      style={style}
    >
      {SITE.brandName}
    </span>
  )
}

export function ArtButton({
  children,
  className,
  style,
}: {
  children: ReactNode
  className?: string
  style?: CSSProperties
}) {
  return (
    <span
      className={cn('inline-flex items-center justify-center rounded-full font-semibold whitespace-nowrap', className)}
      style={style}
    >
      {children}
    </span>
  )
}
