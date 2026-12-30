import { BACKEND_URL } from '@/constants/backend_url'
import { authConfig } from '@/lib/auth'
import type { NextApiRequest, NextApiResponse } from 'next'
import { getServerSession } from 'next-auth'

const routes = new Map<string, [string, string[]]>([
  ['inventory', ['inventory', ['PATCH']]],
  ['cart', ['shoppingcart', ['GET', 'POST', 'PATCH', 'DELETE']]],
  ['quotes', ['orders/quotes', ['POST']]],
  ['orders', ['orders', ['GET', 'POST', 'PATCH']]],
  ['fulfillment', ['orders/fulfillment', ['GET', 'PATCH']]],
])
export default async function shop(req: NextApiRequest, res: NextApiResponse) {
  res.setHeader('Cache-Control', 'private, no-store')
  const route = routes.get(String(req.query.resource))
  if (!route || !route[1].includes(req.method ?? ''))
    return res.status(405).end()
  const session = await getServerSession(req, res, authConfig)
  // Require a custom same-origin header and reject stale tabs after an account switch.
  if (!session?.accessToken || session.user.id !== req.headers['x-bmb-account'])
    return res
      .status(401)
      .json({ message: 'Sign in again with your BMB email and password.' })
  try {
    const response = await fetch(BACKEND_URL + '/' + route[0], {
      method: req.method,
      redirect: 'error',
      signal: AbortSignal.timeout(15000),
      headers: {
        Authorization: 'Bearer ' + session.accessToken,
        'Content-Type': 'application/json',
      },
      body: req.method === 'GET' ? undefined : JSON.stringify(req.body),
    })
    return res.status(response.status).json(await response.json())
  } catch {
    return res
      .status(502)
      .json({ message: 'Could not reach the store. Please try again.' })
  }
}
