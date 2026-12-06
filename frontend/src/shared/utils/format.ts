export type CurrencyCode = 'VND' | 'USD' | 'EUR' | 'GBP' | 'JPY' | 'SGD'

export interface CurrencyOption {
  code: CurrencyCode
  flag: string
  vndPerUnit: number
  symbol: string
  decimals: number
}

export const CURRENCIES: CurrencyOption[] = [
  { code: 'VND', flag: 'vn', vndPerUnit: 1, symbol: '₫', decimals: 0 },
  { code: 'USD', flag: 'us', vndPerUnit: 26300, symbol: '$', decimals: 2 },
  { code: 'EUR', flag: 'eu', vndPerUnit: 30500, symbol: '€', decimals: 2 },
  { code: 'GBP', flag: 'gb', vndPerUnit: 35100, symbol: '£', decimals: 2 },
  { code: 'JPY', flag: 'jp', vndPerUnit: 172, symbol: '¥', decimals: 0 },
  { code: 'SGD', flag: 'sg', vndPerUnit: 20300, symbol: 'S$', decimals: 2 },
]

export const isCurrencyCode = (value: unknown): value is CurrencyCode =>
  CURRENCIES.some((c) => c.code === value)

const vndFormatter = new Intl.NumberFormat('vi-VN')

export function formatVND(amount: number): string {
  return `${vndFormatter.format(amount)}₫`
}

export function formatPrice(amountVND: number, code: CurrencyCode = 'VND'): string {
  const currency = CURRENCIES.find((c) => c.code === code)
  if (!currency || currency.code === 'VND') return formatVND(amountVND)
  const value = new Intl.NumberFormat('en-US', {
    minimumFractionDigits: currency.decimals,
    maximumFractionDigits: currency.decimals,
  }).format(amountVND / currency.vndPerUnit)
  return `${currency.symbol}${value}`
}
