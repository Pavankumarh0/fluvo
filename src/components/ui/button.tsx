import Link from "next/link";
import type { ComponentProps, ReactNode } from "react";
import { Spinner } from "./states";

type Variant = "primary" | "secondary" | "ghost" | "danger" | "light";
type Size = "md" | "lg";

const base =
  "inline-flex items-center justify-center gap-2 rounded-full font-display font-semibold transition-all duration-200 disabled:cursor-not-allowed disabled:opacity-50 active:scale-[0.98] select-none";

const variants: Record<Variant, string> = {
  primary: "bg-lime-400 text-navy-900 hover:bg-lime-300 shadow-[0_10px_30px_-10px_rgb(199_255_38/0.6)]",
  secondary: "bg-navy-800 text-white ring-1 ring-inset ring-navy-600 hover:bg-navy-700",
  ghost: "text-mist-100 hover:bg-navy-800",
  danger: "bg-danger/10 text-danger ring-1 ring-inset ring-danger/40 hover:bg-danger/20",
  light: "bg-white text-navy-900 hover:bg-mist-100",
};

const sizes: Record<Size, string> = {
  md: "h-11 px-5 text-sm",
  lg: "h-14 px-7 text-base",
};

export function buttonClass(variant: Variant = "primary", size: Size = "md", extra = "") {
  return `${base} ${variants[variant]} ${sizes[size]} ${extra}`;
}

export function Button({
  variant = "primary",
  size = "md",
  loading = false,
  className = "",
  children,
  disabled,
  ...rest
}: ComponentProps<"button"> & { variant?: Variant; size?: Size; loading?: boolean }) {
  return (
    <button
      type="button"
      className={buttonClass(variant, size, className)}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      {...rest}
    >
      {loading ? <Spinner size={18} /> : null}
      {children}
    </button>
  );
}

export function ButtonLink({
  href,
  variant = "primary",
  size = "md",
  className = "",
  children,
}: {
  href: string;
  variant?: Variant;
  size?: Size;
  className?: string;
  children: ReactNode;
}) {
  return (
    <Link href={href} className={buttonClass(variant, size, className)}>
      {children}
    </Link>
  );
}
