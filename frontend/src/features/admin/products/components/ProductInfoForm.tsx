import { useState, type FormEvent } from 'react'
import { ATTRIBUTE_LABELS } from '@/features/catalog/api/catalogApi'
import { errorMessage, fieldErrors } from '@/shared/api/errors'
import { PlusIcon, TrashIcon } from '@/shared/components/icons'
import { Field } from '@/shared/components/ui/Field'
import { useToast } from '@/shared/context/ToastContext'
import { cn } from '@/shared/utils/cn'
import { ADMIN_BUTTON, ADMIN_BUTTON_OUTLINE, ADMIN_INPUT, ADMIN_TEXTAREA, ICON_BUTTON } from '../../components/styles'
import type { ProductInfoValues } from '../productForm'
import { SLUG_MESSAGE, SLUG_PATTERN, type AdminCategory, type ProductAttribute } from '../productAdminApi'

const NAME_MAX = 220
const SLUG_MAX = 240
const DESCRIPTION_MAX = 5000
const MAX_ATTRIBUTES = 20
const ATTRIBUTE_NAME = /^[a-z][a-z0-9_]{0,79}$/

type Errors = Partial<Record<'name' | 'slug' | 'categoryId' | 'description' | 'attributes', string>>

function validate(values: ProductInfoValues): Errors {
  const errors: Errors = {}
  if (!values.name.trim()) errors.name = 'Vui lòng nhập tên sản phẩm'
  if (values.slug && !SLUG_PATTERN.test(values.slug)) errors.slug = SLUG_MESSAGE
  if (!values.categoryId) errors.categoryId = 'Vui lòng chọn danh mục'
  const names = values.attributes.map((a) => a.name.trim())
  if (values.attributes.some((a) => !ATTRIBUTE_NAME.test(a.name.trim()) || !a.value.trim())) {
    errors.attributes = 'Tên thuộc tính là khoá chữ thường không dấu (ví dụ material) và phải có giá trị'
  } else if (new Set(names).size !== names.length) {
    errors.attributes = 'Thuộc tính bị lặp lại'
  }
  return errors
}

