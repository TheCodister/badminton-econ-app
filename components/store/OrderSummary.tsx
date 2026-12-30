import { money } from '@/lib/catalog'
import type { Receipt } from '@/lib/shop'

export function OrderSummary({ receipt }: { receipt: Receipt }) {
  const { shipping, lines, shippingCents, totalCents, payment } = receipt
  return (
    <>
      <ul className="grid gap-3">
        {lines.map((line) => (
          <li className="flex justify-between gap-4" key={line.lineId}>
            <span>
              {line.name}
              {line.option && ' · ' + line.option} × {line.quantity}
            </span>
            <strong>{money((line.unitCents * line.quantity) / 100)}</strong>
          </li>
        ))}
      </ul>
      <div className="flex justify-between">
        <span>Delivery</span>
        <span>{money(shippingCents / 100)}</span>
      </div>
      <p className="order-total">
        <span>Total due on delivery</span>
        <span>{money(totalCents / 100)}</span>
      </p>
      <div className="break-words">
        <strong>{payment}</strong>
        <p>
          {shipping.name} · {shipping.phone}
        </p>
        <p>{shipping.address}</p>
        <p>{shipping.email}</p>
      </div>
    </>
  )
}
