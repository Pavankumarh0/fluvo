import type { ReactNode } from "react";
import { LogoMark } from "../brand/logo";

export function Spinner({ size = 20, className = "" }: { size?: number; className?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" className={`animate-spin ${className}`} aria-hidden>
      <circle cx="12" cy="12" r="9" stroke="currentColor" strokeOpacity="0.25" strokeWidth="3" fill="none" />
      <path d="M21 12a9 9 0 0 0-9-9" stroke="currentColor" strokeWidth="3" strokeLinecap="round" fill="none" />
    </svg>
  );
}

export function LoadingScreen({ label = "Loading" }: { label?: string }) {
  return (
    <div className="flex min-h-[60dvh] flex-col items-center justify-center gap-4" role="status" aria-live="polite">
      <LogoMark size={44} className="animate-pulse" />
      <p className="text-sm text-mist-400">{label}…</p>
    </div>
  );
}

export function SkeletonCard({ className = "" }: { className?: string }) {
  return <div className={`animate-pulse rounded-[var(--radius-card)] bg-navy-800/70 ${className}`} aria-hidden />;
}

export function ErrorState({
  title = "Something went wrong",
  message,
  onRetry,
  action,
}: {
  title?: string;
  message: string;
  onRetry?: () => void;
  action?: ReactNode;
}) {
  return (
    <div role="alert" className="rounded-[var(--radius-card)] border border-danger/30 bg-danger/5 p-6 text-center">
      <p className="font-display text-lg font-semibold text-white">{title}</p>
      <p className="mt-1 text-sm text-mist-300">{message}</p>
      <div className="mt-4 flex justify-center gap-3">
        {onRetry ? (
          <button
            type="button"
            onClick={onRetry}
            className="rounded-full bg-white px-5 py-2 font-display text-sm font-semibold text-navy-900 hover:bg-mist-100"
          >
            Try again
          </button>
        ) : null}
        {action}
      </div>
    </div>
  );
}

export function EmptyState({
  icon,
  title,
  message,
  action,
}: {
  icon?: ReactNode;
  title: string;
  message: string;
  action?: ReactNode;
}) {
  return (
    <div className="bg-grid rounded-[var(--radius-card)] border border-dashed border-navy-600 p-8 text-center">
      <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-navy-800 text-lime-400">
        {icon ?? <LogoMark size={28} />}
      </div>
      <p className="font-display text-lg font-semibold text-white">{title}</p>
      <p className="mx-auto mt-1 max-w-xs text-sm text-mist-400">{message}</p>
      {action ? <div className="mt-5">{action}</div> : null}
    </div>
  );
}

export function InlineError({ message }: { message: string | null }) {
  if (!message) return null;
  return (
    <p role="alert" className="rounded-2xl bg-danger/10 px-4 py-3 text-sm text-danger">
      {message}
    </p>
  );
}
