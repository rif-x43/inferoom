import { cn } from '@/lib/utils'

// A web address up to the next space, without trailing punctuation from the sentence around it.
const URL = /(https?:\/\/[^\s<>]*[^\s<>.,:;"'!?)\]])/

/** Plain text with its web addresses turned into links that open in a new tab. */
export function LinkifiedText({ text, className }: { text: string; className?: string }) {
  // split with a capture group puts the addresses at the odd indexes.
  const parts = text.split(URL)
  return (
    <p className={cn('break-words whitespace-pre-line', className)}>
      {parts.map((part, i) =>
        i % 2 === 1 ? (
          <a
            key={i}
            href={part}
            target="_blank"
            rel="noopener noreferrer"
            className="text-accent underline underline-offset-2 hover:no-underline"
          >
            {part}
          </a>
        ) : (
          part
        ),
      )}
    </p>
  )
}
