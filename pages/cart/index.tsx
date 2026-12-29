import { money } from '@/components/store/catalog'
import { useToast } from '@/components/store/Toast'
import { useCheckout } from '@/context/CheckoutContext'
import { useGetCart } from '@/hooks/useGetCart'
import { useRemoveCart } from '@/hooks/useRemoveCart'
import { useUpdateCartQuantity } from '@/hooks/useUpdateCartQuantity'
import type { ProductItem } from '@/types/schema/schema'
import { Minus, Plus, Trash2 } from 'lucide-react'
import { useSession } from 'next-auth/react'
import Head from 'next/head'
import Link from 'next/link'

type CartItem = { item_id: string; product: ProductItem; quantity: number }

function CartLine({ item, customer }: { item: CartItem; customer: string }) {
  const { product, quantity } = item
  const { addCheckoutItem, removeCheckoutItem, isInCheckout } = useCheckout()
  const update = useUpdateCartQuantity()
  const remove = useRemoveCart()
  const toast = useToast()
  const selected = isInCheckout(product.id)
  const busy = update.isPending || remove.isPending

  function adjust(next: number) {
    update.mutate(
      { customerId: customer, productId: product.id, quantity: next },
      {
        onSuccess: () => {
          if (selected) addCheckoutItem(product, next)
        },
        onError: () => toast('Could not update quantity', 'error'),
      },
    )
  }

  return (
    <article className="cart-line">
      <input
        type="checkbox"
        aria-label={`Select ${product.product_name} for checkout`}
        checked={selected}
        disabled={busy}
        onChange={(event) =>
          event.target.checked
            ? addCheckoutItem(product, quantity)
            : removeCheckoutItem(product.id)
        }
      />
      {product.image_url ? <img src={product.image_url} alt="" /> : <span />}
      <div>
        <h2 className="font-bold">{product.product_name}</h2>
        <p className="muted">{money(product.price)}</p>
        <div className="cart-line-actions">
          <button
            aria-label="Decrease quantity"
            disabled={busy || quantity <= 1}
            onClick={() => adjust(quantity - 1)}
          >
            <Minus size={15} />
          </button>
          <span aria-label="Quantity">{quantity}</span>
          <button
            aria-label="Increase quantity"
            disabled={busy}
            onClick={() => adjust(quantity + 1)}
          >
            <Plus size={15} />
          </button>
          <button
            aria-label={`Remove ${product.product_name}`}
            disabled={busy}
            onClick={() =>
              remove.mutate(
                { userId: customer, productId: product.id },
                {
                  onSuccess: () => {
                    removeCheckoutItem(product.id)
                    toast('Removed from your bag')
                  },
                  onError: () =>
                    toast('Could not remove this product', 'error'),
                },
              )
            }
          >
            <Trash2 size={15} />
          </button>
        </div>
      </div>
    </article>
  )
}

export default function CartPage() {
  const { data: session, status } = useSession()
  const customer = session?.user.id ?? ''
  const cart = useGetCart(customer)
  const { isInCheckout } = useCheckout()
  const items: CartItem[] = cart.data?.cart_items ?? []
  const selected = items.filter(({ product }) => isInCheckout(product.id))
  const subtotal = selected.reduce(
    (total, { product, quantity }) => total + Number(product.price) * quantity,
    0,
  )
  return (
    <div className="page-shell work-page">
      <Head>
        <title>Your bag | BMB</title>
      </Head>
      <h1 className="display">Your bag</h1>
      {status === 'loading' || (customer && cart.isPending) ? (
        <div role="status" aria-label="Loading bag" className="loading-bar" />
      ) : !customer ? (
        <div className="shop-state mt-5">
          <p>Sign in to view your bag.</p>
          <Link href="/login" className="button primary">
            Sign in
          </Link>
        </div>
      ) : cart.isError ? (
        <div className="shop-state mt-5">
          <p>Could not load your bag.</p>
          <button className="button secondary" onClick={() => cart.refetch()}>
            Try again
          </button>
        </div>
      ) : !items.length ? (
        <div className="shop-state mt-5">
          <p>Your bag is empty.</p>
          <Link href="/racket" className="button primary">
            Browse rackets
          </Link>
        </div>
      ) : (
        <div className="checkout-layout">
          <div>
            <p className="muted">
              Select the items you want to review at checkout.
            </p>
            {items.map((item) => (
              <CartLine item={item} customer={customer} key={item.item_id} />
            ))}
          </div>
          <aside className="panel self-start form-stack">
            <h2 className="text-xl font-bold">Order summary</h2>
            <p className="order-total">
              <span>Selected subtotal</span>
              <span>{money(subtotal)}</span>
            </p>
            {selected.length ? (
              <Link href="/checkout" className="button primary">
                Review checkout
              </Link>
            ) : (
              <button className="button primary" disabled>
                Review checkout
              </button>
            )}
          </aside>
        </div>
      )}
    </div>
  )
}
