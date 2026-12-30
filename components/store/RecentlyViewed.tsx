import { useQueries } from '@tanstack/react-query'
import { useEffect } from 'react'
import { create } from 'zustand'
import { productDetailOptions, type ProductRef } from '@/hooks/useCatalog'
import { ProductTile } from './ProductTile'

const useHistory = create<ProductRef[]>(() => [])
export function RecentlyViewed({ category, id }: ProductRef) {
  const history = useHistory()
  useEffect(() => {
    useHistory.setState(
      (previous) =>
        [
          { category, id },
          ...previous.filter(
            (item) => item.id !== id || item.category !== category,
          ),
        ].slice(0, 5),
      true,
    )
  }, [category, id])
  const others = history
    .filter((item) => item.id !== id || item.category !== category)
    .slice(0, 4)
  const results = useQueries({ queries: others.map(productDetailOptions) })
  if (!results.some((result) => result.data)) return null
  return (
    <section className="mt-16 border-t border-neutral-300 pt-8">
      <div className="flex items-center justify-between gap-4 mb-6">
        <h2 className="section-title">Recently viewed</h2>
        <button
          className="text-link"
          onClick={() => useHistory.setState([{ category, id }], true)}
        >
          Clear history
        </button>
      </div>
      <div className="product-grid home-product-grid">
        {results.map(
          ({ data }, index) =>
            data && (
              <ProductTile
                key={data.id}
                category={others[index].category}
                product={data.product}
              />
            ),
        )}
      </div>
    </section>
  )
}
