import Link from "next/link";
import { getProfile } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { logOut } from "@/app/auth/actions";
import { ROLE_LABEL } from "@/lib/types";
import { buttonStyles, cx } from "./ui";
import { Badge, NavLinks, type NavLink } from "./nav-links";

export async function Header() {
  const profile = await getProfile();
  let unread = 0;
  if (profile) {
    const supabase = await createClient();
    const { count } = await supabase
      .from("notifications")
      .select("id", { count: "exact", head: true })
      .eq("read", false);
    unread = count ?? 0;
  }

  const links: NavLink[] = [{ href: "/", label: "Found board" }];
  if (profile) {
    links.push({ href: "/lost/new", label: "Report lost" });
    links.push({ href: "/my-reports", label: "My reports", badge: unread });
    if (profile.role === "guard") links.push({ href: "/guard", label: "Guard log" });
    if (profile.role === "staff" || profile.role === "admin") {
      links.push({ href: "/staff", label: "Staff desk" });
      links.push({ href: "/staff/matches", label: "Matches" });
      links.push({ href: "/reports", label: "Reports" });
    }
    if (profile.role === "admin") links.push({ href: "/admin", label: "Admin" });
    links.push({ href: "/profile", label: "Profile" });
  }

  const initials = (profile?.full_name ?? profile?.email ?? "?")
    .split(/\s+/)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase())
    .join("");

  return (
    <header className="sticky top-0 z-30 border-b border-white/60 bg-white/65 shadow-[0_1px_0_rgb(10_51_32/0.06)] backdrop-blur-xl backdrop-saturate-150">
      <div className="mx-auto flex max-w-[1440px] items-center justify-between gap-3 px-4 pt-3 sm:px-6 lg:px-10">
        <Link href="/" className="group flex items-center gap-2.5" aria-label="BalikGamit home">
          <LogoTag />
          <span className="leading-tight">
            <span className="block text-lg font-extrabold tracking-tight text-brand-900">BalikGamit</span>
            <span className="block text-[11px] font-medium text-brand-900/55">DNSC Lost &amp; Found</span>
          </span>
        </Link>
        {profile ? (
          <div className="flex items-center gap-2 sm:gap-3">
            <Link
              href="/my-reports"
              className="relative grid size-10 place-items-center rounded-full text-brand-900 transition-colors hover:bg-brand-900/[0.06]"
              aria-label={unread ? `Alerts, ${unread} unread` : "Alerts"}
            >
              <BellIcon />
              {unread > 0 && <Badge count={unread} className="-top-0.5 -right-0.5" />}
            </Link>
            <Link href="/profile" className="hidden items-center gap-2 sm:flex">
              <span className="grid size-9 place-items-center rounded-full bg-brand-100 text-xs font-bold text-brand-700">
                {initials}
              </span>
              <span className="text-xs leading-tight">
                <span className="block font-semibold text-brand-900">{profile.full_name ?? profile.email}</span>
                <span className="text-brand-900/55">{ROLE_LABEL[profile.role]}</span>
              </span>
            </Link>
            <form action={logOut}>
              <button className={cx(buttonStyles.secondary, "min-h-9 px-3 py-1.5")}>Log out</button>
            </form>
          </div>
        ) : (
          <Link href="/login" className={cx(buttonStyles.primary, "min-h-9 px-4 py-1.5")}>
            Log in
          </Link>
        )}
      </div>
      <nav aria-label="Main" className="mx-auto max-w-[1440px] overflow-x-auto px-4 pt-2 pb-2.5 sm:px-6 lg:px-10">
        <NavLinks links={links} />
      </nav>
    </header>
  );
}

/** The logo is a small found-item tag. */
function LogoTag() {
  return (
    <svg viewBox="0 0 40 40" className="size-10 transition-transform duration-500 group-hover:-rotate-6" aria-hidden>
      <path d="M20 3 L35 14 V35 a2 2 0 0 1 -2 2 H7 a2 2 0 0 1 -2 -2 V14 Z" fill="#0f5a34" />
      <circle cx="20" cy="13" r="3.2" fill="#eef3ef" />
      <text x="20" y="31.5" textAnchor="middle" fontSize="14" fontWeight="800" fill="#f2c14e">B</text>
    </svg>
  );
}

function BellIcon() {
  return (
    <svg viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9" />
      <path d="M10.3 21a1.94 1.94 0 0 0 3.4 0" />
    </svg>
  );
}
