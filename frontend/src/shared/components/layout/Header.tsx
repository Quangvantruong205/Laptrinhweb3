import { useEffect, useRef, useState, type ReactNode } from 'react'
import { NAV_ITEMS, type NavItem, type NavLink } from '@/shared/config/site'
import { cn } from '@/shared/utils/cn'
import { BagIcon, ChevronUpSmallIcon, GlobeIcon, MenuIcon, SearchIcon, UserCircleIcon } from '../icons'
import { Logo } from './Logo'
import { MobileDrawer } from './MobileDrawer'

const ACTIVE_KEY = 'home'

const POPOVER_SHADOW =
  'shadow-[0_5px_5px_-3px_rgba(0,0,0,0.2),0_8px_10px_1px_rgba(0,0,0,0.14),0_3px_14px_2px_rgba(0,0,0,0.12)]'

export function Header() {
  const [drawerOpen, setDrawerOpen] = useState(false)

  return (
    <header className="sticky top-0 z-[1100]">
      <div className="bg-white shadow-[4px_20px_20px_-20px_rgba(16,24,40,0.06)] backdrop-blur-[6px]">
        <div className="mx-auto flex h-14 max-w-[1440px] items-center justify-between px-4 md:px-6 lg:h-[76px]">
          <button
            type="button"
            aria-label="Mở menu"
            aria-expanded={drawerOpen}
            onClick={() => setDrawerOpen(true)}
            className="grid size-8 shrink-0 place-items-center p-1 text-black xl:hidden"
          >
            <MenuIcon className="size-6" />
          </button>

          <Logo className="h-9" />

          <nav aria-label="Điều hướng chính" className="hidden h-full flex-1 justify-evenly xl:flex">
            {NAV_ITEMS.map((item) => (
              <DesktopNavItem key={item.key} item={item} active={item.key === ACTIVE_KEY} />
            ))}
          </nav>

          <div className="hidden items-center gap-4 text-[#434343] xl:flex">
            <HeaderIconButton label="Tìm kiếm">
              <SearchIcon className="size-5" />
            </HeaderIconButton>
            <HeaderIconButton label="Ngôn ngữ">
              <GlobeIcon className="size-5" />
            </HeaderIconButton>
            <HeaderIconButton label="Giỏ hàng">
              <BagIcon className="size-5" />
            </HeaderIconButton>
          </div>
          <a
            href="/login"
            className="ml-4 hidden h-9 shrink-0 items-center gap-2 rounded-2xl bg-[#434343] pr-3 pl-2 text-sm font-semibold text-white transition-colors hover:bg-[#2c2c2c] xl:inline-flex"
          >
            <UserCircleIcon className="size-6" />
            Đăng nhập
          </a>

          <div className="flex items-center gap-2 text-black xl:hidden">
            <MobileIconButton label="Tìm kiếm">
              <SearchIcon className="size-6" />
            </MobileIconButton>
            <MobileIconButton label="Giỏ hàng">
              <BagIcon className="size-6" />
            </MobileIconButton>
            <MobileIconButton label="Ngôn ngữ">
              <GlobeIcon className="size-6" />
            </MobileIconButton>
            <MobileIconButton label="Tài khoản" href="/login">
              <UserCircleIcon className="h-5 w-[21px]" />
            </MobileIconButton>
          </div>
        </div>
      </div>

      <MobileDrawer open={drawerOpen} activeKey={ACTIVE_KEY} onClose={() => setDrawerOpen(false)} />
    </header>
  )
}

function HeaderIconButton({ label, children }: { label: string; children: ReactNode }) {
  return (
    <button
      type="button"
      aria-label={label}
      className="grid size-6 place-items-center rounded-full p-0.5 transition-colors hover:text-black"
    >
      {children}
    </button>
  )
}

function MobileIconButton({ label, href, children }: { label: string; href?: string; children: ReactNode }) {
  const className = 'grid size-8 place-items-center p-1'
  return href ? (
    <a href={href} aria-label={label} className={className}>
      {children}
    </a>
  ) : (
    <button type="button" aria-label={label} className={className}>
      {children}
    </button>
  )
}

