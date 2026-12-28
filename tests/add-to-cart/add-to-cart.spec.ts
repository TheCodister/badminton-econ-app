import { expect, test } from '@playwright/test'

test('a signed-in player can add available gear and review checkout', async ({
  page,
}) => {
  const product = {
    id: 'court-test-racket',
    product_name: 'Court Test Racket',
    price: 89,
    brand: 'YONEX',
    image_url: '/court/rackets.webp',
    status: 'AVAILABLE',
  }
  const headers = {
    'access-control-allow-origin': '*',
    'access-control-allow-methods': 'GET, POST, OPTIONS',
    'access-control-allow-headers': 'content-type',
  }
  let quantity = 0
  await page.route('**/api/auth/session', (route) =>
    route.fulfill({
      json: {
        user: { id: 'buyer', email: 'buyer@example.test' },
        accessToken: 'test-token',
      },
    }),
  )
  await page.route('**/rackets/court-test-racket', (route) =>
    route.fulfill({
      json: { id: product.id, product, weight: '4U', stiffness: 'Medium' },
      headers,
    }),
  )
  await page.route('**/shoppingcart/buyer**', (route) => {
    if (route.request().method() === 'OPTIONS')
      return route.fulfill({ status: 204, headers })
    if (route.request().method() === 'POST') quantity++
    return route.fulfill({
      json: {
        cart_items: quantity
          ? [{ item_id: 'test-item', product, quantity }]
          : [],
      },
      headers,
    })
  })
  await page.goto('/racket/court-test-racket')
  await page.getByRole('button', { name: 'Add to bag' }).click()
  await expect(page.getByText('Added to your bag')).toBeVisible()
  await page.getByRole('link', { name: 'Bag, 1 item' }).click()
  await page
    .getByRole('checkbox', { name: 'Select Court Test Racket for checkout' })
    .check()
  await page.getByRole('link', { name: 'Review checkout' }).click()
  await expect(
    page.getByRole('heading', { name: 'Order summary' }),
  ).toBeVisible()
  await expect(page.getByText('Court Test Racket × 1')).toBeVisible()
})
