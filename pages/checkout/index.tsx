import { OrderSummary } from '@/components/store/OrderSummary'
import {
  shop,
  quoteSchema,
  orderSchema,
  ShopError,
  type Quote,
  type Order,
} from '@/lib/shop'
import { useCheckoutSelection } from '@/stores/useCheckoutSelection'
import { useQueryClient } from '@tanstack/react-query'
import { useState, type FormEvent } from 'react'
import { money } from '@/lib/catalog'
import { useGetCart } from '@/hooks/useBag'
import { cartSubtotal, selectedCartLines } from '@/lib/cart'
import { useSelectedCartLineIds } from '@/stores/useCheckoutSelection'
import { useSession } from 'next-auth/react'
import Head from 'next/head'
import Link from 'next/link'

export default function Checkout() {
  const { data: session, status } = useSession()
  return (
    <CheckoutForm
      key={session?.user.id}
      customer={session?.user.id ?? ''}
      loading={status === 'loading'}
    />
  )
}
function CheckoutForm({
  customer,
  loading,
}: {
  customer: string
  loading: boolean
}) {
  const { data: session } = useSession()
  const [quote, setQuote] = useState<Quote>()
  const [order, setOrder] = useState<Order>()
  const [pending, setPending] = useState(false)
  const [error, setError] = useState('')
  const client = useQueryClient()
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (pending) return
    setPending(true)
    setError('')
    try {
      if (!quote) {
        const shipping = Object.fromEntries(new FormData(event.currentTarget))
        setQuote(
          quoteSchema.parse(
            await shop(customer, 'quotes', 'POST', {
              shipping,
              lineIds: checkoutItems.map((item) => item.item_id),
            }),
          ),
        )
      } else {
        const placed = orderSchema.parse(
          await shop(customer, 'orders', 'POST', { quoteId: quote.id }),
        )
        setOrder(placed)
        for (const line of placed.receipt.lines)
          useCheckoutSelection
            .getState()
            .setSelected({
              customerId: customer,
              lineId: line.lineId,
              selected: false,
            })
        for (const key of ['cart', 'orders', 'product-detail', 'catalog'])
          void client.invalidateQueries({ queryKey: [key] })
      }
    } catch (err) {
      if (err instanceof ShopError && err.status === 409) {
        setQuote(undefined)
        void cart.refetch()
      }
      setError(
        err instanceof ShopError
          ? err.message
          : quote
            ? 'We could not confirm the order. Retry this quote or check your orders.'
            : 'Could not load delivery costs. Please retry.',
      )
    } finally {
      setPending(false)
    }
  }
  const cart = useGetCart(customer)
  const selectedIds = useSelectedCartLineIds(customer)
  const checkoutItems = selectedCartLines(cart.data, selectedIds)
  return (
    <div className="page-shell work-page">
      <Head>
        <title>Checkout | BMB</title>
      </Head>
      <div className="breadcrumb">
        <Link href="/cart">Bag</Link>
        <span aria-hidden>/</span>
        <span>Checkout</span>
      </div>
      <h1 className="display">Checkout</h1>
      {order ? (
        <section className="panel form-stack mt-6">
          <h2 className="text-xl font-bold">Order confirmed</h2>
          <p>Order #{order.order_id}</p>
          <OrderSummary receipt={order.receipt} />
          <Link className="button primary" href="/orders">
            View orders
          </Link>
        </section>
      ) : loading || (customer && cart.isPending && !quote) ? (
        <div
          className="loading-bar"
          role="status"
          aria-label="Loading checkout"
        />
      ) : !customer ? (
        <div className="shop-state mt-5">
          <p>Sign in to review checkout.</p>
          <Link href="/login?next=/checkout" className="button primary">
            Sign in
          </Link>
        </div>
      ) : cart.isError && !quote ? (
        <div className="shop-state mt-5">
          <p>{cart.error.message}</p>
          <Link className="text-link" href="/profile">
            My account
          </Link>
          <button className="button secondary" onClick={() => cart.refetch()}>
            Try again
          </button>
        </div>
      ) : !checkoutItems.length && !quote ? (
        <div className="shop-state mt-5">
          <p>Select items in your bag to review checkout.</p>
          <Link href="/cart" className="button secondary">
            Back to bag
          </Link>
        </div>
      ) : (
        <form className="checkout-layout" onSubmit={submit}>
          <fieldset
            className="panel form-stack min-w-0"
            disabled={pending || !!quote}
          >
            <h2 className="text-xl font-bold">Shipping information</h2>
            <label className="field">
              Full name
              <input
                required
                name="name"
                maxLength={100}
                autoComplete="name"
                defaultValue={session?.user.name}
              />
            </label>
            <label className="field">
              Email
              <input
                required
                name="email"
                maxLength={254}
                type="email"
                autoComplete="email"
                defaultValue={session?.user.email}
              />
            </label>
            <label className="field">
              Phone
              <input
                required
                name="phone"
                maxLength={30}
                type="tel"
                autoComplete="tel"
              />
            </label>
            <label className="field">
              Address
              <textarea
                name="address"
                required
                minLength={8}
                maxLength={500}
                autoComplete="street-address"
              />
            </label>
            <p>
              Payment by cash on delivery. Review the delivery charge before
              placing your order.
            </p>
          </fieldset>
          <aside className="panel self-start form-stack">
            <h2 className="text-xl font-bold">Order summary</h2>
            {quote ? (
              <OrderSummary receipt={quote} />
            ) : (
              <>
                <ul className="grid gap-3">
                  {checkoutItems.map(
                    ({ item_id, product, quantity, option }) => (
                      <li key={item_id} className="flex justify-between gap-4">
                        <span>
                          {product.product_name}
                          {option && ' · ' + option} × {quantity}
                        </span>
                        <strong>{money(product.price * quantity)}</strong>
                      </li>
                    ),
                  )}
                </ul>
                <p className="order-total">
                  <span>Subtotal</span>
                  <span>{money(cartSubtotal(checkoutItems))}</span>
                </p>
              </>
            )}
            {quote && (
              <p className="muted">
                Price valid until{' '}
                {new Date(quote.expiresAt).toLocaleTimeString()}.
              </p>
            )}
            {error && (
              <p role="alert">
                {error}{' '}
                <Link href="/orders" className="text-link">
                  My orders
                </Link>
              </p>
            )}
            <button type="submit" className="button primary" disabled={pending}>
              {pending
                ? 'Please wait…'
                : quote
                  ? 'Place order'
                  : 'Review delivery and total'}
            </button>
            {quote && (
              <button
                type="button"
                className="button secondary"
                disabled={pending}
                onClick={() => {
                  setQuote(undefined)
                  setError('')
                }}
              >
                Edit delivery
              </button>
            )}
            <Link href="/cart" className="button secondary">
              Return to bag
            </Link>
          </aside>
        </form>
      )}
    </div>
  )
}
