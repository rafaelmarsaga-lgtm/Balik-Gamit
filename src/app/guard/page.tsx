import type { Metadata } from "next";
import { requireRole } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { getCategories } from "@/lib/data";
import { formatDateTime } from "@/lib/utils";
import type { FoundItem } from "@/lib/types";
import { Card, EmptyState, PageHeader } from "@/components/ui";
import { SubmitButton } from "@/components/submit-button";
import { FoundItemFields } from "@/components/found-item-fields";
import { ItemStatusBadge } from "@/components/status-badge";
import { guardLogItem, guardSendToSdsd } from "./actions";

export const metadata: Metadata = { title: "Guard log" };

export default async function GuardPage() {
  const guard = await requireRole(["guard"]);
  const supabase = await createClient();
  const [categories, { data: items }] = await Promise.all([
    getCategories(),
    supabase
      .from("found_items")
      .select("id, code, description, place_found, found_at, status, category_id")
      .order("created_at", { ascending: false })
      .limit(30),
  ]);
  const catName = new Map(categories.map((c) => [c.id, c.name]));

  return (
    <div className="grid gap-6 lg:grid-cols-[1.1fr_1fr]">
      <section>
        <PageHeader title="Quick log" subtitle="Log a turned-in item at the guard house. I-log ang butang nga gitugyan." />
        <Card>
          <form action={guardLogItem} className="space-y-4">
            <FoundItemFields categories={categories} userId={guard.id} />
            <SubmitButton className="w-full" pendingText="Logging…">Log item · I-log</SubmitButton>
          </form>
        </Card>
      </section>
      <section>
        <h2 className="mb-3 text-lg font-bold">My recent logs</h2>
        {!items?.length ? (
          <EmptyState title="No items logged yet." />
        ) : (
          <ul className="space-y-3">
            {(items as Pick<FoundItem, "id" | "code" | "description" | "place_found" | "found_at" | "status" | "category_id">[]).map((it) => (
              <li key={it.id}>
                <Card className="p-3 sm:p-4">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="font-mono text-xs text-stone-500">{it.code} · {catName.get(it.category_id)}</p>
                      <p className="truncate font-semibold">{it.description}</p>
                      <p className="text-xs text-stone-500">{it.place_found} · {formatDateTime(it.found_at)}</p>
                    </div>
                    <ItemStatusBadge status={it.status} />
                  </div>
                  {it.status === "held_at_guard" && (
                    <form action={guardSendToSdsd} className="mt-3">
                      <input type="hidden" name="id" value={it.id} />
                      <SubmitButton variant="secondary" className="w-full" pendingText="Updating…">
                        Sent to SDSD · Gidala na sa SDSD
                      </SubmitButton>
                    </form>
                  )}
                </Card>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
