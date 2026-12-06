import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react'
import { SITE, toTel } from '@/shared/config/site'
import { useCurrency } from '@/shared/context/CurrencyContext'
import { cn } from '@/shared/utils/cn'
import { CURRENCIES } from '@/shared/utils/format'
import { MapPinIcon, MessengerIcon, PhoneIcon } from '../icons'

type Panel = 'currency' | 'contact'

const PANEL_CLASS =
  'absolute right-[calc(100%+17px)] bottom-0 w-[140px] origin-bottom-right overflow-hidden rounded-[10px] border-[0.8px] border-[#e8e8e8] bg-white py-1.5 shadow-[0_12px_32px_rgba(0,0,0,0.16)] transition-[opacity,transform] duration-[160ms]'

const CONTACT_ITEMS: { key: string; label: string; href: string; icon: ReactNode; style: CSSProperties }[] = [
  {
    key: 'zalo',
    label: 'Zalo',
    href: '#',
    icon: <span className="text-[8px] font-bold tracking-tight">Zalo</span>,
    style: { background: '#0068ff' },
  },
  {
    key: 'messenger',
    label: 'Messenger',
    href: '#',
    icon: <MessengerIcon className="size-4" />,
    style: { background: 'linear-gradient(135deg, #00b2ff, #a033ff 60%, #ff5c87)' },
  },
  {
    key: 'phone',
    label: 'Gọi điện',
    href: toTel(SITE.contact.customerCare),
    icon: <PhoneIcon className="size-4" />,
    style: { background: '#22c55e' },
  },
  {
    key: 'branches',
    label: 'Chi nhánh',
    href: '/branches',
    icon: <MapPinIcon className="size-4" />,
    style: { background: '#000' },
  },
]

