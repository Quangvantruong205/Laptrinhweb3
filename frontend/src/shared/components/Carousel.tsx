import { Link } from 'react-router'
import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react'
import { useIsDesktop } from '@/shared/hooks/useMediaQuery'
import { cn } from '@/shared/utils/cn'
import { ChevronLeftIcon, ChevronRightIcon } from './icons'

export type ArtVariant = 'desktop' | 'mobile'

export interface CarouselSlide {
  id: string
  label: string
  href?: string
  render: (variant: ArtVariant, isFirst: boolean) => ReactNode
}

interface CarouselProps {
  slides: CarouselSlide[]
  ratio?: string
  mobileRatio?: string
  interval?: number
  className?: string
}

const SWIPE_THRESHOLD = 40

export function Carousel({
  slides,
  ratio = '1920 / 800',
  mobileRatio = '1 / 1',
  interval = 5000,
  className,
}: CarouselProps) {
  const isDesktop = useIsDesktop()
  const [index, setIndex] = useState(0)
  const [paused, setPaused] = useState(false)
  const touchStartX = useRef<number | null>(null)
  const count = slides.length
  const hasControls = count > 1

  const go = useCallback((next: number) => setIndex(((next % count) + count) % count), [count])

  useEffect(() => {
    if (!hasControls || paused) return
    const timer = window.setTimeout(() => go(index + 1), interval)
    return () => window.clearTimeout(timer)
  }, [hasControls, paused, index, interval, go])

  const variant: ArtVariant = isDesktop ? 'desktop' : 'mobile'

  return (
    <div
      role="region"
      aria-roledescription="carousel"
      aria-label={slides[0]?.label}
      className={cn('@container relative overflow-hidden', className)}
      // 100vw để tràn hết bề ngang; khung cha cắt phần tràn
      style={{ width: '100vw', marginLeft: 'calc(50% - 50vw)', aspectRatio: isDesktop ? ratio : mobileRatio }}
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onTouchStart={(e) => {
        touchStartX.current = e.touches[0]?.clientX ?? null
      }}
      onTouchEnd={(e) => {
        const start = touchStartX.current
        const end = e.changedTouches[0]?.clientX
        touchStartX.current = null
        if (!hasControls || start == null || end == null) return
        const dx = end - start
        if (Math.abs(dx) > SWIPE_THRESHOLD) go(index + (dx < 0 ? 1 : -1))
      }}
    >
      {slides.map((slide, i) => {
        const active = i === index
        const content = slide.render(variant, i === 0)
        return (
          <div
            key={slide.id}
            role="group"
            aria-roledescription="slide"
            aria-label={`${i + 1} / ${count}: ${slide.label}`}
            aria-hidden={!active}
            className={cn(
              'absolute inset-0 transition-opacity duration-500',
              active ? 'z-[1] opacity-100' : 'pointer-events-none opacity-0',
            )}
          >
            {slide.href ? (
              <Link to={slide.href} tabIndex={active ? 0 : -1} aria-label={slide.label} className="absolute inset-0 block">
                {content}
              </Link>
            ) : (
              content
            )}
          </div>
        )
      })}

      {hasControls && (
        <>
          <button
            type="button"
            aria-label="Slide trước"
            onClick={() => go(index - 1)}
            className="absolute top-1/2 left-2 z-[3] grid size-9 -translate-y-1/2 place-items-center rounded-full bg-black/40 text-white transition-colors duration-200 hover:bg-black/60 md:left-4 md:size-12"
          >
            <ChevronLeftIcon className="size-[18px] md:size-6" />
          </button>
          <button
            type="button"
            aria-label="Slide tiếp theo"
            onClick={() => go(index + 1)}
            className="absolute top-1/2 right-2 z-[3] grid size-9 -translate-y-1/2 place-items-center rounded-full bg-black/40 text-white transition-colors duration-200 hover:bg-black/60 md:right-4 md:size-12"
          >
            <ChevronRightIcon className="size-[18px] md:size-6" />
          </button>
          <div className="absolute bottom-5 left-1/2 z-[2] flex -translate-x-1/2 gap-2">
            {slides.map((slide, i) => (
              <button
                key={slide.id}
                type="button"
                aria-label={`Tới slide ${i + 1}`}
                aria-current={i === index}
                onClick={() => go(i)}
                className={cn(
                  'size-3 rounded-full transition-all duration-300',
                  i === index ? 'scale-[1.2] bg-white' : 'bg-white/50',
                )}
              />
            ))}
          </div>
        </>
      )}
    </div>
  )
}
