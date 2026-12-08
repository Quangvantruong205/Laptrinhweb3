import { BUTTON_OUTLINE, BUTTON_SOLID } from '@/shared/components/ui/styles'

// cn() không gộp class trùng thuộc tính, nên ô cần bề rộng riêng dùng ADMIN_CONTROL thay vì ADMIN_INPUT
export const ADMIN_CONTROL =
  'h-10 rounded-xl border-[0.8px] border-[#d9d9d9] bg-white px-3 text-sm outline-none transition-colors placeholder:text-[#9e9e9e] focus:border-[#434343] aria-[invalid=true]:border-sale disabled:bg-[#f6f6f6] disabled:text-[#707070]'

export const ADMIN_INPUT = `${ADMIN_CONTROL} w-full`

export const ADMIN_BUTTON = `${BUTTON_SOLID} normal-case`

export const ADMIN_BUTTON_OUTLINE = `${BUTTON_OUTLINE} normal-case`

export const ADMIN_TEXTAREA = `${ADMIN_CONTROL} w-full min-h-24 py-2 leading-relaxed`

export const ADMIN_CARD = 'rounded-2xl bg-white p-4 md:p-5'

export const TABLE_WRAP = 'overflow-x-auto rounded-2xl bg-white'

export const TABLE = 'w-full min-w-[720px] text-sm'

export const TH = 'whitespace-nowrap px-4 py-3 text-left text-xs font-semibold tracking-wide text-[#707070] uppercase'

export const TD = 'border-t-[0.8px] border-[#efefef] px-4 py-3 align-middle'

export const ICON_BUTTON =
  'grid size-9 shrink-0 place-items-center rounded-xl text-[#434343] transition-colors hover:bg-black/5 disabled:cursor-not-allowed disabled:opacity-40'
