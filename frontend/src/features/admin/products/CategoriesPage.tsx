import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useState, type FormEvent } from 'react'
import { ApiError, errorMessage, fieldErrors } from '@/shared/api/errors'
import { PencilIcon, PlusIcon } from '@/shared/components/icons'
import { Field } from '@/shared/components/ui/Field'
import { Modal } from '@/shared/components/ui/Modal'
import { useToast } from '@/shared/context/ToastContext'
import { useDocumentTitle } from '@/shared/hooks/useDocumentTitle'
import { cn } from '@/shared/utils/cn'
import { AdminPageHeader } from '../components/AdminPageHeader'
import { LoadError, LoadingRows } from '../components/QueryState'
import { StatusBadge } from '../components/StatusBadge'
import {
  ADMIN_BUTTON,
  ADMIN_BUTTON_OUTLINE,
  ADMIN_INPUT,
  ADMIN_TEXTAREA,
  ICON_BUTTON,
  TABLE,
  TABLE_WRAP,
  TD,
  TH,
} from '../components/styles'
import { CATEGORY_STATUS } from './labels'
import {
  adminKeys,
  createCategory,
  flattenCategories,
  listCategories,
  SLUG_MESSAGE,
  SLUG_PATTERN,
  updateCategory,
  type AdminCategory,
  type CategoryStatus,
} from './productAdminApi'

type Editing = { mode: 'create' } | { mode: 'edit'; category: AdminCategory }

