// hooks/useGetCart.ts
import { BACKEND_URL } from '@/constants/backend_url'
import { useQuery } from '@tanstack/react-query'

export const useGetCart = (customerId: string) => {
  return useQuery({
    queryKey: ['cart', customerId],
    enabled: !!customerId,
    queryFn: async () => {
      const response = await fetch(`${BACKEND_URL}/shoppingcart/${customerId}`)
      if (!response.ok) throw new Error('Failed to fetch cart')
      return response.json()
    },
    refetchOnWindowFocus: true,
    staleTime: 30_000
  })
}
