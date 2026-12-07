import type { ProductSort } from './api/catalogApi'

export const SORT_OPTIONS: { value: ProductSort; label: string }[] = [
  { value: 'newest', label: 'Mới nhất' },
  { value: 'price-asc', label: 'Giá thấp nhất' },
  { value: 'price-desc', label: 'Giá cao nhất' },
  { value: 'best-seller', label: 'Bán chạy' },
]

export const parseSort = (value: string | null): ProductSort =>
  SORT_OPTIONS.find((o) => o.value === value)?.value ?? 'newest'
