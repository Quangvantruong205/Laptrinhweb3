import { useCallback } from 'react'
import { useSearchParams } from 'react-router'
import { parseSort } from '../sort'

export function useListParams() {
  const [params, setParams] = useSearchParams()
  const page = Math.max(1, Number(params.get('page')) || 1)
  const sort = parseSort(params.get('sort'))

  const update = useCallback(
    (patch: Record<string, string | number | undefined>) => {
      setParams((prev) => {
        const next = new URLSearchParams(prev)
        if (!('page' in patch)) next.delete('page')
        for (const [key, value] of Object.entries(patch)) {
          if (value === undefined || value === '' || (key === 'page' && value === 1) || (key === 'sort' && value === 'newest')) {
            next.delete(key)
          } else {
            next.set(key, String(value))
          }
        }
        return next
      })
      if ('page' in patch) window.scrollTo({ top: 0, behavior: 'smooth' })
    },
    [setParams],
  )

  return { params, page, sort, update }
}
