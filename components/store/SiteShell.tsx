import ErrorBoundary from '@/components/common/ErrorBoundary'
import { useGetCart } from '@/hooks/useBag'
import useSearchProduct from '@/hooks/useSearchProduct'
import { useWishlist } from '@/stores/useWishlist'
import {
  Heart,
  Menu,
  Search,
  ShoppingBag,
  UserRound,
  X,
  Zap,
} from 'lucide-react'
import { useSession } from 'next-auth/react'
import Link from 'next/link'
import { useRouter } from 'next/router'
import { useEffect, useRef, useState, type ReactNode } from 'react'
import {
  categories,
  categoryKeys,
  money,
  productHref,
  type CatalogProduct,
} from '@/lib/catalog'

const nav = categoryKeys.map((key) => ({
  href: `/${key}`,
  label: categories[key].label,
}))

function Brand() {
  return (
    <Link href="/" className="brand" aria-label="BMB home">
      <Zap className="brand-icon" fill="currentColor" aria-hidden />
      BMB
    </Link>
  )
}

function SearchPanel({ close }: { close: () => void }) {
  const [term, setTerm] = useState('')
  const [query, setQuery] = useState('')
  useEffect(() => {
    const timer = setTimeout(() => setQuery(term.trim()), 180)
    return () => clearTimeout(timer)
  }, [term])
  const search = useSearchProduct(query)
  const items = (search.data ?? []) as (CatalogProduct & {
    product_type?: string
  })[]
  return (
    <>
      <label className="field">
        Product name
        <input
          type="search"
          onKeyDown={(event) => {
            if (event.key === 'Escape') {
              event.preventDefault()
              close()
            }
          }}
          placeholder="Search rackets, shoes, shuttles…"
          value={term}
          onChange={(event) => setTerm(event.target.value)}
        />
      </label>
      <div aria-live="polite" className="search-results mt-4">
        {query && search.isFetching && <p className="muted">Searching…</p>}
        {query && search.isError && (
          <p>Search is unavailable. Try again shortly.</p>
        )}
        {query &&
          !search.isFetching &&
          !search.isError &&
          (items.length ? (
            items.map((item) => (
              <Link
                href={productHref(item.product_type, item.id)}
                onClick={close}
                key={item.id}
              >
                {item.image_url ? (
                  <img alt="" src={item.image_url} />
                ) : (
                  <span />
                )}
                <span>{item.product_name}</span>
                <strong>{money(item.price)}</strong>
              </Link>
            ))
          ) : (
            <p>No products match “{query}”.</p>
          ))}
      </div>
    </>
  )
}

export default function SiteShell({ children }: { children: ReactNode }) {
  const router = useRouter()
  const { data: session } = useSession()
  const { data } = useGetCart(session?.user.id ?? '')
  const count = (data?.cart_items ?? []).reduce(
    (total, item) => total + item.quantity,
    0,
  )
  const savedCount = useWishlist((state) => state.items.length)
  const [panel, setPanel] = useState<'search' | 'menu' | null>(null)
  const dialog = useRef<HTMLDialogElement>(null)
  const opener = useRef<HTMLButtonElement>(null)
  const account = session ? '/profile' : '/login'
  const close = () => dialog.current?.close()
  function openPanel(kind: 'search' | 'menu', button: HTMLButtonElement) {
    opener.current = button
    setPanel(kind)
  }
  function restoreFocus() {
    setPanel(null)
    opener.current?.focus()
  }

  useEffect(() => {
    if (panel && dialog.current && !dialog.current.open) {
      dialog.current.showModal()
      if (panel === 'search') dialog.current.querySelector('input')?.focus()
    }
  }, [panel])

  return (
    <div className="flex min-h-screen flex-col">
      <a href="#main-content" className="skip-link">
        Skip to content
      </a>
      <header className="site-header">
        <div className="header-row page-shell">
          <Brand />
          <nav className="header-nav" aria-label="Main navigation">
            {nav.map(({ href, label }) => (
              <Link
                key={href}
                href={href}
                aria-current={
                  router.pathname.startsWith(href) ? 'page' : undefined
                }
              >
                {label}
              </Link>
            ))}
            <Link
              href="/chat"
              aria-current={router.pathname === '/chat' ? 'page' : undefined}
            >
              Gear advisor
            </Link>
          </nav>
          <div className="header-tools">
            <button
              className="icon-button"
              aria-label="Search products"
              onClick={(event) => openPanel('search', event.currentTarget)}
            >
              <Search size={20} />
            </button>
            <Link
              className="icon-button"
              href={account}
              aria-label={session ? 'My account' : 'Sign in'}
            >
              <UserRound size={20} />
            </Link>
            <Link
              className="icon-button"
              href="/wishlist"
              aria-label={
                savedCount
                  ? `Wishlist, ${savedCount} saved ${savedCount === 1 ? 'item' : 'items'}`
                  : 'Wishlist'
              }
              aria-current={
                router.pathname === '/wishlist' ? 'page' : undefined
              }
            >
              <Heart size={20} aria-hidden />
              {savedCount > 0 && (
                <span aria-hidden className="cart-count">
                  {savedCount}
                </span>
              )}
            </Link>
            <Link
              className="icon-button"
              href="/cart"
              aria-label={
                count
                  ? `Bag, ${count} ${count === 1 ? 'item' : 'items'}`
                  : 'Bag'
              }
            >
              <ShoppingBag size={20} />
              {count > 0 && (
                <span aria-hidden className="cart-count">
                  {count}
                </span>
              )}
            </Link>
            <button
              className="icon-button mobile-menu"
              aria-label="Open menu"
              onClick={(event) => openPanel('menu', event.currentTarget)}
            >
              <Menu size={22} />
            </button>
          </div>
        </div>
      </header>
      <dialog
        ref={dialog}
        className="modal"
        aria-labelledby="panel-title"
        onClose={restoreFocus}
        onClick={(event) => {
          if (event.target === event.currentTarget) close()
        }}
      >
        <div className="modal-head">
          <h2 className="text-xl font-bold" id="panel-title">
            {panel === 'search' ? 'Find your gear' : 'Explore BMB'}
          </h2>
          <button className="icon-button" onClick={close} aria-label="Close">
            <X size={22} />
          </button>
        </div>
        {panel === 'search' && <SearchPanel close={close} />}
        {panel === 'menu' && (
          <nav aria-label="Mobile navigation" className="grid gap-2">
            {[...nav, { href: '/chat', label: 'Gear advisor' }].map(
              ({ href, label }) => (
                <Link
                  key={href}
                  className="button secondary justify-start"
                  href={href}
                  onClick={close}
                >
                  {label}
                </Link>
              ),
            )}
          </nav>
        )}
      </dialog>
      <main className="flex-1" id="main-content" tabIndex={-1}>
        <ErrorBoundary key={router.pathname}>{children}</ErrorBoundary>
      </main>
      <footer className="site-footer">
        <div className="page-shell">
          <div className="footer-top">
            <div>
              <Brand />
              <p>Badminton equipment for your next match.</p>
            </div>
            <nav className="footer-nav" aria-label="Footer navigation">
              {nav.map((item) => (
                <Link key={item.href} href={item.href}>
                  {item.label}
                </Link>
              ))}
              <Link href="/chat">Gear advisor</Link>
            </nav>
          </div>
          <p className="footer-bottom">BMB Badminton</p>
        </div>
      </footer>
    </div>
  )
}
