import { APP_LOGO_MARK_URL, APP_LOGO_URL, APP_NAME } from '@/lib/constants'
import { cn } from '@/lib/utils'
import tdmLogo from '@/assets/tdm-logo.webp'
import tdmLogoMark from '@/assets/tdm-logo-mark.webp'

/**
 * The brand mark on a white tile, so a teal/colored logo reads on both light
 * and dark surfaces. Defaults to TDM Groups; a client's logo replaces it via
 * VITE_APP_LOGO_MARK_URL.
 */
export function BrandMark({ className }: { className?: string }) {
  return (
    <div
      className={cn(
        'flex size-9 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-white p-1.5 shadow-sm ring-1 ring-brand-900/5',
        className,
      )}
    >
      <img src={APP_LOGO_MARK_URL ?? tdmLogoMark} alt={APP_NAME} className="size-full object-contain" />
    </div>
  )
}

/** The full wordmark logo — TDM Groups by default, or the client's via VITE_APP_LOGO_URL. */
export function BrandLogo({ className }: { className?: string }) {
  return (
    <img src={APP_LOGO_URL ?? tdmLogo} alt={APP_NAME} className={cn('h-10 w-auto object-contain', className)} />
  )
}
