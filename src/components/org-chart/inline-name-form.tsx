import { type ReactNode, useState } from 'react'
import { Check, X } from 'lucide-react'
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'

/** A one-line "name it and add" form used for new regions and segments. */
export function InlineNameForm({
  placeholder,
  loading,
  onSubmit,
  onCancel,
  submitLabel = 'Add',
  before,
  className,
  size = 'md',
  disabled = false,
}: {
  placeholder: string
  loading?: boolean
  onSubmit: (name: string) => void
  onCancel: () => void
  submitLabel?: string
  /** Extra control shown before the name, e.g. a region picker. */
  before?: ReactNode
  className?: string
  size?: 'sm' | 'md'
  /** Blocks submitting, e.g. until the region is chosen. */
  disabled?: boolean
}) {
  const [name, setName] = useState('')
  const trimmed = name.trim()
  const submit = () => {
    if (trimmed && !loading && !disabled) onSubmit(trimmed)
  }

  return (
    <div className={cn('flex flex-col gap-2', className)} onClick={(e) => e.stopPropagation()}>
      {before}
      <div className="flex items-center gap-1.5">
        <div className="min-w-0 flex-1">
          <Input
            autoFocus
            value={name}
            maxLength={80}
            placeholder={placeholder}
            onChange={(e) => setName(e.target.value)}
            className={size === 'sm' ? 'h-8 text-xs' : undefined}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault()
                submit()
              }
              if (e.key === 'Escape') {
                // Close only this form, not the modal around it.
                e.preventDefault()
                e.stopPropagation()
                onCancel()
              }
            }}
          />
        </div>
        <Button type="button" size="sm" loading={loading} disabled={!trimmed || disabled} onClick={submit} className={size === 'md' ? 'h-10' : undefined}>
          {!loading && <Check className="size-3.5" />}
          {submitLabel}
        </Button>
        <Button
          type="button"
          size="sm"
          variant="ghost"
          onClick={onCancel}
          aria-label="Cancel"
          className={cn('px-2', size === 'md' && 'h-10')}
        >
          <X className="size-4" />
        </Button>
      </div>
    </div>
  )
}