export function ProductInfoForm({
  initial,
  categories,
  submitLabel,
  disabled = false,
  slugHint,
  onSubmit,
}: {
  initial: ProductInfoValues
  categories: AdminCategory[]
  submitLabel: string
  disabled?: boolean
  slugHint: string
  onSubmit: (values: ProductInfoValues) => Promise<unknown>
}) {
  const notify = useToast()
  const [values, setValues] = useState(initial)
  const [errors, setErrors] = useState<Errors>({})
  const [saving, setSaving] = useState(false)

  const set = <K extends keyof ProductInfoValues>(key: K, value: ProductInfoValues[K]) => setValues((v) => ({ ...v, [key]: value }))
  const setAttribute = (index: number, patch: Partial<ProductAttribute>) =>
    set(
      'attributes',
      values.attributes.map((a, i) => (i === index ? { ...a, ...patch } : a)),
    )

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    const found = validate(values)
    setErrors(found)
    if (Object.keys(found).length > 0) return
    setSaving(true)
    try {
      await onSubmit(values)
    } catch (error) {
      const fields = fieldErrors(error)
      const attributeError = Object.entries(fields).find(([field]) => field.startsWith('attributes'))?.[1]
      const mapped: Errors = {
        name: fields.name,
        slug: fields.slug,
        categoryId: fields.categoryId,
        description: fields.description,
        attributes: attributeError,
      }
      setErrors(mapped)
      if (!Object.values(mapped).some(Boolean)) notify(errorMessage(error))
    } finally {
      setSaving(false)
    }
  }

  return (
    <form onSubmit={submit} noValidate>
      <fieldset disabled={disabled || saving} className="grid gap-4 md:grid-cols-2">
        <Field label="Tên sản phẩm" error={errors.name} className="md:col-span-2">
          <input
            className={ADMIN_INPUT}
            value={values.name}
            maxLength={NAME_MAX}
            aria-invalid={!!errors.name}
            onChange={(e) => set('name', e.target.value)}
          />
        </Field>
        <Field label="Slug (đường dẫn)" error={errors.slug}>
          <input
            className={ADMIN_INPUT}
            value={values.slug}
            maxLength={SLUG_MAX}
            placeholder="ao-thun-basic"
            aria-invalid={!!errors.slug}
            onChange={(e) => set('slug', e.target.value.toLowerCase())}
          />
          {!errors.slug && <span className="text-xs text-[#9e9e9e]">{slugHint}</span>}
        </Field>
        <Field label="Danh mục" error={errors.categoryId}>
          <select
            className={ADMIN_INPUT}
            value={values.categoryId}
            aria-invalid={!!errors.categoryId}
            onChange={(e) => set('categoryId', e.target.value)}
          >
            <option value="">Chọn danh mục</option>
            {categories.map((category) => (
              <option key={category.id} value={category.id}>
                {category.parentId ? `— ${category.name}` : category.name}
                {category.status === 'INACTIVE' ? ' (đang ẩn)' : ''}
              </option>
            ))}
          </select>
        </Field>
        <Field label="Mô tả" error={errors.description} className="md:col-span-2">
          <textarea
            className={cn(ADMIN_TEXTAREA, 'min-h-32')}
            value={values.description}
            maxLength={DESCRIPTION_MAX}
            aria-invalid={!!errors.description}
            onChange={(e) => set('description', e.target.value)}
          />
        </Field>

        <div className="md:col-span-2">
          <div className="mb-2 flex items-center justify-between gap-3">
            <span className="text-sm font-medium">Thuộc tính</span>
            <button
              type="button"
              className={cn(ADMIN_BUTTON_OUTLINE, 'h-8 px-3 text-xs')}
              disabled={values.attributes.length >= MAX_ATTRIBUTES}
              onClick={() => set('attributes', [...values.attributes, { name: '', value: '' }])}
            >
              <PlusIcon className="size-3.5" />
              Thêm thuộc tính
            </button>
          </div>
          {values.attributes.length === 0 ? (
            <p className="rounded-xl bg-[#fafafa] px-3 py-3 text-xs text-[#707070]">
              Chưa có thuộc tính. Ví dụ: material = Cotton, fit = Regular.
            </p>
          ) : (
            <ul className="flex flex-col gap-2">
              {values.attributes.map((attribute, index) => (
                <li key={index} className="grid grid-cols-[minmax(0,2fr)_minmax(0,3fr)_auto] gap-2">
                  <input
                    className={ADMIN_INPUT}
                    list="admin-attribute-names"
                    placeholder="material"
                    aria-label={`Tên thuộc tính ${index + 1}`}
                    value={attribute.name}
                    maxLength={80}
                    onChange={(e) => setAttribute(index, { name: e.target.value.toLowerCase() })}
                  />
                  <input
                    className={ADMIN_INPUT}
                    placeholder="Giá trị"
                    aria-label={`Giá trị thuộc tính ${index + 1}`}
                    value={attribute.value}
                    maxLength={500}
                    onChange={(e) => setAttribute(index, { value: e.target.value })}
                  />
                  <button
                    type="button"
                    aria-label={`Xoá thuộc tính ${index + 1}`}
                    className={ICON_BUTTON}
                    onClick={() =>
                      set(
                        'attributes',
                        values.attributes.filter((_, i) => i !== index),
                      )
                    }
                  >
                    <TrashIcon className="size-4" />
                  </button>
                </li>
              ))}
            </ul>
          )}
          {errors.attributes && <p className="mt-1.5 text-xs text-sale">{errors.attributes}</p>}
          <datalist id="admin-attribute-names">
            {Object.entries(ATTRIBUTE_LABELS).map(([name, label]) => (
              <option key={name} value={name}>
                {label}
              </option>
            ))}
          </datalist>
        </div>
      </fieldset>

      {!disabled && (
        <div className="mt-5 flex justify-end">
          <button type="submit" className={cn(ADMIN_BUTTON, 'h-10 px-5')} disabled={saving}>
            {saving ? 'Đang lưu…' : submitLabel}
          </button>
        </div>
      )}
    </form>
  )
}
