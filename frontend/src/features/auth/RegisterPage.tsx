import { useMutation } from '@tanstack/react-query'
import { useState, type FormEvent } from 'react'
import { Link, Navigate, useSearchParams } from 'react-router'
import { ApiError, errorMessage, fieldErrors } from '@/shared/api/errors'
import { Field } from '@/shared/components/ui/Field'
import { BUTTON_SOLID, INPUT } from '@/shared/components/ui/styles'
import { useToast } from '@/shared/context/ToastContext'
import { useDocumentTitle } from '@/shared/hooks/useDocumentTitle'
import { cn } from '@/shared/utils/cn'
import { useAuth, type RegisterInput } from './AuthContext'
import { AuthLayout, EMAIL_PATTERN, FormError, PasswordInput } from './AuthLayout'
import { safeRedirect } from './redirect'
import { NAME_MAX_LENGTH, normalizePhone, passwordError, PHONE_MESSAGE, PHONE_PATTERN } from './validation'

interface RegisterForm {
  name: string
  email: string
  phone: string
  password: string
  confirm: string
  agree: boolean
}

type Errors = Partial<Record<keyof RegisterForm | 'form', string>>

function validate(form: RegisterForm): Errors {
  const errors: Errors = {}
  if (!form.name.trim()) errors.name = 'Vui lòng nhập họ tên'
  if (!EMAIL_PATTERN.test(form.email.trim())) errors.email = 'Email không hợp lệ'
  if (!PHONE_PATTERN.test(normalizePhone(form.phone))) errors.phone = PHONE_MESSAGE
  errors.password = passwordError(form.password)
  if (form.confirm !== form.password) errors.confirm = 'Mật khẩu nhập lại không khớp'
  if (!form.agree) errors.agree = 'Bạn cần đồng ý với điều khoản'
  return errors
}

function serverErrors(error: unknown): Errors {
  if (error instanceof ApiError && error.code === 'EMAIL_ALREADY_EXISTS') return { email: error.message }
  // errors[].field dùng tên trường của request (fullName), form dùng name
  const { email, password, fullName, phone } = fieldErrors(error)
  if (email || password || fullName || phone) return { email, password, name: fullName, phone }
  return { form: errorMessage(error) }
}

export function RegisterPage() {
  const { user, register } = useAuth()
  const [params] = useSearchParams()
  const notify = useToast()
  const [form, setForm] = useState<RegisterForm>({ name: '', email: '', phone: '', password: '', confirm: '', agree: false })
  const [errors, setErrors] = useState<Errors>({})
  const signUp = useMutation({ mutationFn: register })
  useDocumentTitle('Đăng ký')

  const redirect = safeRedirect(params.get('redirect'))
  // Đăng ký thành công (đã tự đăng nhập) cũng rời trang ở đây
  if (user) return <Navigate to={redirect} replace />

  const set = <K extends keyof RegisterForm>(key: K, value: RegisterForm[K]) => setForm((f) => ({ ...f, [key]: value }))

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    const found = validate(form)
    setErrors(found)
    if (Object.values(found).some(Boolean)) return
    const input: RegisterInput = { name: form.name.trim(), email: form.email.trim(), phone: normalizePhone(form.phone), password: form.password }
    try {
      const created = await signUp.mutateAsync(input)
      notify(`Chào mừng ${created.name}, tài khoản đã được tạo!`)
    } catch (error) {
      setErrors(serverErrors(error))
    }
  }

  return (
    <AuthLayout
      title="Đăng ký"
      subtitle="Trở thành thành viên để theo dõi đơn hàng và nhận ưu đãi"
      footer={
        <>
          Đã có tài khoản?{' '}
          <Link to={`/login?redirect=${encodeURIComponent(redirect)}`} className="font-semibold underline">
            Đăng nhập
          </Link>
        </>
      }
    >
      <form onSubmit={submit} noValidate className="flex flex-col gap-4">
        <Field label="Họ và tên" error={errors.name}>
          <input className={INPUT} value={form.name} onChange={(e) => set('name', e.target.value)} aria-invalid={!!errors.name} autoComplete="name" maxLength={NAME_MAX_LENGTH} />
        </Field>
        <Field label="Email" error={errors.email}>
          <input className={INPUT} type="email" value={form.email} onChange={(e) => set('email', e.target.value)} aria-invalid={!!errors.email} autoComplete="email" />
        </Field>
        <Field label="Số điện thoại (không bắt buộc)" error={errors.phone}>
          <input className={INPUT} value={form.phone} onChange={(e) => set('phone', e.target.value)} aria-invalid={!!errors.phone} inputMode="tel" autoComplete="tel" />
        </Field>
        <Field label="Mật khẩu" error={errors.password}>
          <PasswordInput value={form.password} onChange={(e) => set('password', e.target.value)} aria-invalid={!!errors.password} autoComplete="new-password" />
        </Field>
        <Field label="Nhập lại mật khẩu" error={errors.confirm}>
          <PasswordInput value={form.confirm} onChange={(e) => set('confirm', e.target.value)} aria-invalid={!!errors.confirm} autoComplete="new-password" />
        </Field>
        <label className="flex items-start gap-2 text-sm">
          <input type="checkbox" checked={form.agree} onChange={(e) => set('agree', e.target.checked)} className="mt-0.5 size-4 accent-[#434343]" />
          <span>
            Tôi đồng ý với{' '}
            <Link to="/policies/bao-mat" className="underline">
              chính sách bảo mật
            </Link>{' '}
            và{' '}
            <Link to="/policies/membership" className="underline">
              chính sách thành viên
            </Link>
            .
          </span>
        </label>
        {errors.agree && <span className="-mt-2 text-xs text-sale">{errors.agree}</span>}
        <FormError message={errors.form} />
        <button type="submit" disabled={signUp.isPending} className={cn(BUTTON_SOLID, 'h-12 text-base')}>
          {signUp.isPending ? 'Đang tạo tài khoản…' : 'Tạo tài khoản'}
        </button>
      </form>
    </AuthLayout>
  )
}
