import { AdminShell } from '@/components/admin/AdminShell'
import { useDiscoveryDashboard } from '@/hooks/useCatalogDiscovery'
import { ArrowUpRight, RefreshCw } from 'lucide-react'
import { useSession } from 'next-auth/react'
import Link from 'next/link'

const date = new Intl.DateTimeFormat('en-GB', {
  dateStyle: 'medium',
  timeStyle: 'short',
  timeZone: 'Asia/Ho_Chi_Minh',
})

export default function AdminDashboard() {
  const { data: session } = useSession()
  const { dashboard, scan } = useDiscoveryDashboard(
    session?.user.id,
    session?.accessToken,
  )
  const data = dashboard.data
  const lastRun = data?.runs[0]

  return (
    <AdminShell title="Catalog overview">
      <p className="muted">
        Monitor Yonex discovery and review which listings appear under Coming
        Soon.
      </p>
      {dashboard.isPending && (
        <div
          role="status"
          aria-label="Loading dashboard"
          className="loading-bar"
        />
      )}
      {dashboard.error && (
        <div role="alert" className="shop-state">
          <p>{dashboard.error.message}</p>
        </div>
      )}
      {data && !dashboard.error && (
        <>
          <dl className="admin-stats">
            <div>
              <dt>Tracked listings</dt>
              <dd>{data.tracked}</dd>
            </div>
            <div>
              <dt>Needs review</dt>
              <dd>{data.pending}</dd>
            </div>
            <div>
              <dt>On Coming Soon</dt>
              <dd>{data.published}</dd>
            </div>
          </dl>
          <section className="panel form-stack">
            <h2 className="text-xl font-bold">Yonex racket feed</h2>
            <p className="muted">
              {lastRun
                ? `Last scan ${date.format(new Date(lastRun.finishedAt))} Vietnam time. ${lastRun.failed ? 'Scan failed.' : 'Scan completed.'}`
                : 'No scans yet.'}
            </p>
            <div className="flex flex-wrap gap-2">
              <Link href="/admin/imports" className="button primary">
                Review imports <ArrowUpRight size={17} />
              </Link>
              <button
                className="button secondary"
                onClick={() => scan.mutate()}
                disabled={scan.isPending}
              >
                <RefreshCw size={16} />{' '}
                {scan.isPending ? 'Scanning…' : 'Run scan'}
              </button>
            </div>
            {scan.isError && <p role="alert">{scan.error.message}</p>}
            {scan.data && (
              <p role="status">
                Scan complete. {scan.data.created} added, {scan.data.changed}{' '}
                updated, {scan.data.rejected} skipped.
              </p>
            )}
          </section>
          <section aria-labelledby="scan-history" className="form-stack">
            <h2 id="scan-history" className="text-xl font-bold">
              Recent scans
            </h2>
            {data.runs.length ? (
              <div
                className="admin-table-wrap"
                tabIndex={0}
                aria-label="Recent scan results"
              >
                <table className="admin-table">
                  <thead>
                    <tr>
                      <th scope="col">Vietnam time</th>
                      <th scope="col">Status</th>
                      <th scope="col">Added</th>
                      <th scope="col">Updated</th>
                      <th scope="col">Skipped</th>
                    </tr>
                  </thead>
                  <tbody>
                    {data.runs.map((run) => (
                      <tr key={run.id}>
                        <td>{date.format(new Date(run.finishedAt))}</td>
                        <td>{run.failed ? 'Failed' : 'Completed'}</td>
                        <td>{run.created}</td>
                        <td>{run.changed}</td>
                        <td>{run.rejected}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <p className="muted">Scan results will appear here.</p>
            )}
          </section>
        </>
      )}
    </AdminShell>
  )
}
