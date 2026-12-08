import { errorMessage } from '@/shared/api/errors'
import { cn } from '@/shared/utils/cn'
import { ADMIN_BUTTON_OUTLINE } from '../components/styles'

export function LoadingRows({ label = 'Đang tải…' }: { label?: string }) {
  return (
    <div role="status" className="flex items-center justify-center gap-3 py-16 text-sm text-[#707070]">
      <span className="size-4 animate-spin rounded-full border-2 border-[#d9d9d9] border-t-[#434343]" aria-hidden="true" />
      {label}
    </div>
  )
}

export function LoadError({ error, onRetry }: { error: unknown; onRetry: () => void }) {
  return (
    <div role="alert" className="flex flex-col items-center gap-3 py-16 text-center text-sm">
      <p className="text-[#c0262d]">{errorMessage(error)}</p>
      <button type="button" className={cn(ADMIN_BUTTON_OUTLINE, 'h-9 px-4')} onClick={onRetry}>
        Thử lại
      </button>
    </div>
  )
}
