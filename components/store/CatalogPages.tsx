import useGetRacket from '@/hooks/useGetRacket'
import useGetRacketbyId from '@/hooks/useGetRacketbyId'
import useGetShoes from '@/hooks/useGetShoes'
import useGetShoesbyId from '@/hooks/useGetShoesbyId'
import useGetShuttlecocks from '@/hooks/useGetShuttlecocks'
import useGetShuttlecockbyId from '@/hooks/useGetShuttlecockbyId'
import { useAddToCart } from '@/hooks/useAddToCart'
import {
  ArrowLeft,
  ArrowRight,
  Link2,
  SlidersHorizontal,
  ShoppingBag,
} from 'lucide-react'
import { useSession } from 'next-auth/react'
import Head from 'next/head'
import Link from 'next/link'
import { useRouter } from 'next/router'
import { useState } from 'react'
import { ProductImage, ProductTile } from './ProductTile'
import { useToast } from './Toast'
import {
  brandName,
  brands,
  categories,
  humanize,
  money,
  type CatalogEntry,
  type Category,
} from './catalog'

const listQueries = {
  racket: useGetRacket,
  shoes: useGetShoes,
  shuttlecock: useGetShuttlecocks,
}
const detailQueries = {
  racket: useGetRacketbyId,
  shoes: useGetShoesbyId,
  shuttlecock: useGetShuttlecockbyId,
}
const limit = 12

export function CatalogPage({ category }: { category: Category }) {
  const router = useRouter()
  const [filtersOpen, setFiltersOpen] = useState(false)
  const meta = categories[category]
  const page = Math.max(1, Number(router.query.page) || 1)
  const keys = ['brand', 'price', ...meta.filters.map(([key]) => key)]
  const filters = Object.fromEntries(
    keys.flatMap((key) => {
      const value = router.query[key]
      return typeof value === 'string' && value.length ? [[key, value]] : []
    }),
  )
  const useList = listQueries[category]
  const query = useList({ ...filters, limit, page })
  const products: CatalogEntry[] = query.data?.data ?? []
  const pages = Math.max(1, Math.ceil((query.data?.total ?? 0) / limit))
  const filterOptions: readonly (readonly [
    string,
    string,
    readonly string[],
  ])[] = [['brand', 'Brand', brands], ...meta.filters]
  function navigate(params: Record<string, string | number>) {
    void router.push({ pathname: `/${category}`, query: params }, undefined, {
      shallow: true,
      scroll: false,
    })
  }
  function update(key: string, value: string) {
    const next = { ...filters }
    if (value) next[key] = value
    else delete next[key]
    navigate(next)
  }
  return (
    <>
      <Head>
        <title>{meta.label} | BMB</title>
      </Head>
      <section className="catalog-header">
        <div className="page-shell">
          <div className="breadcrumb">
            <Link href="/">Home</Link>
            <span aria-hidden>/</span>
            <span>{meta.label}</span>
          </div>
          <h1 className="display">{meta.label}</h1>
          <p>{meta.intro}</p>
        </div>
      </section>
      <div className="page-shell catalog-layout">
        <aside
          className="catalog-controls"
          data-open={filtersOpen}
          id="catalog-filters"
          aria-label="Product filters"
        >
          <h2 className="text-xl font-bold">Filter gear</h2>
          <div className="filter-form">
            {filterOptions.map(([key, label, values]) => (
              <label key={key} className="field">
                {label}
                <select
                  aria-label={label}
                  value={filters[key] ?? ''}
                  onChange={(event) => update(key, event.target.value)}
                >
                  <option value="">All</option>
                  {filters[key] && !values.includes(filters[key]) && (
                    <option>{filters[key]}</option>
                  )}
                  {values.map((value) => (
                    <option key={value} value={value}>
                      {key === 'brand' ? brandName(value) : value}
                    </option>
                  ))}
                </select>
              </label>
            ))}
          </div>
          {!!Object.keys(filters).length && (
            <button className="button secondary" onClick={() => navigate({})}>
              Clear filters
            </button>
          )}
        </aside>
        <section aria-label={`${meta.label} catalog`}>
          <div className="catalog-toolbar">
            <p className="muted" aria-live="polite">
              {query.data ? `${query.data.total} products` : 'Catalog'}
            </p>
            <button
              className="button secondary filters-toggle"
              aria-expanded={filtersOpen}
              aria-controls="catalog-filters"
              onClick={() => setFiltersOpen((open) => !open)}
            >
              <SlidersHorizontal size={16} />{' '}
              {filtersOpen ? 'Hide filters' : 'Filters'}
            </button>
            <label>
              <span className="sr-only">Sort products</span>
              <select
                aria-label="Sort products"
                className="control"
                value={filters.price ?? ''}
                onChange={(event) => update('price', event.target.value)}
              >
                <option value="">Catalog order</option>
                <option value="asc">Price: low to high</option>
                <option value="desc">Price: high to low</option>
              </select>
            </label>
          </div>
          {(query.isPending || query.isFetching) && (
            <div
              role="status"
              aria-label="Loading products"
              className="loading-bar"
            />
          )}
          {query.isError && (
            <div className="shop-state">
              <p>Could not load the catalog.</p>
              <button
                className="button secondary"
                onClick={() => query.refetch()}
              >
                Try again
              </button>
            </div>
          )}
          {!query.isPending && !query.isError && !products.length && (
            <div className="shop-state">
              <p>No products match this selection.</p>
              {!!Object.keys(filters).length && (
                <button className="button secondary" onClick={() => navigate({})}>
                  Clear filters
                </button>
              )}
            </div>
          )}
          {products.length > 0 && (
            <div className="product-grid">
              {products.map((item) => (
                <ProductTile
                  key={item.id}
                  product={item.product}
                  category={category}
                  spec={item.weight?.split(':')[0] ?? item.shuttle_type}
                />
              ))}
            </div>
          )}
          {pages > 1 && (
            <nav className="pagination" aria-label="Catalog pages">
              <button
                type="button"
                className="button secondary"
                disabled={page <= 1}
                onClick={() => navigate({ ...filters, page: page - 1 })}
              >
                <ArrowLeft size={16} /> Previous
              </button>
              <span>
                {page} / {pages}
              </span>
              <button
                type="button"
                className="button secondary"
                disabled={page >= pages}
                onClick={() => navigate({ ...filters, page: page + 1 })}
              >
                Next <ArrowRight size={16} />
              </button>
            </nav>
          )}
        </section>
      </div>
    </>
  )
}

