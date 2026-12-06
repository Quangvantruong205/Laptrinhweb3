export type ProductBadge = 'New' | 'Best Seller'

export interface Product {
  id: string
  slug: string
  name: string
  price: number
  salePrice?: number
  badge?: ProductBadge
  image: string
  colorImages: string[]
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
