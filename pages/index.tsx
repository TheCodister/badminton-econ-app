import {
  categories,
  categoryKeys,
  type CatalogEntry,
} from '@/components/store/catalog'
import { ProductTile } from '@/components/store/ProductTile'
import { usePublishedDiscovery } from '@/hooks/useCatalogDiscovery'
import useGetRacket from '@/hooks/useGetRacket'
import {
  ArrowDownRight,
  ArrowRight,
  ArrowUpRight,
  RotateCcw,
} from 'lucide-react'
import Head from 'next/head'
import Link from 'next/link'
import { useState } from 'react'

function Arena() {
  const [replay, setReplay] = useState(0)
  return (
    <section className="arena-hero" aria-labelledby="arena-title">
      <div key={replay} className="arena-inner page-shell">
        <picture className="arena-photo">
          <source
            media="(max-width: 600px)"
            srcSet="/court/night-match-mobile.webp"
          />
          <img fetchPriority="high" src="/court/night-match.webp" alt="" />
        </picture>
        <div className="arena-shade" aria-hidden />
        <div className="arena-light" aria-hidden />
        <div className="arena-trail" aria-hidden />
        <div className="arena-copy">
          <h1 className="arena-title" id="arena-title">
            <span>
              <b>OWN THE</b>
            </span>
            <span>
              <b>NEXT POINT.</b>
            </span>
          </h1>
          <div className="arena-notes">
            <p>
              Badminton rackets, court shoes and shuttles for your next match.
            </p>
            <Link href="/racket" className="button primary arena-cta">
              Shop rackets <ArrowUpRight size={19} />
            </Link>
          </div>
        </div>
      </div>
      <button
        className="hero-replay"
        type="button"
        onClick={() => setReplay((count) => count + 1)}
      >
        <RotateCcw size={15} /> Replay intro
      </button>
    </section>
  )
}

function RacketShelf() {
  const query = useGetRacket({ limit: 4 })
  const products: CatalogEntry[] = query.data?.data ?? []
  return (
    <section
      className="store-section page-shell"
      aria-labelledby="racket-shelf"
    >
      <div className="section-head">
        <h2 className="section-title" id="racket-shelf">
          Rackets to explore
        </h2>
        <Link href="/racket" className="text-link">
          View all rackets <ArrowRight size={17} />
        </Link>
      </div>
      {query.isPending ? (
        <div
          role="status"
          aria-label="Loading rackets"
          className="loading-bar"
        />
      ) : products.length ? (
        <div className="product-grid home-product-grid">
          {products.map((item) => (
            <ProductTile
              key={item.id}
              product={item.product}
              category="racket"
              spec={item.weight?.split(':')[0]}
            />
          ))}
        </div>
      ) : (
        <p className="muted">
          {query.isError
            ? 'The catalog is temporarily unavailable.'
            : 'There are no rackets in the catalog yet.'}
        </p>
      )}
    </section>
  )
}

function GearShortcuts() {
  return (
    <div className="page-shell gear-shortcuts">
      <section aria-labelledby="shoe-lookup">
        <h2 className="section-title" id="shoe-lookup">
          Court shoes by size.
        </h2>
        <p>Jump to pairs listed in your size.</p>
        <div className="gear-options">
          {['38', '39', '40', '41', '42', '43', '44'].map((size) => (
            <Link
              className="button secondary"
              key={size}
              href={`/shoes?available_size=EU+${size}`}
            >
              EU {size}
            </Link>
          ))}
        </div>
        <Link className="text-link" href="/shoes">
          Browse all shoes <ArrowRight size={17} />
        </Link>
      </section>
      <section aria-labelledby="shuttle-lookup">
        <h2 className="section-title" id="shuttle-lookup">
          Choose your shuttle.
        </h2>
        <p>Browse by material or see the full range.</p>
        <div className="gear-options">
          <Link
            className="button secondary"
            href="/shuttlecock?shuttle_type=Feather"
          >
            Feather
          </Link>
          <Link
            className="button secondary"
            href="/shuttlecock?shuttle_type=Nylon"
          >
            Nylon
          </Link>
        </div>
        <Link className="text-link" href="/shuttlecock">
          Browse all shuttles <ArrowRight size={17} />
        </Link>
      </section>
    </div>
  )
}

