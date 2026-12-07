import { Link } from 'react-router'
import { useCallback, useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import type { CarouselSlide } from '@/shared/components/Carousel'
import { useIsDesktop } from '@/shared/hooks/useMediaQuery'
import { useLockBodyScroll } from '@/shared/hooks/useLockBodyScroll'

const STORAGE_KEY = 'fs-home-popup-dismissed'
const ART_RATIO = 573 / 736

export function PopupBanner({ banner }: { banner: CarouselSlide }) {
  const [open, setOpen] = useState(false)
  const isDesktop = useIsDesktop()
  useLockBodyScroll(open)

  useEffect(() => {
    if (sessionStorage.getItem(STORAGE_KEY)) return
    const timer = window.setTimeout(() => setOpen(true), 600)
    return () => window.clearTimeout(timer)
  }, [])

  const close = useCallback(() => {
    setOpen(false)
    sessionStorage.setItem(STORAGE_KEY, '1')
  }, [])

  useEffect(() => {
    if (!open) return
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') close()
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [open, close])

  if (!open) return null

  const width = isDesktop
    ? `min(600px, calc(100vw - 32px), calc((100dvh - 32px) * ${ART_RATIO}))`
    : `min(340px, calc(100vw - 32px), calc(72dvh * ${ART_RATIO}))`

  return createPortal(
    <div
      role="presentation"
      onClick={close}
      className="fixed inset-0 z-[9999] grid animate-fade-in place-items-center bg-[rgba(15,18,24,0.62)] p-4"
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={banner.label}
        className="relative animate-scale-in"
        style={{ width }}
        onClick={(e) => e.stopPropagation()}
      >
        <Link
          to={banner.href ?? '/'}
          onClick={close}
          className="@container relative block aspect-[573/736] overflow-hidden"
        >
          {banner.render(isDesktop ? 'desktop' : 'mobile', true)}
        </Link>
        <button
          type="button"
          aria-label="Đóng"
          onClick={close}
          className="absolute top-1.5 right-1.5 grid size-7 place-items-center rounded-full bg-[rgba(20,22,25,0.75)] text-lg leading-none text-white transition-[background-color,transform] duration-200 hover:scale-[1.08] hover:bg-[rgba(20,22,25,0.9)] md:top-2 md:right-2 md:size-8 md:text-[22px]"
        >
          ×
        </button>
      </div>
    </div>,
    document.body,
  )
}
