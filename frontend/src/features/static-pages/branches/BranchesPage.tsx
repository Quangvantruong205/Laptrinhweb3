import { useState } from 'react'
import { useLocation, useNavigate } from 'react-router'
import { ClockIcon, MapPinIcon, PhoneIcon, SearchIcon } from '@/shared/components/icons'
import { AccordionItem } from '@/shared/components/ui/Accordion'
import { BUTTON_SOLID, INPUT } from '@/shared/components/ui/styles'
import { BRANCHES, toTel, type Branch } from '@/shared/config/site'
import { useDocumentTitle } from '@/shared/hooks/useDocumentTitle'
import { cn } from '@/shared/utils/cn'
import { normalizeText } from '@/shared/utils/text'
import { StaticPage } from '../components/StaticPage'

const AREAS = [...new Set(BRANCHES.map((b) => b.area))]
const PIN_SLOTS = [
  [32, 34],
  [66, 26],
  [46, 64],
  [76, 60],
  [20, 72],
] as const

export function BranchesPage() {
  const { hash } = useLocation()
  const navigate = useNavigate()
  const [query, setQuery] = useState('')
  useDocumentTitle('Hệ thống chi nhánh')

  const selected = BRANCHES.find((b) => b.id === decodeURIComponent(hash.slice(1))) ?? BRANCHES[0]
  const [openAreas, setOpenAreas] = useState(() => new Set([selected.area]))
  const [shownId, setShownId] = useState(selected.id)
  if (shownId !== selected.id) {
    setShownId(selected.id)
    setOpenAreas((prev) => new Set(prev).add(selected.area))
  }

  const keyword = normalizeText(query.trim())
  const matches = keyword ? BRANCHES.filter((b) => normalizeText(`${b.name} ${b.address}`).includes(keyword)) : BRANCHES

  // Không gắn id theo hash lên phần tử để ScrollRestoration không cuộn trang mỗi lần chọn
  const select = (id: string) => navigate({ hash: `#${id}` }, { replace: true, preventScrollReset: true })

  const toggleArea = (area: string) =>
    setOpenAreas((prev) => {
      const next = new Set(prev)
      if (next.has(area)) next.delete(area)
      else next.add(area)
      return next
    })

  return (
    <StaticPage
      crumbs={[{ label: 'Chi nhánh' }]}
      title="Hệ thống chi nhánh"
      description={`${BRANCHES.length} cửa hàng tại ${AREAS.length} tỉnh thành, mở cửa ${BRANCHES[0].hours} tất cả các ngày trong tuần.`}
    >
      <div className="grid gap-6 lg:grid-cols-[400px_1fr] lg:items-start">
        <aside className="rounded-2xl bg-white p-4 md:p-6">
          <label className="relative block">
            <span className="sr-only">Tìm chi nhánh</span>
            <SearchIcon className="pointer-events-none absolute top-1/2 left-4 size-5 -translate-y-1/2 text-[#9e9e9e]" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Tìm theo tên, quận, thành phố"
              className={cn(INPUT, 'pl-11')}
            />
          </label>
          <div className="mt-2">
            {AREAS.map((area) => {
              const branches = matches.filter((b) => b.area === area)
              if (branches.length === 0) return null
              return (
                <AccordionItem
                  key={area}
                  title={`${area} (${branches.length})`}
                  open={keyword !== '' || openAreas.has(area)}
                  onToggle={() => toggleArea(area)}
                >
                  <ul className="flex flex-col gap-1">
                    {branches.map((b) => (
                      <li key={b.id}>
                        <BranchRow branch={b} active={b.id === selected.id} onSelect={() => select(b.id)} />
                      </li>
                    ))}
                  </ul>
                </AccordionItem>
              )
            })}
            {matches.length === 0 && <p className="py-8 text-center text-sm text-[#707070]">Không tìm thấy chi nhánh phù hợp.</p>}
          </div>
        </aside>

        <BranchMap selected={selected} onSelect={select} />
      </div>
    </StaticPage>
  )
}

function BranchRow({ branch, active, onSelect }: { branch: Branch; active: boolean; onSelect: () => void }) {
  return (
    <div className={cn('rounded-xl p-3 transition-colors', active ? 'bg-[#f6f6f6]' : 'hover:bg-black/3')}>
      <button type="button" aria-pressed={active} onClick={onSelect} className="w-full text-left">
        <span className={cn('block text-sm text-[#141414]', active ? 'font-bold' : 'font-semibold')}>{branch.name}</span>
        <span className="mt-1 flex gap-2 text-sm">
          <MapPinIcon className="mt-0.5 size-4 shrink-0" />
          {branch.address}
        </span>
      </button>
      <div className="mt-1 flex flex-wrap gap-x-4 gap-y-1 pl-6 text-sm">
        <a href={toTel(branch.phone)} className="flex items-center gap-1 hover:underline">
          <PhoneIcon className="size-4" />
          {branch.phone}
        </a>
        <span className="flex items-center gap-1">
          <ClockIcon className="size-4" />
          {branch.hours}
        </span>
      </div>
    </div>
  )
}

