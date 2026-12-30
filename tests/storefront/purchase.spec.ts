import { expect, test } from '@playwright/test'

test.beforeEach(async ({ baseURL }) => {
  test.skip(
    process.env.BMB_TEST_PURCHASE !== '1' ||
      baseURL !== 'http://127.0.0.1:3198',
    'Requires a seeded disposable local store',
  )
  expect(process.env.BMB_TEST_PASSWORD).toBeTruthy()
})
test('buy a sized shoe and cancel the order on a local test store', async ({
  page,
}) => {
  await page.goto('/login')
  await page.getByLabel('Email', { exact: true }).fill('buyer@example.test')
  await page.getByLabel('Password').fill(process.env.BMB_TEST_PASSWORD!)
  await page.getByRole('button', { name: 'Sign in', exact: true }).click()
  await expect(page).toHaveURL(/profile/)
  await page.goto('/shoes/test-shoe')
  const add = page.getByRole('button', { name: 'Add to bag' })
  await expect(add).toBeDisabled()
  await page.getByLabel('Shoe size').selectOption('EU 42')
  await add.click()
  await page.getByRole('link', { name: 'Bag, 1 item' }).click()
  await page.getByRole('checkbox', { name: /Select Court Test Shoe/ }).check()
  await page.getByRole('link', { name: 'Review checkout' }).click()
  await page.getByLabel('Phone').fill('123456789')
  await page.getByLabel('Address').fill('12 Example Road')
  await page.getByRole('button', { name: 'Review delivery and total' }).click()
  await expect(page.getByText('$103.50')).toBeVisible()
  await page.getByRole('button', { name: 'Place order' }).click()
  await expect(page.getByText('Order confirmed')).toBeVisible()
  await page.getByRole('link', { name: 'View orders' }).click()
  const latest = page.getByRole('article').first()
  await latest.getByText('Cancel order').click()
  await latest.getByText('Confirm cancellation').click()
  await expect(latest.getByText('cancelled', { exact: true })).toBeVisible()
})

test('staff can recount a shoe and see its size in the catalog', async ({
  page,
}) => {
  await page.goto('/login')
  await page.getByLabel('Email', { exact: true }).fill('staff@example.test')
  await page.getByLabel('Password').fill(process.env.BMB_TEST_PASSWORD!)
  await page.getByRole('button', { name: 'Sign in', exact: true }).click()
  await expect(page).toHaveURL(/profile/)
  await page.goto('/admin/inventory')
  await page.getByLabel('Find a product').fill('Court Test Shoe')
  await page.getByRole('button', { name: 'Court Test Shoe' }).click()
  await page.getByLabel('EU 40').fill('2')
  await page.getByRole('button', { name: 'Save stock counts' }).click()
  await expect(page.getByText('Inventory updated')).toBeVisible()
  await page.goto('/shoes/test-shoe')
  await expect(
    page.getByRole('option', { name: 'EU 40', exact: true }),
  ).toBeEnabled()
})
