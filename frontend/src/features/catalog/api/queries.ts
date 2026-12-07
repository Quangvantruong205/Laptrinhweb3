import { keepPreviousData, useQuery } from '@tanstack/react-query'
import type { CollectionType, ProductDetail } from '@/shared/types/product'
import {
  getCategories,
  getCollection,
  getCollections,
  getProduct,
  getProducts,
  getRelatedProducts,
  type ProductQuery,
} from './catalogApi'

// Menu và bộ sưu tập ít khi đổi trong một phiên mua sắm
const MENU_STALE_MS = 5 * 60_000

export function useProducts(query: ProductQuery, { enabled = true }: { enabled?: boolean } = {}) {
  return useQuery({
    queryKey: ['products', query],
    queryFn: ({ signal }) => getProducts(query, signal),
    placeholderData: keepPreviousData,
    enabled,
  })
}

export function useProduct(slug: string) {
  return useQuery({ queryKey: ['product', slug], queryFn: ({ signal }) => getProduct(slug, signal) })
}

export function useRelatedProducts(product: ProductDetail | null | undefined, limit = 4) {
  return useQuery({
    queryKey: ['product', product?.slug, 'related', limit],
    queryFn: () => getRelatedProducts(product!, limit),
    enabled: !!product,
  })
}

export function useCategories() {
  return useQuery({ queryKey: ['categories'], queryFn: getCategories, staleTime: MENU_STALE_MS })
}

export function useCollections(type?: CollectionType) {
  return useQuery({ queryKey: ['collections', type ?? 'ALL'], queryFn: () => getCollections(type), staleTime: MENU_STALE_MS })
}

export function useCollection(slug: string | undefined, size?: number) {
  return useQuery({
    queryKey: ['collection', slug, size],
    queryFn: () => getCollection(slug!, size),
    enabled: !!slug,
  })
}
