import Link from "next/link";
import type { Metadata } from "next";
import { requireRole } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { getCategories } from "@/lib/data";
import { formatDateTime } from "@/lib/utils";
import type { FoundItem } from "@/lib/types";
import { Badge, ButtonLink, Card, EmptyState, Input, PageHeader, cx } from "@/components/ui";
import { SubmitButton } from "@/components/submit-button";
import { ItemStatusBadge } from "@/components/status-badge";
import { receiveFromGuard } from "./actions";

export const metadata: Metadata = { title: "Staff desk" };

const TABS = {
  incoming: { label: "From guard house", statuses: ["held_at_guard", "sent_to_sdsd"] },
  held: { label: "At SDSD", statuses: ["held_at_sdsd", "matched"] },
  review: { label: "Needs summary", statuses: ["held_at_guard", "sent_to_sdsd", "held_at_sdsd", "matched"] },
  closed: { label: "Released / disposed", statuses: ["released", "disposed"] },
} as const;
type Tab = keyof typeof TABS;

export default async function StaffPage({ searchParams }: PageProps<"/staff">) {
  await requireRole(["staff", "admin"]);
  const sp = await searchParams;
  const tab: Tab = typeof sp.tab === "string" && sp.tab in TABS ? (sp.tab as Tab) : "held";
  const q = typeof sp.q === "string" ? sp.q.trim() : "";

  const supabase = await createClient();
  let query = supabase
    .from("found_items")
    .select("id, code, description, place_found, found_at, status, category_id, summary_approved, ai_tagged, location")
    .in("status", [...TABS[tab].statuses])
    .order("found_at", { ascending: false })
    .limit(100);
  if (tab === "review") query = query.eq("summary_approved", false);
  if (q) {
    const safe = q.replace(/[%,()]/g, "");
    query = query.or(`code.ilike.%${safe}%,description.ilike.%${safe}%,place_found.ilike.%${safe}%`);
  }

  const [categories, { data: items }, counts] = await Promise.all([
    getCategories(),
    query,
    Promise.all(
      (Object.keys(TABS) as Tab[]).map(async (t) => {
        let cq = supabase.from("found_items").select("id", { count: "exact", head: true }).in("status", [...TABS[t].statuses]);
        if (t === "review") cq = cq.eq("summary_approved", false);
        return [t, (await cq).count ?? 0] as const;
      }),
    ),
  ]);
  const count = Object.fromEntries(counts) as Record<Tab, number>;
  const cats = new Map(categories.map((c) => [c.id, c]));

  return (
    <div>
      <PageHeader
        title="Staff desk"
        subtitle="One record per found item, from turn-in to release."
        action={<ButtonLink href="/staff/items/new">+ Log found item</ButtonLink>}
      />
      <div className="mb-4 flex flex-wrap gap-2" role="tablist">
        {(Object.keys(TABS) as Tab[]).map((t) => (
          <Link
            key={t}
            href={`/staff?tab=${t}`}
            role="tab"
            aria-selected={t === tab}
            className={cx(
              "rounded-full border px-3 py-1.5 text-sm font-semibold",
              t === tab ? "border-brand-600 bg-brand-600 text-white" : "border-stone-300 bg-white text-stone-700",
            )}
          >
            {TABS[t].label} <span className="opacity-75">({count[t]})</span>
          </Link>
        ))}
      </div>
      <form className="mb-4 flex gap-2">
        <input type="hidden" name="tab" value={tab} />
        <Input name="q" defaultValue={q} placeholder="Search code, description or place" aria-label="Search items" />
        <button className="rounded-xl bg-stone-800 px-4 text-sm font-semibold text-white">Search</button>
      </form>

      {!items?.length ? (
        <EmptyState title="Nothing here.">Items appear here as guards and staff log them.</EmptyState>
      ) : (
        <ul className="grid gap-3 md:grid-cols-2">
          {(items as FoundItem[]).map((it) => {
            const cat = cats.get(it.category_id);
            return (
              <li key={it.id}>
                <Card interactive className="flex h-full flex-col gap-2 p-4">
                  <div className="flex items-start justify-between gap-2">
                    <Link href={`/staff/items/${it.id}`} className="min-w-0 hover:underline">
                      <p className="font-mono text-xs text-stone-500">{it.code} · {cat?.name}</p>
                      <p className="line-clamp-2 font-semibold">{it.description}</p>
                    </Link>
                    <ItemStatusBadge status={it.status} />
                  </div>
                  <p className="text-xs text-stone-500">{it.place_found} · {formatDateTime(it.found_at)}</p>
                  <div className="flex flex-wrap gap-1">
                    {cat?.is_school_id && <Badge tone="red">School ID – private</Badge>}
                    {!cat?.is_school_id && !it.summary_approved && <Badge tone="yellow">Summary not approved</Badge>}
                    {it.ai_tagged && !it.summary_approved && <Badge tone="blue">AI draft ready</Badge>}
                  </div>
                  <div className="mt-auto flex gap-2 pt-1">
                    <ButtonLink href={`/staff/items/${it.id}`} variant="secondary" className="flex-1">Open</ButtonLink>
                    {(it.status === "sent_to_sdsd" || it.status === "held_at_guard") && (
                      <form action={receiveFromGuard} className="flex-1">
                        <input type="hidden" name="id" value={it.id} />
                        <SubmitButton className="w-full" pendingText="…">Received at SDSD</SubmitButton>
                      </form>
                    )}
                  </div>
                </Card>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
