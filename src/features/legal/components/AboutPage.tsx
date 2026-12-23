import { useEffect } from 'react'
import { Link } from 'react-router'
import { Logo } from '@/components/brand/Logo'
import { BUILD_ID, CONTACT_EMAIL, reportProblemUrl } from '@/lib/contact'

const POINTS = [
  {
    title: 'Made for one batch first',
    body: 'Inferoom started with AUST CSE batch Inference 54, for real daily use this semester. The rest of the department comes next, then other universities.',
  },
  {
    title: 'Light on mobile data',
    body: 'Most classmates open it on mobile data, so it loads in small pieces, caches the app on your phone and sends tiny updates instead of whole pages.',
  },
  {
    title: 'Free, with no ads',
    body: 'Inferoom costs nothing to use and shows no ads. Arena Labs builds and runs it.',
  },
  {
    title: 'Roles that actually hold',
    body: 'Admins, moderators and members each get the right tools. The database checks every permission, not just the app.',
  },
]

export function AboutPage() {
  useEffect(() => {
    document.title = 'About · Inferoom'
    return () => {
      document.title = 'Inferoom'
    }
  }, [])

  return (
    <div className="max-w-prose space-y-12">
      <header className="space-y-6">
        <Logo variant="icon" decorative className="size-14 rounded-2xl" />
        <div className="space-y-3">
          <h1 className="text-3xl font-semibold tracking-tight text-balance">About Inferoom</h1>
          <p className="text-xl text-pretty text-muted-foreground">
            A free classroom organizer for university classes. Routine changes, exams, announcements
            and chat for your section, in one place.
          </p>
        </div>
      </header>

      <dl className="divide-y border-y">
        {POINTS.map((point) => (
          <div key={point.title} className="space-y-1 py-5">
            <dt className="font-semibold">{point.title}</dt>
            <dd className="text-pretty text-muted-foreground">{point.body}</dd>
          </div>
        ))}
      </dl>

      <section aria-labelledby="about-links" className="space-y-3">
        <h2 id="about-links" className="text-xl font-semibold tracking-tight">
          Policies and contact
        </h2>
        <ul className="space-y-2 text-accent [&_a]:underline [&_a]:underline-offset-4">
          <li>
            <Link to="/privacy">Privacy</Link>
          </li>
          <li>
            <Link to="/terms">Terms of use</Link>
          </li>
          <li>
            <a href={reportProblemUrl('/about')} target="_blank" rel="noopener noreferrer">
              Report a problem
            </a>
          </li>
          <li>
            <a href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a>
          </li>
        </ul>
        <p className="text-sm text-muted-foreground tabular-nums">Build {BUILD_ID}</p>
      </section>
    </div>
  )
}
