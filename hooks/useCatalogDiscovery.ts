import { BACKEND_URL } from '@/constants/backend_url'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'

type Listing = {
  id: string
  name: string
  sourceUrl: string
  sourcePublishedAt: string
  variants: { sku: string; option: string }[]
}

type Published = { listing: Listing; publishedAt: string }
type ReviewItem = {
  id: string
  revision: number
  snapshot: Listing
  publication: Listing | null
  reviewedAt: string | null
}
type Action = 'publish' | 'ignore' | 'unpublish'

const url = process.env.NEXT_PUBLIC_DISCOVERY_BACKEND_URL || BACKEND_URL

async function request<T>(path: string, options?: RequestInit): Promise<T> {
  const response = await fetch(`${url}/discovery/${path}`, options)
  if (!response.ok) {
    const message =
      response.status === 403
        ? 'Administrator access is required.'
        : response.status === 401
          ? 'Sign in again with your BMB administrator account.'
          : response.status === 409
            ? path === 'dashboard/scan'
              ? 'Another scan is running. Check recent scans shortly.'
              : 'This listing changed. Refresh the queue and review it again.'
            : 'Could not reach the catalog service.'
    throw new Error(message)
  }
  return response.status === 204 ? (undefined as T) : response.json()
}

export function usePublishedDiscovery() {
  return useQuery({
    queryKey: ['discovery', 'published'],
    queryFn: ({ signal }) => request<Published[]>('published', { signal }),
    enabled:
      !!process.env.NEXT_PUBLIC_DISCOVERY_BACKEND_URL ||
      process.env.NODE_ENV === 'development',
    staleTime: 60_000,
    refetchInterval: 120_000,
    retry: false,
  })
}

export function useDiscoveryReview(userId?: string, token?: string) {
  const client = useQueryClient()
  const queryKey = ['discovery', 'review', userId]
  const headers = { Authorization: `Bearer ${token}` }
  const queue = useQuery({
    queryKey,
    queryFn: ({ signal }) =>
      request<{
        listings: ReviewItem[]
        lastRun: {
          finishedAt: string
          created: number
          changed: number
          rejected: number
          error: string | null
        } | null
      }>('review', { headers, signal }),
    enabled: Boolean(userId && token),
    retry: false,
  })
  const review = useMutation({
    mutationFn: ({
      id,
      revision,
      action,
    }: {
      id: string
      revision: number
      action: Action
    }) =>
      request<void>(`review/${encodeURIComponent(id)}`, {
        method: 'PATCH',
        headers: { ...headers, 'Content-Type': 'application/json' },
        body: JSON.stringify({ revision, action }),
      }),
    onSettled: async () => {
      await Promise.all([
        client.invalidateQueries({ queryKey }),
        client.invalidateQueries({ queryKey: ['discovery', 'published'] }),
        client.invalidateQueries({
          queryKey: ['discovery', 'dashboard', userId],
        }),
      ])
    },
  })
  return { queue, review }
}

type ScanCounts = { created: number; changed: number; rejected: number }
type Dashboard = {
  tracked: number
  pending: number
  published: number
  runs: (ScanCounts & { id: number; finishedAt: string; failed: boolean })[]
}

export function useDiscoveryDashboard(userId?: string, token?: string) {
  const client = useQueryClient()
  const headers = { Authorization: `Bearer ${token}` }
  const queryKey = ['discovery', 'dashboard', userId]
  const dashboard = useQuery({
    queryKey,
    enabled: Boolean(userId && token),
    retry: false,
    queryFn: ({ signal }) =>
      request<Dashboard>('dashboard', { headers, signal }),
  })
  const scan = useMutation({
    mutationFn: () =>
      request<ScanCounts>('dashboard/scan', { method: 'POST', headers }),
    onSettled: async () => {
      await Promise.all([
        client.invalidateQueries({ queryKey }),
        client.invalidateQueries({ queryKey: ['discovery', 'review', userId] }),
      ])
    },
  })
  return { dashboard, scan }
}
