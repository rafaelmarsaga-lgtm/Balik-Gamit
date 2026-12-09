import Link from "next/link";
import type { Metadata } from "next";
import { requireRole } from "@/lib/auth";
import { getMetrics } from "@/lib/metrics";
import { formatDate } from "@/lib/utils";
import { Badge, ButtonLink, Card, EmptyState, Input, PageHeader, cx } from "@/components/ui";

export const metadata: Metadata = { title: "Reports" };

function Stat({ label, value, hint }: { label: string; value: string | number; hint?: string }) {
  return (
    <Card className="p-4">
      <p className="text-xs font-semibold tracking-wide text-stone-500 uppercase">{label}</p>
      <p className="mt-1 text-3xl font-extrabold text-brand-900 tabular-nums">{value}</p>
      {hint && <p className="mt-1 text-xs text-stone-500">{hint}</p>}
    </Card>
  );
}

function Target({ label, n, d, p, target, baseline }: { label: string; n: number; d: number; p: number | null; target: number; baseline: string }) {
  const met = p !== null && p >= target;
  return (
    <div className="py-3">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <p className="font-semibold">{label}</p>
        <p className="text-sm tabular-nums">
          <strong className="text-lg">{p === null ? "—" : `${p}%`}</strong>{" "}
          <span className="text-stone-500">({n}/{d}) · target ≥ {target}%</span>{" "}
          {p !== null && <Badge tone={met ? "green" : "yellow"}>{met ? "Met" : "Not yet"}</Badge>}
        </p>
      </div>
      <div className="mt-2 h-2 overflow-hidden rounded-full bg-stone-100" role="img" aria-label={`${p ?? 0}% of target`}>
        <div className={cx("h-full rounded-full", met ? "bg-brand-500" : "bg-sun-400")} style={{ width: `${Math.min(p ?? 0, 100)}%` }} />
      </div>
      <p className="mt-1 text-xs text-stone-500">Baseline: {baseline}</p>
    </div>
  );
}

export default async function ReportsPage({ searchParams }: PageProps<"/reports">) {
  await requireRole(["staff", "admin"]);
  const sp = await searchParams;
  const from = typeof sp.from === "string" ? sp.from : "";
  const to = typeof sp.to === "string" ? sp.to : "";
  const m = await getMetrics(from || undefined, to || undefined);
  const qs = new URLSearchParams({ ...(from && { from }), ...(to && { to }) }).toString();

  return (
    <div className="space-y-6">
      <PageHeader
        title="Reports"
        subtitle="Return rates and the pilot's success metrics."
        action={<ButtonLink href={`/reports/export${qs ? `?${qs}` : ""}`} variant="secondary" prefetch={false}>Download CSV</ButtonLink>}
      />
      <form className="flex flex-wrap items-end gap-2">
        <div>
          <label htmlFor="from" className="block text-xs font-semibold">Logged from</label>
          <Input id="from" name="from" type="date" defaultValue={from} />
        </div>
        <div>
          <label htmlFor="to" className="block text-xs font-semibold">to</label>
          <Input id="to" name="to" type="date" defaultValue={to} />
        </div>
        <button className="min-h-11 rounded-xl bg-stone-800 px-4 text-sm font-semibold text-white">Apply</button>
        {(from || to) && <Link href="/reports" className="pb-3 text-sm underline">Clear</Link>}
      </form>

      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        <Stat label="Items logged" value={m.totals.logged} hint={`${m.totals.loggedAtGuard} at the guard house`} />
        <Stat label="Held now" value={m.totals.held} />
        <Stat label="Returned" value={m.totals.released} hint={m.totals.returnRate === null ? undefined : `${m.totals.returnRate}% return rate`} />
        <Stat label="Avg. days to return" value={m.totals.avgDaysToReturn === null ? "—" : m.totals.avgDaysToReturn.toFixed(1)} />
      </div>

      <Card>
        <h2 className="text-lg font-bold">Success metrics (from the proposal)</h2>
        <div className="divide-y divide-stone-100">
          <Target label="Records with all required fields" {...m.success.completeRecords} p={m.success.completeRecords.pct} target={100} baseline="2 paper log formats; guard-house items not logged" />
          <Target label="School IDs returned within 3 school days" {...m.success.idsWithin3Days} p={m.success.idsWithin3Days.pct} target={50} baseline="not tracked; owners learn by word of mouth" />
          <Target label="Releases with a full verification record" {...m.success.verifiedReleases} p={m.success.verifiedReleases.pct} target={100} baseline="mostly a contact number only" />
          <Target label="AI suggestions confirmed by staff" {...m.success.aiPrecision} p={m.success.aiPrecision.pct} target={80} baseline="n/a (offline 40-case test: npm run ai:eval)" />
        </div>
      </Card>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <h2 className="mb-3 text-lg font-bold">By category</h2>
          {m.byCategory.length === 0 ? (
            <p className="text-sm text-stone-500">No items yet.</p>
          ) : (
            <table className="w-full text-sm">
              <thead>
                <tr className="text-left text-xs text-stone-500"><th className="pb-2">Category</th><th className="pb-2 text-right">Logged</th><th className="pb-2 text-right">Returned</th></tr>
              </thead>
              <tbody>
                {m.byCategory.map((r) => (
                  <tr key={r.name} className="border-t border-stone-100">
                    <td className="py-1.5">{r.name}</td>
                    <td className="py-1.5 text-right tabular-nums">{r.logged}</td>
                    <td className="py-1.5 text-right tabular-nums">{r.released}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </Card>
        <Card>
          <h2 className="mb-3 text-lg font-bold">Lost reports</h2>
          <dl className="grid grid-cols-2 gap-3 text-sm">
            {Object.entries(m.reportCounts).map(([k, v]) => (
              <div key={k} className="rounded-xl bg-stone-50 p-3">
                <dt className="text-xs text-stone-500 capitalize">{k}</dt>
                <dd className="text-2xl font-bold tabular-nums">{v}</dd>
              </div>
            ))}
          </dl>
        </Card>
      </div>

      <section>
        <h2 className="mb-1 text-lg font-bold">Past the holding period ({m.holdingDays} days)</h2>
        <p className="mb-3 text-sm text-stone-600">These items need an SDSD decision (keep, donate or dispose). Admins can change the period.</p>
        {m.pastHolding.length === 0 ? (
          <EmptyState title="No items past the holding period." />
        ) : (
          <ul className="grid gap-2 md:grid-cols-2">
            {m.pastHolding.map((i) => (
              <li key={i.id}>
                <Link href={`/staff/items/${i.id}`}>
                  <Card className="p-3 hover:border-brand-500">
                    <p className="font-mono text-xs text-stone-500">{i.code} · {i.category}</p>
                    <p className="truncate font-semibold">{i.description}</p>
                    <p className="text-xs text-red-700">Found {formatDate(i.found_at)} · {i.days} days ago</p>
                  </Card>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
