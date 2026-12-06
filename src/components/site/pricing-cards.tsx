import "server-only";
import Link from "next/link";
import { buttonClass } from "@/components/ui/button";
import { PLAN_LIMITS, type PlanId } from "@/config/plans";
import { PLANS, type Plan } from "@/config/pricing";
import { serverEnv } from "@/server/env";
import { dodoConfigured } from "@/server/payments/dodo";

function limitLine(id: PlanId): string {
  const l = PLAN_LIMITS[id];
  const n = l.window.sessions;
  return `${n} practice call${n === 1 ? "" : "s"} every ${serverEnv.limits.windowHours} hours (up to ${l.weeklySessions} a week)`;
}

function features(plan: Plan): string[] {
  return plan.id === "free" || plan.id === "sprint" ? [limitLine(plan.id), ...plan.features] : plan.features;
}

/** Plan cards. Usage limits are read from the plan config and server env so the page never overstates them. */
export function PricingCards({ compact = false }: { compact?: boolean }) {
  // Sprint is sold through Dodo; it shows as available once checkout is configured.
  const live = dodoConfigured();
  const all = PLANS.map((p): Plan =>
    p.id === "sprint" && live ? { ...p, status: "live", cta: { label: "Get Sprint", href: "/upgrade" } } : p,
  );
  const plans = compact ? all.filter((p) => p.id !== "campus") : all;
  return (
    <div className={`grid gap-5 ${compact ? "lg:grid-cols-3" : "md:grid-cols-2 xl:grid-cols-4"}`}>
      {plans.map((p) => (
        <div
          key={p.id}
          className={`relative flex flex-col rounded-[var(--radius-card)] p-7 ${
            p.highlight ? "bg-lime-400 text-navy-900" : "bg-navy-850 text-white ring-1 ring-navy-700"
          }`}
        >
          <div className="flex items-center justify-between gap-3">
            <h3 className="font-display text-xl font-bold">{p.name}</h3>
            {p.status === "coming_soon" ? (
              <span
                className={`shrink-0 whitespace-nowrap rounded-full px-2.5 py-1 text-[11px] font-bold uppercase tracking-wide ${
                  p.highlight ? "bg-navy-900 text-lime-400" : "bg-navy-700 text-mist-100"
                }`}
              >
                Coming soon
              </span>
            ) : (
              <span className="rounded-full bg-lime-400/15 px-2.5 py-1 text-[11px] font-bold uppercase tracking-wide text-lime-400">
                Available now
              </span>
            )}
          </div>
          <p className={`mt-2 text-sm ${p.highlight ? "text-navy-700" : "text-mist-400"}`}>{p.pitch}</p>
          <p className="mt-6 flex items-baseline gap-1.5">
            <span className="font-display text-4xl font-extrabold">{p.price ?? "Custom"}</span>
            <span className={`text-sm ${p.highlight ? "text-navy-700" : "text-mist-400"}`}>/ {p.period}</span>
          </p>
          <ul className="mt-6 flex-1 space-y-2.5 text-sm">
            {features(p).map((f) => (
              <li key={f} className="flex gap-2.5">
                <svg
                  width="18"
                  height="18"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke={p.highlight ? "var(--color-navy-900)" : "var(--color-lime-400)"}
                  strokeWidth="3"
                  className="mt-0.5 shrink-0"
                  aria-hidden
                >
                  <path d="M5 12l5 5 9-10" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
                <span className={p.highlight ? "text-navy-900" : "text-mist-100"}>{f}</span>
              </li>
            ))}
          </ul>
          <Link
            href={p.cta.href}
            className={buttonClass(p.highlight ? "secondary" : p.status === "live" ? "primary" : "secondary", "md", "mt-8 w-full")}
          >
            {p.cta.label}
          </Link>
        </div>
      ))}
    </div>
  );
}
