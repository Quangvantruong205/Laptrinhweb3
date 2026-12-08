import type { BadgeTone } from '../components/StatusBadge'
import type { CategoryStatus, CollectionType, ProductStatus, VariantStatus } from './productAdminApi'

export const PRODUCT_STATUS: Record<ProductStatus, { label: string; tone: BadgeTone }> = {
  DRAFT: { label: 'Nháp', tone: 'amber' },
  ACTIVE: { label: 'Đang bán', tone: 'green' },
  INACTIVE: { label: 'Tạm ẩn', tone: 'gray' },
  ARCHIVED: { label: 'Lưu trữ', tone: 'red' },
}

/** Giống ProductStatus.canBecome ở product-service; ARCHIVED là trạng thái cuối. */
export const NEXT_PRODUCT_STATUSES: Record<ProductStatus, ProductStatus[]> = {
  DRAFT: ['ACTIVE', 'ARCHIVED'],
  ACTIVE: ['INACTIVE', 'ARCHIVED'],
  INACTIVE: ['ACTIVE', 'ARCHIVED'],
  ARCHIVED: [],
}

export const VARIANT_STATUS: Record<VariantStatus, { label: string; tone: BadgeTone }> = {
  ACTIVE: { label: 'Đang bán', tone: 'green' },
  INACTIVE: { label: 'Tạm ẩn', tone: 'gray' },
  OUT_OF_CATALOG: { label: 'Ngừng hẳn', tone: 'red' },
}

export const CATEGORY_STATUS: Record<CategoryStatus, { label: string; tone: BadgeTone }> = {
  ACTIVE: { label: 'Đang hiện', tone: 'green' },
  INACTIVE: { label: 'Đang ẩn', tone: 'gray' },
}

export const COLLECTION_TYPES: Record<CollectionType, { label: string; hint: string }> = {
  MANUAL: { label: 'Lookbook', hint: 'Hiện ở trang Bộ sưu tập' },
  FEATURED: { label: 'Nổi bật', hint: 'Mục nổi bật ở trang chủ' },
  NEW_ARRIVALS: { label: 'Hàng mới', hint: 'Mục hàng mới ở trang chủ' },
  BEST_SELLER: { label: 'Bán chạy', hint: 'Gắn nhãn "Bán chạy" cho sản phẩm và hiện ở trang chủ' },
}
