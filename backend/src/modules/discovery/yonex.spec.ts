import { parseYonexFeed } from './yonex'

const listing = (id: number, sku: string, type = 'Badminton Racquet') => `
  <entry>
    <id>https://www.yonex.com/products/${id}</id>
    <title>Racket ${id}</title>
    <link rel="alternate" href="https://www.yonex.com/products/racket-${id}"/>
    <published>2026-12-18T17:22:57+09:00</published>
    <s:type>${type}</s:type>
    <s:variant>
      <title>BLUE / 4UG5</title>
      <s:sku>${sku}</s:sku>
      <s:price currency="JPY">0</s:price>
    </s:variant>
  </entry>`

const feed = (...items: string[]) =>
  `<feed xmlns="http://www.w3.org/2005/Atom" xmlns:s="http://jadedpixel.com/-/spec/shopify">${items.join('')}</feed>`

describe('Yonex feed', () => {
  it('keeps source identity and options and ignores manufacturer pricing', () => {
    expect(parseYonexFeed(feed(listing(1, '001_4U5')))).toEqual({
      rejected: 0,
      listings: [
        {
          id: '1',
          name: 'Racket 1',
          sourceUrl: 'https://www.yonex.com/products/racket-1',
          sourcePublishedAt: '2026-12-18T08:22:57.000Z',
          variants: [{ sku: '001_4U5', option: 'BLUE / 4UG5' }],
        },
      ],
    })
  })

  it('isolates missing and conflicting SKU records', () => {
    const result = parseYonexFeed(
      feed(
        listing(1, 'valid'),
        listing(2, ''),
        listing(3, 'duplicate'),
        listing(4, 'duplicate'),
        listing(5, 'shoe', 'Badminton Footwear'),
      ),
    )
    expect(result.rejected).toBe(4)
    expect(result.listings.map(({ id }) => id)).toEqual(['1'])
  })

  it('treats empty or unreadable feeds as failed scans', () => {
    expect(() => parseYonexFeed(feed())).toThrow()
    expect(() => parseYonexFeed('<feed><entry>')).toThrow()
  })
})
