import type { ProductItem } from '@/types/schema/schema'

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
export const categoryKeys = Object.keys(categories) as Category[]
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

export type CatalogProduct = Omit<ProductItem, 'price'> & {
  price: number | string
  brand?: string
  description?: string
  status?: string
  stock?: number
}

export type CatalogEntry = {
  id: string
  product: CatalogProduct
  weight?: string
  balance?: string
  stiffness?: string
  max_tension?: string
  length?: number
  technology?: unknown
  color?: unknown
  size?: unknown
  available_size?: unknown
  shuttle_type?: string
  speed?: number
  no_per_tube?: number
}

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
