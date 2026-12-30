import { AdminShell } from '@/components/admin/AdminShell'
import { Orders } from '@/components/store/Orders'
export default function Fulfillment() {
  return (
    <AdminShell title="Orders">
      <Orders staff />
    </AdminShell>
  )
}
