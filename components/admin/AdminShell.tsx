import { useSession } from 'next-auth/react'
import Head from 'next/head'
import Link from 'next/link'
import { useRouter } from 'next/router'
import type { ReactNode } from 'react'

export function AdminShell({
  title,
  children,
}: {
  title: string
  children: ReactNode
}) {
  const { data: session, status } = useSession()
  const router = useRouter()
  const destination = router.pathname
  return (
    <div className="page-shell work-page">
      <Head>
        <title>{title} | BMB Admin</title>
        <meta name="robots" content="noindex" />
      </Head>
      <div className="admin-layout">
        <nav className="admin-nav" aria-label="Admin navigation">
          <span>BMB Admin</span>
          <Link
            href="/admin"
            aria-current={destination === '/admin' ? 'page' : undefined}
          >
            Overview
          </Link>
          <Link
            href="/admin/imports"
            aria-current={destination === '/admin/imports' ? 'page' : undefined}
          >
            Catalog imports
          </Link>
          <Link
            href="/admin/inventory"
            aria-current={
              destination === '/admin/inventory' ? 'page' : undefined
            }
          >
            Inventory
          </Link>
          <Link
            href="/admin/orders"
            aria-current={destination === '/admin/orders' ? 'page' : undefined}
          >
            Orders
          </Link>
        </nav>
        <section className="admin-content">
          <h1 className="display">{title}</h1>
          {status === 'loading' ? (
            <p role="status">Checking your session…</p>
          ) : session?.accessToken ? (
            children
          ) : (
            <div className="shop-state">
              <p>Sign in with a BMB administrator account to continue.</p>
              <Link
                className="button primary"
                href={`/login?next=${encodeURIComponent(destination)}`}
              >
                Sign in
              </Link>
            </div>
          )}
        </section>
      </div>
    </div>
  )
}