export function FloatingDock() {
  const { currency, setCurrency } = useCurrency()
  const [collapsed, setCollapsed] = useState(false)
  const [panel, setPanel] = useState<Panel | null>(null)
  const rootRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!panel) return
    const onPointerDown = (e: PointerEvent) => {
      if (!rootRef.current?.contains(e.target as Node)) setPanel(null)
    }
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setPanel(null)
    }
    document.addEventListener('pointerdown', onPointerDown)
    document.addEventListener('keydown', onKeyDown)
    return () => {
      document.removeEventListener('pointerdown', onPointerDown)
      document.removeEventListener('keydown', onKeyDown)
    }
  }, [panel])

  const toggle = (next: Panel) => setPanel((current) => (current === next ? null : next))
  const panelState = (name: Panel) =>
    panel === name ? 'scale-100 opacity-100' : 'pointer-events-none invisible scale-95 opacity-0'

  return (
    <div ref={rootRef} className="fixed right-6 bottom-6 z-[999] flex flex-col items-center gap-[5.5px]">
      <button
        type="button"
        aria-expanded={!collapsed}
        aria-label={collapsed ? 'Hiện thanh tiện ích' : 'Ẩn thanh tiện ích'}
        onClick={() => {
          setCollapsed((v) => !v)
          setPanel(null)
        }}
        className="flex h-6 items-center gap-[3.5px] rounded-full border-[0.8px] border-[#e8e8e8] bg-white/94 px-[9px] text-[10.5px] font-medium text-[#6b6b6b] shadow-[0_4px_12px_rgba(0,0,0,0.08)] transition-colors hover:text-black"
      >
        {collapsed ? 'Hiện' : 'Ẩn'}
        <svg
          viewBox="0 0 16 16"
          className={cn('size-3 transition-transform duration-200', collapsed && 'rotate-180')}
          fill="none"
          stroke="currentColor"
          strokeWidth="1.4"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <path d="M5.2 3.2 L10 8 L5.2 12.8" />
        </svg>
      </button>

      {!collapsed && (
        <div className="flex animate-dock-in flex-col items-center gap-1.5 rounded-full border-[0.8px] border-[#e8e8e8] bg-white/94 p-1.5 shadow-[0_10px_24px_rgba(0,0,0,0.14)] backdrop-blur-[10px]">
          <div className="relative">
            <button
              type="button"
              aria-label={`Tiền tệ: ${currency}`}
              aria-haspopup="listbox"
              aria-expanded={panel === 'currency'}
              onClick={() => toggle('currency')}
              className="grid size-11 place-items-center rounded-full bg-black text-[9px] font-semibold text-white shadow-[0_2.5px_7px_rgba(0,0,0,0.22)] transition-transform duration-200 hover:-translate-y-px"
            >
              {currency}
            </button>
            <div role="listbox" aria-label="Tiền tệ" className={cn(PANEL_CLASS, panelState('currency'))}>
              <PanelHeader title="Tiền tệ" onClose={() => setPanel(null)} />
              {CURRENCIES.map((option) => {
                const selected = option.code === currency
                return (
                  <button
                    key={option.code}
                    type="button"
                    role="option"
                    aria-selected={selected}
                    onClick={() => {
                      setCurrency(option.code)
                      setPanel(null)
                    }}
                    className={cn(
                      'flex w-full items-center gap-2 px-3 py-[7.5px] text-left text-xs font-medium transition-colors',
                      selected ? 'bg-black text-white' : 'text-[#222] hover:bg-[#f5f5f5]',
                    )}
                  >
                    <img
                      src={`https://flagcdn.com/20x15/${option.flag}.png`}
                      srcSet={`https://flagcdn.com/40x30/${option.flag}.png 2x`}
                      width={20}
                      height={15}
                      alt=""
                      loading="lazy"
                      className="h-[15px] w-5 rounded-[2px] object-cover"
                    />
                    <span>{option.code}</span>
                    <span className="ml-auto opacity-60">{option.symbol}</span>
                  </button>
                )
              })}
            </div>
          </div>

          <div className="relative">
            <button
              type="button"
              aria-label="Liên hệ"
              aria-haspopup="menu"
              aria-expanded={panel === 'contact'}
              onClick={() => toggle('contact')}
              className="fab"
            >
              <svg className="fab-icon" viewBox="0 0 24 24" width="22" height="22" aria-hidden="true">
                <path
                  fill="#fff"
                  d="M5 5.4C5 4.18 5.98 3.2 7.2 3.2h9.6c1.22 0 2.2.98 2.2 2.2v7.2c0 1.22-.98 2.2-2.2 2.2h-2.85l-2.9 2.6c-.5.45-1.3.09-1.3-.6v-2H7.2c-1.22 0-2.2-.98-2.2-2.2V5.4Z"
                />
                <circle className="fab-dot" cx="8.8" cy="9" r="1.15" fill="#000" />
                <circle className="fab-dot" cx="12" cy="9" r="1.15" fill="#000" />
                <circle className="fab-dot" cx="15.2" cy="9" r="1.15" fill="#000" />
              </svg>
              <span className="fab-bar fab-bar-1" />
              <span className="fab-bar fab-bar-2" />
            </button>
            <div role="menu" aria-label="Liên hệ" className={cn(PANEL_CLASS, panelState('contact'))}>
              <PanelHeader title="Liên hệ" onClose={() => setPanel(null)} />
              {CONTACT_ITEMS.map((item) => (
                <a
                  key={item.key}
                  role="menuitem"
                  href={item.href}
                  onClick={() => setPanel(null)}
                  className="flex items-center gap-2.5 px-3 py-1.5 text-xs font-medium text-[#222] transition-colors hover:bg-[#f5f5f5]"
                >
                  <span className="grid size-7 shrink-0 place-items-center rounded-full text-white" style={item.style}>
                    {item.icon}
                  </span>
                  {item.label}
                </a>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

function PanelHeader({ title, onClose }: { title: string; onClose: () => void }) {
  return (
    <div className="flex items-center justify-between px-3 pt-0.5 pb-1.5">
      <span className="text-[9.5px] font-semibold tracking-wide text-[#8a8a8a]">{title}</span>
      <button
        type="button"
        aria-label="Đóng"
        onClick={onClose}
        className="grid size-4 place-items-center text-base leading-none text-[#b0b0b0] transition-colors hover:text-[#6b6b6b]"
      >
        ×
      </button>
    </div>
  )
}
