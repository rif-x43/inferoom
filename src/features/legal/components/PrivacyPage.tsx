import { Link } from 'react-router'
import { LegalDocument } from '@/features/legal/components/LegalDocument'
import { CONTACT_EMAIL } from '@/lib/contact'

export function PrivacyPage() {
  return (
    <LegalDocument
      title="Privacy"
      updated="2026-12-23"
      summary={
        <>
          <p>
            Inferoom is a free classroom organizer made by Arena Labs. We keep what you need to use
            your classrooms, and only people in those classrooms can see it.
          </p>
          <p>No ads. We never sell your data. You can delete your account at any time.</p>
        </>
      }
    >
      <h2>What we store</h2>
      <ul>
        <li>
          <strong>Your account:</strong> your email address and how you sign in (Google or a code
          sent to your email). If you use Google, Google also gives us your name and profile
          picture. There are no passwords.
        </li>
        <li>
          <strong>Your profile:</strong> the name you choose. If you add them, also a photo, a short
          bio and your student ID.
        </li>
        <li>
          <strong>Your classrooms:</strong> which classrooms you are in, your role and section, and
          what you add there, such as routine changes, calendar events, exams, announcements, poll
          votes, chat messages, form answers and links.
        </li>
        <li>
          <strong>Technical logs:</strong> our hosting providers keep standard request logs (IP
          address, browser and device type, time) to keep the service secure and fix problems.
        </li>
      </ul>

      <h2>Who can see it</h2>
      <ul>
        <li>
          Members of a classroom you are in see your name, photo and bio, your role, and what you
          post in that classroom.
        </li>
        <li>Admins and moderators of a classroom you are in can also see your student ID.</li>
        <li>Your email address is never shown to other people.</li>
        <li>
          Anyone with an invite link sees the classroom’s name and member count before joining.
          Nothing else is visible outside a classroom.
        </li>
      </ul>
      <p>
        The database itself enforces these rules, so they hold even if someone bypasses the app.
      </p>

      <h2>What we never do</h2>
      <ul>
        <li>Show ads, or sell or rent your data.</li>
        <li>Track you across other websites or apps.</li>
        <li>Use advertising cookies.</li>
      </ul>

      <h2>Storage on your device</h2>
      <p>
        Your browser keeps your sign-in session and a few preferences, such as the theme. It also
        caches the app’s files and keeps a copy of your recent classroom data for up to a week, so
        Inferoom loads quickly on mobile data and still opens when you are offline. Signing out
        removes that copy. We count page visits with Cloudflare Web Analytics, which uses no cookies
        and does not identify you.
      </p>

      <h2>Services we use</h2>
      <ul>
        <li>
          <strong>Supabase</strong> runs our database, sign-in, file storage and live updates. Your
          data is stored in Singapore.
        </li>
        <li>
          <strong>Cloudflare</strong> hosts the app and delivers it.
        </li>
        <li>
          <strong>Google</strong> handles sign-in, if you choose to sign in with Google.
        </li>
      </ul>
      <p>These providers handle data on our behalf to run Inferoom.</p>

      <h2>How long we keep it</h2>
      <ul>
        <li>We keep your data while you have an account.</li>
        <li>
          When you leave a classroom, your membership is removed. What you posted stays for the
          class.
        </li>
        <li>
          When you delete your account, we delete your profile, photo, student ID and memberships,
          plus any classroom where you are the only member. Things you added to shared classrooms
          stay for the class but are no longer linked to you.
        </li>
        <li>
          Deleted data can stay in our providers’ backups for a short time until it is overwritten.
        </li>
      </ul>

      <h2>Your choices</h2>
      <ul>
        <li>Edit your name and profile at any time.</li>
        <li>
          Delete your account from your profile. If you created a classroom that has other members,
          the creator role passes to its earliest admin; classrooms where you are the only member
          are deleted with your account.
        </li>
        <li>
          To ask for a copy of your data, a correction, or anything else about your privacy, email{' '}
          <a href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a>.
        </li>
      </ul>

      <h2>Age</h2>
      <p>Inferoom is made for university students. Don’t use it if you are under 13.</p>

      <h2>Changes</h2>
      <p>
        If we change this page in a way that affects you, we will tell you in the app before the
        change takes effect. The date at the top shows the latest version. See also the{' '}
        <Link to="/terms">terms of use</Link>.
      </p>
    </LegalDocument>
  )
}
