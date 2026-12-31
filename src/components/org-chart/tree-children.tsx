import type { ReactNode } from 'react'
import { cn } from '@/lib/utils'
import { useChartView } from './org-chart-context'

export interface TreeItem {
  key: string
  node: ReactNode
}

/**
 * Draws the children of a tree node with connector lines: a row below the
 * parent on wide screens, an indented column on phones.
 */
export function TreeChildren({ items }: { items: TreeItem[] }) {
  const { layout } = useChartView()
  if (!items.length) return null

  if (layout === 'list') {
    return (
      <div className="ml-3 mt-3 flex flex-col gap-3 border-l-2 border-slate-200 pl-4">
        {items.map((item) => (
          <div key={item.key} className="relative">
            <span aria-hidden className="absolute -left-4 top-6 h-0.5 w-4 bg-slate-200" />
            {item.node}
          </div>
        ))}
      </div>
    )
  }

  return (
    <div className="flex flex-col items-center">
      <span aria-hidden className="h-6 w-0.5 bg-slate-300" />
      <div className="flex items-start">
        {items.map((item, i) => (
          <div key={item.key} className="relative flex shrink-0 flex-col items-center px-3 pt-6">
            {items.length > 1 && (
              <span
                aria-hidden
                className={cn(
                  'absolute top-0 h-0.5 bg-slate-300',
                  i === 0 ? 'left-1/2 right-0' : i === items.length - 1 ? 'left-0 right-1/2' : 'inset-x-0',
                )}
              />
            )}
            <span aria-hidden className="absolute left-1/2 top-0 h-6 w-0.5 -translate-x-1/2 bg-slate-300" />
            {item.node}
          </div>
        ))}
      </div>
    </div>
  )
}
