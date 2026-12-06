import { cn } from '@/shared/utils/cn'
import { responsiveImage } from '@/shared/utils/image'

interface BannerImageProps {
  src: string
  sizes?: string
  priority?: boolean
  className?: string
}

export function BannerImage({ src, sizes = '100vw', priority = false, className }: BannerImageProps) {
  const image = responsiveImage(src, 1920)
  return (
    <img
      src={image.src}
      srcSet={image.srcSet}
      sizes={sizes}
      alt=""
      draggable={false}
      loading={priority ? 'eager' : 'lazy'}
      fetchPriority={priority ? 'high' : 'auto'}
      className={cn('absolute inset-0 size-full object-cover', className)}
    />
  )
}
