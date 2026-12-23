import { Link } from 'react-router'
import { LegalDocument } from '@/features/legal/components/LegalDocument'
import { CONTACT_EMAIL } from '@/lib/contact'

export function TermsPage() {
  return (
    <LegalDocument
      title="Terms of use"
      updated="2026-12-23"
      summary={
        <>
          <p>
            These terms are the agreement between you and Arena Labs for using Inferoom. Signing in
            means you accept them.
          </p>
          <p>
            In short: be decent to your classmates, post only what you are allowed to share, and
            double-check important dates with your department.
          </p>
        </>
      }
    >
      <h2>The service</h2>
      <p>
        Inferoom is a free classroom organizer. We work to keep it fast and reliable, but we can’t
        promise it will always be available or free of mistakes. It is provided as it is.
      </p>
      <p>
        Class routines, exam dates and deadlines are posted by your classmates and class
        representatives. For anything that counts, such as exams, check the official notice from
        your teacher or department.
      </p>
      <p>
        We may add, change or remove features. If we ever shut Inferoom down, we will give notice in
        the app first.
      </p>

      <h2>Your account</h2>
      <ul>
        <li>
          You sign in with Google or a code sent to your email, so keep that email account secure.
        </li>
        <li>One account per person. Use a name your classmates will recognise.</li>
        <li>You can stop using Inferoom and delete your account at any time.</li>
      </ul>

      <h2>Classrooms and roles</h2>
      <p>
        The person who creates a classroom is its admin. Admins decide who joins and who becomes a
        moderator. Admins and moderators can post, edit and remove content and members in their
        classroom, and they are responsible for how they run it.
      </p>

      <h2>What you post</h2>
      <p>
        You keep ownership of what you post. You give us permission to store it and show it to the
        members of the classroom you posted it in, only as needed to run Inferoom. You are
        responsible for what you post, so share only what you have the right to share.
      </p>

      <h2>Don’t use Inferoom to</h2>
      <ul>
        <li>Harass, threaten or impersonate anyone.</li>
        <li>Share someone else’s personal information without their permission.</li>
        <li>Post anything illegal, hateful or sexual, or post spam or malware.</li>
        <li>Cheat, for example by sharing answers during an exam.</li>
        <li>
          Get into classrooms or data you weren’t given access to, or overload or disrupt the
          service.
        </li>
      </ul>
      <p>
        Found a security problem? Email <a href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a>{' '}
        instead of testing it on other people’s data.
      </p>

      <h2>When rules are broken</h2>
      <p>
        Admins and moderators can remove content and members in their classrooms. We may remove
        content or suspend accounts that break these terms or the law.
      </p>

      <h2>Limits of our responsibility</h2>
      <p>
        As far as the law allows, Arena Labs is not responsible for losses that come from using
        Inferoom or from it being unavailable, such as a missed class or deadline caused by wrong or
        missing information.
      </p>

      <h2>Changes</h2>
      <p>
        If we change these terms in a way that affects you, we will tell you in the app before the
        change takes effect. How we handle your data is described in the{' '}
        <Link to="/privacy">privacy page</Link>.
      </p>

      <h2>Contact</h2>
      <p>
        Questions about these terms: <a href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a>.
      </p>
    </LegalDocument>
  )
}
