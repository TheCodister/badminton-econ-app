import { RecentlyViewed } from './RecentlyViewed'
import { useProductDetail } from '@/hooks/useCatalog'
import { useChangeBag } from '@/hooks/useBag'
import { useState } from 'react'
import { Link2, ShoppingBag } from 'lucide-react'
import { useSession } from 'next-auth/react'
import Head from 'next/head'
import Link from 'next/link'
import { useRouter } from 'next/router'
import { ProductImage } from './ProductTile'
import { useToast } from './Toast'
import { WishlistButton } from './WishlistButton'
import {
  brandName,
  categories,
  productSpecs,
  availabilityLabel,
  money,
  type Category,
} from '@/lib/catalog'
export function DetailPage({ category }: { category: Category }) {
  const router = useRouter()
  const meta = categories[category]
  const key = category === 'shuttlecock' ? 'shuttlecockid' : `${category}id`
  const routeId = router.query[key]
  const query = useProductDetail({
    category,
    id: router.isReady && typeof routeId === 'string' ? routeId : '',
  })
  const { data: session } = useSession()
  const mutation = useChangeBag(session?.user.id ?? '')
  const [choice, setChoice] = useState({ id: '', option: '' })
  const toast = useToast()
  const item = query.data
  const product = item?.product
  const variants = product?.variants ?? []
  const option =
    choice.id === product?.id &&
    variants.some((v) => v.option === choice.option && v.stock > 0)
      ? choice.option
      : ''
  const availability = product ? availabilityLabel(product, category) : ''
  const unavailable = !!availability && availability !== 'Available'
  return (
    <div className="page-shell work-page">
      <Head>
        <title>{`${product?.product_name ?? meta.singular} | BMB`}</title>
      </Head>
      <div className="breadcrumb">
        <Link href="/">Home</Link>
        <span aria-hidden>/</span>
        <Link href={`/${category}`}>{meta.label}</Link>
        {product && (
          <>
            <span aria-hidden>/</span>
            <span>{product.product_name}</span>
          </>
        )}
      </div>
      {(!router.isReady || query.isPending) && (
        <div
          role="status"
          aria-label="Loading product"
          className="loading-bar"
        />
      )}
      {(query.isError || query.data === null) && (
        <div className="shop-state">
          <p>
            {query.isError
              ? 'Could not load this product.'
              : 'This product is no longer in the catalog.'}
          </p>
          <Link className="button secondary" href={`/${category}`}>
            Back to {meta.label.toLowerCase()}
          </Link>
        </div>
      )}
      {product && item && (
        <section className="detail-layout">
          <ProductImage product={product} priority />
          <div className="detail-copy">
            {product.brand && (
              <p className="muted font-semibold">
                {brandName(product.brand)} · {meta.singular}
              </p>
            )}
            <h1 className="display">{product.product_name}</h1>
            <p className="price">{money(product.price)}</p>
            {availability && (
              <p role="status" className="muted">
                {availability}
              </p>
            )}
            {product.description && <p>{product.description}</p>}
            <dl className="specs">
              {Object.entries(productSpecs(category, item)).map(
                ([label, value]) => (
                  <div key={label}>
                    <dt>{label}</dt>
                    <dd>{value}</dd>
                  </div>
                ),
              )}
            </dl>
            {!!variants.length && (
              <label className="field">
                {category === 'shoes' ? 'Shoe size' : 'Option'}
                <select
                  value={option}
                  onChange={(event) =>
                    setChoice({ id: product.id, option: event.target.value })
                  }
                >
                  <option value="">Choose an option</option>
                  {variants.map((v) => (
                    <option
                      key={v.option}
                      value={v.option}
                      disabled={v.stock <= 0}
                    >
                      {v.option}
                      {v.stock <= 0 ? ' (sold out)' : ''}
                    </option>
                  ))}
                </select>
              </label>
            )}
            <div className="flex flex-wrap gap-2">
              {session ? (
                <button
                  type="button"
                  className="button primary"
                  disabled={
                    mutation.isPending ||
                    unavailable ||
                    (!!variants.length && !option)
                  }
                  onClick={() =>
                    mutation.mutate(
                      { method: 'POST', productId: product.id, option },
                      {
                        onSuccess: () => toast('Added to your bag', 'success'),
                        onError: (error) => toast(error.message, 'error'),
                      },
                    )
                  }
                >
                  <ShoppingBag size={18} />{' '}
                  {mutation.isPending ? 'Adding…' : 'Add to bag'}
                </button>
              ) : (
                !unavailable && (
                  <Link className="button primary" href="/login">
                    <ShoppingBag size={18} /> Sign in to add to bag
                  </Link>
                )
              )}
              <WishlistButton
                item={{ category, id: product.id }}
                name={product.product_name}
              />
              <button
                type="button"
                className="button secondary"
                onClick={async () => {
                  try {
                    await navigator.clipboard.writeText(location.href)
                    toast('Product link copied')
                  } catch {
                    toast('Could not copy the link', 'error')
                  }
                }}
              >
                <Link2 size={18} /> Copy link
              </button>
            </div>
          </div>
        </section>
      )}
      {product && <RecentlyViewed category={category} id={product.id} />}
    </div>
  )
}
