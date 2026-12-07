const BUTTON_BASE =
  'inline-flex items-center justify-center gap-2 rounded-2xl px-3 py-2 text-sm font-semibold capitalize transition-colors disabled:cursor-not-allowed'

export const BUTTON_OUTLINE = `${BUTTON_BASE} border-[0.8px] border-[#434343] text-[#434343] hover:border-[#141414] hover:bg-[rgba(20,20,20,0.04)] disabled:opacity-50`

export const BUTTON_SOLID = `${BUTTON_BASE} bg-[#434343] text-white hover:bg-[#2c2c2c] disabled:bg-[#eee] disabled:text-black/40`

export const CONTAINER = 'mx-auto w-full max-w-[1280px] px-4 md:px-6'

export const CARD = 'rounded-2xl bg-white p-4 md:p-6'

export const INPUT =
  'h-12 w-full rounded-2xl border-[0.8px] border-[#d9d9d9] bg-white px-4 text-sm outline-none transition-colors placeholder:text-[#9e9e9e] focus:border-[#434343] aria-[invalid=true]:border-sale'
