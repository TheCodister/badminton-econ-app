import { useQueries } from '@tanstack/react-query'
import { ArrowLeft, Link2 } from 'lucide-react'
import Head from 'next/head'
import Link from 'next/link'
import { useRouter } from 'next/router'
import { useState } from 'react'
import { productDetailOptions } from '@/hooks/useCatalog'
import { categories, productHref, type Category } from '@/lib/catalog'
import { comparisonRows } from '@/lib/comparison'
import { ProductImage } from './ProductTile'
import { WishlistButton } from './WishlistButton'
import { useToast } from './Toast'

export function Comparison({
  category,
  ids,
}: {
  category: Category
  ids: string[]
}) {
  const router = useRouter()
  const toast = useToast()
  const [differences, setDifferences] = useState(false)
  const results = useQueries({
    queries: ids.map((id) => productDetailOptions({ category, id })),
  })
  const rows = comparisonRows(
    category,
    results.map((result) => result.data),
  )
  const visible = rows.filter((row) => !differences || row.different)
  const label = categories[category].label.toLowerCase()
  function destination(compare: string[], view = false) {
    const query: typeof router.query = { ...router.query, compare }
    if (!view) delete query.view
    return { pathname: router.pathname, query }
  }
  return (
    <div className="page-shell work-page">
      <Head>
        <title>{'Compare ' + label + ' | BMB'}</title>
      </Head>
      <Link
        shallow
        href={destination(ids)}
        className="inline-flex items-center gap-2 mb-5"
      >
        <ArrowLeft size={16} /> Back to {label}
      </Link>
      <h1 className="display">Compare {label}</h1>
      <div className="compare-tools">
        <label className="compare-choice">
          <input
            type="checkbox"
            checked={differences}
            onChange={(event) => setDifferences(event.target.checked)}
          />{' '}
          Differences only
        </label>
        <button
          className="button secondary"
          onClick={async () => {
            try {
              await navigator.clipboard.writeText(location.href)
              toast('Comparison link copied')
            } catch {
              toast(
                'Copy the address from your browser to share this comparison',
                'error',
              )
            }
          }}
        >
          <Link2 size={17} /> Copy link
        </button>
      </div>
      <div
        className="compare-scroll"
        tabIndex={0}
        role="region"
        aria-label="Product comparison"
      >
        <table className="compare-table">
          <thead>
            <tr>
              <td>Gear</td>
              {results.map((result, index) => {
                const id = ids[index]
                const product = result.data?.product
                const remaining = ids.filter((value) => value !== id)
                return (
                  <th key={id} scope="col">
                    {product ? (
                      <div className="relative">
                        <Link href={productHref(category, id)}>
                          <ProductImage product={product} />
                          <span className="block pt-3">
                            {product.product_name}
                          </span>
                        </Link>
                        <WishlistButton
                          compact
                          name={product.product_name}
                          item={{ category, id }}
                        />
                      </div>
                    ) : result.isPending ? (
                      <span role="status">Loading…</span>
                    ) : result.isError ? (
                      <div>
                        Could not load product.{' '}
                        <button
                          className="underline"
                          onClick={() => result.refetch()}
                        >
                          Try again
                        </button>
                      </div>
                    ) : (
                      'No longer listed'
                    )}
                    <Link
                      shallow
                      href={destination(remaining, remaining.length >= 2)}
                      className="wishlist-remove inline-flex items-center font-normal underline"
                      aria-label={
                        'Remove ' +
                        (product?.product_name ?? 'product ' + (index + 1))
                      }
                    >
                      Remove
                    </Link>
                  </th>
                )
              })}
            </tr>
          </thead>
          <tbody>
            {visible.map(({ label, values, different }) => (
              <tr key={label} data-different={different}>
                <th scope="row">{label}</th>
                {values.map((value, index) => (
                  <td key={ids[index]}>{value || '—'}</td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {differences &&
        !visible.length &&
        results.every((result) => result.data) && (
          <p role="status" className="shop-state">
            These products have the same listed specifications and price.
          </p>
        )}
    </div>
  )
}
