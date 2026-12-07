import { useState, type InputHTMLAttributes, type ReactNode } from 'react'
import { EyeIcon } from '@/shared/components/icons'
import { INPUT } from '@/shared/components/ui/styles'
import { useToast } from '@/shared/context/ToastContext'
import { cn } from '@/shared/utils/cn'

export function AuthLayout({ title, subtitle, children, footer }: { title: string; subtitle: string; children: ReactNode; footer: ReactNode }) {
  const notify = useToast()
  return (
    <main className="flex flex-1 items-start justify-center bg-page px-4 py-10 md:py-16">
      <div className="w-full max-w-[480px] rounded-2xl bg-white p-6 md:p-10">
        <h1 className="text-center text-[28px] leading-9 font-bold md:text-[32px] md:leading-10">{title}</h1>
        <p className="mt-2 text-center text-sm text-[#707070]">{subtitle}</p>
        <div className="mt-8">{children}</div>

        <div className="my-6 flex items-center gap-3 text-xs text-[#9e9e9e]">
          <span className="h-px flex-1 bg-[#e7e7e7]" />
          hoặc
          <span className="h-px flex-1 bg-[#e7e7e7]" />
        </div>
        <div className="grid grid-cols-2 gap-3">
          {['Google', 'Facebook'].map((provider) => (
            <button
              key={provider}
              type="button"
              onClick={() => notify(`Đăng nhập bằng ${provider} chưa hỗ trợ trong bản demo`)}
              className="h-11 rounded-2xl border-[0.8px] border-[#d9d9d9] text-sm font-medium transition-colors hover:border-[#434343]"
            >
              {provider}
            </button>
          ))}
        </div>
        <p className="mt-8 text-center text-sm">{footer}</p>
      </div>
    </main>
  )
}

export function PasswordInput(props: InputHTMLAttributes<HTMLInputElement>) {
  const [visible, setVisible] = useState(false)
  return (
    <span className="relative block">
      <input {...props} type={visible ? 'text' : 'password'} className={cn(INPUT, 'pr-12')} />
      <button
        type="button"
        aria-label={visible ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'}
        onClick={() => setVisible((v) => !v)}
        className="absolute top-1/2 right-3 grid size-8 -translate-y-1/2 place-items-center text-[#707070]"
      >
        <EyeIcon off={visible} className="size-5" />
      </button>
    </span>
  )
}

export function FormError({ message }: { message?: string }) {
  if (!message) return null
  return (
    <p role="alert" className="rounded-xl bg-sale/10 px-4 py-3 text-sm text-maroon">
      {message}
    </p>
  )
}

export const EMAIL_PATTERN = /^\S+@\S+\.\S+$/
