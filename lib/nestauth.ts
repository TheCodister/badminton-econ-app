import { BACKEND_URL } from '@/constants/backend_url'

export async function handleRegister(
  username: string,
  email: string,
  phone: string,
  password: string,
  address: string,
) {
  const response = await fetch(`${BACKEND_URL}/auth/register`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ username, email, phone, password, address }),
  })

  if (!response.ok) {
    const details = await response.json().catch(() => null)
    throw new Error(details?.message ?? 'Registration failed.')
  }

  return response.json()
}
