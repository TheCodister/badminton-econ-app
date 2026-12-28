import { Github } from 'lucide-react'
import { signIn, signOut, useSession } from 'next-auth/react'
import Head from 'next/head'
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
    ['/chat', '/admin', '/admin/imports', '/cart'].includes(query.next)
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
    <div className="page-shell work-page sign-in-page">
      <Head>
        <title>Sign in | BMB</title>
      </Head>
      <h1 className="display">{session ? 'My account' : 'Sign in'}</h1>
      {status === 'loading' ? (
        <div
          role="status"
          aria-label="Checking session"
          className="loading-bar"
        />
      ) : session ? (
        <div className="form-stack mt-6">
          <Link className="button primary" href={destination}>
            Continue
          </Link>
          <button className="button outline" onClick={() => signOut()}>
            Sign out
          </button>
        </div>
      ) : (
        <>
          <form className="form-stack mt-6" onSubmit={submit}>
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
            {error && <p role="alert">{error}</p>}
            <button type="submit" className="button primary" disabled={pending}>
              {pending ? 'Signing in…' : 'Sign in'}
            </button>
          </form>
          <div className="social-actions my-5">
            <button
              className="button outline"
              onClick={() => signIn('google', { callbackUrl: destination })}
            >
              Google
            </button>
            <button
              className="button outline"
              onClick={() => signIn('github', { callbackUrl: destination })}
            >
              <Github size={17} /> GitHub
            </button>
          </div>
          <p>
            New to BMB?{' '}
            <Link className="text-link" href="/register">
              Create an account
            </Link>
          </p>
        </>
      )}
    </div>
  )
}
