"use client";

import { useRouter } from "next/navigation";
import type { ReactNode } from "react";

export function BackButton({ href, label = "Back" }: { href?: string; label?: string }) {
  const router = useRouter();
  return (
    <button
      type="button"
      onClick={() => (href ? router.push(href) : router.back())}
      aria-label={label}
      className="flex h-11 w-11 items-center justify-center rounded-full bg-white text-navy-900 transition hover:bg-mist-100"
    >
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden>
        <path d="M15 5l-7 7 7 7" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    </button>
  );
}

export function PageHeader({
  title,
  subtitle,
  back,
  right,
}: {
  title: ReactNode;
  subtitle?: ReactNode;
  back?: string | true;
  right?: ReactNode;
}) {
  return (
    <header className="mb-6 animate-fade-up">
      {back || right ? (
        <div className="mb-5 flex items-center justify-between">
          {back ? <BackButton href={back === true ? undefined : back} /> : <span />}
          {right}
        </div>
      ) : null}
      <h1 className="font-display text-[2rem] font-bold leading-[1.1] tracking-tight text-white text-balance">{title}</h1>
      {subtitle ? <p className="mt-2 text-mist-400">{subtitle}</p> : null}
    </header>
  );
}
