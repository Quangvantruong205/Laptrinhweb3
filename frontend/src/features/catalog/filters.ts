export interface ListFilters {
  colors: string[]
  sizes: string[]
  price?: string
}

// Tên màu phải trùng tên biến thể (không phân biệt hoa thường, dấu)
export const COLOR_FILTERS: { name: string; hex: string }[] = [
  { name: 'Trắng', hex: '#FFFFFF' },
  { name: 'Đen', hex: '#1F1F1F' },
  { name: 'Be', hex: '#E8DCC4' },
  { name: 'Kem', hex: '#F5F0E1' },
  { name: 'Hồng', hex: '#F4C2C2' },
  { name: 'Đỏ', hex: '#B22222' },
  { name: 'Vàng', hex: '#F2C94C' },
  { name: 'Xanh dương', hex: '#3B6EA8' },
  { name: 'Xanh denim', hex: '#5B7FA6' },
  { name: 'Xanh navy', hex: '#1F2A44' },
  { name: 'Nâu', hex: '#7B4B2A' },
  { name: 'Tím', hex: '#9B7FB8' },
  { name: 'Camel', hex: '#C19A6B' },
  { name: 'Xám', hex: '#9E9E9E' },
]

export const SIZE_FILTERS = ['XS', 'S', 'M', 'L', 'XL', '26', '27', '28', '29', '30']

export const PRICE_FILTERS: { key: string; min?: number; max?: number }[] = [
  { key: 'duoi-200k', max: 199_999 },
  { key: '200k-400k', min: 200_000, max: 399_999 },
  { key: '400k-600k', min: 400_000, max: 599_999 },
  { key: 'tu-600k', min: 600_000 },
]

const list = (value: string | null) =>
  value
    ? value
        .split(',')
        .map((v) => v.trim())
        .filter(Boolean)
    : []

export function readFilters(params: URLSearchParams): ListFilters {
  return {
    colors: list(params.get('colors')),
    sizes: list(params.get('sizes')),
    price: PRICE_FILTERS.find((p) => p.key === params.get('price'))?.key,
  }
}

export function priceRange(key?: string): { minPrice?: number; maxPrice?: number } {
  const range = PRICE_FILTERS.find((p) => p.key === key)
  return { minPrice: range?.min, maxPrice: range?.max }
}

export const toggleValue = (values: string[], value: string) =>
  values.includes(value) ? values.filter((v) => v !== value) : [...values, value]
