import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { supabaseConfigured } from "@/lib/supabase/env";
import { getProfile } from "@/lib/auth";
import { sortCategoryNames } from "@/lib/data";
import { buttonStyles, EmptyState, Input, Select, cx } from "@/components/ui";
import { FoundTag, type TagItem } from "@/components/found-tag";

export default async function PublicBoard({ searchParams }: PageProps<"/">) {
  const sp = await searchParams;
  const str = (k: string) => (typeof sp[k] === "string" ? (sp[k] as string).trim() : "");
  const q = str("q");
  const category = str("category");
  const from = str("from");
  const filtered = Boolean(q || category || from);

  let items: TagItem[] = [];
  let latest: TagItem[] = [];
  let total = 0;
  let categories: string[] = [];
  const profile = await getProfile();
  if (supabaseConfigured) {
    const supabase = await createClient();
    let query = supabase.from("public_board").select("*", { count: "exact" }).order("found_on", { ascending: false }).limit(60);
    if (category) query = query.eq("category", category);
    if (from) query = query.gte("found_on", from);
    if (q) {
      const safe = q.replace(/[%,()]/g, "");
      query = query.or(`public_summary.ilike.%${safe}%,place_found.ilike.%${safe}%,color.ilike.%${safe}%,category.ilike.%${safe}%`);
    }
    const [{ data, count }, { data: cats }, { data: recent }] = await Promise.all([
      query,
      supabase.from("categories").select("name").eq("is_school_id", false),
      supabase.from("public_board").select("*").order("found_on", { ascending: false }).limit(3),
    ]);
    items = (data as TagItem[]) ?? [];
    total = count ?? items.length;
    latest = (recent as TagItem[]) ?? [];
    categories = sortCategoryNames((cats ?? []).map((c) => c.name));
  }

  const tilts = ["-7deg", "4deg", "-2deg"];

  return (
    <div className="space-y-10">
      <section className="relative overflow-hidden rounded-[28px] bg-brand-600 text-white">
        {/* Soft light shapes; decorative only */}
        <div className="pointer-events-none absolute -top-24 -right-24 size-80 rounded-full bg-brand-500/50 blur-3xl" aria-hidden />
        <div className="pointer-events-none absolute -bottom-32 left-1/3 size-80 rounded-full bg-sun-400/20 blur-3xl" aria-hidden />

        <div className="relative grid items-center gap-8 p-6 sm:p-10 lg:grid-cols-[1.15fr_1fr] lg:p-14">
          <div className="max-w-xl">
            <p className="text-sm font-semibold text-brand-100">Davao del Norte State College lost and found</p>
            <h1 className="mt-3 text-4xl leading-[1.05] font-extrabold tracking-tight text-balance sm:text-5xl lg:text-6xl">
              Lost something on campus?
            </h1>
            <p className="mt-4 text-base leading-relaxed text-brand-100 sm:text-lg">
              Everything turned in at the guard house or the SDSD (OSDS) Office is logged here. Look for your item,
              or report it and we&apos;ll tell you when it turns up.
            </p>
            <div className="mt-7 flex flex-wrap gap-3">
              <Link href={profile ? "/lost/new" : "/signup"} className={cx(buttonStyles.sun, "px-5")}>
                Report a lost item
              </Link>
              <a
                href="#board"
                className="inline-flex min-h-11 items-center rounded-xl border border-white/30 bg-white/10 px-5 py-2.5 text-sm font-semibold text-white backdrop-blur-md transition-colors hover:bg-white/20"
              >
                Browse {total || ""} found items
              </a>
            </div>
          </div>

          {/* The page's one entrance moment: the latest tags drop onto their hooks. */}
          {latest.length > 0 && (
            <div className="relative hidden h-80 lg:block" aria-hidden>
              <div className="absolute inset-x-6 top-2 h-1.5 rounded-full bg-white/25" />
              {latest.map((it, i) => (
                <div
                  key={it.id}
                  className="tag-shadow absolute top-0 w-60 animate-tag-drop"
                  style={
                    {
                      left: `${4 + i * 30}%`,
                      "--tilt": tilts[i],
                      animationDelay: `${150 + i * 140}ms`,
                      zIndex: 3 - i,
                    } as React.CSSProperties
                  }
                >
                  <span className="mx-auto block h-6 w-px bg-white/50" />
                  <FoundTag item={it} compact className="text-ink" />
                </div>
              ))}
            </div>
          )}
        </div>
      </section>

      <section id="board" aria-labelledby="board-title" className="scroll-mt-32">
        <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 id="board-title" className="text-2xl font-extrabold tracking-tight text-brand-900 sm:text-3xl">
              Found items
            </h2>
            <p className="mt-1 max-w-2xl text-sm text-brand-900/65">
              Only general details are shown. To claim an item, you describe it to SDSD staff before you see it.
            </p>
          </div>
          {filtered && (
            <p className="text-sm text-brand-900/65">
              {items.length} result{items.length === 1 ? "" : "s"} ·{" "}
              <Link href="/#board" className="font-semibold text-brand-700 underline">
                Clear filters
              </Link>
            </p>
          )}
        </div>

        <form className="mb-6 grid gap-2 rounded-2xl border border-white/70 bg-white/60 p-2 shadow-lift backdrop-blur-md sm:grid-cols-[1fr_220px_180px_auto]">
          <Input name="q" defaultValue={q} placeholder="Search tumbler, black, library…" aria-label="Search found items" className="border-transparent" />
          <Select name="category" defaultValue={category} aria-label="Category" className="border-transparent">
            <option value="">All categories</option>
            {categories.map((c) => (
              <option key={c}>{c}</option>
            ))}
          </Select>
          <Input name="from" type="date" defaultValue={from} aria-label="Found on or after" className="border-transparent" />
          <button className={cx(buttonStyles.primary, "px-6")}>Search</button>
        </form>

        {items.length === 0 ? (
          <EmptyState title={filtered ? "No found items match your search." : "Nothing has been turned in yet."}>
            {filtered ? (
              <>Try fewer words, or <Link href={profile ? "/lost/new" : "/signup"} className="font-semibold text-brand-700 underline">report your lost item</Link> so staff can match it when it turns up.</>
            ) : (
              "Items appear here once SDSD staff approve them."
            )}
          </EmptyState>
        ) : (
          <ul className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {items.map((it) => (
              <li key={it.id} className="tag-swing">
                <FoundTag item={it} />
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
