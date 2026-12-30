import { BACKEND_URL } from '@/constants/backend_url'
import { catalogDetailResponse, type Category } from '@/lib/catalog'
import { z } from 'zod'
import { useQuery, queryOptions } from '@tanstack/react-query'

const endpoints = {
  racket: 'rackets',
  shoes: 'shoes',
  shuttlecock: 'shuttlecocks',
} satisfies Record<Category, string>

export type ProductRef = { category: Category; id: string }

const catalogPage = z.object({
  total: z.number().int().nonnegative(),
  data: z.array(catalogDetailResponse),
})

export function useCatalog(
  category: Category,
  filters: Record<string, string | number>,
  enabled = true,
) {
  return useQuery({
    queryKey: ['catalog', category, filters],
    enabled,
    staleTime: 5 * 60_000,
    queryFn: async ({ signal }) => {
      const params = new URLSearchParams()
      for (const [key, value] of Object.entries(filters))
        params.set(key, String(value))
      const response = await fetch(
        BACKEND_URL + '/' + endpoints[category] + '?' + params,
        { signal },
      )
      if (!response.ok) throw new Error('Failed to fetch catalog')
      return catalogPage.parse(await response.json())
    },
  })
}

export function useProductDetail(item: ProductRef) {
  return useQuery(productDetailOptions(item))
}

export function productDetailOptions({ category, id }: ProductRef) {
  return queryOptions({
    queryKey: ['product-detail', category, id],
    enabled: !!id,
    staleTime: 5 * 60_000,
    queryFn: async ({ signal }) => {
      const response = await fetch(
        `${BACKEND_URL}/${endpoints[category]}/${encodeURIComponent(id)}`,
        { signal },
      )
      if (response.status === 404) return null
      if (!response.ok) throw new Error('Failed to fetch product details')
      return catalogDetailResponse.parse(await response.json())
    },
  })
}
