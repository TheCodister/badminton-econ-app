import { cartResponse, cartSubtotal, selectedCartLines } from '@/lib/cart'
import { catalogDetailResponse } from '@/lib/catalog'
import { expect, test } from '@playwright/test'

const product = {
  id: 'product-1',
  product_name: 'Court gear',
  image_url: '',
  price: 12.5,
}

const categorySpecs = [
  { category: 'racket', specs: { weight: '4U', technology: [] } },
  { category: 'shoes', specs: { size: ['EU 42'], color: ['White'] } },
  { category: 'shuttlecock', specs: { shuttle_type: 'Feather', speed: 77 } },
]

for (const { category, specs } of categorySpecs) {
  test(`parses ${category} details without other categories' specifications`, () => {
    const response = { id: product.id, product, ...specs }
    expect(catalogDetailResponse.parse(response)).toEqual(response)
  })
}

test('checkout derives quantities and totals from current selected cart lines', () => {
  const cart = cartResponse.parse({
    cart_items: [
      { item_id: 'line-1', quantity: 3, product },
      {
        item_id: 'replacement-line',
        quantity: 2,
        product: { ...product, id: 'product-2', price: 8 },
      },
    ],
  })

  const lines = selectedCartLines(cart, ['line-1', 'removed-line'])
  expect(lines.map(({ item_id }) => item_id)).toEqual(['line-1'])
  expect(cartSubtotal(lines)).toBe(37.5)
  expect(selectedCartLines(null, ['line-1'])).toEqual([])
})
