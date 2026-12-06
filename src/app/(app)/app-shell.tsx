"use client";

import { usePathname } from "next/navigation";
import { useEffect, type ReactNode } from "react";
import { BottomNav } from "@/components/bottom-nav";
import { RequireAuth } from "@/components/guards";
import { SideNav } from "@/components/side-nav";
import { REF_STORAGE_KEY } from "@/config/referral";
import { api } from "@/lib/api-client";

/** Claims an invite code saved before sign-up (once), then forgets it. */
function ReferralClaimer() {
  useEffect(() => {
    let code: string | null = null;
    try {
      code = localStorage.getItem(REF_STORAGE_KEY);
    } catch {
      return;
    }
    if (!code) return;
    void api
      .send<{ result: string }>("/api/referrals/claim", "POST", { code })
      .then(({ result }) => {
        // Keep the code only if the profile wasn't ready yet; every other answer is final.
        if (result !== "not_ready") localStorage.removeItem(REF_STORAGE_KEY);
      })
      .catch(() => {});
  }, []);
  return null;
}

export function AppShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  // The practice room is a focused, full-screen experience.
  const focused = /^\/practice\/(?!new)/.test(pathname);
  return (
    <RequireAuth>
      <ReferralClaimer />
      {focused ? null : <SideNav />}
      <div className={focused ? "" : "md:pl-64"}>
        <main
          id="main"
          className={`mx-auto min-h-dvh px-5 pt-[max(1.25rem,env(safe-area-inset-top))] ${
            focused ? "max-w-lg pb-8 md:max-w-2xl md:pt-10" : "max-w-lg pb-32 md:max-w-3xl md:px-10 md:pb-16 md:pt-10 xl:max-w-6xl"
          }`}
        >
          {children}
        </main>
      </div>
      {focused ? null : <BottomNav />}
    </RequireAuth>
  );
}