function DesktopNavItem({ item, active }: { item: NavItem; active: boolean }) {
  const [open, setOpen] = useState(false)
  const closeTimer = useRef<number | undefined>(undefined)
  const wrapperRef = useRef<HTMLDivElement>(null)

  useEffect(() => () => window.clearTimeout(closeTimer.current), [])

  useEffect(() => {
    if (!open) return
    const onPointerDown = (e: PointerEvent) => {
      if (!wrapperRef.current?.contains(e.target as Node)) setOpen(false)
    }
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false)
    }
    document.addEventListener('pointerdown', onPointerDown)
    document.addEventListener('keydown', onKeyDown)
    return () => {
      document.removeEventListener('pointerdown', onPointerDown)
      document.removeEventListener('keydown', onKeyDown)
    }
  }, [open])

  const color = item.tone === 'sale' ? 'text-sale' : active ? 'text-black' : 'text-[#434343]'
  const textClass = cn('text-base', active ? 'font-bold' : 'font-normal', color)

  if (!item.children) {
    return (
      <a
        href={item.href}
        aria-current={active ? 'page' : undefined}
        className={cn('flex h-full items-center', textClass)}
      >
        {item.label}
      </a>
    )
  }

  const show = () => {
    window.clearTimeout(closeTimer.current)
    setOpen(true)
  }
  const hide = () => {
    closeTimer.current = window.setTimeout(() => setOpen(false), 150)
  }

  return (
    <div ref={wrapperRef} className="relative flex h-full items-center" onMouseEnter={show} onMouseLeave={hide}>
      <button
        type="button"
        aria-haspopup="true"
        aria-expanded={open}
        onClick={() => setOpen((v) => !v)}
        className={cn('flex h-full items-center gap-1', textClass)}
      >
        {item.label}
        <ChevronUpSmallIcon className={cn('size-4 transition-transform duration-200', !open && 'rotate-180')} />
      </button>

      {open && (
        <div className={cn('absolute top-full left-0 z-10 min-w-[220px] rounded bg-white py-2', POPOVER_SHADOW)}>
          <DropdownList links={item.children} onNavigate={() => setOpen(false)} />
        </div>
      )}
    </div>
  )
}

function DropdownList({ links, onNavigate }: { links: NavLink[]; onNavigate: () => void }) {
  const [expanded, setExpanded] = useState<string | null>(null)
  const itemClass = 'block px-4 py-1.5 text-sm leading-6 text-[#141414] transition-colors hover:bg-black/4'

  return (
    <ul role="menu">
      {links.map((link) => {
        if (!link.children) {
          return (
            <li key={link.label} role="none">
              <a role="menuitem" href={link.href} onClick={onNavigate} className={itemClass}>
                {link.label}
              </a>
            </li>
          )
        }
        const isOpen = expanded === link.label
        return (
          <li key={link.label} role="none">
            <button
              type="button"
              role="menuitem"
              aria-expanded={isOpen}
              onClick={() => setExpanded(isOpen ? null : link.label)}
              className={cn(itemClass, 'flex w-full items-center justify-between gap-4 text-left')}
            >
              {link.label}
              <ChevronUpSmallIcon className={cn('size-4 transition-transform duration-200', !isOpen && 'rotate-180')} />
            </button>
            {isOpen && (
              <ul role="menu" className="pb-1">
                {link.children.map((child) => (
                  <li key={child.label} role="none">
                    <a
                      role="menuitem"
                      href={child.href}
                      onClick={onNavigate}
                      className="block py-1.5 pr-4 pl-8 text-sm leading-6 text-[#434343] transition-colors hover:bg-black/4"
                    >
                      {child.label}
                    </a>
                  </li>
                ))}
              </ul>
            )}
          </li>
        )
      })}
    </ul>
  )
}
