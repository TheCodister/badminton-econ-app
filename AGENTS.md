# Badminton store project guide

## Stack
- **Frontend:** Next.js 16 (Pages Router), React 19, TypeScript 5.9 strict
- **UI:** native controls + Tailwind CSS 4
- **State:** TanStack Query 5 (server), Zustand 5 (persistent UI)
- **Auth:** NextAuth.js 4 (JWT, Credentials + Google + GitHub OAuth)
- **AI:** Vercel AI SDK 5 + @ai-sdk/google (Gemini 2.5 Flash streaming)
- **Backend:** Express + Prisma + PostgreSQL in the separate `backend-express/` repo. The tracked NestJS backend is retired.
- **Package manager:** pnpm

## Dev Commands
```bash
pnpm dev       # Start dev server (Turbopack)
pnpm build     # Production build
pnpm lint      # ESLint with auto-fix
```

## Architecture Decisions

### Router: Pages Router only
All pages live in `pages/`. The `app/` directory contains only `app/api/chat/` (AI streaming endpoint). Do not add new pages to `app/` — keep everything in `pages/`.

### State management pattern
- **React Query** — server state (products, cart). 5-min staleTime for products, 30 seconds for the bag with a fresh read on mount.
- **Zustand** persists the wishlist and selected bag line IDs per customer in `stores/useCheckoutSelection.ts`. The wishlist is browser-wide.
- Express owns stock, quotes and orders. See [checkout and inventory](docs/COMMERCE.md).

### Toast notifications
Use `useToast` from `components/store/Toast`. `<ToastProvider>` is mounted in `pages/_app.tsx`. Never use `alert()`.

### API calls
Use React Query hooks for catalog and bag data. Customer and staff order calls go through `lib/shop.ts` and `pages/api/shop/[resource].ts`. Backend URL configured via `BACKEND_URL` constant. Never call `axios` directly in components.

### Filter typing
Use `useCatalog(category, filters)`. Pass only supported catalog filters, limit and page. Keep comparison IDs out of API requests.

## Naming Conventions
- **Components:** PascalCase (`ProductCard.tsx`)
- **Hooks:** `use` prefix + camelCase (`useCatalog.ts`)
- **Utils/helpers:** camelCase (`converter.ts`, `handleFilter.ts`)
- **Context files:** PascalCase + Context suffix (`ShopContext.tsx`)
- **Dynamic routes:** camelCase param names (`[racketId]`, `[shoesId]`, `[shuttlecockId]`)
- **Constants:** SCREAMING_SNAKE_CASE (`BACKEND_URL`)
- **Zod schemas:** PascalCase + Schema suffix (`RacketSchema`)

## Environment Variables
- `NEXTAUTH_URL` — public base URL
- `NEXTAUTH_SECRET` — JWT secret
- `NEXT_PUBLIC_BACKEND_URL` — backend API base URL
- `GOOGLE_CLIENT_ID` / `GOOGLE_CLIENT_SECRET` — OAuth
- `GITHUB_ID` / `GITHUB_SECRET` — OAuth
- `GOOGLE_GENERATIVE_AI_API_KEY` — Gemini API key

## Key Files
| Path | Purpose |
|------|---------|
| `pages/_app.tsx` | Root: providers (Query, Session, Toast) |
| `lib/cart.ts` | Bag totals and selected lines |
| `stores/useCheckoutSelection.ts` | Zustand persisted cart selection |
| `types/schema/schema.ts` | Shared Zod schemas + inferred TypeScript types |
| `app/api/chat/route.ts` | AI chat streaming endpoint (Gemini) |
| `app/api/chat/tools/product.tool.ts` | Tool definitions for product search in chat |
| `lib/auth.ts` | NextAuth config |
