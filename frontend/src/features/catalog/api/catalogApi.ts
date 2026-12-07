import { api } from '@/shared/api/client'
import { ApiError } from '@/shared/api/errors'
import type {
  Category,
  Collection,
  CollectionType,
  Page,
  Product,
  ProductColor,
  ProductDetail,
} from '@/shared/types/product'

export type ProductSort = 'newest' | 'price-asc' | 'price-desc' | 'best-seller'

export interface ProductQuery {
  keyword?: string
  /** Slug của danh mục; danh mục gốc gồm cả danh mục con. */
  category?: string
  colors?: string[]
  sizes?: string[]
  minPrice?: number
  maxPrice?: number
  onSale?: boolean
  sort?: ProductSort
  page?: number
  size?: number
}

export const DEFAULT_PAGE_SIZE = 20
/** Biến thể không phân màu hoặc không phân size mang các giá trị này; giao diện ẩn ô chọn tương ứng. */
export const NO_COLOR = 'DEFAULT'
export const NO_SIZE = 'ONE_SIZE'

const NO_IMAGE =
  'data:image/svg+xml,' +
  encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1 1"><rect width="1" height="1" fill="#f0f0f0"/></svg>')

const ATTRIBUTE_LABELS: Record<string, string> = {
  material: 'Chất liệu',
  fit: 'Form',
  composition: 'Thành phần',
  design_detail: 'Chi tiết thiết kế',
  style: 'Kiểu',
  silhouette: 'Kiểu dáng',
  neckline: 'Kiểu cổ',
  detail: 'Chi tiết',
  origin: 'Xuất xứ',
  care: 'Bảo quản',
}

interface ColorOption {
  name: string
  hex: string | null
  imageUrl: string | null
}

interface ProductSummaryResponse {
  id: string
  slug: string
  name: string
  minPrice: number
  maxPrice: number
  compareAtPrice: number | null
  thumbnailUrl: string | null
  colors: ColorOption[]
  newArrival: boolean
  bestSeller: boolean
}

interface ProductDetailResponse extends Omit<ProductSummaryResponse, 'thumbnailUrl'> {
  description: string | null
  categoryPath: { id: string; slug: string; name: string }[]
  images: { id: string; url: string; altText: string | null; color: string | null }[]
  sizes: string[]
  variants: {
    id: string
    sku: string
    color: string
    colorHex: string | null
    size: string
    price: number
    compareAtPrice: number | null
  }[]
  attributes: { name: string; value: string }[]
}

interface CategoryNode {
  slug: string
  name: string
  children: CategoryNode[]
}

interface CollectionResponse {
  slug: string
  name: string
  description: string | null
  type: CollectionType
  coverImageUrl: string | null
  createdAt: string
}

interface CollectionPageResponse extends CollectionResponse {
  products: Page<ProductSummaryResponse>
}

const DATE_FORMAT = new Intl.DateTimeFormat('vi-VN', {
  day: '2-digit',
  month: '2-digit',
  year: 'numeric',
  timeZone: 'Asia/Ho_Chi_Minh',
})

const toColor = (color: ColorOption): ProductColor => ({
  name: color.name,
  hex: color.hex ?? undefined,
  image: color.imageUrl ?? undefined,
})

const shownColors = (colors: ColorOption[]) => colors.filter((c) => c.name !== NO_COLOR).map(toColor)

function prices(p: Pick<ProductSummaryResponse, 'minPrice' | 'compareAtPrice'>) {
  return { price: p.compareAtPrice ?? p.minPrice, salePrice: p.compareAtPrice != null ? p.minPrice : undefined }
}

const badge = (p: Pick<ProductSummaryResponse, 'newArrival' | 'bestSeller'>) =>
  p.bestSeller ? 'Best Seller' : p.newArrival ? 'New' : undefined

function toProduct(p: ProductSummaryResponse): Product {
  return {
    id: p.id,
    slug: p.slug,
    name: p.name,
    ...prices(p),
    badge: badge(p),
    image: p.thumbnailUrl ?? NO_IMAGE,
    colors: shownColors(p.colors),
  }
}

