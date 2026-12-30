import { money } from '@/lib/catalog'
import { useToast } from '@/components/store/Toast'
import { useGetCart, useChangeBag } from '@/hooks/useBag'
import {
  cartSubtotal,
  selectedCartLines,
  type CartLine as BagLine,
} from '@/lib/cart'
import {
  useCheckoutSelection,
  useSelectedCartLineIds,
} from '@/stores/useCheckoutSelection'
import { Minus, Plus, Trash2 } from 'lucide-react'
import { useSession } from 'next-auth/react'
import Head from 'next/head'
import Link from 'next/link'

function CartLine({
  item,
  customer,
  selected,
}: {
  item: BagLine
  customer: string
  selected: boolean
}) {
  const { product, quantity } = item
  const setSelected = useCheckoutSelection((state) => state.setSelected)
  const change = useChangeBag(customer)
  const toast = useToast()
  const busy = change.isPending

  function adjust(next: number) {
    change.mutate(
      { method: 'PATCH', lineId: item.item_id, quantity: next },
      { onError: (error) => toast(error.message, 'error') },
    )
  }

  async function removeLine() {
    try {
      await change.mutateAsync({ method: 'DELETE', lineId: item.item_id })
      setSelected({
        customerId: customer,
        lineId: item.item_id,
        selected: false,
      })
      toast('Removed from your bag')
    } catch {
      toast('Could not remove this product', 'error')
    }
  }

  return (
    <article className="cart-line">
      <input
        type="checkbox"
        aria-label={`Select ${product.product_name} for checkout`}
        checked={selected}
        disabled={busy}
        onChange={(event) =>
          setSelected({
            customerId: customer,
            lineId: item.item_id,
            selected: event.target.checked,
          })
        }
      />
      {product.image_url ? <img src={product.image_url} alt="" /> : <span />}
      <div>
        <h2 className="font-bold">{product.product_name}</h2>
        <p className="muted">
          {item.option && item.option + ' · '}
          {money(product.price)}
        </p>
        {item.available !== undefined && quantity > item.available && (
          <p role="alert">
            Only {item.available} in stock. Update or remove this item.
          </p>
        )}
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
            disabled={busy || quantity >= (item.available ?? 999)}
            onClick={() => adjust(quantity + 1)}
          >
            <Plus size={15} />
          </button>
          <button
            aria-label={`Remove ${product.product_name}`}
            disabled={busy}
            onClick={removeLine}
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
  const selectedIds = useSelectedCartLineIds(customer)
  const items = cart.data?.cart_items ?? []
  const selected = selectedCartLines(cart.data, selectedIds)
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
          <p>{cart.error.message}</p>
          <Link className="text-link" href="/profile">
            My account
          </Link>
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
              <CartLine
                item={item}
                customer={customer}
                selected={selectedIds.includes(item.item_id)}
                key={item.item_id}
              />
            ))}
          </div>
          <aside className="panel self-start form-stack">
            <h2 className="text-xl font-bold">Order summary</h2>
            <p className="order-total">
              <span>Selected subtotal</span>
              <span>{money(cartSubtotal(selected))}</span>
            </p>
            {selected.length &&
            selected.every(
              (line) => line.quantity <= (line.available ?? 999),
            ) ? (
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
