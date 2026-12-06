import type { Metadata } from "next";
import { ContactLine, LegalPage } from "@/components/site/legal-page";
import { BRAND } from "@/config/brand";
import { SITE } from "@/config/site";

// NOTE: plain-language description of how the app actually handles data.
// Have it reviewed by a qualified lawyer before relying on it (e.g. for India's DPDP Act).
export const metadata: Metadata = {
  title: "Privacy Policy",
  description: `How ${BRAND.name} collects, uses and protects your data when you practise interviews.`,
  alternates: { canonical: "/privacy" },
};

export default function PrivacyPage() {
  return (
    <LegalPage title="Privacy policy" updated="6 December 2026">
      <p>
        {BRAND.name} helps you practise job interviews by speaking. We collect only what we need to run your practice
        sessions and give you feedback. We don&apos;t sell your data and we don&apos;t show ads.
      </p>

      <section>
        <h2>What we collect</h2>
        <ul>
          <li>
            <strong>Account:</strong> when you sign in with Google or email, our sign-in provider (Firebase Authentication)
            keeps your email address and a user ID. Your {BRAND.name} profile stores only a display name and the practice
            preferences you choose (target role, experience level and what you want to improve).
          </li>
          <li>
            <strong>Your answers:</strong> the audio you record is sent to our speech-to-text provider to create a
            transcript. We store the transcript, its length and your feedback and scores so you can review your history
            and progress.{" "}
            {process.env.FIREBASE_STORAGE_BUCKET?.trim()
              ? "Recordings are kept in private storage that only you can play back from your history."
              : "Recordings are not kept after transcription."}
          </li>
          <li>
            <strong>Usage counts:</strong> how many sessions and answers you use each day, so we can apply fair-use limits
            and control costs.
          </li>
        </ul>
        <p>We don&apos;t use a camera, and we don&apos;t ask for your phone number, address or ID documents.</p>
      </section>

      <section>
        <h2>How we use it</h2>
        <ul>
          <li>To run practice sessions, transcribe your answers and generate feedback.</li>
          <li>To show your own history and progress to you.</li>
          <li>To prevent abuse and keep the service within its limits.</li>
        </ul>
        <p>Your answers are never published or shown to other users.</p>
      </section>

      <section>
        <h2>Service providers</h2>
        <p>We use these processors to run {BRAND.name}. Each one receives only the data needed for its task:</p>
        <ul>
          <li><strong>Google Firebase</strong>: sign-in and database.</li>
          <li><strong>Sarvam AI</strong>: speech-to-text for your recorded answers, and the interviewer&apos;s voice.</li>
          <li><strong>OpenAI</strong>: the transcript of each answer and the question, to produce feedback.</li>
          <li><strong>Vercel</strong>: website hosting.</li>
        </ul>
      </section>

      <section>
        <h2>Security</h2>
        <p>
          All traffic is encrypted. Your browser never reads the database directly: every request goes through our server,
          which checks that you are signed in and only returns your own data.
        </p>
      </section>

      <section>
        <h2>Your choices</h2>
        <p>
          You can change your profile at any time in the app. To get a copy of your data or have your account and practice
          history deleted, <ContactLine email={SITE.supportEmail} />.
        </p>
      </section>

      <section>
        <h2>Children</h2>
        <p>{BRAND.name} is meant for job seekers aged 18 and over.</p>
      </section>

      <section>
        <h2>Changes</h2>
        <p>If we change this policy, we&apos;ll update the date at the top of this page.</p>
      </section>
    </LegalPage>
  );
}
