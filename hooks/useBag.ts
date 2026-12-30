import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { cartResponse } from '@/lib/cart'
import { shop } from '@/lib/shop'

export function useGetCart(customer: string) {
  return useQuery({
    queryKey: ['cart', customer],
    enabled: !!customer,
    queryFn: async ({ signal }) =>
      cartResponse.parse(
        await shop(customer, 'cart', 'GET', undefined, signal),
      ),
    refetchOnMount: 'always',
    retry: false,
    staleTime: 30_000,
  })
}

type Change =
  | { method: 'POST'; productId: string; option: string }
  | { method: 'PATCH'; lineId: string; quantity: number }
  | { method: 'DELETE'; lineId: string }
export function useChangeBag(customer: string) {
  const client = useQueryClient()
  return useMutation({
    mutationFn: ({ method, ...body }: Change) =>
      shop(customer, 'cart', method, body),
    onSettled: () => client.invalidateQueries({ queryKey: ['cart', customer] }),
  })
}
