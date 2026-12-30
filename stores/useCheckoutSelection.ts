import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { z } from 'zod'

const storedSelections = z.object({
  byCustomer: z.record(z.string(), z.array(z.string())),
})
const noSelection: readonly string[] = []

type CheckoutSelection = z.infer<typeof storedSelections> & {
  setSelected: (input: {
    customerId: string
    lineId: string
    selected: boolean
  }) => void
  clear: (customerId: string) => void
}

export const useCheckoutSelection = create<CheckoutSelection>()(
  persist(
    (set) => ({
      byCustomer: {},
      setSelected: ({ customerId, lineId, selected }) =>
        set(({ byCustomer }) => {
          const current = byCustomer[customerId] ?? noSelection
          if (current.includes(lineId) === selected) return { byCustomer }

          return {
            byCustomer: {
              ...byCustomer,
              [customerId]: selected
                ? [...current, lineId]
                : current.filter((id) => id !== lineId),
            },
          }
        }),
      clear: (customerId) =>
        set(({ byCustomer }) => {
          const remaining = { ...byCustomer }
          delete remaining[customerId]
          return { byCustomer: remaining }
        }),
    }),
    {
      name: 'bmb-checkout-selection',
      partialize: ({ byCustomer }) => ({ byCustomer }),
      merge: (stored, current) => {
        const parsed = storedSelections.safeParse(stored)
        return parsed.success ? { ...current, ...parsed.data } : current
      },
    },
  ),
)

export function useSelectedCartLineIds(customerId: string) {
  return useCheckoutSelection(
    (state) => state.byCustomer[customerId] ?? noSelection,
  )
}
