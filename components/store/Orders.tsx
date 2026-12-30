import { useQuery, useQueryClient, useMutation } from '@tanstack/react-query'
import { useSession } from 'next-auth/react'
import Link from 'next/link'
import { useState } from 'react'
import { orderSchema, shop, type Order } from '@/lib/shop'
import { money } from '@/lib/catalog'
import { OrderSummary } from './OrderSummary'

const actions: Record<string, string> = {
  PLACED: 'Start packing',
  PACKING: 'Mark shipped',
  SHIPPED: 'Mark delivered',
}
const nextStatus: Record<string, string> = {
  PLACED: 'PACKING',
  PACKING: 'SHIPPED',
  SHIPPED: 'DELIVERED',
}
export function Orders({ staff = false }: { staff?: boolean }) {
  const { data: session, status } = useSession()
  const customer = session?.user.id ?? ''
  const resource = staff ? 'fulfillment' : 'orders'
  const orders = useQuery({
    queryKey: [resource, customer],
    queryFn: async () =>
      orderSchema.array().parse(await shop(customer, resource)),
    enabled: !!customer,
    retry: false,
  })
  if (status === 'unauthenticated')
    return (
      <Link href="/login?next=/orders" className="button primary mt-6">
        Sign in to view orders
      </Link>
    )
  if (orders.isPending) return <p role="status">Loading orders…</p>
  if (orders.isError)
    return (
      <p role="alert">
        {orders.error.message}{' '}
        <button className="text-link" onClick={() => orders.refetch()}>
          Retry
        </button>
      </p>
    )
  if (!orders.data.length)
    return <p className="shop-state mt-6">No orders yet.</p>
  return (
    <div className="grid gap-4 mt-6">
      {orders.data.map((order) => (
        <OrderCard
          key={order.order_id}
          order={order}
          customer={customer}
          staff={staff}
        />
      ))}
    </div>
  )
}

function OrderCard({
  order,
  customer,
  staff,
}: {
  order: Order
  customer: string
  staff: boolean
}) {
  const [tracking, setTracking] = useState('')
  const [confirm, setConfirm] = useState(false)
  const client = useQueryClient()
  const change = useMutation({
    mutationFn: (status: string) =>
      shop(customer, staff ? 'fulfillment' : 'orders', 'PATCH', {
        id: order.order_id,
        status,
        tracking,
      }),
    onSettled: async () => {
      await Promise.all(
        ['orders', 'fulfillment', 'catalog', 'product-detail', 'cart'].map(
          (key) => client.invalidateQueries({ queryKey: [key] }),
        ),
      )
      setConfirm(false)
    },
  })
  const { status } = order
  return (
    <article className="panel form-stack min-w-0">
      <div className="flex flex-wrap justify-between gap-3">
        <strong className="capitalize">{status.toLowerCase()}</strong>
        <span>
          {new Date(order.order_date).toLocaleDateString()} ·{' '}
          {money(order.receipt.totalCents / 100)}
        </span>
      </div>
      <details>
        <summary className="cursor-pointer break-all">
          Order #{order.order_id}
        </summary>
        <div className="form-stack mt-5">
          <OrderSummary receipt={order.receipt} />
        </div>
      </details>
      {order.tracking && (
        <p className="break-all">Tracking number · {order.tracking}</p>
      )}
      {staff && status === 'PACKING' && (
        <label className="field">
          Tracking number
          <input
            value={tracking}
            maxLength={128}
            onChange={(event) => setTracking(event.target.value)}
          />
        </label>
      )}
      <div className="flex flex-wrap gap-3">
        {staff && actions[status] && (
          <button
            className="button primary"
            disabled={
              change.isPending || (status === 'PACKING' && !tracking.trim())
            }
            onClick={() => change.mutate(nextStatus[status])}
          >
            {actions[status]}
          </button>
        )}
        {(status === 'PLACED' || (staff && status === 'PACKING')) && (
          <button
            className="button secondary"
            disabled={change.isPending}
            onClick={() =>
              confirm ? change.mutate('CANCELLED') : setConfirm(true)
            }
          >
            {confirm ? 'Confirm cancellation' : 'Cancel order'}
          </button>
        )}
        {confirm && (
          <button className="text-link" onClick={() => setConfirm(false)}>
            Keep order
          </button>
        )}
      </div>
      {change.isError && <p role="alert">{change.error.message}</p>}
    </article>
  )
}
