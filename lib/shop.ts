import { z } from 'zod'

export class ShopError extends Error {
  constructor(
    message: string,
    readonly status: number,
  ) {
    super(message)
  }
}
export async function shop(
  customer: string,
  resource: 'inventory' | 'orders' | 'cart' | 'quotes' | 'fulfillment',
  method = 'GET',
  body?: unknown,
  signal?: AbortSignal,
): Promise<unknown> {
  const response = await fetch('/api/shop/' + resource, {
    method,
    signal,
    headers: { 'X-BMB-Account': customer, 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  })
  const data = await response.json()
  if (!response.ok)
    throw new ShopError(
      response.status === 401
        ? 'Sign out and sign in again with your BMB email and password.'
        : data?.message || 'Try again shortly.',
      response.status,
    )
  return data
}

const receipt = z.object({
  shipping: z.object({
    name: z.string(),
    address: z.string(),
    email: z.string(),
    phone: z.string(),
  }),
  lines: z.array(
    z.object({
      lineId: z.string(),
      name: z.string(),
      option: z.string(),
      quantity: z.number().int(),
      unitCents: z.number().int(),
    }),
  ),
  shippingCents: z.number().int(),
  totalCents: z.number().int(),
  currency: z.literal('USD'),
  payment: z.literal('Cash on delivery'),
})
export const quoteSchema = receipt.extend({
  id: z.string(),
  expiresAt: z.string(),
})
export const orderSchema = z.object({
  order_id: z.string(),
  order_date: z.string(),
  status: z.string(),
  tracking: z.string().nullable(),
  receipt,
})
export type Receipt = z.infer<typeof receipt>
export type Quote = z.infer<typeof quoteSchema>
export type Order = z.infer<typeof orderSchema>
