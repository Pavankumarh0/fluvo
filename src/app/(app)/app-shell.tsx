"use client";

import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import { BottomNav } from "@/components/bottom-nav";
import { RequireAuth } from "@/components/guards";

export function AppShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  // The practice room is a focused, full-screen experience.
  const focused = /^\/practice\/(?!new)/.test(pathname);
  return (
    <RequireAuth>
      <main
        id="main"
        className={`mx-auto min-h-dvh max-w-lg px-5 pt-[max(1.25rem,env(safe-area-inset-top))] ${focused ? "pb-8" : "pb-32"}`}
      >
        {children}
      </main>
      {focused ? null : <BottomNav />}
    </RequireAuth>
  );
}
