"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { useAuth } from "@/components/auth-provider";
import { LogoMark } from "@/components/brand/logo";
import { BRAND } from "@/config/brand";

/** Splash: brief brand moment while auth state resolves, then routes onward. */
export function Splash() {
  const { configured, initialising, user, profile, profileError } = useAuth();
  const router = useRouter();
  const [minTimeDone, setMinTimeDone] = useState(false);

  useEffect(() => {
    const t = setTimeout(() => setMinTimeDone(true), 1100);
    return () => clearTimeout(t);
  }, []);

  useEffect(() => {
    if (!minTimeDone) return;
    if (!configured) return router.replace("/welcome");
    if (initialising) return;
    if (!user) return router.replace("/welcome");
    if (profile) router.replace(profile.onboarded ? "/home" : "/onboarding");
    else if (profileError) router.replace("/home"); // guard there shows a retryable error
  }, [minTimeDone, configured, initialising, user, profile, profileError, router]);

  return (
    <main className="bg-grid relative flex min-h-dvh flex-col items-center justify-center overflow-hidden">
      <svg className="pointer-events-none absolute inset-0 h-full w-full opacity-60" aria-hidden>
        <line x1="0" y1="100%" x2="100%" y2="0" stroke="rgb(199 255 38 / 0.15)" strokeWidth="1" strokeDasharray="400" className="animate-draw" />
        <line x1="0" y1="0" x2="100%" y2="100%" stroke="rgb(199 255 38 / 0.1)" strokeWidth="1" strokeDasharray="400" className="animate-draw" />
      </svg>
      <div className="animate-fade-up flex flex-col items-center">
        <div className="relative">
          <span className="absolute inset-0 rounded-[2rem] bg-lime-400/30 animate-pulse-ring" aria-hidden />
          <div className="relative flex h-28 w-28 items-center justify-center rounded-[2rem] bg-navy-800 ring-1 ring-lime-400/30">
            <LogoMark size={76} title={BRAND.name} />
          </div>
        </div>
        <p className="mt-8 font-display text-4xl font-extrabold uppercase italic tracking-tight text-white">{BRAND.name}</p>
        <p className="mt-2 text-mist-400">{BRAND.tagline}</p>
      </div>
    </main>
  );
}
