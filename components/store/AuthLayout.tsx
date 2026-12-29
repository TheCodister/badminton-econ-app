import Head from 'next/head'
import type { ReactNode } from 'react'

type AuthLayoutProps = {
  title: string
  heading: string
  children: ReactNode
  footer?: ReactNode
}

export function AuthLayout({
  title,
  heading,
  children,
  footer,
}: AuthLayoutProps) {
  return (
    <div className="auth-layout">
      <Head>
        <title>{`${title} | BMB`}</title>
      </Head>
      <picture className="auth-court">
        <source media="(max-width: 760px)" srcSet="/court/night-match.webp" />
        <img src="/court/night-match-mobile.webp" alt="" />
      </picture>
      <div className="auth-panel">
        <div className="auth-content">
          <h1 className="display">{heading}</h1>
          {children}
          {footer && <p className="auth-footer">{footer}</p>}
        </div>
      </div>
    </div>
  )
}
