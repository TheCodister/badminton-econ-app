# Checkout and inventory

Cash orders need a delivery fee and counted stock. Use a BMB email account.
Google and GitHub sessions do not have an Express access token.

## Choose gear

On /racket, tick two or three products, then open Compare. The category
route owns the shortlist in repeated `compare` parameters. `view=compare`
opens the table. Filters and pagination survive the trip back. A local store
would make sharing require a second copy of the selection. A server bookmark
would need an API and expiry policy. The URL already supports sharing and Back.

- `useCatalog(category, filters)` fetches one validated page. Only catalog
  parameters reach Express. `productDetailOptions({category, id})` lets
  comparison, wishlist, recent views and details share a query per product.
- `productSpecs(category, entry)` supplies the same labels and units everywhere.
  Missing products remain removable. Failed columns can retry independently.
- Keep the last five successful product references in memory. Show up to four
  others on a detail page. A reload clears history. This avoids writing
  browsing history to a shared device. The wishlist stays persistent.

## Run the store

The storefront and `backend-express` are separate Git repositories. Release
them together. Old storefronts call cart routes that no longer exist.

1. In Express, set `DATABASE_URL`, a private `JWT_SECRET` of at least 32
   characters and the storefront origin. Apply the Prisma migrations, generate
   the client and build. Use a staging database before production.
2. In Next.js set `NEXT_PUBLIC_BACKEND_URL` before building. Configure
   `NEXTAUTH_URL` and a separate `NEXTAUTH_SECRET`.
3. Sign in as staff. Open `/admin/inventory` and search by product name.
   Enter actual counts for every shoe size. Existing shoes have no counts
   after migration. Old bag lines without a required size must be removed
   and added again. Other products use total stock unless options exist.
4. Leave `COD_SHIPPING_CENTS` blank in Express until delivery terms are
   confirmed. A value of `350` adds $3.50 per order. Zero means free delivery.
   Prices use the existing fixed conversion of 24,000 VND per USD. All
   options share the product price. No extra tax or zone rules are applied.

## Follow one order

The browser sends selected bag line IDs and delivery details to
`/api/shop/quotes`. Next.js checks the account against the session and
forwards the token. Express verifies it, reads current prices and issues a
15-minute quote. The buyer reviews the total and submits only the quote ID.

Express checks the bag, price and stock again. It saves a receipt, deducts
stock and removes purchased lines in one database transaction. If any step
fails, all changes roll back. Reusing a quote ID returns the same order.
The next quote request removes expired quotes.

Buyers can cancel before packing in `/orders`. Staff can cancel before
dispatch in `/admin/orders`. A cancellation restores stock once. Staff
enter a tracking number before marking an order shipped. Older orders
without a receipt stay in the database and do not appear in these lists.

## Test locally

Use a disposable local PostgreSQL database whose name ends in `_test`.
Set the same `BMB_TEST_PASSWORD` in both shells. Never use real credentials.

- In Express run `pnpm exec prisma migrate deploy`, `pnpm exec prisma generate`,
  `pnpm build` and `node --test test/commerce.cjs`. Then run
  `node test/store.cjs`. It creates buyer and staff accounts and serves
  sample stock on port 3317.
- Build and run Next.js on 127.0.0.1 port 3198 with the test API on
  127.0.0.1 port 3317. Set the matching NextAuth URL and a temporary secret.
  Run Playwright with `PLAYWRIGHT_BASE_URL=http://127.0.0.1:3198`,
  `BMB_TEST_PURCHASE=1` and one worker for `tests/storefront` and
  `tests/add-to-cart`. The two purchase tests change local test data.

## Before public launch

Confirm currency, tax, delivery zones, returns and customer notifications.
Test counts against physical stock. Add account linking before enabling
social checkout. Choose a payment provider before adding online payments.
