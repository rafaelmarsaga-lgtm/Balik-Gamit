import Link from "next/link";
import { getProfile } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { logOut } from "@/app/auth/actions";
import { ROLE_LABEL } from "@/lib/types";
import { buttonStyles, cx } from "./ui";

type NavLink = { href: string; label: string };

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
    links.push({ href: "/my-reports", label: unread ? `My reports (${unread})` : "My reports" });
    if (profile.role === "guard") links.push({ href: "/guard", label: "Guard log" });
    if (profile.role === "staff" || profile.role === "admin") {
      links.push({ href: "/staff", label: "Staff desk" });
      links.push({ href: "/staff/matches", label: "Matches" });
      links.push({ href: "/reports", label: "Reports" });
    }
    if (profile.role === "admin") links.push({ href: "/admin", label: "Admin" });
  }

  return (
    <header className="sticky top-0 z-20 border-b border-stone-200 bg-white/95 backdrop-blur">
      <div className="mx-auto flex max-w-5xl items-center justify-between gap-3 px-4 py-3">
        <Link href="/" className="flex items-center gap-2" aria-label="BalikGamit home">
          <span className="grid size-9 place-items-center rounded-xl bg-brand-600 text-lg font-black text-white">
            B
          </span>
          <span className="leading-tight">
            <span className="block text-lg font-extrabold tracking-tight text-brand-900">BalikGamit</span>
            <span className="block text-[11px] text-stone-500">DNSC Lost &amp; Found</span>
          </span>
        </Link>
        {profile ? (
          <div className="flex items-center gap-2">
            <Link href="/profile" className="hidden text-right text-xs sm:block">
              <span className="block font-semibold text-stone-800">{profile.full_name ?? profile.email}</span>
              <span className="text-stone-500">{ROLE_LABEL[profile.role]}</span>
            </Link>
            <form action={logOut}>
              <button className={cx(buttonStyles.secondary, "min-h-9 px-3 py-1.5")}>Log out</button>
            </form>
          </div>
        ) : (
          <Link href="/login" className={cx(buttonStyles.primary, "min-h-9 px-3 py-1.5")}>
            Log in
          </Link>
        )}
      </div>
      <nav aria-label="Main" className="mx-auto max-w-5xl overflow-x-auto px-4 pb-2">
        <ul className="flex gap-1 text-sm whitespace-nowrap">
          {links.map((l) => (
            <li key={l.href}>
              <Link
                href={l.href}
                className="block rounded-lg px-3 py-1.5 font-medium text-stone-700 hover:bg-brand-50 hover:text-brand-700"
              >
                {l.label}
              </Link>
            </li>
          ))}
          {profile && (
            <li className="sm:hidden">
              <Link href="/profile" className="block rounded-lg px-3 py-1.5 font-medium text-stone-700">
                Profile
              </Link>
            </li>
          )}
        </ul>
      </nav>
    </header>
  );
}
