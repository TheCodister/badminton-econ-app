import SiteShell from '@/components/store/SiteShell'
import { ToastProvider } from '@/components/store/Toast'
import { CheckoutProvider } from '@/context/CheckoutContext'
import '@/styles/globals.css'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { SessionProvider } from 'next-auth/react'
import type { AppProps } from 'next/app'
import { useState } from 'react'

export default function App({ Component, pageProps }: AppProps) {
  const [queryClient] = useState(() => new QueryClient())
  return (
    <SessionProvider session={pageProps.session}>
      <QueryClientProvider client={queryClient}>
        <CheckoutProvider>
          <ToastProvider>
            <SiteShell>
              <Component {...pageProps} />
            </SiteShell>
          </ToastProvider>
        </CheckoutProvider>
      </QueryClientProvider>
    </SessionProvider>
  )
}
