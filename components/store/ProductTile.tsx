import { Package } from 'lucide-react'
import Link from 'next/link'
import { useState } from 'react'
import {
  brandName,
  money,
  productHref,
  type CatalogProduct,
  type Category,
} from './catalog'

export function ProductImage({
  product,
  priority = false,
}: {
  product: CatalogProduct
  priority?: boolean
}) {
  const [failedSrc, setFailedSrc] = useState('')
  return (
    <div className="product-image">
      {product.image_url && failedSrc !== product.image_url ? (
        <img
          src={product.image_url}
          alt={product.product_name}
          loading={priority ? 'eager' : 'lazy'}
          onError={() => setFailedSrc(product.image_url)}
        />
      ) : (
        <Package
          size={44}
          strokeWidth={1.2}
          aria-label="Product image unavailable"
        />
      )}
    </div>
  )
}

export function ProductTile({
  product,
  category,
  spec,
}: {
  product: CatalogProduct
  category: Category
  spec?: string
}) {
  return (
    <article className="product-tile">
      <Link href={productHref(category, product.id)}>
        <ProductImage product={product} />
        <div className="product-caption">
          {product.brand && (
            <p>
              {brandName(product.brand)}
              {spec ? ` · ${spec}` : ''}
            </p>
          )}
          <h3>{product.product_name}</h3>
          <strong>{money(product.price)}</strong>
        </div>
      </Link>
    </article>
  )
}
