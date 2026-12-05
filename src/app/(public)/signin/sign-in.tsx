"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState, type FormEvent } from "react";
import { authErrorMessage, useAuth } from "@/components/auth-provider";
import { Logo } from "@/components/brand/logo";
import { SetupNotice } from "@/components/setup-notice";
import { Button } from "@/components/ui/button";
import { BackButton } from "@/components/ui/page-header";
import { InlineError, Spinner } from "@/components/ui/states";

type Mode = "signin" | "signup" | "reset";

function safeNext(): string {
  if (typeof window === "undefined") return "/home";
  const next = new URLSearchParams(window.location.search).get("next");
  return next && next.startsWith("/") && !next.startsWith("//") ? next : "/home";
}

const inputClass =
  "h-13 w-full rounded-2xl border border-navy-600 bg-navy-850 px-4 py-3.5 text-white placeholder:text-mist-500 focus:border-lime-400 focus:outline-none";

export function SignIn() {
  const auth = useAuth();
  const router = useRouter();
  const [mode, setMode] = useState<Mode>("signin");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState<"google" | "email" | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  useEffect(() => {
    if (!auth.initialising && auth.user && auth.profile) {
      router.replace(auth.profile.onboarded ? safeNext() : "/onboarding");
    }
  }, [auth.initialising, auth.user, auth.profile, router]);

  async function google() {
    setError(null);
    setBusy("google");
    try {
      await auth.signInWithGoogle();
    } catch (err) {
      setError(authErrorMessage(err));
    } finally {
      setBusy(null);
    }
  }

  async function submit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setNotice(null);
    setBusy("email");
    try {
      if (mode === "signin") await auth.signInWithEmail(email.trim(), password);
      else if (mode === "signup") await auth.signUpWithEmail(name.trim(), email.trim(), password);
      else {
        await auth.resetPassword(email.trim());
        setNotice("If an account exists for that email, a reset link is on its way.");
        setMode("signin");
      }
    } catch (err) {
      setError(authErrorMessage(err));
    } finally {
      setBusy(null);
    }
  }

  const titles: Record<Mode, string> = {
    signin: "Welcome back",
    signup: "Create your account",
    reset: "Reset your password",
  };

  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col px-6 pb-10 pt-[max(1.25rem,env(safe-area-inset-top))]">
      <div className="flex items-center justify-between">
        <BackButton href="/welcome" />
        <Logo size={22} />
      </div>

      <h1 className="mt-10 font-display text-[2.2rem] font-extrabold leading-tight tracking-tight text-white animate-fade-up">
        {titles[mode]}
      </h1>
      <p className="mt-2 text-mist-400">
        {mode === "reset" ? "We'll email you a link to set a new password." : "Your practice history stays private to you."}
      </p>

      {!auth.configured ? (
        <div className="mt-8">
          <SetupNotice />
        </div>
      ) : auth.user && !auth.profile ? (
        // Signed in with Firebase, but the server profile hasn't loaded (yet).
        <div className="mt-8 space-y-4" aria-live="polite">
          {auth.profileError ? (
            <>
              <InlineError message={`You're signed in, but we couldn't load your profile: ${auth.profileError}`} />
              <div className="grid grid-cols-2 gap-3">
                <Button variant="secondary" onClick={() => void auth.signOut()}>Use another account</Button>
                <Button onClick={() => void auth.refreshProfile()}>Try again</Button>
              </div>
            </>
          ) : (
            <p className="flex items-center gap-3 text-mist-300">
              <Spinner size={18} /> Signing you in…
            </p>
          )}
        </div>
      ) : (
        <div className="mt-8 space-y-5">
          {mode !== "reset" ? (
            <>
              <Button variant="light" size="lg" className="w-full" onClick={google} loading={busy === "google"} disabled={busy !== null}>
                <svg width="20" height="20" viewBox="0 0 48 48" aria-hidden>
                  <path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z" />
                  <path fill="#FF3D00" d="m6.3 14.7 6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 7.9 3l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z" />
                  <path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-8l-6.5 5C9.5 39.6 16.2 44 24 44z" />
                  <path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z" />
                </svg>
                Continue with Google
              </Button>
              <div className="flex items-center gap-3 text-xs uppercase tracking-wider text-mist-500">
                <span className="h-px flex-1 bg-navy-700" />
                or with email
                <span className="h-px flex-1 bg-navy-700" />
              </div>
            </>
          ) : null}

          <form onSubmit={submit} className="space-y-3" noValidate>
            {mode === "signup" ? (
              <label className="block">
                <span className="mb-1.5 block text-sm font-semibold text-mist-100">First name</span>
                <input className={inputClass} value={name} onChange={(e) => setName(e.target.value)} autoComplete="given-name" required maxLength={40} />
              </label>
            ) : null}
            <label className="block">
              <span className="mb-1.5 block text-sm font-semibold text-mist-100">Email</span>
              <input className={inputClass} type="email" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" required />
            </label>
            {mode !== "reset" ? (
              <label className="block">
                <span className="mb-1.5 block text-sm font-semibold text-mist-100">Password</span>
                <input
                  className={inputClass}
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  autoComplete={mode === "signup" ? "new-password" : "current-password"}
                  minLength={6}
                  required
                />
              </label>
            ) : null}

            <InlineError message={error} />
            {notice ? <p className="rounded-2xl bg-lime-400/10 px-4 py-3 text-sm text-lime-300" role="status">{notice}</p> : null}

            <Button
              type="submit"
              size="lg"
              className="w-full"
              loading={busy === "email"}
              disabled={busy !== null || !email || (mode !== "reset" && password.length < 6) || (mode === "signup" && !name.trim())}
            >
              {mode === "signin" ? "Sign in" : mode === "signup" ? "Create account" : "Send reset link"}
            </Button>
          </form>

          <div className="flex flex-wrap justify-between gap-2 text-sm">
            {mode === "signin" ? (
              <>
                <button type="button" className="font-semibold text-lime-400 hover:underline" onClick={() => { setMode("signup"); setError(null); }}>
                  New here? Create an account
                </button>
                <button type="button" className="text-mist-400 hover:text-white" onClick={() => { setMode("reset"); setError(null); }}>
                  Forgot password?
                </button>
              </>
            ) : (
              <button type="button" className="font-semibold text-lime-400 hover:underline" onClick={() => { setMode("signin"); setError(null); }}>
                Already have an account? Sign in
              </button>
            )}
          </div>
        </div>
      )}
    </main>
  );
}
