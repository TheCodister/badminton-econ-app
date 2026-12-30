import { SaxesParser } from 'saxes'

export const YONEX_FEED =
  'https://www.yonex.com/collections/badminton-racquets.atom'

type Variant = { sku: string; option: string }
export type Listing = {
  id: string
  name: string
  sourceUrl: string
  sourcePublishedAt: string
  variants: Variant[]
}

export function parseYonexFeed(xml: string) {
  const parser = new SaxesParser({ xmlns: true })
  const listings: Listing[] = []
  let rejected = 0
  const stack: string[] = []
  let entry: Listing
  let variant: Variant
  let value = ''
  let productType = ''

  parser.on('doctype', () => {
    throw new Error('Unexpected feed document type')
  })
  parser.on('opentag', (tag) => {
    stack.push(tag.local)
    value = ''
    if (stack.join('/') === 'feed/entry') {
      productType = ''
      entry = {
        id: '',
        name: '',
        sourceUrl: '',
        sourcePublishedAt: '',
        variants: [],
      }
    } else if (entry && tag.local === 'variant') {
      variant = { sku: '', option: '' }
    } else if (
      entry &&
      stack.join('/') === 'feed/entry/link' &&
      tag.attributes.rel?.value === 'alternate'
    ) {
      entry.sourceUrl = tag.attributes.href?.value ?? ''
    }
  })
  parser.on('text', (part) => {
    value += part
  })
  parser.on('closetag', () => {
    const field = stack.join('/')
    stack.pop()
    if (!entry) return
    const content = value.trim()
    switch (field) {
      case 'feed/entry/id':
        entry.id = content.replace(/^https:\/\/www\.yonex\.com\/products\//, '')
        break
      case 'feed/entry/title':
        entry.name = content
        break
      case 'feed/entry/type':
        productType = content
        break
      case 'feed/entry/published':
        entry.sourcePublishedAt = content
        break
      case 'feed/entry/variant/title':
        variant.option = content
        break
      case 'feed/entry/variant/sku':
        variant.sku = content
        break
      case 'feed/entry/variant':
        entry.variants.push(variant)
        break
      case 'feed/entry': {
        const published = new Date(entry.sourcePublishedAt)
        const skus = new Set(entry.variants.map(({ sku }) => sku))
        if (
          productType === 'Badminton Racquet' &&
          /^\d{1,30}$/.test(entry.id) &&
          entry.name &&
          entry.name.length <= 200 &&
          /^https:\/\/www\.yonex\.com\/products\/[a-z0-9-]+$/i.test(
            entry.sourceUrl,
          ) &&
          Number.isFinite(published.valueOf()) &&
          entry.variants.length &&
          !skus.has('') &&
          skus.size === entry.variants.length &&
          entry.variants.every(
            ({ sku, option }) =>
              sku.length <= 128 && option && option.length <= 200,
          )
        ) {
          entry.sourcePublishedAt = published.toISOString()
          entry.variants.sort((a, b) => a.sku.localeCompare(b.sku))
          listings.push(entry)
        } else {
          rejected++
        }
        entry = undefined
      }
    }
  })
  parser.write(xml).close()
  if (!listings.length) throw new Error('Yonex returned no valid rackets')
  const counts = new Map<string, number>()
  for (const listing of listings) {
    counts.set(listing.id, (counts.get(listing.id) ?? 0) + 1)
    for (const { sku } of listing.variants)
      counts.set(sku, (counts.get(sku) ?? 0) + 1)
  }
  const unique = listings.filter(
    ({ id, variants }) =>
      counts.get(id) === 1 &&
      variants.every(({ sku }) => counts.get(sku) === 1),
  )
  if (!unique.length)
    throw new Error('Yonex returned no listings with unique identities')
  return {
    listings: unique,
    rejected: rejected + listings.length - unique.length,
  }
}

export async function fetchYonexFeed() {
  const limit = 512_000
  const response = await fetch(YONEX_FEED, {
    signal: AbortSignal.timeout(10_000),
    redirect: 'error',
  })
  if (!response.ok || !response.body)
    throw new Error(`Yonex returned HTTP ${response.status}`)
  const reader = response.body.getReader()
  const chunks: Uint8Array[] = []
  let size = 0
  try {
    while (true) {
      const { done, value } = await reader.read()
      if (done) break
      size += value.length
      if (size > limit) throw new Error('Yonex response exceeds size limit')
      chunks.push(value)
    }
    return Buffer.concat(chunks).toString('utf8')
  } finally {
    await reader.cancel()
  }
}