function knownList(value: unknown) {
  if (Array.isArray(value))
    return value
      .filter((item): item is string => typeof item === 'string')
      .join(', ')
  return typeof value === 'string' ? value : ''
}

export function DetailPage({ category }: { category: Category }) {
  const router = useRouter()
  const meta = categories[category]
  const key = category === 'shuttlecock' ? 'shuttlecockid' : `${category}id`
  const routeId = router.query[key]
  const useDetail = detailQueries[category]
  const query = useDetail(
    router.isReady && typeof routeId === 'string' ? routeId : '',
  )
  const { data: session } = useSession()
  const mutation = useAddToCart()
  const toast = useToast()
  const item = query.data as CatalogEntry | undefined
  const product = item?.product
  const specs = !item
    ? []
    : category === 'racket'
      ? [
          ['Weight', item.weight],
          ['Balance', item.balance && humanize(item.balance)],
          ['Flex', item.stiffness],
          ['Max tension', item.max_tension],
          ['Length', item.length ? `${item.length} mm` : ''],
        ]
      : category === 'shoes'
        ? [
            ['Colors', knownList(item.color)],
            ['Sizes', knownList(item.size)],
            ['Available sizes', knownList(item.available_size)],
          ]
        : [
            ['Material', item.shuttle_type],
            ['Speed', item.speed],
            ['Per tube', item.no_per_tube],
          ]
  const availability =
    product?.status === 'AVAILABLE'
      ? 'Available'
      : product?.status
        ? 'Unavailable'
        : ''
  return (
    <div className="page-shell work-page">
      <Head>
        <title>{product?.product_name ?? meta.singular} | BMB</title>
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
      {query.isError && (
        <div className="shop-state">
          <p>Could not load this product.</p>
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
              {specs
                .filter(([, value]) => value !== undefined && value !== '')
                .map(([label, value]) => (
                  <div key={label}>
                    <dt>{label}</dt>
                    <dd>{value}</dd>
                  </div>
                ))}
              {knownList(item.technology) && (
                <div>
                  <dt>Technology</dt>
                  <dd>{knownList(item.technology)}</dd>
                </div>
              )}
            </dl>
            <div className="flex flex-wrap gap-2">
              {session ? (
                <button
                  type="button"
                  className="button primary"
                  disabled={
                    mutation.isPending || availability === 'Unavailable'
                  }
                  onClick={() =>
                    mutation.mutate(
                      { userId: session.user.id, productId: product.id },
                      {
                        onSuccess: () => toast('Added to your bag', 'success'),
                        onError: () =>
                          toast('Could not add this product', 'error'),
                      },
                    )
                  }
                >
                  <ShoppingBag size={18} />{' '}
                  {mutation.isPending ? 'Adding…' : 'Add to bag'}
                </button>
              ) : (
                availability !== 'Unavailable' && (
                  <Link className="button primary" href="/login">
                    <ShoppingBag size={18} /> Sign in to add to bag
                  </Link>
                )
              )}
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
    </div>
  )
}
