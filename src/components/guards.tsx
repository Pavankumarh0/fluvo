"use client";

import { usePathname, useRouter } from "next/navigation";
import { useEffect, type ReactNode } from "react";
import { useAuth } from "./auth-provider";
import { ErrorState, LoadingScreen } from "./ui/states";

/**
 * Client-side routing guard. Real authorisation happens on the server: every
 * API route verifies the Firebase ID token.
 */
export function RequireAuth({ children, requireOnboarded = true }: { children: ReactNode; requireOnboarded?: boolean }) {
  const { configured, user, initialising, profile, profileError, refreshProfile } = useAuth();
  const router = useRouter();
  const pathname = usePathname();

  useEffect(() => {
    if (!configured) router.replace("/welcome");
    else if (!initialising && !user) router.replace(`/signin?next=${encodeURIComponent(pathname)}`);
    else if (!initialising && requireOnboarded && profile && !profile.onboarded) router.replace("/onboarding");
  }, [configured, initialising, user, profile, requireOnboarded, router, pathname]);

  if (profileError && !profile) {
    return (
      <div className="mx-auto max-w-md px-5 py-16">
        <ErrorState title="We couldn't load your profile" message={profileError} onRetry={() => void refreshProfile()} />
      </div>
    );
  }
  if (!configured || initialising || !user || !profile || (requireOnboarded && !profile.onboarded)) {
    return <LoadingScreen label="Getting things ready" />;
  }
  return <>{children}</>;
}
