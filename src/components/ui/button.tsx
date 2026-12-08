import Link from "next/link";
import { ArrowRight, LoaderCircle } from "lucide-react";
import type { ComponentProps, ReactNode } from "react";
import { cn } from "@/lib/utils/cn";

export type ButtonVariant = "primary" | "ghost" | "accent" | "glass" | "outline" | "subtle" | "danger";
export type ButtonSize = "sm" | "md" | "lg" | "icon";

const base =
  "group relative inline-flex select-none items-center justify-center gap-2.5 whitespace-nowrap rounded-full border font-sans transition-all duration-300 ease-soft focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent disabled:pointer-events-none disabled:opacity-50 active:scale-[0.98]";

const variants: Record<ButtonVariant, string> = {
  primary: "border-hairline bg-deep text-white hover:bg-deep-hover hover:scale-[1.04]",
  ghost:
    "border-deep/25 bg-white/50 text-ink backdrop-blur-sm hover:bg-white hover:scale-[1.04]",
  accent: "border-transparent bg-accent text-ink hover:bg-accent-hover hover:scale-[1.04]",
  glass: "border-white/10 bg-white/10 text-white hover:bg-white/20 hover:scale-[1.04]",
  outline: "border-hairline bg-transparent text-ink-70 hover:bg-deep hover:text-white",
  subtle: "border-transparent bg-transparent text-ink-70 hover:bg-black/5 hover:text-ink",
  danger: "border-transparent bg-transparent text-error hover:bg-error/5",
};

const sizes: Record<ButtonSize, string> = {
  sm: "h-10 px-5 text-[15px]",
  md: "h-12 px-6 text-base font-light",
  lg: "h-14 px-7 text-lg font-light",
  icon: "size-11 p-0",
};

export function buttonStyles({
  variant = "primary",
  size = "md",
  className,
}: { variant?: ButtonVariant; size?: ButtonSize; className?: string } = {}) {
  return cn(base, variants[variant], sizes[size], className);
}

type CommonProps = {
  variant?: ButtonVariant;
  size?: ButtonSize;
  /** Show a → arrow that nudges right on hover. */
  arrow?: boolean;
  icon?: ReactNode;
};

function Inner({ children, arrow, icon, loading }: { children?: ReactNode; arrow?: boolean; icon?: ReactNode; loading?: boolean }) {
  return (
    <>
      {loading ? <LoaderCircle className="size-4 animate-spin" aria-hidden /> : icon}
      {children}
      {arrow ? (
        <ArrowRight
          className="size-4 transition-transform duration-300 ease-soft group-hover:translate-x-1"
          aria-hidden
        />
      ) : null}
    </>
  );
}

export function Button({
  variant,
  size,
  arrow,
  icon,
  loading,
  className,
  children,
  disabled,
  type = "button",
  ...props
}: ComponentProps<"button"> & CommonProps & { loading?: boolean }) {
  return (
    <button
      type={type}
      className={buttonStyles({ variant, size, className })}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      {...props}
    >
      <Inner arrow={arrow} icon={icon} loading={loading}>
        {children}
      </Inner>
    </button>
  );
}

export function ButtonLink({
  variant,
  size,
  arrow,
  icon,
  className,
  children,
  ...props
}: ComponentProps<typeof Link> & CommonProps) {
  return (
    <Link className={buttonStyles({ variant, size, className })} {...props}>
      <Inner arrow={arrow} icon={icon}>
        {children}
      </Inner>
    </Link>
  );
}
