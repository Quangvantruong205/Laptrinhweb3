import { PopupArt } from '../../components/banners/PopupArt'
import { MembershipArt } from '../../components/banners/PromoArt'
import type { HomeContent } from '../types'
import { BEST_SELLER_SLIDES, DRESS_SLIDES, HERO_SLIDES, WEEKEND_SLIDES } from './banners'
import { BLOG_POSTS } from './blog'
import {
  BEST_SELLER_PICKS,
  BEST_SELLERS,
  FEATURED_A,
  FEATURED_B,
  HIGHLIGHT_PRODUCTS,
  NEW_ARRIVALS,
  ON_SALE,
} from './products'

export const DEMO_HOME: HomeContent = {
  heroSlides: HERO_SLIDES,
  collectionSlides: WEEKEND_SLIDES,
  highlightProducts: HIGHLIGHT_PRODUCTS,
  newArrivals: NEW_ARRIVALS,
  bestSellers: BEST_SELLERS,
  onSale: ON_SALE,
  middleBanner: {
    id: 'membership',
    label: 'Chương trình thành viên',
    href: '/membership',
    render: (variant) => <MembershipArt variant={variant} />,
  },
  featuredA: FEATURED_A,
  bestSellerSlides: BEST_SELLER_SLIDES,
  bestSellerPicks: BEST_SELLER_PICKS,
  categorySlides: DRESS_SLIDES,
  featuredB: FEATURED_B,
  blogPosts: BLOG_POSTS,
  popup: {
    id: 'new-arrivals',
    label: 'Ưu đãi hàng mới về',
    href: '/collections/thu-dong-2026',
    render: () => <PopupArt />,
  },
}
