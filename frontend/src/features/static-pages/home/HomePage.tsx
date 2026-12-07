import { ProductSection } from '@/features/catalog/components/ProductSection'
import { Carousel } from '@/shared/components/Carousel'
import { BannerSlot } from './components/BannerSlot'
import { BlogSection } from './components/BlogSection'
import { FullWidthBanner } from './components/FullWidthBanner'
import { PopupBanner } from './components/PopupBanner'
import { ProductTabs } from './components/ProductTabs'
import { HOME_CONTENT as content } from './data'
import { useHomeProducts } from './useHomeProducts'

export function HomePage() {
  const products = useHomeProducts()

  return (
    <main className="flex-1 bg-page">
      <BannerSlot>
        <Carousel slides={content.heroSlides} />
      </BannerSlot>
      <BannerSlot>
        <Carousel slides={content.collectionSlides} />
      </BannerSlot>

      <ProductSection {...products.highlight} />
      <ProductTabs
        newArrivals={products.newArrivals}
        bestSellers={products.bestSellers}
        onSale={products.onSale}
        saleEmptyImage={content.saleEmptyImage}
      />
      <FullWidthBanner banner={content.middleBanner} />
      <ProductSection title="Sản phẩm nổi bật" {...products.featuredA} />

      <BannerSlot>
        <Carousel slides={content.bestSellerSlides} />
      </BannerSlot>
      <ProductSection title="Best Seller" {...products.bestSellerPicks} />

      <BannerSlot>
        <Carousel slides={content.categorySlides} ratio="16 / 9" />
      </BannerSlot>
      <ProductSection title="Sản phẩm nổi bật" {...products.featuredB} />

      <BlogSection posts={content.blogPosts} />
      <PopupBanner banner={content.popup} />
    </main>
  )
}
