import { z } from 'zod'

export const categories = {
  racket: {
    label: 'Rackets',
    singular: 'Racket',
    art: 'rackets',
    intro: 'Find the weight, balance and flex that suit your game.',
    filters: [
      ['weight', 'Weight', ['3U', '4U', '5U', '6U']],
      ['balance', 'Balance', ['Head Heavy', 'Even Balance', 'Head Light']],
      ['stiffness', 'Flex', ['Extra Stiff', 'Stiff', 'Medium', 'Flexible']],
    ],
  },
  shoes: {
    label: 'Court shoes',
    singular: 'Court shoe',
    art: 'shoes',
    intro:
      'Shop badminton shoes for quick changes of direction on indoor courts.',
    filters: [
      [
        'available_size',
        'Available size',
        [
          'EU 36',
          'EU 37',
          'EU 38',
          'EU 39',
          'EU 40',
          'EU 41',
          'EU 42',
          'EU 43',
          'EU 44',
          'EU 45',
        ],
      ],
    ],
  },
  shuttlecock: {
    label: 'Shuttlecocks',
    singular: 'Shuttlecock',
    art: 'shuttlecocks',
    intro: 'Browse shuttles by material and speed.',
    filters: [
      ['shuttle_type', 'Material', ['Feather', 'Nylon', 'Synthetic']],
      ['speed', 'Speed', ['75', '76', '77', '78', '79']],
    ],
  },
} as const

export type Category = keyof typeof categories
export const categoryKeys = Object.keys(categories).filter(
  (key): key is Category => Object.hasOwn(categories, key),
)
export const brands = [
  'YONEX',
  'LINING',
  'VICTOR',
  'MIZUNO',
  'VNB',
  'GOSEN',
  'REDSON',
  'KUMPOO',
  'APACS',
  'FLEET',
  'FELET',
  'VS',
  'PROACE',
  'FLYPOWER',
  'TARO',
  'PROKENNEX',
  'KAWASAKI',
  'IXE',
  'KAMITO',
  'VICLEO',
]

export const catalogDetailResponse = z.object({
  id: z.string(),
  product: z.object({
    id: z.string(),
    product_name: z.string(),
    image_url: z.string(),
    price: z.union([z.number(), z.string()]),
    brand: z.string().optional(),
    description: z.string().optional(),
    status: z.string().optional(),
    stock: z.number().optional(),
    variants: z
      .array(z.object({ option: z.string(), stock: z.number().int() }))
      .optional(),
  }),
  weight: z.string().optional(),
  balance: z.string().optional(),
  stiffness: z.string().optional(),
  max_tension: z.string().optional(),
  length: z.number().optional(),
  technology: z.unknown().optional(),
  color: z.unknown().optional(),
  size: z.unknown().optional(),
  available_size: z.unknown().optional(),
  shuttle_type: z.string().optional(),
  speed: z.number().optional(),
  no_per_tube: z.number().optional(),
})

export type CatalogEntry = z.infer<typeof catalogDetailResponse>
export type CatalogProduct = CatalogEntry['product']

export function productHref(category: string | undefined, id: string) {
  const route =
    category === 'shuttlecocks'
      ? 'shuttlecock'
      : category === 'rackets'
        ? 'racket'
        : category
  return route && Object.hasOwn(categories, route)
    ? `/${route}/${encodeURIComponent(id)}`
    : '/racket'
}

const currency = new Intl.NumberFormat('en-US', {
  style: 'currency',
  currency: 'USD',
})
export const money = (value: number | string) =>
  Number.isFinite(Number(value))
    ? currency.format(Number(value))
    : 'Price unavailable'
export const brandName = (value: string) =>
  value === 'LINING' ? 'Li-Ning' : value
export const humanize = (value: string) =>
  value.replace(/([a-z])([A-Z])/g, '$1 $2')

function knownList(value: unknown) {
  if (Array.isArray(value))
    return value
      .filter((item): item is string => typeof item === 'string')
      .join(', ')
  return typeof value === 'string' ? value : ''
}

export function productSpecs(
  category: Category,
  item: CatalogEntry,
): Record<string, string> {
  const technology = knownList(item.technology)
  const specs: Record<string, string | number | undefined> =
    category === 'racket'
      ? {
          Weight: item.weight,
          Balance: item.balance && humanize(item.balance),
          Flex: item.stiffness && humanize(item.stiffness),
          'Max tension': item.max_tension,
          Length: item.length ? item.length + ' mm' : '',
        }
      : category === 'shoes'
        ? {
            Colors: knownList(item.color),
            Sizes: knownList(item.size),
            'Available sizes': knownList(item.available_size),
          }
        : {
            Material: item.shuttle_type,
            Speed: item.speed,
            'Per tube': item.no_per_tube,
          }
  return Object.fromEntries(
    Object.entries({ ...specs, Technology: technology }).flatMap(
      ([key, value]) =>
        value === undefined || value === '' ? [] : [[key, String(value)]],
    ),
  )
}

export function availabilityLabel(product: CatalogProduct, category: Category) {
  if (category === 'shoes' && !product.variants) return 'Size stock unavailable'
  if (category === 'shoes' && !product.variants?.length)
    return 'No sizes in stock'
  if (
    product.status === 'OUT_OF_STOCK' ||
    (product.stock !== undefined && product.stock <= 0)
  )
    return 'Out of stock'
  if (product.variants?.length && !product.variants.some((v) => v.stock > 0))
    return 'Out of stock'
  if (product.status === 'AVAILABLE') return 'Available'
  return product.status ? 'Unavailable' : ''
}
