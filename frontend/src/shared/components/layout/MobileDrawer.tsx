import { Link } from 'react-router'
import { useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import type { NavItem, NavLink } from '@/shared/config/site'
import { useLockBodyScroll } from '@/shared/hooks/useLockBodyScroll'
import { cn } from '@/shared/utils/cn'
import { ChevronUpSmallIcon } from '../icons'
import { Logo } from './Logo'

interface MobileDrawerProps {
  items: NavItem[]
  open: boolean
  activeKey?: string
  onClose: () => void
}

export function MobileDrawer({ items, open, activeKey, onClose }: MobileDrawerProps) {
  const [expanded, setExpanded] = useState<string | null>(null)
  useLockBodyScroll(open)

  useEffect(() => {
    if (!open) return
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [open, onClose])

  return createPortal(
    <div
      aria-hidden={!open}
      className={cn(
        'fixed inset-0 z-[1200] transition-[visibility] duration-[225ms] xl:hidden',
        open ? 'visible' : 'invisible',
      )}
    >
      <div
        className={cn(
          'absolute inset-0 bg-black/50 transition-opacity duration-[225ms]',
          open ? 'opacity-100' : 'opacity-0',
        )}
        onClick={onClose}
      />
      <aside
        role="dialog"
        aria-modal="true"
        aria-label="Menu"
        className={cn(
          'absolute inset-y-0 left-0 flex w-1/2 flex-col overflow-y-auto bg-white shadow-[0_8px_10px_-5px_rgba(0,0,0,0.2),0_16px_24px_2px_rgba(0,0,0,0.14),0_6px_30px_5px_rgba(0,0,0,0.12)] transition-transform duration-[225ms] ease-[cubic-bezier(0,0,0.2,1)]',
          open ? 'translate-x-0' : '-translate-x-full',
        )}
      >
        <div className="flex h-14 shrink-0 items-center px-4">
          <Logo />
        </div>
        <hr className="border-[#e8e8e8]" />

        <nav aria-label="Menu di động">
          <ul>
            {items.map((item) => {
              const isActive = item.key === activeKey
              if (!item.children) {
                return (
                  <li key={item.key} className="border-b-[0.8px] border-[#e5e5e5]">
                    <Link
                      to={item.href ?? '/'}
                      onClick={onClose}
                      aria-current={isActive ? 'page' : undefined}
                      className={cn(
                        'flex h-8 items-center px-4 text-sm',
                        isActive && 'bg-[#f6f6f6]',
                        item.tone === 'sale' ? 'text-sale' : 'text-black',
                      )}
                    >
                      {item.label}
                    </Link>
                  </li>
                )
              }
              const isOpen = expanded === item.key
              return (
                <li key={item.key} className="border-b-[0.8px] border-[#e5e5e5]">
                  <button
                    type="button"
                    aria-expanded={isOpen}
                    onClick={() => setExpanded(isOpen ? null : item.key)}
                    className="flex h-8 w-full items-center px-4 text-left text-sm text-[#141414]"
                  >
                    {item.label}
                    <ChevronUpSmallIcon
                      className={cn('mr-[-4px] ml-2 size-4 transition-transform duration-200', !isOpen && 'rotate-180')}
                    />
                  </button>
                  {isOpen && <DrawerSubList links={item.children} onNavigate={onClose} />}
                </li>
              )
            })}
          </ul>
        </nav>
      </aside>
    </div>,
    document.body,
  )
}

function DrawerSubList({ links, onNavigate, depth = 1 }: { links: NavLink[]; onNavigate: () => void; depth?: number }) {
  const [expanded, setExpanded] = useState<string | null>(null)
  const padding = depth === 1 ? 'pl-7' : 'pl-10'

  return (
    <ul className="pb-1">
      {links.map((link) =>
        link.children ? (
          <li key={link.label}>
            <button
              type="button"
              aria-expanded={expanded === link.label}
              onClick={() => setExpanded(expanded === link.label ? null : link.label)}
              className={cn('flex min-h-8 w-full items-center pr-4 text-left text-[13px] text-[#434343]', padding)}
            >
              {link.label}
              <ChevronUpSmallIcon
                className={cn(
                  'ml-2 size-4 shrink-0 transition-transform duration-200',
                  expanded !== link.label && 'rotate-180',
                )}
              />
            </button>
            {expanded === link.label && (
              <DrawerSubList links={link.children} onNavigate={onNavigate} depth={depth + 1} />
            )}
          </li>
        ) : (
          <li key={link.label}>
            <Link
              to={link.href ?? '/'}
              onClick={onNavigate}
              className={cn('flex min-h-8 items-center py-1 pr-4 text-[13px] text-[#434343]', padding)}
            >
              {link.label}
            </Link>
          </li>
        ),
      )}
    </ul>
  )
}
