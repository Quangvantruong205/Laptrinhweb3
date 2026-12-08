import { api } from '@/shared/api/client'
import { queryString } from '@/shared/api/queryString'
import type { Page } from '@/shared/types/product'

export type ProductStatus = 'DRAFT' | 'ACTIVE' | 'INACTIVE' | 'ARCHIVED'
export type VariantStatus = 'ACTIVE' | 'INACTIVE' | 'OUT_OF_CATALOG'
export type CategoryStatus = 'ACTIVE' | 'INACTIVE'
export type CollectionType = 'MANUAL' | 'NEW_ARRIVALS' | 'BEST_SELLER' | 'FEATURED'

export const SLUG_PATTERN = /^[a-z0-9]+(-[a-z0-9]+)*$/
export const SLUG_MESSAGE = 'Slug chỉ gồm chữ thường không dấu, số và dấu gạch ngang'

export interface ProductRow {
  id: string
  categoryId: string
  slug: string
  name: string
  status: ProductStatus
  variantCount: number
  activeVariantCount: number
  minPrice: number | null
  thumbnailUrl: string | null
  updatedAt: string
}

export interface ProductAttribute {
  name: string
  value: string
}

export interface AdminVariant {
  id: string
  sku: string
  color: string
  colorHex: string | null
  size: string
  price: number
  compareAtPrice: number | null
  status: VariantStatus
  sortOrder: number
}

export interface AdminImage {
  id: string
  url: string
  altText: string | null
  variantId: string | null
  color: string | null
  sortOrder: number
}

export interface AdminProduct {
  id: string
  categoryId: string
  slug: string
  name: string
  description: string | null
  status: ProductStatus
  attributes: ProductAttribute[]
  variants: AdminVariant[]
  images: AdminImage[]
  createdAt: string
  updatedAt: string
}

export interface ProductInput {
  categoryId: string
  name: string
  slug?: string
  description?: string
  attributes?: ProductAttribute[]
  status?: ProductStatus
}

export interface ProductQuery {
  keyword?: string
  status?: ProductStatus
  categoryId?: string
  page?: number
  size?: number
}

export interface NewVariant {
  sku: string
  color?: string
  colorHex?: string
  size?: string
  price: number
  compareAtPrice?: number
  sortOrder?: number
}

export interface VariantChange {
  price: number
  compareAtPrice?: number
  colorHex?: string
  sortOrder?: number
  status: VariantStatus
}

export interface NewImage {
  url: string
  altText?: string
  color?: string
  sortOrder?: number
}

export interface AdminCategory {
  id: string
  parentId: string | null
  slug: string
  name: string
  description: string | null
  sortOrder: number
  status: CategoryStatus
  children: AdminCategory[]
}

export interface CategoryInput {
  name: string
  slug?: string
  parentId?: string
  description?: string
  sortOrder?: number
  status?: CategoryStatus
}

export interface AdminCollection {
  id: string
  slug: string
  name: string
  description: string | null
  type: CollectionType
  coverImageUrl: string | null
  active: boolean
  sortOrder: number
  createdAt: string
  productIds: string[]
}

export interface CollectionInput {
  name: string
  slug?: string
  description?: string
  coverImageUrl?: string
  type: CollectionType
  active: boolean
  sortOrder?: number
}

export const adminKeys = {
  products: ['admin', 'products'] as const,
  product: (id: string) => ['admin', 'product', id] as const,
  categories: ['admin', 'categories'] as const,
  collections: ['admin', 'collections'] as const,
}

export const listProducts = ({ keyword, status, categoryId, page, size }: ProductQuery, signal?: AbortSignal) =>
  api<Page<ProductRow>>(`/api/v1/admin/products${queryString({ keyword, status, categoryId, page, size })}`, { signal })

export const getProduct = (id: string, signal?: AbortSignal) => api<AdminProduct>(`/api/v1/admin/products/${id}`, { signal })

export const createProduct = (input: ProductInput) => api<AdminProduct>('/api/v1/admin/products', { method: 'POST', body: input })

export const updateProduct = (id: string, input: ProductInput) =>
  api<AdminProduct>(`/api/v1/admin/products/${id}`, { method: 'PUT', body: input })

export const addVariant = (productId: string, input: NewVariant) =>
  api<AdminVariant>(`/api/v1/admin/products/${productId}/variants`, { method: 'POST', body: input })

export const updateVariant = (variantId: string, change: VariantChange) =>
  api<AdminVariant>(`/api/v1/admin/variants/${variantId}`, { method: 'PUT', body: change })

export const addImage = (productId: string, input: NewImage) =>
  api<AdminImage>(`/api/v1/admin/products/${productId}/images`, { method: 'POST', body: input })

export const removeImage = (imageId: string) => api<void>(`/api/v1/admin/images/${imageId}`, { method: 'DELETE' })

export const listCategories = (signal?: AbortSignal) => api<AdminCategory[]>('/api/v1/admin/categories', { signal })

export const createCategory = (input: CategoryInput) => api<AdminCategory>('/api/v1/admin/categories', { method: 'POST', body: input })

export const updateCategory = (id: string, input: CategoryInput) =>
  api<AdminCategory>(`/api/v1/admin/categories/${id}`, { method: 'PUT', body: input })

export const listCollections = (signal?: AbortSignal) => api<AdminCollection[]>('/api/v1/admin/collections', { signal })

export const createCollection = (input: CollectionInput) =>
  api<AdminCollection>('/api/v1/admin/collections', { method: 'POST', body: input })

export const updateCollection = (id: string, input: CollectionInput) =>
  api<AdminCollection>(`/api/v1/admin/collections/${id}`, { method: 'PUT', body: input })

export const replaceCollectionProducts = (id: string, productIds: string[]) =>
  api<AdminCollection>(`/api/v1/admin/collections/${id}/products`, { method: 'PUT', body: { productIds } })

/** Trả về danh sách phẳng theo thứ tự menu, danh mục con đứng ngay sau danh mục cha. */
export function flattenCategories(tree: AdminCategory[]): AdminCategory[] {
  return tree.flatMap((root) => [root, ...flattenCategories(root.children)])
}
