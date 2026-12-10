import Link from "next/link";
import type { Metadata } from "next";
import { requireRole } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { getCategories } from "@/lib/data";
import { formatDate, formatDateTime } from "@/lib/utils";
import type { LostReport } from "@/lib/types";
import { ButtonLink, Card, EmptyState, PageHeader, cx } from "@/components/ui";
import { SubmitButton } from "@/components/submit-button";
import { ReportStatusBadge } from "@/components/status-badge";
import { closeLostReport, deleteLostReport, deleteNotification, markNotificationsRead } from "../lost/actions";

export const metadata: Metadata = { title: "My reports" };

type Notification = { id: string; title: string; body: string; link: string | null; read: boolean; created_at: string };
type Claim = { id: string; released_at: string; found_item_id: string };

export default async function MyReportsPage() {
  const user = await requireRole();
  const supabase = await createClient();
  const [categories, { data: notes }, { data: reports }, { data: claims }] = await Promise.all([
    getCategories(),
    supabase.from("notifications").select("*").order("created_at", { ascending: false }).limit(30),
    supabase.from("lost_reports").select("*").eq("owner_id", user.id).order("created_at", { ascending: false }),
    supabase.from("claims").select("id, released_at, found_item_id").eq("claimant_id", user.id).order("released_at", { ascending: false }),
  ]);
  const cat = new Map(categories.map((c) => [c.id, c.name]));
  const notifications = (notes as Notification[]) ?? [];
  const unread = notifications.filter((n) => !n.read).length;

  return (
    <div className="space-y-8">
      <PageHeader
        title="My reports"
        subtitle={`Signed in as ${user.full_name ?? user.email}`}
        action={<ButtonLink href="/lost/new">+ Report lost item</ButtonLink>}
      />

      {!user.student_number && (
        <Card className="border-sun-400 bg-sun-100/60">
          <p className="text-sm">
            <strong>Add your student number</strong> so we can notify you the moment your school ID is turned in.{" "}
            <Link href="/profile" className="font-semibold text-brand-700 underline">Go to profile</Link>
          </p>
        </Card>
      )}

      <section aria-labelledby="alerts">
        <div className="mb-3 flex items-center justify-between">
          <h2 id="alerts" className="text-lg font-bold">Alerts {unread > 0 && <span className="text-brand-700">({unread} new)</span>}</h2>
          {unread > 0 && (
            <form action={markNotificationsRead}>
              <SubmitButton variant="ghost" pendingText="…">Mark all read</SubmitButton>
            </form>
          )}
        </div>
        {notifications.length === 0 ? (
          <EmptyState title="No alerts yet.">You will see ID alerts and confirmed matches here.</EmptyState>
        ) : (
          <ul className="space-y-2">
            {notifications.map((n) => (
              <li key={n.id}>
                <Card className={cx("flex items-start justify-between gap-3 p-3 sm:p-4", !n.read && "border-brand-500 bg-brand-50")}>
                  <div>
                    <p className="font-semibold">{n.title}</p>
                    <p className="text-sm text-stone-700">{n.body}</p>
                    <p className="mt-1 text-xs text-stone-500">{formatDateTime(n.created_at)}</p>
                  </div>
                  <form action={deleteNotification}>
                    <input type="hidden" name="id" value={n.id} />
                    <button className="text-xs font-semibold text-stone-500 hover:text-red-700" aria-label={`Delete alert: ${n.title}`}>
                      Delete
                    </button>
                  </form>
                </Card>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section aria-labelledby="reports">
        <h2 id="reports" className="mb-3 text-lg font-bold">Lost item reports</h2>
        {!reports?.length ? (
          <EmptyState title="You have not reported anything.">
            Lost something? <Link className="font-semibold text-brand-700 underline" href="/lost/new">File a report</Link>.
          </EmptyState>
        ) : (
          <ul className="grid gap-3 md:grid-cols-2">
            {(reports as LostReport[]).map((r) => (
              <li key={r.id}>
                <Card className="flex h-full flex-col gap-2 p-4">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="text-xs text-stone-500">{cat.get(r.category_id)} · lost {formatDate(r.lost_on)}</p>
                      <p className="font-semibold">{r.description}</p>
                      <p className="text-xs text-stone-500">{r.place_lost}</p>
                    </div>
                    <ReportStatusBadge status={r.status} />
                  </div>
                  {r.status === "matched" && (
                    <p className="rounded-lg bg-sky-50 p-2 text-sm text-sky-900">
                      SDSD confirmed a possible match. Visit the SDSD (OSDS) office with your ID to claim it.
                    </p>
                  )}
                  <div className="mt-auto flex flex-wrap gap-2 pt-1">
                    {(r.status === "open" || r.status === "matched") && (
                      <>
                        <ButtonLink href={`/lost/${r.id}/edit`} variant="secondary">Edit</ButtonLink>
                        <form action={closeLostReport}>
                          <input type="hidden" name="id" value={r.id} />
                          <SubmitButton variant="secondary" pendingText="…">I found it</SubmitButton>
                        </form>
                      </>
                    )}
                    <form action={deleteLostReport}>
                      <input type="hidden" name="id" value={r.id} />
                      <SubmitButton variant="ghost" className="text-red-700" pendingText="…" confirm={{ title: "Delete this report?", message: "SDSD staff will no longer match found items to it. This cannot be undone.", confirmLabel: "Delete report", tone: "danger" }}>
                        Delete
                      </SubmitButton>
                    </form>
                  </div>
                </Card>
              </li>
            ))}
          </ul>
        )}
      </section>

      {!!claims?.length && (
        <section aria-labelledby="claims">
          <h2 id="claims" className="mb-3 text-lg font-bold">Items released to you</h2>
          <ul className="space-y-2 text-sm">
            {(claims as Claim[]).map((c) => (
              <li key={c.id}><Card className="p-3">Released on {formatDateTime(c.released_at)}</Card></li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
