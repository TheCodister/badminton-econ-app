import { expect, test } from '@playwright/test'

const product = {
  id: 'night-match-racket',
  product_name: 'Night Match Test Racket',
  image_url: '/court/rackets.webp',
  price: 89,
  product_type: 'racket',
}

test('home highlights equipment and offers a keyboard-accessible search', async ({
  page,
}) => {
  await page.route('**/products?search=*', (route) =>
    route.fulfill({
      json: [product],
      headers: { 'access-control-allow-origin': '*' },
    }),
  )
  await page.goto('/')
  await expect(
    page.getByRole('heading', { name: 'Own the next point.' }),
  ).toBeVisible()
  await expect(
    page.getByRole('link', { name: 'Shop rackets', exact: true }),
  ).toHaveAttribute('href', '/racket')

  const trigger = page.getByRole('button', { name: 'Search products' })
  await trigger.click()
  const input = page.getByRole('searchbox')
  await expect(input).toBeFocused()
  await input.fill('Night Match')
  await expect(
    page
      .getByRole('dialog')
      .getByRole('link', { name: /Night Match Test Racket/ }),
  ).toHaveAttribute('href', '/racket/night-match-racket')
  await input.press('Escape')
  await expect(page.getByRole('dialog')).toBeHidden()
  await expect(trigger).toBeFocused()
})

test('mobile reduced motion keeps the hero action visible', async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('/')
  await expect(
    page.getByRole('link', { name: 'Shop rackets', exact: true }),
  ).toBeVisible()
  await expect(page.getByRole('button', { name: 'Replay intro' })).toBeHidden()
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(
    390,
  )
  await page.getByRole('button', { name: 'Open menu' }).click()
  await expect(
    page.getByRole('navigation', { name: 'Mobile navigation' }),
  ).toBeVisible()
})