function toDetail(p: ProductDetailResponse): ProductDetail {
  const gallery = p.images.map((image) => image.url)
  return {
    id: p.id,
    slug: p.slug,
    name: p.name,
    ...prices(p),
    badge: badge(p),
    image: gallery[0] ?? NO_IMAGE,
    colors: shownColors(p.colors),
    description: p.description ?? undefined,
    categoryPath: p.categoryPath.map(({ slug, name }) => ({ slug, name })),
    gallery,
    sizes: p.sizes.filter((size) => size !== NO_SIZE),
    variants: p.variants.map((v) => ({
      id: v.id,
      color: v.color,
      size: v.size,
      price: v.price,
      originalPrice: v.compareAtPrice ?? v.price,
    })),
    specs: p.attributes.map((a) => ({ label: ATTRIBUTE_LABELS[a.name] ?? a.name, value: a.value })),
  }
}

function toCollection(c: CollectionResponse): Collection {
  return {
    slug: c.slug,
    name: c.name,
    type: c.type,
    date: DATE_FORMAT.format(new Date(c.createdAt)),
    cover: c.coverImageUrl ?? undefined,
    description: (c.description ?? '').split(/\n\s*\n|\n/).map((p) => p.trim()).filter(Boolean),
  }
}

type QueryValue = string | number | boolean | string[] | undefined

function queryString(params: Record<string, QueryValue>): string {
  const search = new URLSearchParams()
  for (const [key, value] of Object.entries(params)) {
    if (value === undefined || value === '' || value === false) continue
    if (Array.isArray(value)) value.forEach((v) => search.append(key, v))
    else search.set(key, String(value))
  }
  const query = search.toString()
  return query ? `?${query}` : ''
}

async function orNull<T>(request: Promise<T>): Promise<T | null> {
  try {
    return await request
  } catch (error) {
    if (error instanceof ApiError && error.status === 404) return null
    throw error
  }
}

export async function getProducts(query: ProductQuery = {}, signal?: AbortSignal): Promise<Page<Product>> {
  const page = await api<Page<ProductSummaryResponse>>(
    `/api/v1/products${queryString({
      keyword: query.keyword?.trim(),
      category: query.category,
      colors: query.colors,
      sizes: query.sizes,
      minPrice: query.minPrice,
      maxPrice: query.maxPrice,
      onSale: query.onSale,
      sort: query.sort === 'newest' ? undefined : query.sort,
      page: query.page,
      size: query.size ?? DEFAULT_PAGE_SIZE,
    })}`,
    { auth: false, signal },
  )
  return { ...page, items: page.items.map(toProduct) }
}

export async function getProduct(slug: string, signal?: AbortSignal): Promise<ProductDetail | null> {
  const product = await orNull(api<ProductDetailResponse>(`/api/v1/products/${encodeURIComponent(slug)}`, { auth: false, signal }))
  return product && toDetail(product)
}

/** Cùng danh mục con trước, thiếu thì lấy thêm trong danh mục gốc. */
export async function getRelatedProducts(product: ProductDetail, limit = 4): Promise<Product[]> {
  const related: Product[] = []
  for (const category of [...product.categoryPath].reverse()) {
    if (related.length >= limit) break
    const { items } = await getProducts({ category: category.slug, size: limit + related.length + 1 })
    for (const item of items) {
      if (item.slug !== product.slug && !related.some((r) => r.slug === item.slug)) related.push(item)
    }
  }
  return related.slice(0, limit)
}

export async function getCategories(): Promise<Category[]> {
  const tree = await api<CategoryNode[]>('/api/v1/categories', { auth: false })
  return tree.map((root) => ({
    slug: root.slug,
    name: root.name,
    children: root.children.map(({ slug, name }) => ({ slug, name })),
  }))
}

export async function getCollections(type?: CollectionType): Promise<Collection[]> {
  const collections = await api<CollectionResponse[]>(`/api/v1/collections${queryString({ type })}`, { auth: false })
  return collections.map(toCollection)
}

export async function getCollection(
  slug: string,
  size = 100,
): Promise<{ collection: Collection; products: Page<Product> } | null> {
  const page = await orNull(
    api<CollectionPageResponse>(`/api/v1/collections/${encodeURIComponent(slug)}${queryString({ size })}`, { auth: false }),
  )
  if (!page) return null
  return { collection: toCollection(page), products: { ...page.products, items: page.products.items.map(toProduct) } }
}
