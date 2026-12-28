import { expect, test } from '@playwright/test'

test('rejected credentials give an inline explanation', async ({ page }) => {
  await page.route('**/api/auth/callback/credentials', (route) =>
    route.fulfill({
      status: 401,
      json: {
        url: 'http://localhost:3000/api/auth/error?error=CredentialsSignin',
      },
    }),
  )
  await page.goto('/login')
  await page.getByLabel('Email', { exact: true }).fill('demo@example.test')
  await page.getByLabel('Password', { exact: true }).fill('wrong-password')
  await page
    .getByRole('main')
    .getByRole('button', { name: 'Sign in', exact: true })
    .click()
  await expect(page.getByRole('main').getByRole('alert')).toHaveText(
    'Email or password is incorrect.',
  )
})

test('credentials sign-in opens the requested review page', async ({
  page,
}) => {
  let authenticated = false
  await page.route('**/api/auth/session', (route) =>
    route.fulfill({
      json: authenticated
        ? {
            user: { id: 'admin', email: 'demo@example.test', name: 'Demo' },
            accessToken: 'test-token',
          }
        : {},
    }),
  )
  await page.route('**/api/auth/callback/credentials', (route) => {
    authenticated = true
    return route.fulfill({ json: { url: 'http://localhost:3000/' } })
  })
  await page.route('**/discovery/review', (route) =>
    route.fulfill({
      json: { listings: [], lastRun: null },
      headers: {
        'access-control-allow-origin': '*',
        'access-control-allow-headers': 'authorization',
      },
    }),
  )
  await page.goto('/login?next=%2Fadmin%2Fimports')
  await page.getByLabel('Email', { exact: true }).fill('demo@example.test')
  await page.getByLabel('Password', { exact: true }).fill('test-password')
  await page
    .getByRole('main')
    .getByRole('button', { name: 'Sign in', exact: true })
    .click()
  await expect(page).toHaveURL(/\/admin\/imports$/)
  await expect(
    page.getByRole('heading', { name: 'Catalog imports' }),
  ).toBeVisible()
})
