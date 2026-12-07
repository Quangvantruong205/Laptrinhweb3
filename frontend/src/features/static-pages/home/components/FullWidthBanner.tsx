import { Link } from 'react-router'
import type { CarouselSlide } from '@/shared/components/Carousel'
import { useIsDesktop } from '@/shared/hooks/useMediaQuery'

export function FullWidthBanner({ banner }: { banner: CarouselSlide }) {
  const isDesktop = useIsDesktop()
  return (
    <section className="mx-4 rounded-2xl bg-white px-2 py-3.5 md:mx-10 md:px-8 md:py-[22px]">
      <Link
        to={banner.href ?? '/'}
        aria-label={banner.label}
        className="@container relative block aspect-square overflow-hidden bg-[#eceef0] md:aspect-[2.4/1]"
      >
        {banner.render(isDesktop ? 'desktop' : 'mobile', false)}
      </Link>
    </section>
  )
}
