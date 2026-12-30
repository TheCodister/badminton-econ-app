import { z } from 'zod'

const cartLine = z.object({
  item_id: z.string(),
  option: z.string().default(''),
  available: z.number().optional(),
  quantity: z.number().int(),
  product: z.object({
    id: z.string(),
    product_name: z.string(),
    price: z.number(),
    image_url: z.string(),
  }),
})

export type CartLine = z.infer<typeof cartLine>

export const cartResponse = z
  .object({ cart_items: z.array(cartLine) })
  .nullable()

export function selectedCartLines(
  cart: z.infer<typeof cartResponse> | undefined,
  selectedIds: readonly string[],
) {
  const ids = new Set(selectedIds)
  return cart?.cart_items.filter((line) => ids.has(line.item_id)) ?? []
}

export function cartSubtotal(lines: readonly CartLine[]) {
  return (
    lines.reduce(
      (sum, { product, quantity }) =>
        sum + Math.round(product.price * 100) * quantity,
      0,
    ) / 100
  )
}
