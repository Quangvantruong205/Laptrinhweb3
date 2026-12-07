import type { CarouselSlide } from '@/shared/components/Carousel'
import type { BlogPost } from '@/shared/types/product'

export interface HomeContent {
  heroSlides: CarouselSlide[]
  collectionSlides: CarouselSlide[]
  middleBanner: CarouselSlide
  bestSellerSlides: CarouselSlide[]
  categorySlides: CarouselSlide[]
  blogPosts: BlogPost[]
  popup: CarouselSlide
  saleEmptyImage?: string
}
