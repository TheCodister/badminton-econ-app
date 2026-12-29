import { money } from '@/components/store/catalog'
import { useCheckout } from '@/context/CheckoutContext'
import { useSession } from 'next-auth/react'
import Head from 'next/head'
import Link from 'next/link'

export default function Checkout() {
  const { data: session } = useSession()
  const { checkoutItems, getCheckoutTotal } = useCheckout()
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
      {!checkoutItems.length ? (
        <div className="shop-state mt-5">
          <p>Select items in your bag to review checkout.</p>
          <Link href="/cart" className="button secondary">
            Back to bag
          </Link>
        </div>
      ) : (
        <div className="checkout-layout">
          <div className="panel form-stack">
            <h2 className="text-xl font-bold">Shipping information</h2>
            <label className="field">
              Full name
              <input autoComplete="name" defaultValue={session?.user.name} />
            </label>
            <label className="field">
              Email
              <input
                type="email"
                autoComplete="email"
                defaultValue={session?.user.email}
              />
            </label>
            <label className="field">
              Phone
              <input type="tel" autoComplete="tel" />
            </label>
            <label className="field">
              Address
              <textarea autoComplete="street-address" />
            </label>
            <label className="field">
              Preferred payment
              <select defaultValue="">
                <option value="">Choose payment</option>
                <option>Credit card</option>
                <option>PayPal</option>
                <option>Bank transfer</option>
                <option>Cash on delivery</option>
              </select>
            </label>
          </div>
          <aside className="panel self-start form-stack">
            <h2 className="text-xl font-bold">Order summary</h2>
            <ul className="grid gap-3">
              {checkoutItems.map(({ product, quantity }) => (
                <li key={product.id} className="flex justify-between gap-4">
                  <span>
                    {product.product_name} × {quantity}
                  </span>
                  <strong>{money(product.price * quantity)}</strong>
                </li>
              ))}
            </ul>
            <p className="order-total">
              <span>Subtotal</span>
              <span>{money(getCheckoutTotal())}</span>
            </p>
            <p className="muted">Order placement is currently unavailable.</p>
            <Link href="/cart" className="button secondary">
              Return to bag
            </Link>
          </aside>
        </div>
      )}
    </div>
  )
}
