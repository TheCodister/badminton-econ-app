import { AuthLayout } from '@/components/store/AuthLayout'
import { handleRegister } from '@/lib/nestauth'
import { ArrowRight } from 'lucide-react'
import Link from 'next/link'
import { useRouter } from 'next/router'
import { useState, type FormEvent } from 'react'

export default function Register() {
  const router = useRouter()
  const [error, setError] = useState('')
  const [pending, setPending] = useState(false)
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const form = new FormData(event.currentTarget)
    const get = (key: string) => String(form.get(key) ?? '')
    if (get('password') !== get('confirmation')) {
      setError('The passwords do not match.')
      return
    }
    setError('')
    setPending(true)
    try {
      await handleRegister(
        get('username').trim(),
        get('email').trim(),
        get('phone').trim(),
        get('password'),
        get('address').trim(),
      )
      await router.push('/login')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Registration failed.')
    } finally {
      setPending(false)
    }
  }
  return (
    <AuthLayout
      title="Create account"
      heading="Create an account"
      footer={
        <>
          Already have an account?{' '}
          <Link className="text-link" href="/login">
            Sign in
          </Link>
        </>
      }
    >
      <form className="auth-form" onSubmit={submit}>
        <div className="auth-fields">
          <label className="field">
            Username
            <input name="username" autoComplete="username" required />
          </label>
          <label className="field">
            Email
            <input name="email" type="email" autoComplete="email" required />
          </label>
        </div>
        <label className="field">
          Phone
          <input name="phone" type="tel" autoComplete="tel" required />
        </label>
        <label className="field">
          Address
          <input name="address" autoComplete="street-address" required />
        </label>
        <div className="auth-fields">
          <label className="field">
            Password
            <input
              name="password"
              type="password"
              autoComplete="new-password"
              required
            />
          </label>
          <label className="field">
            Confirm password
            <input
              name="confirmation"
              type="password"
              autoComplete="new-password"
              required
            />
          </label>
        </div>
        {error && (
          <p className="auth-error" role="alert">
            {error}
          </p>
        )}
        <button className="button primary" type="submit" disabled={pending}>
          {pending ? 'Creating account…' : 'Create account'}
          <ArrowRight size={18} aria-hidden />
        </button>
      </form>
    </AuthLayout>
  )
}
