import Link from 'next/link'
import { Component, type ReactNode } from 'react'

export default class ErrorBoundary extends Component<
  { children: ReactNode },
  { failed: boolean }
> {
  state = { failed: false }

  static getDerivedStateFromError() {
    return { failed: true }
  }

  render() {
    if (!this.state.failed) return this.props.children

    return (
      <section className="page-shell work-page">
        <h1 className="section-title">This page couldn’t load.</h1>
        <Link href="/" className="button primary mt-5">
          Return to BMB
        </Link>
      </section>
    )
  }
}
