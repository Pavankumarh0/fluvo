import type { Metadata } from "next";
import Link from "next/link";
import { ContactLine, LegalPage } from "@/components/site/legal-page";
import { BRAND } from "@/config/brand";
import { SITE } from "@/config/site";

// NOTE: plain-language starter terms. Have them reviewed by a qualified lawyer before launch.
export const metadata: Metadata = {
  title: "Terms of Use",
  description: `The terms for using ${BRAND.name}, the AI interview practice app.`,
  alternates: { canonical: "/terms" },
};

export default function TermsPage() {
  return (
    <LegalPage title="Terms of use" updated="6 December 2026">
      <p>By using {BRAND.name} you agree to these terms. If you don&apos;t agree, please don&apos;t use the service.</p>

      <section>
        <h2>The service</h2>
        <p>
          {BRAND.name} is a practice tool. An AI interviewer asks questions, and AI-generated feedback helps you improve how
          you answer. Feedback is guidance, not a guarantee: it can be wrong, and using {BRAND.name} doesn&apos;t guarantee
          an interview result or a job offer.
        </p>
      </section>

      <section>
        <h2>Your account</h2>
        <ul>
          <li>You must be 18 or older and give accurate sign-in details.</li>
          <li>Keep your account secure. You&apos;re responsible for activity on it.</li>
          <li>One person per account.</li>
        </ul>
      </section>

      <section>
        <h2>Fair use</h2>
        <p>
          Each plan has usage limits that reset over time. Don&apos;t try to get around them, overload the service, reverse-engineer it, or use
          it to record other people without their consent. We may suspend accounts that misuse the service.
        </p>
      </section>

      <section>
        <h2>Your content</h2>
        <p>
          Your answers stay yours. You let us process them only to provide the service, as described in our{" "}
          <Link href="/privacy">privacy policy</Link>.
        </p>
      </section>

      <section>
        <h2>Availability and liability</h2>
        <p>
          We work to keep {BRAND.name} running but provide it &ldquo;as is&rdquo;, without warranties. To the extent the law
          allows, we aren&apos;t liable for indirect losses arising from its use.
        </p>
      </section>

      <section>
        <h2>Changes and contact</h2>
        <p>
          We may update these terms and will change the date above when we do. Questions? <ContactLine email={SITE.supportEmail} />.
        </p>
      </section>
    </LegalPage>
  );
}