function ComingSoon() {
  const { data } = usePublishedDiscovery()
  if (!data?.length) return null
  return (
    <section className="store-section page-shell" aria-labelledby="coming-soon">
      <div className="section-head">
        <div>
          <h2 className="section-title" id="coming-soon">
            Coming soon
          </h2>
          <p>Manufacturer previews awaiting local availability.</p>
        </div>
      </div>
      <ul className="discovery-list">
        {data.slice(0, 4).map(({ listing }) => (
          <li key={listing.id}>
            <div>
              <h3>{listing.name}</h3>
              <p>Yonex · {listing.variants.length} manufacturer options</p>
            </div>
            <a
              className="text-link"
              href={listing.sourceUrl}
              target="_blank"
              rel="noreferrer"
            >
              Manufacturer details <ArrowUpRight size={17} />
            </a>
          </li>
        ))}
      </ul>
    </section>
  )
}

export default function Home() {
  return (
    <>
      <Head>
        <title>BMB Badminton Gear</title>
        <meta
          name="description"
          content="Shop badminton rackets, court shoes and shuttlecocks at BMB."
        />
      </Head>
      <Arena />
      <nav className="court-selector" aria-label="Shop equipment">
        <ul className="page-shell">
          {categoryKeys.map((key) => (
            <li key={key}>
              <Link href={`#kit-${key}`}>
                {categories[key].label} <ArrowDownRight size={17} />
              </Link>
            </li>
          ))}
        </ul>
      </nav>
      <section className="store-section page-shell" aria-labelledby="shop-kit">
        <div className="section-head">
          <div>
            <h2 className="section-title" id="shop-kit">
              Build your kit.
            </h2>
            <p>Everything you take onto the court.</p>
          </div>
        </div>
        <div className="kit-grid">
          {categoryKeys.map((key) => {
            const item = categories[key]
            return (
              <Link
                href={`/${key}`}
                key={key}
                id={`kit-${key}`}
                className="kit-card"
              >
                <img src={`/court/${item.art}.webp`} alt="" loading="lazy" />
                <h3>{item.label}</h3>
                <span>
                  <ArrowUpRight size={21} />
                </span>
              </Link>
            )
          })}
        </div>
      </section>
      <section className="feature-strip" aria-labelledby="find-racket">
        <div className="page-shell">
          <div>
            <h2 className="section-title" id="find-racket">
              Find your balance.
            </h2>
            <p>
              Start with a racket balance that matches how you like to play.
            </p>
          </div>
          <div className="feature-links">
            <Link href="/racket?balance=Head+Heavy">
              Head heavy <ArrowUpRight size={18} />
            </Link>
            <Link href="/racket?balance=Even+Balance">
              Even balance <ArrowUpRight size={18} />
            </Link>
            <Link href="/racket?balance=Head+Light">
              Head light <ArrowUpRight size={18} />
            </Link>
          </div>
        </div>
      </section>
      <RacketShelf />
      <GearShortcuts />
      <ComingSoon />
      <section
        className="feature-strip advisor-strip"
        aria-labelledby="gear-help"
      >
        <div className="page-shell">
          <div>
            <h2 className="section-title" id="gear-help">
              Still choosing?
            </h2>
            <p>
              Ask the gear advisor to find rackets by brand, weight, balance or
              flex.
            </p>
          </div>
          <Link className="button primary" href="/chat">
            Ask the gear advisor <ArrowUpRight size={18} />
          </Link>
        </div>
      </section>
    </>
  )
}
