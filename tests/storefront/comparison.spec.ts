import { expect, test } from '@playwright/test'
import { comparisonIds, comparisonRows } from '@/lib/comparison'

const gear = ['Ace', 'Swift', 'Strike', 'Air'].map((name, i) => ({
  id: name,
  product: {
    id: name,
    product_name: name,
    status: 'AVAILABLE',
    stock: i,
    price: 80,
    image_url: '',
    brand: 'YONEX',
  },
  weight: i ? '4U' : '3U',
  balance: 'HeadHeavy',
}))

test('caps unique comparison IDs and rejects path segments', () => {
  expect(
    comparisonIds(['..', 'Ace', 'Ace', '', 'Swift', 'Strike', 'Air']),
  ).toEqual(['Ace', 'Swift', 'Strike'])
})
test('compares the union of specs without counting missing products as differences', () => {
  const rows = comparisonRows('racket', [
    gear[0],
    null,
    { ...gear[1], length: 675 },
  ])
  expect(rows.filter((row) => row.different).map((row) => row.label)).toEqual([
    'Availability',
    'Weight',
    'Length',
  ])
  expect(rows.find((row) => row.label === 'Availability')?.values).toEqual([
    'Out of stock',
    '',
    'Available',
  ])
})
test('shoe sizes and shuttle speeds use category-specific rows', () => {
  expect(
    comparisonRows('shoes', [
      { ...gear[0], available_size: ['EU 40', 'EU 42'] },
    ]),
  ).toContainEqual({
    label: 'Available sizes',
    values: ['EU 40, EU 42'],
    different: false,
  })
  expect(
    comparisonRows('shuttlecock', [
      { ...gear[0], speed: 77 },
      { ...gear[1], speed: 78 },
    ]),
  ).toContainEqual({ label: 'Speed', values: ['77', '78'], different: true })
})
test.describe('Catalog navigation', () => {
  test.beforeEach(async ({ page }) => {
    await page.route('**/api/auth/session', (route) =>
      route.fulfill({ json: {} }),
    )
    await page.route('**/rackets**', (route) => {
      const url = new URL(route.request().url())
      if (url.pathname === '/rackets') {
        expect(url.searchParams.has('compare')).toBe(false)
        return route.fulfill({ json: { data: gear, total: gear.length } })
      }
      const item = gear.find((item) => url.pathname === '/rackets/' + item.id)
      return item
        ? route.fulfill({ json: item })
        : route.fulfill({ status: 404 })
    })
  })
  test('shortlist survives filtering, reload, and opening a product', async ({
    page,
  }) => {
    await page.goto('/racket')
    const check = (name: string) => page.getByLabel('Compare ' + name)
    await check('Ace').click()
    await expect(check('Ace')).toBeChecked()
    await page.getByLabel('Brand', { exact: true }).selectOption('YONEX')
    await expect(check('Ace')).toBeChecked()
    await check('Swift').click()
    await expect(check('Swift')).toBeChecked()
    await check('Strike').click()
    await expect(check('Strike')).toBeChecked()
    await expect(check('Air')).toBeDisabled()
    await page.getByRole('link', { name: 'Compare', exact: true }).click()
    await expect(page.getByRole('table')).toBeVisible()
    await page.reload()
    await expect(page.getByText('Head Heavy').first()).toBeVisible()
    await page.getByLabel('Differences only').check()
    await expect(page.getByText('Head Heavy')).toHaveCount(0)
    await expect(page.getByText('3U')).toBeVisible()
    await page.getByRole('link', { name: 'Remove Strike' }).click()
    await page.getByRole('link', { name: 'Back to rackets' }).click()
    await expect(page.getByLabel('Brand', { exact: true })).toHaveValue('YONEX')
    await expect(check('Strike')).not.toBeChecked()
    await page.getByRole('link', { name: /Ace/ }).first().click()
    await expect(page.getByText('Out of stock')).toBeVisible()
    await expect(page.getByText('Sign in to add to bag')).toHaveCount(0)
    await page.goBack()
    await page.getByRole('link', { name: /Swift/ }).first().click()
    await expect(
      page.getByRole('heading', { name: 'Recently viewed' }),
    ).toBeVisible()
    await page.getByText('Clear history').click()
    await expect(page.getByText('Recently viewed')).toHaveCount(0)
  })
  test('mobile comparison isolates a missing product and scrolls inside the table', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 375, height: 800 })
    await page.goto(
      '/racket?view=compare&compare=Ace&compare=Gone&compare=Swift',
    )
    await expect(page.getByText('No longer listed')).toBeVisible()
    await expect(page.getByText('3U')).toBeVisible()
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth),
    ).toBeLessThanOrEqual(375)
    await page.getByRole('link', { name: 'Remove product 2' }).click()
    await expect(page.getByText('No longer listed')).toHaveCount(0)
  })
})
