import { AdminShell } from '@/components/admin/AdminShell'
import { useDiscoveryReview } from '@/hooks/useCatalogDiscovery'
import { useSession } from 'next-auth/react'

export default function CatalogImports() {
  const { data: session } = useSession()
  const { queue, review } = useDiscoveryReview(
    session?.user.id,
    session?.accessToken,
  )
  const lastRun = queue.data?.lastRun
  return (
    <AdminShell title="Catalog imports">
      {queue.error && <p role="alert">{queue.error.message}</p>}
      {review.error && <p role="alert">{review.error.message}</p>}
      {queue.isLoading && <p>Loading the review queue…</p>}
      {lastRun && (
        <p role="status" className="text-default-600">
          {lastRun.error
            ? 'The latest scan failed.'
            : `Latest scan added ${lastRun.created}, updated ${lastRun.changed}, and skipped ${lastRun.rejected}.`}{' '}
          {new Date(lastRun.finishedAt).toLocaleString()}
        </p>
      )}
      {queue.data && queue.data.listings.length === 0 && (
        <p>No listings to review.</p>
      )}
      {session?.accessToken &&
        !queue.error &&
        queue.data?.listings.map((row) => (
          <article key={row.id} className="review-card">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <h2 className="text-xl font-semibold">{row.snapshot.name}</h2>
              <span className="text-sm text-default-600">
                {!row.reviewedAt
                  ? row.publication
                    ? 'Update pending'
                    : 'Pending review'
                  : 'Published'}
              </span>
            </div>
            {row.publication && !row.reviewedAt && (
              <p className="text-sm">
                Currently shown as {row.publication.name} with{' '}
                {row.publication.variants.length} options.
              </p>
            )}
            <details>
              <summary className="cursor-pointer">
                {row.snapshot.variants.length} manufacturer options
              </summary>
              <ul className="mt-2 space-y-1 text-sm">
                {row.snapshot.variants.map(({ sku, option }) => (
                  <li key={sku}>
                    {option} · {sku}
                  </li>
                ))}
              </ul>
            </details>
            <a
              className="text-sm underline"
              href={row.snapshot.sourceUrl}
              target="_blank"
              rel="noreferrer"
            >
              View on Yonex
            </a>
            <div className="flex flex-wrap gap-2">
              {!row.reviewedAt && (
                <>
                  <button
                    className="button primary"
                    disabled={review.isPending}
                    onClick={() =>
                      review.mutate({
                        id: row.id,
                        revision: row.revision,
                        action: 'publish',
                      })
                    }
                  >
                    {row.publication
                      ? 'Publish update'
                      : 'Publish as Coming Soon'}
                  </button>
                  <button
                    className="button secondary"
                    disabled={review.isPending}
                    onClick={() =>
                      review.mutate({
                        id: row.id,
                        revision: row.revision,
                        action: 'ignore',
                      })
                    }
                  >
                    {row.publication ? 'Dismiss update' : 'Ignore'}
                  </button>
                </>
              )}
              {row.publication && (
                <button
                  className="button secondary"
                  disabled={review.isPending}
                  onClick={() =>
                    review.mutate({
                      id: row.id,
                      revision: row.revision,
                      action: 'unpublish',
                    })
                  }
                >
                  Unpublish
                </button>
              )}
            </div>
          </article>
        ))}
    </AdminShell>
  )
}
