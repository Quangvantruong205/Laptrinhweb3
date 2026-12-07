import { NO_COLOR, NO_SIZE } from '@/features/catalog/api/catalogApi'
import type { ProductVariant } from '@/shared/types/product'

export const MAX_QUANTITY = 10

/** Không truyền color/size khi sản phẩm không có lựa chọn màu hoặc size. */
export const findVariant = (variants: ProductVariant[], color?: string, size?: string) =>
  variants.find((v) => v.color === (color ?? NO_COLOR) && v.size === (size ?? NO_SIZE))

export const sizesInColor = (sizes: string[], variants: ProductVariant[], color?: string) =>
  sizes.filter((size) => findVariant(variants, color, size))
