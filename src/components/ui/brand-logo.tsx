import { APP_NAME } from '@/lib/constants'
import { cn } from '@/lib/utils'
import tdmLogo from '@/assets/tdm-logo.webp'
import tdmLogoMark from '@/assets/tdm-logo-mark.webp'

/**
 * The TDM Groups mark on a white tile, so its teal gradient reads on both
 * light and dark surfaces.
 */
export function BrandMark({ className }: { className?: string }) {
  return (
    <div
      className={cn(
        'flex size-9 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-white p-1.5 shadow-sm ring-1 ring-brand-900/5',
        className,
      )}
    >
      <img src={tdmLogoMark} alt={APP_NAME} className="size-full object-contain" />
    </div>
  )
}

/** The full "TDM GROUPS" wordmark logo. */
export function BrandLogo({ className }: { className?: string }) {
  return <img src={tdmLogo} alt={APP_NAME} className={cn('h-10 w-auto object-contain', className)} />
}
