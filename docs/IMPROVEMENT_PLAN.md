# BMB • From manufacturer listing to first sale

**Start with a daily Yonex racket import into a private review queue.** Let the store announce verified models before it has stock. Let shoppers buy only the exact options BMB can supply. This gets new gear onto the site even if the distributor still sends a spreadsheet once a week.

[Open the working catalog preview](catalog/report.html) locally in a browser. Try **Rackets → Possible matches**, then search for **AX10GE** with the filter reset. The first view shows potential duplicates. The second shows five color options for one racket. Export the filtered JSON to get a supplier checklist with blank VND prices and quantities.

## What the pilot found

Observed on 27 December 2026. I compared three public Yonex Atom feeds with the [BMB API configured for QA and production](../constants/backend_url.ts). These are point-in-time results. The feeds are useful discovery windows, with no guarantee of completeness or continued availability.

| Source | Feed listings | Variant rows | Missing SKU | BMB Yonex products | Possible name matches |
|---|---:|---:|---:|---:|---:|
| [Rackets](https://www.yonex.com/collections/badminton-racquets.atom) | 25 | 34 | 0 | [28](https://badminton-econ-app-express-backend.vercel.app/rackets?brand=YONEX&limit=100) | 2 |
| [Shoes](https://www.yonex.com/collections/badminton-shoes.atom) | 25 | 581 | 25 | [4](https://badminton-econ-app-express-backend.vercel.app/shoes?brand=YONEX&limit=100) | 0 |
| [Shuttlecocks](https://www.yonex.com/collections/shuttlecocks.atom) | 13 | 38 | 0 | [3](https://badminton-econ-app-express-backend.vercel.app/shuttlecocks?brand=YONEX&limit=100) | 3 |
| **Total** | **63** | **653** | **25** | **35** | **5** |

- **The best first example is [ASTROX 10](https://www.yonex.com/products/astrox-10-strung).** Its November 2 feed entry includes navy blue 4UG5, SKU `AX10GE____019_4U5`, and four other options. Stage one listing and five variants. If the distributor confirms only navy blue, only that option gets a purchase button.
- **Deduplication needs a human once.** [NANOFLARE 700 TOUR](https://www.yonex.com/products/nanoflare-700-tour-light-beige) resembles an existing BMB name, but the feed identifies a light beige version. Check the generation and color. Link to the existing model if confirmed. The 58 remaining listings without normalized name matches are leads, not 58 proven new products.
- **All 653 feed prices were JPY 0.** No BMB inventory is implied. Separately, [165 distinct BMB rackets](https://badminton-econ-app-express-backend.vercel.app/rackets?limit=165) all returned positive stock and `UNAVAILABLE`. Audit that combination before changing visibility. A blanket availability filter could empty the racket page. A blanket status flip could sell phantom inventory.
- **Feed dates need context.** The most recently published racket entry was [MUSCLE POWER 2](https://www.yonex.com/products/muscle-power-2-strung), dated December 18. That date alone says nothing about when the model launched in Vietnam. The [racket collection](https://www.yonex.com/collections/badminton-racquets) showed more products than the feed. Requests for Atom pages 2 and 3 returned the same 25 entries. Use a distributor export for backfill and weekly reconciliation.

### Run the preview again

From the repository root with Python 3.9+ and internet access, run the following command and reload the HTML file.

```sh
python3 docs/catalog/refresh.py
```

[The script](catalog/refresh.py) makes six public GET requests. It writes only the local report, which includes previous source IDs and hashes. The first scan is a baseline. **First seen or changed** compares the next scan with saved history, including names, URLs, publication times and sorted variants. A listing that leaves the feed drops out of view but retains its identity. An empty feed, incomplete BMB page or failed request leaves the previous file intact. The BMB comparison stops if a category exceeds 100 Yonex records. Add pagination before that point.

This is a planning prototype. Run one refresh at a time. It has no scheduler, credentials, production writes or connection to checkout. The preview deliberately ignores supplier HTML, images and descriptions.

## What to fix first

Reviewed revision `0a491fd`, the [green storefront](https://badminton-econ-app-nkv4.vercel.app/) at 390 and 1350 px, and public catalog responses. The [other deployment](https://badminton-econ-app.vercel.app/) served an older blue design.

### Verified deployment boundary

Vercel identifies the green storefront as [badminton-econ-app at 0a491fd](https://github.com/TheCodister/badminton-econ-app/tree/0a491fdf3aa7583d58174e8c2363f0ce10f78078) on `dev`. The configured public API runs [badminton-econ-app-express-backend at 351f194](https://github.com/TheCodister/badminton-econ-app-express-backend/tree/351f194125da86d5d48b8fc3d4a12dd26743768d) on `main`. Its [Prisma schema](https://github.com/TheCodister/badminton-econ-app-express-backend/blob/351f194125da86d5d48b8fc3d4a12dd26743768d/prisma/schema.prisma) matches the local schema at the reviewed revision after removing comments and whitespace. This does not establish which migrations ran on the hosted database.

Express is the active backend. The tracked NestJS folder is retired. Deploying the frontend alone will leave the live Express API unchanged. Test the Express implementation on a separate database before deployment.

### Local baseline before implementation

| Check | Result | Follow-up |
|---|---|---|
| PostgreSQL bootstrap | All 11 existing migrations applied to an empty isolated database. Prisma reported no schema drift. | Repeat the migration test against a staging copy with existing products, carts and orders. |
| Backend TypeScript, unit test and preview tests | Passed. | Add tests for supplier inventory, conflicting SKUs, admin approval and concurrent checkout. |
| Frontend TypeScript | The root TypeScript project compiles NestJS decorators and Jest files with frontend settings. | Exclude `backend` from the root config and type-check each package separately in CI. |
| NestJS end-to-end suite | Jest cannot resolve `prisma/prisma.module`. With a temporary path mapping the starter test still expected a nonexistent `GET /` route. | Map the Prisma alias in Jest, close the application after tests and replace the starter assertion with real catalog and authorization checks. |

| Priority | Evidence | Change and acceptance test |
|---|---|---|
| P0 · Find the running backend | [AppModule](../backend/src/app.module.ts) registers rackets and generic products. Shoes are commented out and no shuttlecock module is registered. The deployed API serves both and returns `product_type` missing from [local search](../backend/src/modules/products/product.service.ts). Git tracks backend files directly despite the README and a different [.gitmodules](../.gitmodules) path. | Identify the deployed repo, revision and database migration history. Reproduce all three list/detail responses plus search in staging. Point QA at an isolated database before testing writes. Reconcile docs and pin one canonical backend. |
| P0 · Protect sales and writes | [Bulk create](../backend/src/modules/products/rackets/rackets.service.ts) inserts every row in one transaction. Replaying a batch can create duplicates. Local [racket](../backend/src/modules/products/rackets/rackets.controller.ts) and [cart](../backend/src/modules/cart/cart.controller.ts) routes show no authorization guards. [Cart logic](../backend/src/modules/cart/cart.service.ts) checks existence without enforcing available stock. | Restrict imports to a service identity, approvals to verified admins and cart access to the signed-in owner. Validate payloads at runtime. Audit stock against a merchant ledger. Reject invalid quantities and unavailable variants on the server. Test that a customer cannot publish or change another cart. |
| P0 · Make every product reachable | Git stores lowercase dynamic folders such as [racketid](../pages/racket/%5Bracketid%5D/index.tsx), while all three detail pages read camelCase keys. Hooks follow early returns. Mobile search at the reviewed revision links to a bare ID. | Use a two-step Git rename on case-insensitive disks. Keep hooks unconditional with an enabled flag. Share one typed URL helper for cards, mobile, desktop and chat. On Linux CI, open and refresh a product of each type and check the requested ID. |
| P1 · Align the catalog contract | [Zod](../types/schema/schema.ts) narrows racket brands to three, uses a string price and expects `INACTIVE`. [Prisma](../backend/prisma/schema.prisma) has more brands and `OUT_OF_STOCK`. Read services repeatedly divide by 24,000. | Publish one versioned response schema with category, currency, amount, availability and nullable specs. Parse it at the hook boundary. Keep integer VND as the proposed source of truth, confirm display currency, and use one conversion policy for listing, cart and order. |
| P1 · Finish checkout | [Place Order](../pages/checkout/index.tsx) has no submit action. The [shoe page](../pages/shoes/%5Bshoesid%5D/index.tsx) displays sizes but passes only the product ID to the cart. | Require a sellable variant. Implement an authenticated, idempotent order transaction that reprices, conditionally decrements inventory and snapshots SKU, unit price and currency. Two shoppers competing for the last unit must yield one order. Enable only supported payment methods. |

The historical `origin/data_scrapper` branch at `a8f769d` contains `scraper/main.py`. Reuse its Vietnamese field vocabulary, e.g. **Điểm Cân Bằng → balance** and **Độ Cứng Đũa → stiffness**, as test cases. Its stock code compares a tag with a string and generates a random quantity. That could explain the observed pattern, but the deployed data lineage is unverified. Do not replay that dataset as inventory.

## How automatic discovery reaches the website

Keep Pages Router, HeroUI, TanStack Query, Express and PostgreSQL. Put ingestion in the active Express backend as a separate router with a scheduled trigger. The browser and Gemini should read published records only.

```text
Yonex Atom → scheduled fetch → private candidates → approved model → Coming soon
                                       ↓                 ↓
Distributor CSV / API → verified SKU mapping → local offer + stock → New arrivals
```

1. **Discover daily.** Start at 06:15 Vietnam time with one scheduled job on the backend host or CI runner. Acquire a per-source database lock. Fetch from fixed approved hosts with a timeout, size cap and conditional requests where supported. Retry transient failures with backoff. Reject malformed records individually. Save run counts and source timestamps. Keep serving the last good catalog during outages.
2. **Normalize without guessing.** Keep source IDs and SKUs as text, including underscores and leading zeroes. Separate color, weight and grip. Preserve raw option text such as `UG4` when uncertain. Leave unknowns empty. [Racket defaults](../backend/prisma/schema.prisma) currently supply 4U, medium flex, even balance, 30 lbs and 675 mm. Remove these defaults for unknown facts before promotion. Require documented rights for recurring use, copy and imagery. Use store-owned images or approved assets.
3. **Match and review.** Upsert by source and external ID. Detect variants by verified SKU within the source. Quarantine blank or conflicting identifiers. Link across sources using confirmed mappings or verified GTIN. Similar names only suggest a match. On the first run, suppress mass alerts and compare the baseline against existing products. Later, show only additions and material changes in `pages/admin/imports`, with source link, previous value, proposed value and **Link / Approve / Ignore**. Preserve manual overrides and rejected versions.
4. **Publish safely.** An admin approves a model and its facts. If no local offer exists, keep it private or explicitly publish a read-only **Coming soon** preview. For a trusted supplier, automatically activate mapped variants with fresh, positive merchant prices, sellable status, sufficient stock and approved content. A new color with an unknown SKU returns to review. Missing feed rows never delete products. Stale inventory pauses purchasing while preserving the detail page.
5. **Surface the change.** Serve a bounded `GET /products?sort=newest&limit=8` with a stable ID tie-breaker. Use `useGetNewArrivals` in [pages/index.tsx](../pages/index.tsx). Rank by first sellable time and group by model. Exclude initial backfill, subsequent edits and restocks from the new badge. Use an explicit release date and market for **Recently released**. Refresh public queries on focus and a bounded interval, and invalidate server caches after publishing.

### Minimum backend additions

| Record | Key and purpose |
|---|---|
| ImportRun | Source, start/end, last success, response validator, counts and failures. Retain enough evidence to replay a failed run. |
| SourceListing | Unique `(source, externalId)`, URL, first/last seen, source publication date, normalized facts, hash, review state and optional existing product ID. Keep draft facts separate from public queries. |
| ProductVariant + mapping | Existing Product ID, unique internal SKU, options and confirmed external SKU mappings. Leave unmapped rows in staging. Backfill existing items without changing product IDs or historical orders. |
| Offer | Variant, merchant/location, integer VND price, quantity, sellable status and inventory timestamp. Only the merchant or authorized inventory system owns these values. |
| Publication history | Product, market, verified release date if known, first sellable time, approved version, reviewer and previous content. Roll back a bad batch by version without reverting subsequent orders or quantities. |

**Distributor request.** Ask for one sample daily export with supplier SKU, manufacturer code, GTIN if available, market, color, weight/grip or size, currency, merchant selling price or agreed pricing rule, available quantity, location, update time and media permissions. The first integration can accept a CSV. Connect a scheduled HTTPS feed when available. If no commercial feed exists, keep discovery automatic and enter offers manually.

## Storefront recommendations from the original audit

The subsequent Night Match rebuild replaced the design discussed here. See [DESIGN.md](../DESIGN.md) for the current visual system.

- **Put gear within one tap.** Keep the cream and forest-green palette. At 390 px the hero copy occupies about 212 px of width and the first viewport ends in the banner. Replace the fixed two-thirds wrapper with full width and 16 px mobile gutters. Shorten the hero, wire Start Shopping to arrivals and place four new models above the brand shelves. Aim for the first product name and price to fit at 390 × 844.
- **Let one shelf fail independently.** The home page requests 16 rackets each for VNB, Li-Ning and Gosen. An error in one removes the whole page. Render static categories immediately, hide the unimplemented Accessories route, load the first four cards per shelf and defer the rest. Keep search and navigation usable when the arrivals request fails.
- **Help players choose.** Replace the reviewed cards’ hardcoded five-star ratings and hidden specs with visible weight, balance, flex and an availability label. [WeightConverter](../utils/converter.ts) removes digits before checking 3U/4U/5U. Prefer literal values. Let players compare two rackets side by side, with differences highlighted. Use the same published filters in [chat](../app/api/chat/route.ts) for questions like “What new 4U rackets can I buy?”
- **Stop guest polling.** The green deployment repeatedly requested `/shoppingcart/` and received 404s while signed out. Gate [useGetCart](../hooks/useGetCart.ts) by customer ID, include that ID in the cache key, clear on logout and invalidate after mutations. Verify zero guest cart requests.

## Delivery sequence and release gates

Estimates assume one developer, access to the running backend and a staging environment. Supplier onboarding and payments may take longer.

| Order | Working days | Ship when |
|---|---:|---|
| 1 · Verify and repair | 1–3 | Backend ownership and stock semantics are recorded. Route tests pass. Anonymous writes are blocked. |
| 2 · Racket import in staging | 3–5 | Replaying one snapshot twice produces no duplicate listings. A new color yields one review change. Invalid rows are isolated. A failed feed leaves public results unchanged. |
| 3 · Review and discovery UI | 3–5 | Approving one model makes it visible in the intended section, search and detail page. Drafts stay out of chat. Preview-only items cannot be bought. |
| 4 · Trusted offers and orders | 5–10 | One supplier mapping passes price, freshness, cart, concurrency and rollback tests. Enable automatic activation only for those approved mappings. |
| 5 · Expand by category | After pilot | Add shuttlecocks first. Preserve manufacturer speed codes until mapped. Then add shoe fit, region and size once the SKU gaps are resolved. Repeat the adapter contract for Li-Ning and Victor with approved sources. |

**Pilot targets** — Detect feed changes within 26 hours of their appearance, spend under five minutes a day reviewing exceptions, publish zero duplicates and accept zero purchases without a verified offer. Alert on two missed runs, an empty response or a sudden drop in coverage. Track arrivals clicks through detail, cart and completed orders. Replace the [fixed waits and exact product selectors](../tests/homepage/) with seeded fixtures, role-based assertions and a separate read-only feed check.

## Running the Express pilot

The active backend code is in the separate `badminton-econ-app-express-backend` repository. For the local pilot it is checked out in `backend-express/` on branch `codex/yonex-discovery`. It stages manufacturer listings for review and stores approved Coming Soon snapshots separately from inventory.

### Start locally

1. In `backend-express/`, install dependencies with `pnpm install --frozen-lockfile`. Set `DATABASE_URL` to a dedicated local PostgreSQL database and set distinct `JWT_SECRET` and `CATALOG_SCAN_SECRET` values of at least 32 characters each.
2. Run `pnpm exec prisma migrate deploy`, `pnpm exec prisma generate`, `pnpm build`, then `pnpm start`. The Express API defaults to localhost port 3001.
3. In the frontend root, set `NEXTAUTH_URL=http://localhost:3000` and `NEXTAUTH_SECRET`, then run `pnpm dev`. Sign in with a BMB credentials account whose Express database role is `ADMIN` and visit `/admin/imports`.
4. Trigger `POST /discovery/scan` using the scan secret as a bearer token. Approve a listing, then visit the homepage to see it under Coming Soon.

### Stage and schedule

Point both `NEXT_PUBLIC_BACKEND_URL` and `NEXT_PUBLIC_DISCOVERY_BACKEND_URL` at the staging Express URL, and add the staging storefront origin to the API’s `STOREFRONT_ORIGINS`. Set the repository variable `CATALOG_DISCOVERY_URL` and the repository secret `CATALOG_SCAN_SECRET` to activate the daily workflow at 06:15 Vietnam time. Run the workflow manually against staging first.

The Express repository carries the eleven historical migrations already applied to the production database, followed by the additive discovery migration. Run migrations as a separate release step against the intended database. Vercel builds generate the client without migrating the shared database.

The pilot covers Yonex rackets. Automatic pricing and purchasing require verified supplier offers, inventory reconciliation and variant-aware checkout.
