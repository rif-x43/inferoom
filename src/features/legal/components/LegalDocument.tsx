import { useEffect, type ReactNode } from 'react'

type DocumentProps = {
  title: string
  /** ISO date the text last changed in a way readers should know about. */
  updated: string
  /** The short version, shown before the details. */
  summary: ReactNode
  children: ReactNode
}

const longDate = new Intl.DateTimeFormat('en-GB', { dateStyle: 'long', timeZone: 'UTC' })

/** A readable, plain-text page: one heading, a summary, then sections. */
export function LegalDocument({ title, updated, summary, children }: DocumentProps) {
  useEffect(() => {
    document.title = `${title} · Inferoom`
    return () => {
      document.title = 'Inferoom'
    }
  }, [title])

  return (
    <article className="max-w-prose">
      <header className="space-y-2">
        <h1 className="text-3xl font-semibold tracking-tight text-balance">{title}</h1>
        <p className="text-sm text-muted-foreground">
          Last updated <time dateTime={updated}>{longDate.format(new Date(updated))}</time>
        </p>
      </header>
      <div className="mt-8 rounded-2xl border bg-card p-5 text-pretty [&_p+p]:mt-3">{summary}</div>
      <div className="text-base/7 text-pretty [&_a]:text-accent [&_a]:underline [&_a]:underline-offset-4 [&_h2]:mt-12 [&_h2]:text-xl [&_h2]:font-semibold [&_h2]:tracking-tight [&_li]:pl-1 [&_li]:marker:text-faint [&_p]:mt-4 [&_strong]:font-semibold [&_ul]:mt-4 [&_ul]:list-disc [&_ul]:space-y-2 [&_ul]:pl-5">
        {children}
      </div>
    </article>
  )
}
