import type { Category } from '@/shared/types/product'

export const findCategory = (categories: Category[] | undefined, slug?: string | null) =>
  slug ? categories?.find((c) => c.slug === slug) : undefined

export const findSubCategory = (category?: Category, slug?: string | null) =>
  slug ? category?.children.find((c) => c.slug === slug) : undefined

export function categoryHref(category?: string, sub?: string) {
  const params = new URLSearchParams()
  if (category) params.set('category', category)
  if (sub) params.set('sub', sub)
  const query = params.toString()
  return query ? `/products?${query}` : '/products'
}
