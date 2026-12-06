"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useAuth } from "./auth-provider";
import { Logo } from "./brand/logo";
import { NAV_ITEMS } from "./bottom-nav";

/** Desktop navigation: a fixed left sidebar (phones use the bottom tab bar instead). */
export function SideNav() {
  const pathname = usePathname();
  const { profile, user } = useAuth();
  const name = profile?.displayName ?? user?.displayName ?? "You";
  const isActive = (href: string) => pathname === href || pathname.startsWith(`${href}/`);

  return (
    <aside
      aria-label="Sidebar"
      className="fixed inset-y-0 left-0 z-30 hidden w-64 flex-col border-r border-navy-700 bg-navy-900/95 px-4 py-6 md:flex"
    >
      <Link href="/home" className="mb-8 px-3" aria-label="Home">
        <Logo size={30} />
      </Link>

      <Link
        href="/practice/new"
        className="mb-6 flex h-12 items-center justify-center gap-2 rounded-2xl bg-lime-400 font-display font-semibold text-navy-900 shadow-[0_12px_30px_-12px_rgb(199_255_38/0.7)] transition hover:bg-lime-300"
      >
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden>
          <rect x="9" y="3" width="6" height="11" rx="3" fill="currentColor" />
          <path d="M5.5 11a6.5 6.5 0 0 0 13 0M12 17.5V21" />
        </svg>
        Start practice
      </Link>

      <nav aria-label="Main" className="flex flex-col gap-1">
        {NAV_ITEMS.map((item) => {
          const active = isActive(item.href);
          return (
            <Link
              key={item.href}
              href={item.href}
              aria-current={active ? "page" : undefined}
              className={`flex h-11 items-center gap-3 rounded-xl px-3 text-[15px] font-semibold transition ${
                active ? "bg-navy-800 text-lime-400 ring-1 ring-navy-600" : "text-mist-300 hover:bg-navy-850 hover:text-white"
              }`}
            >
              <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                {item.icon}
              </svg>
              {item.label}
            </Link>
          );
        })}
      </nav>

      <div className="mt-auto space-y-3">
        <Link
          href="/profile"
          className="flex items-center gap-3 rounded-2xl bg-navy-850 p-3 ring-1 ring-navy-700 hover:ring-navy-500"
        >
          <span className="flex h-9 w-9 items-center justify-center rounded-full bg-lime-400 font-display font-extrabold text-navy-900" aria-hidden>
            {name.slice(0, 1).toUpperCase()}
          </span>
          <span className="min-w-0 flex-1">
            <span className="block truncate text-sm font-semibold text-white">{name}</span>
            <span className="block text-xs text-mist-400">Invite friends · free calls</span>
          </span>
        </Link>
        <Link
          href="/upgrade"
          aria-current={isActive("/upgrade") ? "page" : undefined}
          className="btn-sheen flex items-center justify-between rounded-2xl bg-gradient-to-r from-lime-400/15 to-transparent px-3 py-2.5 ring-1 ring-lime-400/30 transition hover:ring-lime-400/60"
        >
          <span>
            <span className="block text-sm font-bold text-lime-300">Upgrade</span>
            <span className="block text-xs text-mist-400">Plans &amp; usage limits</span>
          </span>
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="var(--color-lime-400)" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
            <path d="M12 19V5M5 12l7-7 7 7" />
          </svg>
        </Link>
      </div>
    </aside>
  );
}
