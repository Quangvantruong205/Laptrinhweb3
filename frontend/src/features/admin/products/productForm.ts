import type { ProductAttribute, ProductInput } from './productAdminApi'

export interface ProductInfoValues {
  name: string
  slug: string
  categoryId: string
  description: string
  attributes: ProductAttribute[]
}

/** Slug hoặc mô tả để trống: server tự tạo slug khi thêm mới, giữ slug cũ khi sửa và xoá mô tả. */
export function toProductInput(values: ProductInfoValues): ProductInput {
  return {
    name: values.name.trim(),
    slug: values.slug.trim() || undefined,
    categoryId: values.categoryId,
    description: values.description.trim() || undefined,
    attributes: values.attributes.map((a) => ({ name: a.name.trim(), value: a.value.trim() })),
  }
}
