import { AuthLayout } from '@/components/store/AuthLayout'
import GoogleIcon from '@/icons/GoogleIcon'
import { ArrowRight, Github } from 'lucide-react'
import { signIn, signOut, useSession } from 'next-auth/react'
import Link from 'next/link'
import { useRouter } from 'next/router'
import { useState, type FormEvent } from 'react'

export default function Login() {
  const { data: session, status } = useSession()
  const { query, push } = useRouter()
  const [error, setError] = useState('')
  const [pending, setPending] = useState(false)
  const destination =
    typeof query.next === 'string' &&
    [
      '/chat',
      '/admin',
      '/admin/imports',
      '/admin/orders',
      '/admin/inventory',
      '/orders',
      '/cart',
      '/checkout',
    ].includes(query.next)
      ? query.next
      : '/profile'
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const form = new FormData(event.currentTarget)
    setError('')
    setPending(true)
    try {
      const response = await signIn('credentials', {
        redirect: false,
        email: String(form.get('email')).trim(),
        password: form.get('password'),
      })
      if (response?.ok && !response.error) await push(destination)
      else
        setError(
          response?.error === 'CredentialsSignin'
            ? 'Email or password is incorrect.'
            : 'Could not sign in. Try again.',
        )
    } catch {
      setError('Could not reach the sign-in service.')
    } finally {
      setPending(false)
    }
  }
  return (
    <AuthLayout
      title={session ? 'My account' : 'Sign in'}
      heading={session ? 'My account' : 'Sign in'}
      footer={
        status === 'unauthenticated' && (
          <>
            New to BMB?{' '}
            <Link className="text-link" href="/register">
              Create an account
            </Link>
          </>
        )
      }
    >
      {status === 'loading' ? (
        <div
          role="status"
          aria-label="Checking session"
          className="loading-bar"
        />
      ) : session ? (
        <div className="auth-form">
          <Link className="button primary" href={destination}>
            Continue <ArrowRight size={18} aria-hidden />
          </Link>
          <button className="button secondary" onClick={() => signOut()}>
            Sign out
          </button>
        </div>
      ) : (
        <>
          <form className="auth-form" onSubmit={submit}>
            <label className="field">
              Email
              <input name="email" type="email" autoComplete="email" required />
            </label>
            <label className="field">
              Password
              <input
                name="password"
                type="password"
                autoComplete="current-password"
                required
              />
            </label>
            {error && (
              <p className="auth-error" role="alert">
                {error}
              </p>
            )}
            <button type="submit" className="button primary" disabled={pending}>
              {pending ? 'Signing in…' : 'Sign in'}
              <ArrowRight size={18} aria-hidden />
            </button>
          </form>
          <div className="auth-divider">Or sign in with</div>
          <div className="auth-providers">
            <button
              className="button secondary"
              disabled={pending}
              onClick={() => signIn('google', { callbackUrl: destination })}
            >
              <GoogleIcon width={18} height={18} aria-hidden /> Google
            </button>
            <button
              className="button secondary"
              disabled={pending}
              onClick={() => signIn('github', { callbackUrl: destination })}
            >
              <Github size={18} aria-hidden /> GitHub
            </button>
          </div>
        </>
      )}
    </AuthLayout>
  )
}
