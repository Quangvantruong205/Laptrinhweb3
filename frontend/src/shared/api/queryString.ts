type QueryValue = string | number | boolean | string[] | undefined

/** Bỏ qua giá trị rỗng hoặc false; mảng thành nhiều tham số cùng tên. */
export function queryString(params: Record<string, QueryValue>): string {
  const search = new URLSearchParams()
  for (const [key, value] of Object.entries(params)) {
    if (value === undefined || value === '' || value === false) continue
    if (Array.isArray(value)) value.forEach((v) => search.append(key, v))
    else search.set(key, String(value))
  }
  const query = search.toString()
  return query ? `?${query}` : ''
}
