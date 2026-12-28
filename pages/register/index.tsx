import { handleRegister } from '@/lib/nestauth'
import Head from 'next/head'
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
    <div className="page-shell work-page sign-in-page">
      <Head>
        <title>Create account | BMB</title>
      </Head>
      <h1 className="display">Create an account</h1>
      <form className="form-stack mt-6" onSubmit={submit}>
        <label className="field">
          Username
          <input name="username" autoComplete="username" required />
        </label>
        <label className="field">
          Email
          <input name="email" type="email" autoComplete="email" required />
        </label>
        <label className="field">
          Phone
          <input name="phone" type="tel" autoComplete="tel" required />
        </label>
        <label className="field">
          Address
          <input name="address" autoComplete="street-address" required />
        </label>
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
        {error && <p role="alert">{error}</p>}
        <button className="button primary" type="submit" disabled={pending}>
          {pending ? 'Creating account…' : 'Create account'}
        </button>
      </form>
      <p className="mt-5">
        Already have an account?{' '}
        <Link className="text-link" href="/login">
          Sign in
        </Link>
      </p>
    </div>
  )
}
