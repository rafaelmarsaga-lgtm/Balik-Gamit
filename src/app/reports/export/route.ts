import { type NextRequest } from "next/server";
import { getProfile } from "@/lib/auth";
import { getMetrics } from "@/lib/metrics";

const esc = (v: unknown) => {
  const s = v === null || v === undefined ? "" : String(v);
  return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
};

// CSV of found items for the monthly report (staff/admin only; no finder contact details).
export async function GET(request: NextRequest) {
  const profile = await getProfile();
  if (!profile || !["staff", "admin"].includes(profile.role)) {
    return new Response("Forbidden", { status: 403 });
  }
  const sp = request.nextUrl.searchParams;
  const m = await getMetrics(sp.get("from") ?? undefined, sp.get("to") ?? undefined);
  const header = ["code", "category", "status", "location", "place_found", "found_at", "logged_at", "released_at"];
  const rows = m.items.map((i) =>
    [i.code, i.category, i.status, i.location, i.place_found, i.found_at, i.created_at, i.released_at].map(esc).join(","),
  );
  const csv = [header.join(","), ...rows].join("\n");
  return new Response(csv, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="balikgamit-report-${new Date().toISOString().slice(0, 10)}.csv"`,
    },
  });
}
