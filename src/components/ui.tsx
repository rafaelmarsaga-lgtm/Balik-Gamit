import Link from "next/link";
import type { ComponentProps, ReactNode } from "react";

export function cx(...classes: (string | false | null | undefined)[]) {
  return classes.filter(Boolean).join(" ");
}

const buttonBase =
  "inline-flex items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-60 min-h-11";

export const buttonStyles = {
  primary: cx(buttonBase, "bg-brand-600 text-white hover:bg-brand-700"),
  secondary: cx(buttonBase, "border border-stone-300 bg-white text-ink hover:bg-stone-50"),
  danger: cx(buttonBase, "bg-red-600 text-white hover:bg-red-700"),
  ghost: cx(buttonBase, "text-brand-700 hover:bg-brand-50"),
};

export function ButtonLink({
  variant = "primary",
  className,
  ...props
}: ComponentProps<typeof Link> & { variant?: keyof typeof buttonStyles }) {
  return <Link className={cx(buttonStyles[variant], className)} {...props} />;
}

export function Card({ className, ...props }: ComponentProps<"div">) {
  return (
    <div
      className={cx("rounded-2xl border border-stone-200 bg-white p-4 shadow-sm sm:p-5", className)}
      {...props}
    />
  );
}

export function PageHeader({
  title,
  subtitle,
  action,
}: {
  title: string;
  subtitle?: ReactNode;
  action?: ReactNode;
}) {
  return (
    <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-brand-900 sm:text-3xl">{title}</h1>
        {subtitle && <p className="mt-1 text-sm text-stone-600">{subtitle}</p>}
      </div>
      {action}
    </div>
  );
}

const badgeTones = {
  green: "bg-brand-100 text-brand-700",
  yellow: "bg-sun-100 text-sun-700",
  gray: "bg-stone-100 text-stone-700",
  red: "bg-red-100 text-red-700",
  blue: "bg-sky-100 text-sky-800",
};

export function Badge({
  tone = "gray",
  children,
}: {
  tone?: keyof typeof badgeTones;
  children: ReactNode;
}) {
  return (
    <span
      className={cx(
        "inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold whitespace-nowrap",
        badgeTones[tone],
      )}
    >
      {children}
    </span>
  );
}

export function Label({
  htmlFor,
  children,
  hint,
}: {
  htmlFor: string;
  children: ReactNode;
  hint?: string;
}) {
  return (
    <label htmlFor={htmlFor} className="mb-1 block text-sm font-semibold text-stone-800">
      {children}
      {hint && <span className="ml-1 font-normal text-stone-500">{hint}</span>}
    </label>
  );
}

const inputBase =
  "block w-full rounded-xl border border-stone-300 bg-white px-3 py-2.5 text-base text-ink placeholder:text-stone-400 focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-200 sm:text-sm";

export function Input(props: ComponentProps<"input">) {
  return <input {...props} className={cx(inputBase, props.className)} />;
}

export function Textarea(props: ComponentProps<"textarea">) {
  return <textarea rows={3} {...props} className={cx(inputBase, props.className)} />;
}

export function Select(props: ComponentProps<"select">) {
  return <select {...props} className={cx(inputBase, props.className)} />;
}

export function FieldRow({ children }: { children: ReactNode }) {
  return <div className="grid gap-4 sm:grid-cols-2">{children}</div>;
}

export function EmptyState({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <div className="rounded-2xl border border-dashed border-stone-300 bg-white/60 p-8 text-center">
      <p className="font-semibold text-stone-800">{title}</p>
      {children && <div className="mt-1 text-sm text-stone-600">{children}</div>}
    </div>
  );
}

export function ConsentNotice() {
  return (
    <p className="rounded-xl bg-brand-50 p-3 text-xs leading-relaxed text-brand-900">
      <strong>Privacy notice (RA 10173):</strong> BalikGamit collects only the details needed to
      return lost items. Personal details are visible only to SDSD staff, are never posted
      publicly, and are removed from released records after one semester. By submitting, you agree
      to this use.
    </p>
  );
}

export function AiLabel() {
  return <Badge tone="blue">AI suggestion – staff will verify</Badge>;
}
