import { useCheckoutSelection } from '@/stores/useCheckoutSelection'
import { signOut, useSession } from 'next-auth/react'
import Head from 'next/head'
import Link from 'next/link'

export default function Profile() {
  const { data: session, status } = useSession()
  const clearCheckoutSelection = useCheckoutSelection((state) => state.clear)
  return (
    <div className="page-shell work-page">
      <Head>
        <title>My account | BMB</title>
      </Head>
      <h1 className="display">My account</h1>
      {status === 'loading' ? (
        <div
          role="status"
          aria-label="Loading account"
          className="loading-bar"
        />
      ) : session ? (
        <div className="account-layout">
          <section className="panel">
            <h2 className="text-xl font-bold">Account details</h2>
            <dl className="specs">
              <div>
                <dt>Name</dt>
                <dd>{session.user.name || '—'}</dd>
              </div>
              <div>
                <dt>Email</dt>
                <dd>{session.user.email}</dd>
              </div>
            </dl>
          </section>
          <nav
            aria-label="Account actions"
            className="flex flex-wrap gap-3 self-start"
          >
            <Link className="button secondary" href="/orders">
              My orders
            </Link>
            <Link className="button primary" href="/cart">
              View bag
            </Link>
            <button
              className="button secondary"
              onClick={() => {
                clearCheckoutSelection(session.user.id)
                void signOut({ callbackUrl: '/' })
              }}
            >
              Sign out
            </button>
          </nav>
        </div>
      ) : (
        <div className="shop-state mt-5">
          <p>Sign in to see your account details.</p>
          <Link href="/login" className="button primary">
            Sign in
          </Link>
        </div>
      )}
    </div>
  )
}
