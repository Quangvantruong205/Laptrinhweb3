import { useState } from 'react'
import { ChevronDownIcon, ChevronLeftIcon, ChevronRightIcon, HeartIcon, ZoomIcon } from '@/shared/components/icons'
import { Modal } from '@/shared/components/ui/Modal'
import { ProductImage } from '@/shared/components/ui/ProductImage'
import { useToast } from '@/shared/context/ToastContext'
import { cn } from '@/shared/utils/cn'

const VISIBLE_THUMBS = 4

export function ProductGallery({
  name,
  images,
  activeImage,
  onSelect,
}: {
  name: string
  images: string[]
  activeImage: string
  onSelect: (image: string) => void
}) {
  const [offset, setOffset] = useState(0)
  const [zoomOpen, setZoomOpen] = useState(false)
  const [liked, setLiked] = useState(false)
  const notify = useToast()
  const index = Math.max(images.indexOf(activeImage), 0)
  const maxOffset = Math.max(images.length - VISIBLE_THUMBS, 0)

  const step = (delta: number) => {
    if (images.length === 0) return
    const next = images[(index + delta + images.length) % images.length]
    onSelect(next)
  }

  const toggleLike = () => {
    setLiked((v) => !v)
    notify(liked ? 'Đã bỏ khỏi danh sách yêu thích' : 'Đã thêm vào danh sách yêu thích')
  }

  return (
    <div className="w-full lg:w-[660px] lg:shrink-0">
      <div className="flex flex-col gap-4 lg:flex-row lg:gap-8">
        <div className="relative aspect-square w-full overflow-hidden rounded-lg bg-[#f6f6f6] lg:size-[540px]">
          <ProductImage url={activeImage} width={1000} sizes="(min-width: 1024px) 540px, 100vw" alt={name} className="size-full object-cover" />
          <button
            type="button"
            aria-label="Phóng to ảnh"
            onClick={() => setZoomOpen(true)}
            className="absolute right-4 bottom-4 grid size-10 place-items-center rounded-full bg-white/90 shadow-[0_1px_4px_rgba(0,0,0,0.12)] transition-colors hover:bg-white"
          >
            <ZoomIcon className="size-5" />
          </button>
        </div>

        {images.length > 1 && (
          <div className="flex items-center gap-2 lg:w-[88px] lg:flex-col">
            <ThumbArrow label="Ảnh trước" onClick={() => setOffset((o) => Math.max(o - 1, 0))} disabled={offset === 0} className="hidden lg:grid" rotate />
            <div className="no-scrollbar min-w-0 overflow-x-auto lg:h-[436px] lg:overflow-hidden">
              <ul
                className="flex gap-3 transition-transform duration-300 lg:flex-col lg:gap-7"
                style={{ transform: `translateY(calc(-${offset} * (88px + 1.75rem)))` }}
              >
                {images.map((image, i) => (
                  <li key={image} className="shrink-0">
                    <button
                      type="button"
                      aria-label={`Xem ảnh ${i + 1}`}
                      aria-pressed={image === activeImage}
                      onClick={() => onSelect(image)}
                      className={cn(
                        'block size-16 overflow-hidden rounded-lg border-[0.8px] bg-[#f6f6f6] lg:size-[88px]',
                        image === activeImage ? 'border-black' : 'border-transparent',
                      )}
                    >
                      <ProductImage url={image} width={100} loading="lazy" className="size-full object-cover" />
                    </button>
                  </li>
                ))}
              </ul>
            </div>
            <ThumbArrow label="Ảnh sau" onClick={() => setOffset((o) => Math.min(o + 1, maxOffset))} disabled={offset >= maxOffset} className="hidden lg:grid" />
          </div>
        )}
      </div>

      <button type="button" onClick={toggleLike} aria-pressed={liked} className="mt-3 flex h-[38px] items-center gap-2 text-sm">
        <HeartIcon filled={liked} className={cn('size-6', liked ? 'text-sale' : 'text-black')} />
        {liked ? 'Đã thêm vào danh sách yêu thích' : 'Thêm vào danh sách yêu thích'}
      </button>

      <Modal open={zoomOpen} title={name} onClose={() => setZoomOpen(false)} className="max-w-4xl">
        <div className="relative">
          <ProductImage
            url={activeImage}
            width={1000}
            sizes="(min-width: 896px) 896px, 100vw"
            alt={name}
            className="mx-auto max-h-[75dvh] w-auto rounded-lg object-contain"
          />
          {images.length > 1 && (
            <>
              <button type="button" aria-label="Ảnh trước" onClick={() => step(-1)} className="absolute top-1/2 left-2 grid size-10 -translate-y-1/2 place-items-center rounded-full bg-white/90 shadow">
                <ChevronLeftIcon className="size-5" />
              </button>
              <button type="button" aria-label="Ảnh sau" onClick={() => step(1)} className="absolute top-1/2 right-2 grid size-10 -translate-y-1/2 place-items-center rounded-full bg-white/90 shadow">
                <ChevronRightIcon className="size-5" />
              </button>
            </>
          )}
        </div>
      </Modal>
    </div>
  )
}

function ThumbArrow({
  label,
  onClick,
  disabled,
  className,
  rotate = false,
}: {
  label: string
  onClick: () => void
  disabled: boolean
  className?: string
  rotate?: boolean
}) {
  return (
    <button
      type="button"
      aria-label={label}
      onClick={onClick}
      disabled={disabled}
      className={cn(
        'size-8 shrink-0 place-items-center rounded-full bg-white shadow-[0_1px_4px_rgba(0,0,0,0.12)] disabled:opacity-40',
        className,
      )}
    >
      <ChevronDownIcon className={cn('size-5', rotate && 'rotate-180')} />
    </button>
  )
}
