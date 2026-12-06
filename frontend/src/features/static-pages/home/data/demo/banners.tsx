import type { CarouselSlide } from '@/shared/components/Carousel'
import { FreeshipArt, NewCollectionArt, VoucherArt } from '../../components/banners/HeroArt'
import { BestSellerArt, DressArt, WeekendArt } from '../../components/banners/PromoArt'

export const HERO_SLIDES: CarouselSlide[] = [
  {
    id: 'freeship',
    label: 'Hỗ trợ freeship 1 chiều khi đổi hàng',
    href: '/policies/van-chuyen',
    render: (variant, isFirst) => <FreeshipArt variant={variant} priority={isFirst} />,
  },
  {
    id: 'new-collection',
    label: 'Bộ sưu tập Thu Đông 2026',
    href: '/collections/thu-dong-2026',
    render: (variant) => <NewCollectionArt variant={variant} />,
  },
  {
    id: 'voucher',
    label: 'Voucher 50K cho đơn hàng đầu tiên khi đăng kí thành viên',
    href: '/register',
    render: (variant) => <VoucherArt variant={variant} />,
  },
]

export const WEEKEND_SLIDES: CarouselSlide[] = [
  {
    id: 'weekend-vibes',
    label: 'Bộ sưu tập Weekend Vibes',
    href: '/collections/weekend-vibes',
    render: (variant) => <WeekendArt variant={variant} />,
  },
]

export const BEST_SELLER_SLIDES: CarouselSlide[] = [
  {
    id: 'best-seller',
    label: 'Sản phẩm bán chạy nhất',
    href: '/products?sort=best-seller',
    render: (variant) => <BestSellerArt variant={variant} />,
  },
]

export const DRESS_SLIDES: CarouselSlide[] = [
  {
    id: 'dress',
    label: 'Danh mục đầm nữ',
    href: '/products?category=dam',
    render: (variant) => <DressArt variant={variant} />,
  },
]