function BranchMap({ selected, onSelect }: { selected: Branch; onSelect: (id: string) => void }) {
  const areaBranches = BRANCHES.filter((b) => b.area === selected.area)
  return (
    <section aria-label={`Bản đồ chi nhánh ${selected.area}`} className="overflow-hidden rounded-2xl bg-[#eef0f2] lg:sticky lg:top-24">
      <div className="relative">
        <div className="relative aspect-[4/3] lg:aspect-auto lg:h-[600px]">
          <MapBackdrop />
          {areaBranches.map((b, i) => {
            const [x, y] = PIN_SLOTS[i % PIN_SLOTS.length]
            const active = b.id === selected.id
            return (
              <button
                key={b.id}
                type="button"
                aria-label={b.name}
                aria-pressed={active}
                onClick={() => onSelect(b.id)}
                style={{ left: `${x}%`, top: `${y}%` }}
                className={cn(
                  'absolute flex -translate-x-1/2 -translate-y-full flex-col items-center transition-transform',
                  active ? 'z-10 scale-110' : 'hover:scale-105',
                )}
              >
                {active && (
                  <span className="mb-1 rounded-full bg-[#141414] px-3 py-1 text-xs font-semibold whitespace-nowrap text-white shadow">{b.name}</span>
                )}
                <span
                  className={cn(
                    'grid size-10 place-items-center rounded-full border-2 border-white shadow-md',
                    active ? 'bg-[#141414] text-white' : 'bg-white text-[#434343]',
                  )}
                >
                  <MapPinIcon className="size-5" />
                </span>
              </button>
            )
          })}
          <span className="absolute top-4 left-4 rounded-full bg-white/90 px-3 py-1 text-xs font-semibold">{selected.area}</span>
          <span className="absolute top-4 right-4 rounded-full bg-white/90 px-3 py-1 text-[11px] text-[#707070]">Bản đồ minh hoạ</span>
        </div>

        <div className="p-4 md:absolute md:bottom-4 md:left-4 md:w-[360px] md:p-0">
          <div className="rounded-2xl bg-white p-4 md:shadow-lg">
            <p className="font-bold">{selected.name}</p>
            <p className="mt-1 text-sm text-[#5c5c5c]">{selected.address}</p>
            <p className="mt-1 text-sm text-[#5c5c5c]">Giờ mở cửa: {selected.hours}</p>
            <a href={toTel(selected.phone)} className={cn(BUTTON_SOLID, 'mt-3 h-10 w-full')}>
              <PhoneIcon className="size-4" />
              Gọi {selected.phone}
            </a>
          </div>
        </div>
      </div>
    </section>
  )
}

const MINOR_X = [90, 190, 290, 490, 590, 690]
const MINOR_Y = [80, 170, 270, 460, 540]

function MapBackdrop() {
  return (
    <svg viewBox="0 0 800 600" preserveAspectRatio="xMidYMid slice" aria-hidden="true" className="absolute inset-0 size-full">
      <rect width="800" height="600" fill="#eef0f2" />
      <g stroke="#ffffff" strokeWidth="6" strokeLinecap="round">
        {MINOR_X.map((x) => (
          <line key={`x${x}`} x1={x} y1="0" x2={x} y2="600" />
        ))}
        {MINOR_Y.map((y) => (
          <line key={`y${y}`} x1="0" y1={y} x2="800" y2={y} />
        ))}
      </g>
      <rect x="560" y="36" width="200" height="150" rx="28" fill="#dcebd5" />
      <rect x="60" y="470" width="200" height="110" rx="28" fill="#dcebd5" />
      <circle cx="330" cy="120" r="54" fill="#dcebd5" />
      <path d="M-20 370 C 140 330 250 440 420 400 S 690 310 820 360" fill="none" stroke="#cfe2f1" strokeWidth="44" strokeLinecap="round" />
      <g fill="none" stroke="#ffffff" strokeWidth="16" strokeLinecap="round">
        <path d="M0 230 L800 150" />
        <path d="M410 0 L370 600" />
        <path d="M0 520 C 250 470 520 560 800 490" />
      </g>
    </svg>
  )
}