export function CategoriesPage() {
  useDocumentTitle('Danh mục')
  const categories = useQuery({ queryKey: adminKeys.categories, queryFn: ({ signal }) => listCategories(signal) })
  const [editing, setEditing] = useState<Editing | null>(null)
  const rows = flattenCategories(categories.data ?? [])

  return (
    <>
      <AdminPageHeader
        title="Danh mục"
        description="Menu có hai cấp. Danh mục đang ẩn và các danh mục con của nó không hiện trên cửa hàng."
        actions={
          <button type="button" className={cn(ADMIN_BUTTON, 'h-10 px-4')} onClick={() => setEditing({ mode: 'create' })}>
            <PlusIcon className="size-4" />
            Thêm danh mục
          </button>
        }
      />

      <div className={TABLE_WRAP}>
        {categories.isPending ? (
          <LoadingRows />
        ) : categories.isError ? (
          <LoadError error={categories.error} onRetry={() => categories.refetch()} />
        ) : rows.length === 0 ? (
          <p className="py-16 text-center text-sm text-[#707070]">Chưa có danh mục</p>
        ) : (
          <table className={TABLE}>
            <thead>
              <tr>
                <th className={TH}>Tên danh mục</th>
                <th className={TH}>Slug</th>
                <th className={TH}>Thứ tự</th>
                <th className={TH}>Trạng thái</th>
                <th className={TH}>
                  <span className="sr-only">Thao tác</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {rows.map((category) => (
                <tr key={category.id} className={category.parentId ? '' : 'bg-[#fcfcfc]'}>
                  <td className={TD}>
                    <span className={cn('flex items-center gap-2', category.parentId ? 'pl-6 text-[#434343]' : 'font-semibold')}>
                      {category.parentId && <span className="text-[#c4c4c4]">└</span>}
                      {category.name}
                      {!category.parentId && category.children.length > 0 && (
                        <span className="text-xs font-normal text-[#9e9e9e]">{category.children.length} danh mục con</span>
                      )}
                    </span>
                  </td>
                  <td className={cn(TD, 'text-[#707070]')}>{category.slug}</td>
                  <td className={TD}>{category.sortOrder}</td>
                  <td className={TD}>
                    <StatusBadge tone={CATEGORY_STATUS[category.status].tone}>{CATEGORY_STATUS[category.status].label}</StatusBadge>
                  </td>
                  <td className={cn(TD, 'text-right')}>
                    <button
                      type="button"
                      aria-label={`Sửa ${category.name}`}
                      className={cn(ICON_BUTTON, 'inline-grid')}
                      onClick={() => setEditing({ mode: 'edit', category })}
                    >
                      <PencilIcon className="size-4" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {editing && <CategoryDialog editing={editing} roots={categories.data ?? []} onClose={() => setEditing(null)} />}
    </>
  )
}

function CategoryDialog({ editing, roots, onClose }: { editing: Editing; roots: AdminCategory[]; onClose: () => void }) {
  const notify = useToast()
  const queryClient = useQueryClient()
  const current = editing.mode === 'edit' ? editing.category : undefined
  const [form, setForm] = useState({
    name: current?.name ?? '',
    slug: current?.slug ?? '',
    parentId: current?.parentId ?? '',
    description: current?.description ?? '',
    sortOrder: String(current?.sortOrder ?? 0),
    status: current?.status ?? ('ACTIVE' as CategoryStatus),
  })
  const [errors, setErrors] = useState<Record<string, string | undefined>>({})
  // Danh mục đã có con phải là danh mục gốc; danh mục cha chỉ chọn trong các danh mục gốc khác
  const parentOptions = roots.filter((root) => root.id !== current?.id)
  const mustStayRoot = (current?.children.length ?? 0) > 0

  const save = useMutation({
    mutationFn: () => {
      const input = {
        name: form.name.trim(),
        slug: form.slug.trim() || undefined,
        parentId: form.parentId || undefined,
        description: form.description.trim() || undefined,
        sortOrder: Number(form.sortOrder) || 0,
      }
      return current ? updateCategory(current.id, { ...input, status: form.status }) : createCategory(input)
    },
    onSuccess: async () => {
      notify(current ? 'Đã lưu danh mục' : 'Đã thêm danh mục')
      await queryClient.invalidateQueries({ queryKey: adminKeys.categories })
      onClose()
    },
    onError: (e) => {
      const fields = fieldErrors(e)
      if (e instanceof ApiError && e.code === 'SLUG_ALREADY_EXISTS') fields.slug = e.message
      setErrors(fields)
      if (Object.keys(fields).length === 0) notify(errorMessage(e))
    },
  })

  const submit = (e: FormEvent) => {
    e.preventDefault()
    const found = {
      name: form.name.trim() ? undefined : 'Vui lòng nhập tên danh mục',
      slug: form.slug && !SLUG_PATTERN.test(form.slug) ? SLUG_MESSAGE : undefined,
    }
    setErrors(found)
    if (!found.name && !found.slug) save.mutate()
  }

  return (
    <Modal
      open
      title={current ? `Sửa danh mục "${current.name}"` : 'Thêm danh mục'}
      onClose={save.isPending ? () => {} : onClose}
      className="max-w-lg"
    >
      <form onSubmit={submit} noValidate>
        <fieldset disabled={save.isPending} className="grid gap-4 sm:grid-cols-2">
          <Field label="Tên danh mục" error={errors.name} className="sm:col-span-2">
            <input
              className={ADMIN_INPUT}
              value={form.name}
              maxLength={120}
              aria-invalid={!!errors.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
            />
          </Field>
          <Field label="Slug" error={errors.slug}>
            <input
              className={ADMIN_INPUT}
              value={form.slug}
              maxLength={150}
              placeholder="Tự tạo từ tên"
              aria-invalid={!!errors.slug}
              onChange={(e) => setForm({ ...form, slug: e.target.value.toLowerCase() })}
            />
          </Field>
          <Field label="Thứ tự" error={errors.sortOrder}>
            <input
              className={ADMIN_INPUT}
              inputMode="numeric"
              value={form.sortOrder}
              onChange={(e) => setForm({ ...form, sortOrder: e.target.value.replace(/\D/g, '').slice(0, 5) })}
            />
          </Field>
          <Field label="Danh mục cha" error={errors.parentId} className="sm:col-span-2">
            <select
              className={ADMIN_INPUT}
              value={form.parentId}
              disabled={mustStayRoot}
              onChange={(e) => setForm({ ...form, parentId: e.target.value })}
            >
              <option value="">Không có (danh mục gốc)</option>
              {parentOptions.map((root) => (
                <option key={root.id} value={root.id}>
                  {root.name}
                </option>
              ))}
            </select>
            {mustStayRoot && <span className="text-xs text-[#9e9e9e]">Danh mục đang có danh mục con nên phải là danh mục gốc</span>}
          </Field>
          <Field label="Mô tả" error={errors.description} className="sm:col-span-2">
            <textarea
              className={ADMIN_TEXTAREA}
              value={form.description}
              maxLength={500}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
            />
          </Field>
          {current && (
            <Field label="Trạng thái" className="sm:col-span-2">
              <select
                className={ADMIN_INPUT}
                value={form.status}
                onChange={(e) => setForm({ ...form, status: e.target.value as CategoryStatus })}
              >
                {Object.entries(CATEGORY_STATUS).map(([value, { label }]) => (
                  <option key={value} value={value}>
                    {label}
                  </option>
                ))}
              </select>
            </Field>
          )}
        </fieldset>
        <div className="mt-6 flex justify-end gap-2">
          <button type="button" className={cn(ADMIN_BUTTON_OUTLINE, 'h-10 px-4')} onClick={onClose} disabled={save.isPending}>
            Huỷ
          </button>
          <button type="submit" className={cn(ADMIN_BUTTON, 'h-10 px-4')} disabled={save.isPending}>
            {save.isPending ? 'Đang lưu…' : current ? 'Lưu' : 'Thêm danh mục'}
          </button>
        </div>
      </form>
    </Modal>
  )
}
