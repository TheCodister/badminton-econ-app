import { money, productHref } from '@/components/store/catalog'
import { useChat } from '@ai-sdk/react'
import { ArrowUpRight } from 'lucide-react'
import { useSession } from 'next-auth/react'
import Head from 'next/head'
import Link from 'next/link'
import { useState, type FormEvent } from 'react'
import Markdown from 'react-markdown'

type Recommendation = {
  id: string
  name: string
  image: string
  price: number
  category?: string
}

export default function Chat() {
  const { messages, sendMessage, status, error } = useChat()
  const { data: session, status: sessionStatus } = useSession()
  const [input, setInput] = useState('')
  const busy = status === 'submitted' || status === 'streaming'
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const text = input.trim()
    if (!text || busy) return
    void sendMessage({ text })
    setInput('')
  }
  return (
    <div className="page-shell work-page chat-page">
      <Head>
        <title>Gear advisor | BMB</title>
      </Head>
      <h1 className="display">Gear advisor</h1>
      <p className="muted mt-4">
        Ask about racket weight, balance, flex, or a brand you like.
      </p>
      {sessionStatus === 'loading' ? (
        <div
          role="status"
          aria-label="Checking session"
          className="loading-bar"
        />
      ) : !session ? (
        <Link className="button primary mt-5" href="/login?next=%2Fchat">
          Sign in to chat
        </Link>
      ) : (
        <>
          <div className="chat-log" role="log" aria-label="Conversation">
            {!messages.length && (
              <div className="flex flex-wrap gap-2">
                {[
                  'Show me head-light 4U rackets',
                  'Find stiff Yonex rackets',
                ].map((prompt) => (
                  <button
                    key={prompt}
                    className="button secondary"
                    type="button"
                    onClick={() => setInput(prompt)}
                  >
                    {prompt}
                  </button>
                ))}
              </div>
            )}
            {messages.map((message) => (
              <article
                className={`chat-line ${message.role === 'user' ? 'user' : ''}`}
                key={message.id}
              >
                <p className="mb-2 text-sm font-bold">
                  {message.role === 'user' ? 'You' : 'BMB Gear advisor'}
                </p>
                {message.parts.map((part, index) => {
                  if (part.type === 'text')
                    return <Markdown key={index}>{part.text}</Markdown>
                  if (
                    part.type !== 'tool-search_racket' &&
                    part.type !== 'tool-search_racket_by_attributes'
                  )
                    return null
                  if (part.state === 'output-error')
                    return <p key={index}>Could not search the catalog.</p>
                  if (part.state !== 'output-available')
                    return <p key={index}>Checking the catalog…</p>
                  const result = part.output as
                    | { rackets?: Recommendation[] }
                    | string
                    | undefined
                  if (typeof result === 'string')
                    return <p key={index}>{result}</p>
                  if (!result?.rackets?.length)
                    return <p key={index}>No rackets matched.</p>
                  return (
                    <ul className="chat-products" key={index}>
                      {result.rackets.map(
                        ({ id, name, image, price, category }) => (
                          <li key={id}>
                            <Link href={productHref(category ?? 'racket', id)}>
                              {image ? <img src={image} alt="" /> : <span />}
                              <strong>{name}</strong>
                              <span>{money(price)}</span>
                            </Link>
                          </li>
                        ),
                      )}
                    </ul>
                  )
                })}
              </article>
            ))}
            {status === 'submitted' && (
              <p role="status">Looking up your gear…</p>
            )}
            {error && (
              <p role="alert">
                The advisor is unavailable right now. You can retry your
                question.
              </p>
            )}
          </div>
          <form className="chat-form" onSubmit={submit}>
            <label htmlFor="gear-question" className="sr-only">
              Ask about badminton gear
            </label>
            <input
              id="gear-question"
              className="control"
              value={input}
              onChange={(event) => setInput(event.target.value)}
              placeholder="Ask a gear question"
            />
            <button
              className="button primary"
              type="submit"
              disabled={busy || !input.trim()}
            >
              Send <ArrowUpRight size={17} />
            </button>
          </form>
        </>
      )}
    </div>
  )
}
