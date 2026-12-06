import type { ReactNode } from "react";

export function LegalPage({ title, updated, children }: { title: string; updated: string; children: ReactNode }) {
  return (
    <article className="mx-auto max-w-3xl px-5 py-16">
      <h1 className="font-display text-4xl font-extrabold tracking-tight text-white">{title}</h1>
      <p className="mt-3 text-sm text-mist-400">Last updated {updated}</p>
      <div className="mt-10 space-y-8 leading-relaxed text-mist-300 [&_a]:text-lime-400 [&_a]:underline [&_h2]:font-display [&_h2]:text-xl [&_h2]:font-bold [&_h2]:text-white [&_li]:mt-1.5 [&_section>*+*]:mt-3 [&_strong]:text-mist-100 [&_ul]:list-disc [&_ul]:pl-5">
        {children}
      </div>
    </article>
  );
}

export function ContactLine({ email }: { email: string | null }) {
  return email ? (
    <>
      email us at <a href={`mailto:${email}`}>{email}</a>
    </>
  ) : (
    <>contact us through the app</>
  );
}
