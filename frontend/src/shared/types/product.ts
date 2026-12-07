export type ProductBadge = 'New' | 'Best Seller'

export interface ProductColor {
  name: string
  hex?: string
  /** Ảnh riêng của màu; không có thì dùng ảnh đại diện của sản phẩm. */
  image?: string
}

export interface Product {
  id: string
  slug: string
  name: string
  /** Giá niêm yết: giá gốc khi đang giảm, ngược lại là giá bán thấp nhất. */
  price: number
  salePrice?: number
  badge?: ProductBadge
  image: string
  colors: ProductColor[]
}

export interface ProductVariant {
  id: string
  color: string
  size: string
  price: number
  originalPrice: number
}

export interface ProductSpec {
  label: string
  value: string
}

export interface CategoryRef {
  slug: string
  name: string
}

export interface ProductDetail extends Product {
  description?: string
  categoryPath: CategoryRef[]
  gallery: string[]
  sizes: string[]
  variants: ProductVariant[]
  specs: ProductSpec[]
}

export interface SubCategory {
  slug: string
  name: string
}

export interface Category extends SubCategory {
  children: SubCategory[]
}

export type CollectionType = 'MANUAL' | 'NEW_ARRIVALS' | 'BEST_SELLER' | 'FEATURED'

export interface Collection {
  slug: string
  name: string
  type: CollectionType
  date: string
  cover?: string
  description: string[]
}

export interface Page<T> {
  items: T[]
  page: number
  size: number
  totalElements: number
}

export interface BlogPost {
  id: string
  slug: string
  title: string
  excerpt: string
  image: string
  date: string
  likes: number
}
