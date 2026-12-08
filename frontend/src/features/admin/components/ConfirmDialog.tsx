import type { ReactNode } from 'react'
import { Modal } from '@/shared/components/ui/Modal'
import { cn } from '@/shared/utils/cn'
import { ADMIN_BUTTON, ADMIN_BUTTON_OUTLINE } from '../components/styles'

export function ConfirmDialog({
  open,
  title,
  children,
  confirmLabel,
  danger = false,
  pending = false,
  onConfirm,
  onClose,
}: {
  open: boolean
  title: string
  children: ReactNode
  confirmLabel: string
  danger?: boolean
  pending?: boolean
  onConfirm: () => void
  onClose: () => void
}) {
  return (
    <Modal open={open} title={title} onClose={pending ? () => {} : onClose} className="max-w-md">
      <div className="text-sm leading-relaxed text-[#434343]">{children}</div>
      <div className="mt-6 flex justify-end gap-2">
        <button type="button" className={cn(ADMIN_BUTTON_OUTLINE, 'h-10 px-4')} onClick={onClose} disabled={pending}>
          Huỷ
        </button>
        <button
          type="button"
          className={cn(ADMIN_BUTTON, 'h-10 px-4', danger && 'bg-[#c0262d] hover:bg-[#a11f25]')}
          onClick={onConfirm}
          disabled={pending}
        >
          {pending ? 'Đang xử lý…' : confirmLabel}
        </button>
      </div>
    </Modal>
  )
}
