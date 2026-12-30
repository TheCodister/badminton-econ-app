import { useState } from 'react'
import { useSession } from 'next-auth/react'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { z } from 'zod'
import { AdminShell } from '@/components/admin/AdminShell'
import { useToast } from '@/components/store/Toast'
import useSearchProduct from '@/hooks/useSearchProduct'
import { useProductDetail, type ProductRef } from '@/hooks/useCatalog'
import { categoryKeys, type CatalogEntry } from '@/lib/catalog'
import { shop } from '@/lib/shop'

const results = z.array(
  z.object({
    product_type: z.enum(categoryKeys),
    id: z.string(),
    product_name: z.string(),
  }),
)
function StockForm({ item }: { item: CatalogEntry }) {
  const { data: session } = useSession()
  const client = useQueryClient()
  const toast = useToast()
  const { product } = item
  const variants = product.variants ?? []
  const options = Array.from(
    new Set([
      ...variants.map((v) => v.option),
      ...(Array.isArray(item.size)
        ? item.size
            .filter((v): v is string => typeof v === 'string' && !!v.trim())
            .map((v) => v.trim())
        : []),
    ]),
  )
  const save = useMutation({
    mutationFn: (values: FormData) =>
      shop(session!.user.id, 'inventory', 'PATCH', {
        id: product.id,
        before: { stock: product.stock, variants },
        stock: Number(values.get('total')),
        variants: options.map((option, index) => ({
          option,
          stock: Number(values.get('count' + index)),
        })),
      }),
    onSuccess: async () => {
      await Promise.all(
        ['product-detail', 'catalog', 'cart'].map((key) =>
          client.invalidateQueries({ queryKey: [key] }),
        ),
      )
      toast('Inventory updated', 'success')
    },
  })
  return (
    <form
      className="panel form-stack"
      onSubmit={(event) => {
        event.preventDefault()
        save.mutate(new FormData(event.currentTarget))
      }}
    >
      <h2 className="font-bold text-xl">{product.product_name}</h2>
      <p>Current stock · {product.stock} units</p>
      {options.length ? (
        <>
          <p>
            Enter the physical count for every option. The sum replaces the
            total.
          </p>
          <div className="grid grid-cols-2 gap-4">
            {options.map((option, i) => (
              <label key={option} className="field">
                {option}
                <input
                  type="number"
                  min={0}
                  max={1000000}
                  required
                  name={'count' + i}
                  defaultValue={
                    variants.find((v) => v.option === option)?.stock
                  }
                />
              </label>
            ))}
          </div>
        </>
      ) : (
        <label className="field">
          Units in stock
          <input
            type="number"
            min={0}
            max={1000000}
            required
            name="total"
            defaultValue={product.stock}
          />
        </label>
      )}
      {save.isError && <p role="alert">{save.error.message}</p>}
      <button className="button primary" disabled={save.isPending}>
        {save.isPending ? 'Saving…' : 'Save stock counts'}
      </button>
    </form>
  )
}
function Inventory() {
  const [term, setTerm] = useState('')
  const [selected, select] = useState<ProductRef>()
  const search = useSearchProduct(term)
  const detail = useProductDetail(selected ?? { category: 'racket', id: '' })
  const matches = results.safeParse(search.data)
  return (
    <div className="form-stack">
      <label className="field">
        Find a product
        <input
          type="search"
          value={term}
          onChange={(e) => {
            setTerm(e.target.value)
            select(undefined)
          }}
          placeholder="Search by name"
        />
      </label>
      {search.isError && <p role="alert">Search failed. Try again.</p>}
      {!selected &&
        term &&
        matches.success &&
        (matches.data.length ? (
          matches.data.map((product) => (
            <button
              className="button secondary"
              key={product.id}
              onClick={() =>
                select({ category: product.product_type, id: product.id })
              }
            >
              {product.product_name}
            </button>
          ))
        ) : (
          <p>No matching products.</p>
        ))}
      {selected && (
        <>
          <button className="text-link" onClick={() => detail.refetch()}>
            Reload inventory
          </button>
          {detail.data ? (
            <StockForm
              key={JSON.stringify(detail.data.product)}
              item={detail.data}
            />
          ) : (
            <p role="status">
              {detail.isPending ? 'Loading…' : 'Product unavailable.'}
            </p>
          )}
        </>
      )}
    </div>
  )
}
export default function InventoryPage() {
  return (
    <AdminShell title="Inventory">
      <Inventory />
    </AdminShell>
  )
}
