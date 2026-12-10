"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cx } from "./ui";

export type NavLink = { href: string; label: string; badge?: number };

/** Main navigation: highlights the current page and shows unread counts. */
export function NavLinks({ links }: { links: NavLink[] }) {
  const pathname = usePathname();
  const isActive = (href: string) =>
    href === "/" ? pathname === "/" : pathname === href || pathname.startsWith(href + "/");

  return (
    <ul className="flex gap-1 text-sm whitespace-nowrap">
      {links.map((l) => {
        const active = isActive(l.href);
        return (
          <li key={l.href}>
            <Link
              href={l.href}
              aria-current={active ? "page" : undefined}
              className={cx(
                "relative block rounded-full px-3.5 py-1.5 font-semibold transition-colors",
                active
                  ? "bg-brand-600 text-white"
                  : "text-brand-900/70 hover:bg-brand-900/[0.06] hover:text-brand-900",
              )}
            >
              {l.label}
              {!!l.badge && <Badge count={l.badge} />}
            </Link>
          </li>
        );
      })}
    </ul>
  );
}

export function Badge({ count, className }: { count: number; className?: string }) {
  return (
    <span
      className={cx(
        "absolute -top-1.5 -right-1.5 grid h-5 min-w-5 animate-badge-pop place-items-center rounded-full bg-alert px-1 text-[11px] leading-none font-bold text-white ring-2 ring-white",
        className,
      )}
      aria-label={`${count} unread`}
    >
      {count > 9 ? "9+" : count}
    </span>
  );
}
