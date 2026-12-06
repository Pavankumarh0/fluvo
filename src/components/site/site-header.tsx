import Link from "next/link";
import { Logo } from "@/components/brand/logo";
import { buttonClass } from "@/components/ui/button";

const NAV = [
  { href: "/#how-it-works", label: "How it works" },
  { href: "/interview-practice", label: "Interview questions" },
  { href: "/pricing", label: "Pricing" },
  { href: "/for-colleges", label: "For colleges" },
];

export function SiteHeader() {
  return (
    <header className="sticky top-0 z-40 border-b border-navy-800/80 bg-navy-900/85 backdrop-blur-md">
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-3 focus:rounded-full focus:bg-lime-400 focus:px-4 focus:py-2 focus:text-navy-900"
      >
        Skip to content
      </a>
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-6 px-5">
        <Link href="/" aria-label="Home">
          <Logo size={26} />
        </Link>
        <nav aria-label="Main" className="hidden items-center gap-7 text-sm font-medium text-mist-300 md:flex">
          {NAV.map((n) => (
            <Link key={n.href} href={n.href} className="transition-colors hover:text-white">
              {n.label}
            </Link>
          ))}
        </nav>
        <div className="flex items-center gap-2">
          <Link href="/signin" className="hidden px-3 text-sm font-semibold text-mist-100 hover:text-white sm:inline">
            Sign in
          </Link>
          <Link href="/signin" className={buttonClass("primary", "md", "h-10 px-4")}>
            Start free
          </Link>
          <details className="relative md:hidden [&_summary::-webkit-details-marker]:hidden">
            <summary
              className="grid size-10 cursor-pointer list-none place-items-center rounded-full ring-1 ring-navy-700"
              aria-label="Menu"
            >
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
                <path d="M4 7h16M4 12h16M4 17h16" strokeLinecap="round" />
              </svg>
            </summary>
            <nav
              aria-label="Mobile"
              className="absolute right-0 top-12 w-56 rounded-2xl bg-navy-850 p-2 shadow-2xl ring-1 ring-navy-700"
            >
              {[...NAV, { href: "/signin", label: "Sign in" }].map((n) => (
                <Link key={n.href + n.label} href={n.href} className="block rounded-xl px-4 py-3 text-sm text-mist-100 hover:bg-navy-800">
                  {n.label}
                </Link>
              ))}
            </nav>
          </details>
        </div>
      </div>
    </header>
  );
}
