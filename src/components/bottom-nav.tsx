"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

export const NAV_ICONS = {
  home: <path d="M4 11.5 12 5l8 6.5V20a1 1 0 0 1-1 1h-4.5v-6h-5v6H5a1 1 0 0 1-1-1z" />,
  history: (
    <>
      <circle cx="12" cy="12" r="8.5" />
      <path d="M12 7.5V12l3 2" />
    </>
  ),
  progress: <path d="M4 19h16M7 16V11M12 16V6M17 16v-3" />,
  profile: (
    <>
      <circle cx="12" cy="8.5" r="3.8" />
      <path d="M4.5 20c1.3-3.6 4.2-5.2 7.5-5.2s6.2 1.6 7.5 5.2" />
    </>
  ),
};

export const NAV_ITEMS = [
  { href: "/home", label: "Home", icon: NAV_ICONS.home },
  { href: "/history", label: "History", icon: NAV_ICONS.history },
  { href: "/progress", label: "Progress", icon: NAV_ICONS.progress },
  { href: "/profile", label: "Profile", icon: NAV_ICONS.profile },
] as const;

function NavItem({ href, label, icon, active }: { href: string; label: string; icon: React.ReactNode; active: boolean }) {
  return (
    <Link
      href={href}
      aria-current={active ? "page" : undefined}
      className={`flex flex-1 flex-col items-center gap-1 py-2 text-[11px] font-semibold transition ${
        active ? "text-lime-400" : "text-mist-400 hover:text-white"
      }`}
    >
      <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
        {icon}
      </svg>
      {label}
    </Link>
  );
}

export function BottomNav() {
  const pathname = usePathname();
  const isActive = (href: string) => pathname === href || pathname.startsWith(`${href}/`);
  return (
    <nav
      aria-label="Main"
      className="fixed inset-x-0 bottom-0 z-30 border-t md:hidden border-navy-700 bg-navy-900/90 pb-[env(safe-area-inset-bottom)] backdrop-blur-lg"
    >
      <div className="mx-auto flex max-w-lg items-end px-2">
        <NavItem {...NAV_ITEMS[0]} active={isActive(NAV_ITEMS[0].href)} />
        <NavItem {...NAV_ITEMS[1]} active={isActive(NAV_ITEMS[1].href)} />
        <div className="flex flex-1 justify-center">
          <Link
            href="/practice/new"
            aria-label="Start practice"
            className="-mt-7 flex h-16 w-16 items-center justify-center rounded-[1.4rem] bg-lime-400 text-navy-900 shadow-[0_12px_30px_-8px_rgb(199_255_38/0.7)] transition hover:-translate-y-0.5 hover:bg-lime-300"
          >
            <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden>
              <rect x="9" y="3" width="6" height="11" rx="3" fill="currentColor" />
              <path d="M5.5 11a6.5 6.5 0 0 0 13 0M12 17.5V21" />
            </svg>
          </Link>
        </div>
        <NavItem {...NAV_ITEMS[2]} active={isActive(NAV_ITEMS[2].href)} />
        <NavItem {...NAV_ITEMS[3]} active={isActive(NAV_ITEMS[3].href)} />
      </div>
    </nav>
  );
}
