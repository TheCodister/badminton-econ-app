# Storefront architecture

A shopper can save a product from the homepage, a catalog listing or its detail
page. The header opens the wishlist. Opening a saved product uses the same
catalog query as browsing. A signed-in shopper can select bag lines and review
those lines at checkout.

## Ownership

| Component | Owns |
| --- | --- |
| Express and PostgreSQL | Product records, displayed price responses stock, shopping carts, quotes and orders |
| NextAuth | The current storefront session |
| TanStack Query | The cached cart for the current customer and catalog detail responses keyed by category and ID |
| Checkout selection | Cart line IDs scoped to the customer in this browser |
| Category URL | Filters, pagination, comparison IDs and comparison view |
| Recently viewed | Last five product references in memory, including the current product |
| Wishlist | Category and product ID pairs saved in this browser |
| Pages Router | Account, catalog, wishlist, bag and checkout screens |

Checkout filters the current cart by the selected line IDs. The same function
computes the subtotal for the bag and checkout. Updating a quantity or removing
a cart line changes both views through the cart query. A line added back after
removal gets a new line ID. Earlier versions kept full product and quantity
copies in context and browser storage. Those unscoped copies cannot be assigned
to a customer reliably.

The wishlist exposes an idempotent save or remove operation for a product
reference. Its page reads each product through the shared detail query and
offers removal if the product no longer exists. A temporary fetch failure keeps
the saved reference and offers a retry.

## Alternatives

* Keeping product snapshots in the wishlist would make it available offline.
  It would also persist old prices and availability. Product references keep
  those facts with the catalog, with live requests on a cold wishlist load.
* Account-backed favorites would work across devices. They would require an
  authenticated API, database migration and a policy for merging guest data.
  Browser storage gives signed-in and signed-out shoppers the same save flow.

See [the commerce guide](COMMERCE.md) for checkout, stock and release checks.
