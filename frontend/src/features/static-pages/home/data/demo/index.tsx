import { PopupArt } from '../../components/banners/PopupArt'
import { MembershipArt } from '../../components/banners/PromoArt'
import type { HomeContent } from '../types'
import { BEST_SELLER_SLIDES, DRESS_SLIDES, HERO_SLIDES, WEEKEND_SLIDES } from './banners'
import { BLOG_POSTS } from './blog'

export const DEMO_HOME: HomeContent = {
  heroSlides: HERO_SLIDES,
  collectionSlides: WEEKEND_SLIDES,
  middleBanner: {
    id: 'membership',
    label: 'Chương trình thành viên',
    href: '/membership',
    render: (variant) => <MembershipArt variant={variant} />,
  },
  bestSellerSlides: BEST_SELLER_SLIDES,
  categorySlides: DRESS_SLIDES,
  blogPosts: BLOG_POSTS,
  popup: {
    id: 'new-arrivals',
    label: 'Ưu đãi hàng mới về',
    href: '/collections/thu-dong-2026',
    render: () => <PopupArt />,
  },
}
