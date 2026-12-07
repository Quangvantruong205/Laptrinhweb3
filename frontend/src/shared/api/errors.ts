export interface FieldViolation {
  field: string
  message: string
}

const DEFAULT_MESSAGE = 'Có lỗi xảy ra, vui lòng thử lại'
const BUSY_MESSAGE = 'Hệ thống đang bận, vui lòng thử lại sau'
const STATUS_MESSAGES: Record<number, string> = {
  0: 'Không kết nối được máy chủ, vui lòng kiểm tra mạng và thử lại',
  429: 'Bạn thao tác quá nhanh, vui lòng thử lại sau ít phút',
  502: BUSY_MESSAGE,
  503: BUSY_MESSAGE,
  504: BUSY_MESSAGE,
}

/** Lỗi khi gọi API: ProblemDetail như API_CATALOG §1, hoặc status 0 khi không kết nối được server. */
export class ApiError extends Error {
  readonly status: number
  readonly code: string
  readonly errors: FieldViolation[]
  readonly traceId?: string

  constructor(status: number, code: string, message: string, errors: FieldViolation[] = [], traceId?: string) {
    super(message)
    this.name = 'ApiError'
    this.status = status
    this.code = code
    this.errors = errors
    this.traceId = traceId
  }

  fieldErrors(): Record<string, string> {
    const result: Record<string, string> = {}
    for (const { field, message } of this.errors) result[field] ??= message
    return result
  }
}

export const networkError = () => new ApiError(0, 'NETWORK_ERROR', STATUS_MESSAGES[0])

const isRecord = (value: unknown): value is Record<string, unknown> => typeof value === 'object' && value !== null
const isViolation = (value: unknown): value is FieldViolation =>
  isRecord(value) && typeof value.field === 'string' && typeof value.message === 'string'
const text = (value: unknown) => (typeof value === 'string' && value ? value : undefined)

export async function toApiError(response: Response): Promise<ApiError> {
  const body: unknown = await response.json().catch(() => null)
  const problem = isRecord(body) ? body : {}
  return new ApiError(
    response.status,
    text(problem.code) ?? `HTTP_${response.status}`,
    text(problem.message) ?? STATUS_MESSAGES[response.status] ?? DEFAULT_MESSAGE,
    Array.isArray(problem.errors) ? problem.errors.filter(isViolation) : [],
    text(problem.traceId) ?? response.headers.get('X-Correlation-Id') ?? undefined,
  )
}

export const errorMessage = (error: unknown) => (error instanceof ApiError ? error.message : DEFAULT_MESSAGE)

export const fieldErrors = (error: unknown) => (error instanceof ApiError ? error.fieldErrors() : {})
