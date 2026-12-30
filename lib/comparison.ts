import {
  availabilityLabel,
  brandName,
  money,
  productSpecs,
  type Category,
  type CatalogEntry,
} from './catalog'

export const comparisonLimit = 3
export function comparisonIds(raw: string | string[] | undefined) {
  const candidates = Array.isArray(raw) ? raw : [raw]
  return Array.from(
    new Set(
      candidates.filter(
        (id): id is string => !!id && /^[a-zA-Z0-9_-]{1,128}$/.test(id),
      ),
    ),
  ).slice(0, comparisonLimit)
}

export function comparisonRows(
  category: Category,
  items: (CatalogEntry | null | undefined)[],
) {
  const columns = items.map((item): Record<string, string> => {
    if (!item) return {}
    const { product } = item
    return {
      Price: money(product.price),
      Availability: availabilityLabel(product, category),
      Brand: product.brand ? brandName(product.brand) : '',
      ...productSpecs(category, item),
    }
  })
  const labels = Array.from(
    new Set(columns.flatMap((column) => Object.keys(column))),
  )
  return labels
    .map((label) => {
      const values = columns.map((column) => column[label] || '')
      const loaded = values.filter((_, i) => items[i])
      return { label, values, different: new Set(loaded).size > 1 }
    })
    .filter((row) => row.values.some(Boolean))
}
