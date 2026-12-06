import type { CarouselSlide } from '@/shared/components/Carousel'
import { referenceImage } from '@/shared/utils/image'
import { BannerImage } from '../../components/banners/BannerImage'
import type { HomeContent } from '../types'
import { BANNERS, BLOG_POSTS, PRODUCT_SECTIONS, SALE_EMPTY_IMAGE, type ReferenceBanner } from './content'

function slide(banner: ReferenceBanner, sizes?: string): CarouselSlide {
  return {
    id: banner.id,
    label: banner.label,
    href: banner.href,
    render: (variant, isFirst) => (
      <BannerImage
        src={referenceImage(variant === 'desktop' ? banner.desktop : banner.mobile)}
        sizes={sizes}
        priority={isFirst}
      />
    ),
  }
}

export const REFERENCE_HOME: HomeContent = {
  heroSlides: BANNERS.hero.map((banner) => slide(banner)),
  collectionSlides: BANNERS.collection.map((banner) => slide(banner)),
  highlightProducts: PRODUCT_SECTIONS.highlight,
  newArrivals: PRODUCT_SECTIONS.newArrivals,
  bestSellers: PRODUCT_SECTIONS.bestSellers,
  onSale: PRODUCT_SECTIONS.onSale,
  middleBanner: slide(BANNERS.membership, '(min-width: 768px) calc(100vw - 144px), calc(100vw - 48px)'),
  featuredA: PRODUCT_SECTIONS.featuredA,
  bestSellerSlides: BANNERS.bestSeller.map((banner) => slide(banner)),
  bestSellerPicks: PRODUCT_SECTIONS.bestSellerPicks,
  categorySlides: BANNERS.category.map((banner) => slide(banner)),
  featuredB: PRODUCT_SECTIONS.featuredB,
  blogPosts: BLOG_POSTS,
  popup: slide(BANNERS.popup, '(min-width: 768px) 600px, 340px'),
  saleEmptyImage: SALE_EMPTY_IMAGE,
}
