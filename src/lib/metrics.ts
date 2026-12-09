import "server-only";
import { createClient } from "@/lib/supabase/server";
import type { Category, ItemStatus } from "@/lib/types";

type Item = {
  id: string;
  code: string;
  category_id: number;
  description: string;
  place_found: string;
  found_at: string;
  created_at: string;
  finder_name: string | null;
  status: ItemStatus;
  location: string;
  public_summary: string | null;
};
type Claim = {
  found_item_id: string;
  released_at: string;
  answers_matched: boolean;
  id_checked: boolean;
  verification_answers: string;
};

/** School days between two times (Mon–Fri), counted in campus time. */
export function schoolDaysBetween(from: string, to: string) {
  const start = new Date(new Date(from).getTime() + 8 * 3600_000);
  const end = new Date(new Date(to).getTime() + 8 * 3600_000);
  let days = 0;
  const d = new Date(Date.UTC(start.getUTCFullYear(), start.getUTCMonth(), start.getUTCDate()));
  const last = Date.UTC(end.getUTCFullYear(), end.getUTCMonth(), end.getUTCDate());
  while (d.getTime() < last) {
    d.setUTCDate(d.getUTCDate() + 1);
    const wd = d.getUTCDay();
    if (wd !== 0 && wd !== 6) days++;
  }
  return days;
}

const pct = (n: number, d: number) => (d === 0 ? null : Math.round((n / d) * 100));

export async function getMetrics(from?: string, to?: string) {
  const supabase = await createClient();
  let itemsQ = supabase
    .from("found_items")
    .select("id, code, category_id, description, place_found, found_at, created_at, finder_name, status, location, public_summary")
    .order("found_at", { ascending: false })
    .limit(5000);
  if (from) itemsQ = itemsQ.gte("created_at", `${from}T00:00:00+08:00`);
  if (to) itemsQ = itemsQ.lte("created_at", `${to}T23:59:59+08:00`);

  const [{ data: itemsData }, { data: claimsData }, { data: cats }, { data: settings }, { data: reports }, { data: matches }, { data: firstStatus }] =
    await Promise.all([
      itemsQ,
      supabase.from("claims").select("found_item_id, released_at, answers_matched, id_checked, verification_answers"),
      supabase.from("categories").select("*"),
      supabase.from("settings").select("holding_days").eq("id", 1).single(),
      supabase.from("lost_reports").select("status"),
      supabase.from("matches").select("source, decision"),
      supabase.from("status_history").select("found_item_id, to_status").is("from_status", null),
    ]);

  const items = (itemsData as Item[]) ?? [];
  const claims = new Map(((claimsData as Claim[]) ?? []).map((c) => [c.found_item_id, c]));
  const categories = new Map(((cats as Category[]) ?? []).map((c) => [c.id, c]));
  const holdingDays = settings?.holding_days ?? 90;
  const loggedAtGuard = new Set((firstStatus ?? []).filter((s) => s.to_status === "held_at_guard").map((s) => s.found_item_id));

  const released = items.filter((i) => i.status === "released");
  const held = items.filter((i) => !["released", "disposed"].includes(i.status));
  const returnDays = released.flatMap((i) => {
    const c = claims.get(i.id);
    return c ? [(new Date(c.released_at).getTime() - new Date(i.found_at).getTime()) / 86_400_000] : [];
  });
  const avgDays = returnDays.length ? returnDays.reduce((a, b) => a + b, 0) / returnDays.length : null;

  const ids = items.filter((i) => categories.get(i.category_id)?.is_school_id);
  const idsFast = ids.filter((i) => {
    const c = claims.get(i.id);
    return c && schoolDaysBetween(i.created_at, c.released_at) <= 3;
  });

  const releasedClaims = released.map((i) => claims.get(i.id)).filter(Boolean) as Claim[];
  const fullyVerified = releasedClaims.filter((c) => c.answers_matched && c.id_checked && c.verification_answers.trim());

  const complete = items.filter((i) => i.description && i.place_found && i.found_at && i.category_id && i.finder_name);

  const now = Date.now();
  const pastHolding = held
    .filter((i) => now - new Date(i.found_at).getTime() > holdingDays * 86_400_000)
    .map((i) => ({ ...i, days: Math.floor((now - new Date(i.found_at).getTime()) / 86_400_000), category: categories.get(i.category_id)?.name ?? "" }));

  const decidedAi = (matches ?? []).filter((m) => m.source === "ai" && m.decision !== "pending");
  const confirmedAi = decidedAi.filter((m) => m.decision === "confirmed");

  const byCategory = [...categories.values()]
    .map((c) => ({
      name: c.name,
      logged: items.filter((i) => i.category_id === c.id).length,
      released: released.filter((i) => i.category_id === c.id).length,
    }))
    .filter((r) => r.logged > 0)
    .sort((a, b) => b.logged - a.logged);

  const reportCounts = { open: 0, matched: 0, resolved: 0, closed: 0 } as Record<string, number>;
  for (const r of reports ?? []) reportCounts[r.status] = (reportCounts[r.status] ?? 0) + 1;

  return {
    holdingDays,
    totals: {
      logged: items.length,
      loggedAtGuard: items.filter((i) => loggedAtGuard.has(i.id)).length,
      held: held.length,
      released: released.length,
      disposed: items.filter((i) => i.status === "disposed").length,
      returnRate: pct(released.length, items.length),
      avgDaysToReturn: avgDays,
    },
    success: {
      completeRecords: { n: complete.length, d: items.length, pct: pct(complete.length, items.length) },
      idsWithin3Days: { n: idsFast.length, d: ids.length, pct: pct(idsFast.length, ids.length) },
      verifiedReleases: { n: fullyVerified.length, d: releasedClaims.length, pct: pct(fullyVerified.length, releasedClaims.length) },
      aiPrecision: { n: confirmedAi.length, d: decidedAi.length, pct: pct(confirmedAi.length, decidedAi.length) },
    },
    reportCounts,
    byCategory,
    pastHolding,
    items: items.map((i) => ({
      ...i,
      category: categories.get(i.category_id)?.name ?? "",
      released_at: claims.get(i.id)?.released_at ?? null,
    })),
  };
}
