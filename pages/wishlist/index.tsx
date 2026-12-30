import { ProductTile } from '@/components/store/ProductTile'
import { useToast } from '@/components/store/Toast'
import { useProductDetail } from '@/hooks/useCatalog'
import { categories } from '@/lib/catalog'
import {
  savedProductKey,
  useWishlist,
  type SavedProduct,
} from '@/stores/useWishlist'
import Head from 'next/head'
import Link from 'next/link'

function WishlistItem({ item }: { item: SavedProduct }) {
  const query = useProductDetail(item)
  const remove = useWishlist((state) => state.setSaved)
  const toast = useToast()
  const name = query.data?.product.product_name
  const removeButton = (
    <button
      type="button"
      className="text-link wishlist-remove"
      aria-label={name ? `Remove ${name} from wishlist` : undefined}
      onClick={() => {
        remove(item, false)
        toast('Removed from your wishlist')
      }}
    >
      Remove
    </button>
  )

  if (query.data) {
    return (
      <ProductTile
        product={query.data.product}
        category={item.category}
        action={removeButton}
      />
    )
  }

  return (
    <div className="panel form-stack">
      <p className="font-bold">{categories[item.category].singular}</p>
      {query.isPending ? (
        <div
          className="loading-bar"
          role="status"
          aria-label="Loading saved product"
        />
      ) : (
        <p>
          {query.isError
            ? 'Could not load this product.'
            : 'This product is no longer in the catalog.'}
        </p>
      )}
      <div className="flex flex-wrap items-center gap-4">
        {query.isError && (
          <button className="button secondary" onClick={() => query.refetch()}>
            Try again
          </button>
        )}
        {removeButton}
      </div>
    </div>
  )
}

export default function Wishlist() {
  const items = useWishlist((state) => state.items)

  return (
    <div className="page-shell work-page">
      <Head>
        <title>Wishlist | BMB</title>
      </Head>
      <h1 className="display">Your wishlist</h1>
      <p className="muted wishlist-location">Saved in this browser.</p>
      {items.length ? (
        <ul className="product-grid wishlist-grid">
          {items.map((item) => (
            <li key={savedProductKey(item)}>
              <WishlistItem item={item} />
            </li>
          ))}
        </ul>
      ) : (
        <div className="shop-state wishlist-empty">
          <h2 className="text-xl font-bold">Your wishlist is empty</h2>
          <p>Use the heart on a product to save it for later.</p>
          <Link className="button primary" href="/">
            Browse gear
          </Link>
        </div>
      )}
    </div>
  )
}
