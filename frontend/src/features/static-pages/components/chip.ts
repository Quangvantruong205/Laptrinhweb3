export const CHIP =
  'flex h-10 shrink-0 items-center rounded-[32px] border-[0.8px] border-black px-3 text-sm whitespace-nowrap transition-opacity hover:opacity-100 md:h-12'

export const chipState = (active: boolean) => (active ? 'font-bold' : 'opacity-40')
