/** Cùng quy tắc với auth-service để báo lỗi ngay, trước khi gửi request. */
export const PHONE_PATTERN = /^(0\d{9})?$/
export const PHONE_MESSAGE = 'Số điện thoại gồm 10 số, bắt đầu bằng 0'
export const NAME_MAX_LENGTH = 150

const PASSWORD_MIN_LENGTH = 8
// BCrypt chỉ đọc tối đa 72 byte; server từ chối mật khẩu dài hơn chứ không cắt bớt
const PASSWORD_MAX_BYTES = 72

export function passwordError(password: string): string | undefined {
  if (password.length < PASSWORD_MIN_LENGTH) return 'Mật khẩu cần từ 8 đến 72 ký tự'
  if (new TextEncoder().encode(password).length > PASSWORD_MAX_BYTES) return 'Mật khẩu quá dài: tối đa 72 byte (chữ có dấu tính 2–3 byte)'
  return undefined
}

export const normalizePhone = (phone: string) => phone.replace(/[\s.-]/g, '')
