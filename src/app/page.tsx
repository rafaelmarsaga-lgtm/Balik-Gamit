import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { supabaseConfigured } from "@/lib/supabase/env";
import { getProfile } from "@/lib/auth";
import { formatDate } from "@/lib/utils";
import { STATUS_LABEL, type ItemStatus } from "@/lib/types";
import { Badge, Card, EmptyState, Input, Select } from "@/components/ui";

type BoardItem = {
  id: string;
  code: string;
  category: string;
  color: string | null;
  place_found: string;
  found_on: string;
  public_summary: string;
  status: ItemStatus;
  location: "guard_house" | "sdsd";
};

export default async function PublicBoard({ searchParams }: PageProps<"/">) {
  const sp = await searchParams;
  const str = (k: string) => (typeof sp[k] === "string" ? (sp[k] as string).trim() : "");
  const q = str("q");
  const category = str("category");
  const from = str("from");

  let items: BoardItem[] = [];
  let categories: { name: string }[] = [];
  const profile = await getProfile();
  if (supabaseConfigured) {
    const supabase = await createClient();
    let query = supabase.from("public_board").select("*").order("found_on", { ascending: false }).limit(60);
    if (category) query = query.eq("category", category);
    if (from) query = query.gte("found_on", from);
    if (q) {
      const safe = q.replace(/[%,()]/g, "");
      query = query.or(`public_summary.ilike.%${safe}%,place_found.ilike.%${safe}%,color.ilike.%${safe}%`);
    }
    const [{ data }, { data: cats }] = await Promise.all([
      query,
      supabase.from("categories").select("name").eq("is_school_id", false).order("name"),
    ]);
    items = (data as BoardItem[]) ?? [];
    categories = cats ?? [];
  }

  return (
    <div className="space-y-6">
      <section className="overflow-hidden rounded-3xl bg-brand-700 p-6 text-white sm:p-8">
        <p className="text-sm font-semibold text-brand-100">Davao del Norte State College</p>
        <h1 className="mt-1 max-w-xl text-3xl font-extrabold tracking-tight sm:text-4xl">
          Lost something on campus? <span className="text-sun-400">Balik gamit.</span>
        </h1>
        <p className="mt-3 max-w-xl text-brand-100">
          Found items are kept at the <strong className="text-white">SDSD (OSDS) Office</strong>. Items turned in at the
          guard house are sent there too. Browse what has been found, or file a report and we will notify you.
        </p>
        <div className="mt-5 flex flex-wrap gap-2">
          <Link
            href={profile ? "/lost/new" : "/signup"}
            className="inline-flex min-h-11 items-center rounded-xl bg-sun-400 px-4 py-2.5 text-sm font-semibold text-brand-900 hover:bg-sun-100"
          >
            Report a lost item
          </Link>
          {!profile && (
            <Link
              href="/login"
              className="inline-flex min-h-11 items-center rounded-xl border border-white/50 px-4 py-2.5 text-sm font-semibold text-white hover:bg-white/10"
            >
              Log in
            </Link>
          )}
        </div>
      </section>

      <section aria-labelledby="board-title">
        <div className="mb-3 flex flex-wrap items-end justify-between gap-2">
          <div>
            <h2 id="board-title" className="text-xl font-bold text-brand-900">Found items board</h2>
            <p className="text-sm text-stone-600">
              Only general details are shown. To claim, you will describe the item to SDSD staff before you see it.
            </p>
          </div>
        </div>
        <form className="mb-4 grid gap-2 sm:grid-cols-[1fr_200px_170px_auto]">
          <Input name="q" defaultValue={q} placeholder="Search: tumbler, black, library…" aria-label="Search found items" />
          <Select name="category" defaultValue={category} aria-label="Category">
            <option value="">All categories</option>
            {categories.map((c) => <option key={c.name}>{c.name}</option>)}
          </Select>
          <Input name="from" type="date" defaultValue={from} aria-label="Found on or after" />
          <button className="rounded-xl bg-stone-800 px-5 py-2.5 text-sm font-semibold text-white">Search</button>
        </form>

        {items.length === 0 ? (
          <EmptyState title="No matching found items.">
            {q || category || from ? <Link href="/" className="underline">Clear filters</Link> : "Check back later or file a lost report."}
          </EmptyState>
        ) : (
          <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {items.map((it) => (
              <li key={it.id}>
                <Card className="flex h-full flex-col gap-2 p-4">
                  <div className="flex items-center justify-between gap-2">
                    <Badge tone="green">{it.category}</Badge>
                    <span className="font-mono text-xs text-stone-500">{it.code}</span>
                  </div>
                  <p className="font-semibold leading-snug">{it.public_summary}</p>
                  <dl className="mt-auto grid grid-cols-2 gap-1 text-xs text-stone-600">
                    <div><dt className="inline font-semibold">Found: </dt><dd className="inline">{formatDate(it.found_on)}</dd></div>
                    <div><dt className="inline font-semibold">Place: </dt><dd className="inline">{it.place_found}</dd></div>
                    <div className="col-span-2">
                      <dt className="inline font-semibold">Now at: </dt>
                      <dd className="inline">{it.location === "sdsd" ? "SDSD (OSDS) Office" : "Guard house"} · {STATUS_LABEL[it.status]}</dd>
                    </div>
                  </dl>
                </Card>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
