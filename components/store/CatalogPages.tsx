import { useCatalog } from '@/hooks/useCatalog'
import { Comparison } from './Comparison'
import { comparisonIds, comparisonLimit } from '@/lib/comparison'
import { ArrowLeft, ArrowRight, SlidersHorizontal } from 'lucide-react'
import Head from 'next/head'
import Link from 'next/link'
import { useRouter } from 'next/router'
import { useState } from 'react'
import { ProductTile } from './ProductTile'
import { brandName, brands, categories, type Category } from '@/lib/catalog'
const limit = 12

export function CatalogPage({ category }: { category: Category }) {
  const router = useRouter()
  const ids = comparisonIds(router.query.compare)
  if (router.query.view === 'compare' && ids.length >= 2)
    return <Comparison category={category} ids={ids} />
  return <Listing category={category} ids={ids} />
}
function Listing({ category, ids }: { category: Category; ids: string[] }) {
  const router = useRouter()
  function select(compare: string[]) {
    void router.replace(
      { pathname: router.pathname, query: { ...router.query, compare } },
      undefined,
      { shallow: true, scroll: false },
    )
  }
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
  const query = useCatalog(
    category,
    { ...filters, limit, page },
    router.isReady,
  )
  const products = query.data?.data ?? []
  const pages = Math.max(1, Math.ceil((query.data?.total ?? 0) / limit))
  const filterOptions: readonly (readonly [
    string,
    string,
    readonly string[],
  ])[] = [['brand', 'Brand', brands], ...meta.filters]
  function navigate(params: Record<string, string | number>) {
    void router.push(
      { pathname: `/${category}`, query: { ...params, compare: ids } },
      undefined,
      {
        shallow: true,
        scroll: false,
      },
    )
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
        <title>{`${meta.label} | BMB`}</title>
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
                <button
                  className="button secondary"
                  onClick={() => navigate({})}
                >
                  Clear filters
                </button>
              )}
            </div>
          )}
          {products.length > 0 && (
            <div className="product-grid">
              {products.map((item) => (
                <div key={item.id} className="min-w-0">
                  <ProductTile
                    product={item.product}
                    category={category}
                    spec={item.weight?.split(':')[0] ?? item.shuttle_type}
                  />
                  <label className="compare-choice">
                    <input
                      type="checkbox"
                      aria-label={'Compare ' + item.product.product_name}
                      checked={ids.includes(item.id)}
                      disabled={
                        ids.length >= comparisonLimit && !ids.includes(item.id)
                      }
                      onChange={(e) =>
                        select(
                          e.target.checked
                            ? [...ids, item.id]
                            : ids.filter((id) => id !== item.id),
                        )
                      }
                    />{' '}
                    Compare
                  </label>
                </div>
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
          {ids.length > 0 && (
            <aside className="compare-bar" aria-label="Comparison selection">
              <span aria-live="polite">
                {ids.length} / {comparisonLimit} selected
              </span>
              <button className="underline" onClick={() => select([])}>
                Clear
              </button>
              {ids.length >= 2 ? (
                <Link
                  className="button primary"
                  shallow
                  href={{
                    pathname: router.pathname,
                    query: { ...router.query, view: 'compare' },
                  }}
                >
                  Compare <ArrowRight size={16} />
                </Link>
              ) : (
                <span>Pick one more</span>
              )}
            </aside>
          )}
        </section>
      </div>
    </>
  )
}
