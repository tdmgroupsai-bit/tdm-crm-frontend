import { useMemo, useState } from 'react'
import { Check, ChevronDown, Search, X } from 'lucide-react'
import { Avatar } from '@/components/ui/avatar'
import { Input } from '@/components/ui/input'
import { cn } from '@/lib/utils'
import type { OrgChartPerson } from '@/types/access'

const MAX_SHOWN = 200

function describe(p: OrgChartPerson) {
  return [p.designation?.name, p.region?.name, p.segment?.name].filter(Boolean).join(' · ')
}

/** Searchable single-person choice; the list opens in place (no popover to clip inside modals). */
export function PersonPicker({
  people,
  value,
  onChange,
  placeholder = 'Choose a person',
  emptyText = 'No one fits',
  clearable = false,
  error,
  disabled,
}: {
  people: OrgChartPerson[]
  value: string
  onChange: (id: string) => void
  placeholder?: string
  emptyText?: string
  clearable?: boolean
  error?: boolean
  disabled?: boolean
}) {
  const [open, setOpen] = useState(false)
  const [query, setQuery] = useState('')
  const selected = people.find((p) => p.id === value)

  const filtered = useMemo(() => {
    const needle = query.trim().toLowerCase()
    if (!needle) return people
    return people.filter((p) => `${p.fullName} ${describe(p)} ${p.email}`.toLowerCase().includes(needle))
  }, [people, query])

  const close = () => {
    setOpen(false)
    setQuery('')
  }

  return (
    <div>
      <div
        className={cn(
          'flex min-h-10 w-full items-center gap-2 rounded-xl bg-surface pl-3 pr-1.5 text-sm ring-1 ring-inset ring-slate-200',
          open && 'ring-2 ring-brand-500',
          error && 'ring-rose-400',
          disabled && 'cursor-not-allowed bg-slate-50 opacity-70',
        )}
      >
        <button
          type="button"
          disabled={disabled}
          onClick={() => (open ? close() : setOpen(true))}
          className="flex min-w-0 flex-1 items-center gap-2 py-1.5 text-left focus:outline-none"
        >
          {selected ? (
            <>
              <Avatar firstName={selected.firstName} lastName={selected.lastName} size="sm" />
              <span className="min-w-0">
                <span className="block truncate font-medium text-slate-800">{selected.fullName}</span>
                <span className="block truncate text-[11px] text-slate-400">{describe(selected)}</span>
              </span>
            </>
          ) : (
            <span className="text-slate-400">{placeholder}</span>
          )}
        </button>
        {clearable && selected && !disabled && (
          <button
            type="button"
            onClick={() => onChange('')}
            aria-label="Clear"
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
          >
            <X className="size-3.5" />
          </button>
        )}
        <ChevronDown
          className={cn('pointer-events-none mr-1.5 size-4 shrink-0 text-slate-400 transition-transform', open && 'rotate-180')}
        />
      </div>

      {open && (
        <div className="mt-1.5 rounded-xl bg-surface p-1.5 shadow-sm ring-1 ring-slate-200">
          <Input
            autoFocus
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search by name"
            leftIcon={<Search className="size-4" />}
            className="h-9"
            onKeyDown={(e) => {
              if (e.key === 'Escape') {
                e.preventDefault()
                e.stopPropagation()
                close()
              }
            }}
          />
          <div className="scrollbar-thin mt-1.5 max-h-56 overflow-y-auto">
            {filtered.length === 0 ? (
              <p className="px-2 py-4 text-center text-xs text-slate-400">{people.length ? 'No one matches' : emptyText}</p>
            ) : (
              filtered.slice(0, MAX_SHOWN).map((p) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => {
                    onChange(p.id)
                    close()
                  }}
                  className={cn(
                    'flex w-full items-center gap-2 rounded-lg px-2 py-1.5 text-left hover:bg-slate-50',
                    p.id === value && 'bg-brand-50 hover:bg-brand-50',
                  )}
                >
                  <Avatar firstName={p.firstName} lastName={p.lastName} size="sm" />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm text-slate-800">{p.fullName}</span>
                    <span className="block truncate text-[11px] text-slate-400">{describe(p)}</span>
                  </span>
                  {p.id === value && <Check className="size-4 shrink-0 text-brand-600" />}
                </button>
              ))
            )}
            {filtered.length > MAX_SHOWN && (
              <p className="px-2 py-2 text-center text-[11px] text-slate-400">
                Showing {MAX_SHOWN} of {filtered.length} — search to narrow down
              </p>
            )}
          </div>
        </div>
      )}
    </div>
  )
}
