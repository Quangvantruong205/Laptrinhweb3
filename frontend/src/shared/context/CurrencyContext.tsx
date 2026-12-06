import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from 'react'
import { formatPrice, isCurrencyCode, type CurrencyCode } from '@/shared/utils/format'

interface CurrencyContextValue {
  currency: CurrencyCode
  setCurrency: (code: CurrencyCode) => void
  format: (amountVND: number) => string
}

const STORAGE_KEY = 'fs-currency'

const CurrencyContext = createContext<CurrencyContextValue | null>(null)

function readStoredCurrency(): CurrencyCode {
  try {
    const stored = localStorage.getItem(STORAGE_KEY)
    return isCurrencyCode(stored) ? stored : 'VND'
  } catch {
    return 'VND'
  }
}

export function CurrencyProvider({ children }: { children: ReactNode }) {
  const [currency, setCurrencyState] = useState<CurrencyCode>(readStoredCurrency)

  const setCurrency = useCallback((code: CurrencyCode) => {
    setCurrencyState(code)
    try {
      localStorage.setItem(STORAGE_KEY, code)
    } catch {
      /* bỏ qua khi trình duyệt chặn localStorage */
    }
  }, [])

  const value = useMemo<CurrencyContextValue>(
    () => ({ currency, setCurrency, format: (amount) => formatPrice(amount, currency) }),
    [currency, setCurrency],
  )

  return <CurrencyContext.Provider value={value}>{children}</CurrencyContext.Provider>
}

export function useCurrency(): CurrencyContextValue {
  const context = useContext(CurrencyContext)
  if (!context) throw new Error('useCurrency phải được dùng bên trong <CurrencyProvider>')
  return context
}
