import { useMutation } from '@tanstack/react-query'
import { useState, type FormEvent } from 'react'
import { Link, Navigate, useSearchParams } from 'react-router'
import { errorMessage, fieldErrors } from '@/shared/api/errors'
import { Field } from '@/shared/components/ui/Field'
import { BUTTON_SOLID, INPUT } from '@/shared/components/ui/styles'
import { useToast } from '@/shared/context/ToastContext'
import { useDocumentTitle } from '@/shared/hooks/useDocumentTitle'
import { cn } from '@/shared/utils/cn'
import { useAuth } from './AuthContext'
import { AuthLayout, EMAIL_PATTERN, FormError, PasswordInput } from './AuthLayout'
import { safeRedirect } from './redirect'

interface Errors {
  email?: string
  password?: string
  form?: string
}

export function LoginPage() {
  const { user, login } = useAuth()
  const [params] = useSearchParams()
  const notify = useToast()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [errors, setErrors] = useState<Errors>({})
  const signIn = useMutation({ mutationFn: (credentials: { email: string; password: string }) => login(credentials.email, credentials.password) })
  useDocumentTitle('Đăng nhập')

  const redirect = safeRedirect(params.get('redirect'))
  // Đăng nhập thành công cũng rời trang ở đây
  if (user) return <Navigate to={redirect} replace />

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    const found: Errors = {
      email: EMAIL_PATTERN.test(email.trim()) ? undefined : 'Email không hợp lệ',
      password: password ? undefined : 'Vui lòng nhập mật khẩu',
    }
    setErrors(found)
    if (found.email || found.password) return
    try {
      const signedIn = await signIn.mutateAsync({ email: email.trim(), password })
      notify(`Xin chào, ${signedIn.name}!`)
    } catch (error) {
      const fields = fieldErrors(error)
      setErrors({ email: fields.email, password: fields.password, form: fields.email || fields.password ? undefined : errorMessage(error) })
    }
  }

  return (
    <AuthLayout
      title="Đăng nhập"
      subtitle="Đăng nhập để theo dõi đơn hàng và nhận ưu đãi thành viên"
      footer={
        <>
          Chưa có tài khoản?{' '}
          <Link to={`/register?redirect=${encodeURIComponent(redirect)}`} className="font-semibold underline">
            Đăng ký ngay
          </Link>
        </>
      }
    >
      <form onSubmit={submit} noValidate className="flex flex-col gap-4">
        <Field label="Email" error={errors.email}>
          <input className={INPUT} type="email" value={email} onChange={(e) => setEmail(e.target.value)} aria-invalid={!!errors.email} autoComplete="email" placeholder="ban@vidu.com" />
        </Field>
        <Field label="Mật khẩu" error={errors.password}>
          <PasswordInput value={password} onChange={(e) => setPassword(e.target.value)} aria-invalid={!!errors.password} autoComplete="current-password" />
        </Field>
        <button type="button" onClick={() => notify('Tính năng quên mật khẩu sẽ có ở giai đoạn sau')} className="-mt-1 self-end text-xs text-[#434343] underline">
          Quên mật khẩu?
        </button>
        <FormError message={errors.form} />
        <button type="submit" disabled={signIn.isPending} className={cn(BUTTON_SOLID, 'h-12 text-base')}>
          {signIn.isPending ? 'Đang đăng nhập…' : 'Đăng nhập'}
        </button>
      </form>
    </AuthLayout>
  )
}
