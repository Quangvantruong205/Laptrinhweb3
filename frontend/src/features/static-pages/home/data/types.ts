import type { CarouselSlide } from '@/shared/components/Carousel'
import type { BlogPost, Product } from '@/shared/types/product'

export interface HomeContent {
  heroSlides: CarouselSlide[]
  collectionSlides: CarouselSlide[]
  highlightProducts: Product[]
  newArrivals: Product[]
  bestSellers: Product[]
  onSale: Product[]
  middleBanner: CarouselSlide
  featuredA: Product[]
  bestSellerSlides: CarouselSlide[]
  bestSellerPicks: Product[]
  categorySlides: CarouselSlide[]
  featuredB: Product[]
  blogPosts: BlogPost[]
  popup: CarouselSlide
  saleEmptyImage?: string
}
