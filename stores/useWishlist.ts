import { categoryKeys } from '@/lib/catalog'
import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { z } from 'zod'

const productReference = z.object({
  category: z.enum(categoryKeys),
  id: z.string().min(1),
})
const storedWishlist = z.object({ items: z.array(productReference) })

export type SavedProduct = z.infer<typeof productReference>

export const savedProductKey = ({ category, id }: SavedProduct) =>
  `${category}:${id}`

type Wishlist = z.infer<typeof storedWishlist> & {
  setSaved: (product: SavedProduct, saved: boolean) => void
}

export const useWishlist = create<Wishlist>()(
  persist(
    (set) => ({
      items: [],
      setSaved: (product, saved) =>
        set((state) => {
          const key = savedProductKey(product)
          const exists = state.items.some(
            (item) => savedProductKey(item) === key,
          )
          if (exists === saved) return state

          return {
            items: saved
              ? [product, ...state.items]
              : state.items.filter((item) => savedProductKey(item) !== key),
          }
        }),
    }),
    {
      name: 'bmb-wishlist',
      partialize: ({ items }) => ({ items }),
      merge: (stored, current) => {
        const parsed = storedWishlist.safeParse(stored)
        if (!parsed.success) return current

        const unique = new Map(
          parsed.data.items.map((item) => [savedProductKey(item), item]),
        )
        return { ...current, items: Array.from(unique.values()) }
      },
    },
  ),
)
