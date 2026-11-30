import { Outlet } from '@tanstack/react-router'
import { Toaster } from 'sonner'
import { useTheme } from '@/lib/theme'

export function RootLayout() {
  const theme = useTheme()
  return (
    <>
      <Outlet />
      <Toaster
        position="top-right"
        theme={theme}
        richColors
        toastOptions={{
          style: { fontFamily: 'inherit', borderRadius: '0.875rem' },
          classNames: {
            actionButton: '!bg-tdm-600 !text-white !font-semibold !rounded-lg',
          },
        }}
      />
    </>
  )
}
