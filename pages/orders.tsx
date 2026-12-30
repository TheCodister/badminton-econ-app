import { Orders } from '@/components/store/Orders'
import Head from 'next/head'
export default function History() {
  return (
    <div className="page-shell work-page">
      <Head>
        <title>My orders | BMB</title>
      </Head>
      <h1 className="display">My orders</h1>
      <Orders />
    </div>
  )
}
