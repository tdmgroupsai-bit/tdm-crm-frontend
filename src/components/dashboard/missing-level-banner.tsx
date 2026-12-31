import { useState } from 'react'
import { Info, X } from 'lucide-react'
import type { CoveringFor } from '@/types/access'

const DISMISS_KEY = 'tdm:missing-level-banner-dismissed'

function readDismissed(): string | null {
  try {
    return sessionStorage.getItem(DISMISS_KEY)
  } catch {
    return null
  }
}

function formatNames(names: string[]): string {
  if (names.length <= 1) return names[0] ?? ''
  if (names.length <= 3) return `${names.slice(0, -1).join(', ')} and ${names[names.length - 1]}`
  return `${names.slice(0, 2).join(', ')} and ${names.length - 2} others`
}

/**
 * Tells someone covering a missing level (e.g. an RSH with no SSH under them)
 * that the people below that gap report straight to them. Dismissed for the
 * rest of the browser session; it comes back if the gaps change.
 */
export function MissingLevelBanner({ coveringFor }: { coveringFor: CoveringFor[] }) {
  // Keyed by the gaps themselves, so a new gap shows the banner again.
  const signature = coveringFor.map((c) => `${c.designationCode}:${c.reportNames.join('|')}`).join(';')
  const [dismissed, setDismissed] = useState(() => readDismissed())

  if (coveringFor.length === 0 || dismissed === signature) return null

  const dismiss = () => {
    try {
      sessionStorage.setItem(DISMISS_KEY, signature)
    } catch {
      // Storage unavailable (private mode): hide it for this page view only.
    }
    setDismissed(signature)
  }

  return (
    <div className="mb-6 flex items-start gap-3 rounded-2xl bg-amber-50 p-4 ring-1 ring-inset ring-amber-200">
      <Info className="mt-0.5 size-5 shrink-0 text-amber-600" />
      <div className="min-w-0 flex-1 space-y-1 text-sm text-amber-900">
        {coveringFor.map((c) => {
          const one = c.reportNames.length === 1
          return (
            <p key={c.designationCode}>
              <span className="font-semibold">No {c.designationName} under you</span> — {formatNames(c.reportNames)}{' '}
              {one ? 'reports' : 'report'} to you directly, so their reports and approvals come to you.
            </p>
          )
        })}
      </div>
      <button
        type="button"
        onClick={dismiss}
        className="rounded-lg p-1 text-amber-600 hover:bg-amber-100 hover:text-amber-800"
        title="Dismiss"
      >
        <X className="size-4" />
      </button>
    </div>
  )
}
