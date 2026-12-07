import { useCollection, useCollections, useProducts } from '@/features/catalog/api/queries'
import type { CollectionType, Product } from '@/shared/types/product'

const ROW = 4
const TAB_SIZE = 8
const FEATURED_SIZE = ROW * 4

export interface HomeSection {
  products: Product[]
  loading: boolean
}

/**
 * Admin chọn sản phẩm và thứ tự qua các bộ sưu tập: FEATURED (2 hàng đầu trang rồi 2 mục "Sản phẩm nổi bật"),
 * BEST_SELLER và NEW_ARRIVALS; thiếu bộ sưu tập nào thì dùng danh sách mới nhất hoặc bán chạy thay.
 */
export function useHomeProducts() {
  const collections = useCollections()
  const slugOf = (type: CollectionType) => collections.data?.find((c) => c.type === type)?.slug
  const newSlug = slugOf('NEW_ARRIVALS')
  const featured = useCollection(slugOf('FEATURED'), FEATURED_SIZE)
  const bestSellers = useCollection(slugOf('BEST_SELLER'), TAB_SIZE)
  const curatedNew = useCollection(newSlug, TAB_SIZE)
  const newest = useProducts({ sort: 'newest', size: TAB_SIZE })
  const onSale = useProducts({ onSale: true, size: TAB_SIZE })

  const featuredItems = featured.data?.products.items ?? []
  const bestSellerItems = bestSellers.data?.products.items ?? []
  const newestItems = newest.data?.items ?? []
  const featuredLoading = collections.isPending || featured.isLoading
  const bestSellerLoading = collections.isPending || bestSellers.isLoading
  const orElse = (items: Product[], fallback: Product[]) => (items.length > 0 ? items : fallback)

  const section = (products: Product[], loading: boolean): HomeSection => ({ products, loading })
  return {
    highlight: section(featuredItems.slice(0, ROW * 2), featuredLoading),
    featuredA: section(
      orElse(featuredItems.slice(ROW * 2, ROW * 3), newestItems.slice(ROW, ROW * 2)),
      featuredLoading || newest.isPending,
    ),
    featuredB: section(
      orElse(featuredItems.slice(ROW * 3, ROW * 4), bestSellerItems.slice(ROW, ROW * 2)),
      featuredLoading || bestSellerLoading,
    ),
    newArrivals: newSlug
      ? section(curatedNew.data?.products.items ?? [], curatedNew.isPending)
      : section(newestItems, collections.isPending || newest.isPending),
    bestSellers: section(bestSellerItems, bestSellerLoading),
    bestSellerPicks: section(bestSellerItems.slice(0, ROW), bestSellerLoading),
    onSale: section(onSale.data?.items ?? [], onSale.isPending),
  }
}
