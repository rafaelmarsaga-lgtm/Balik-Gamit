import Link from "next/link";
import type { Metadata } from "next";
import { requireRole } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { getCategories } from "@/lib/data";
import { aiConfigured } from "@/lib/ai/gemini";
import { formatDate } from "@/lib/utils";
import { AiLabel, Badge, Card, EmptyState, PageHeader } from "@/components/ui";
import { SubmitButton } from "@/components/submit-button";
import { ReportStatusBadge } from "@/components/status-badge";
import type { ReportStatus } from "@/lib/types";
import { confirmMatch, rejectMatch, runMatching, runMatchingForAll } from "./actions";

export const metadata: Metadata = { title: "Match review" };

type PendingMatch = {
  id: string;
  source: "ai" | "rule";
  confidence: "high" | "medium" | "low" | null;
  reason: string | null;
  rank: number | null;
  lost_report_id: string;
  found_items: { id: string; code: string; description: string; place_found: string; found_at: string; color: string | null };
};

type OpenReport = {
  id: string;
  category_id: number;
  description: string;
  place_lost: string;
  lost_on: string;
  color: string | null;
  status: ReportStatus;
  profiles: { full_name: string | null; email: string } | null;
};

const confTone = { high: "green", medium: "yellow", low: "gray" } as const;

export default async function MatchesPage() {
  await requireRole(["staff", "admin"]);
  const supabase = await createClient();
  const [categories, { data: pending }, { data: reports }] = await Promise.all([
    getCategories(),
    supabase
      .from("matches")
      .select("id, source, confidence, reason, rank, lost_report_id, found_items(id, code, description, place_found, found_at, color)")
      .eq("decision", "pending")
      .order("rank"),
    supabase
      .from("lost_reports")
      .select("id, category_id, description, place_lost, lost_on, color, status, profiles(full_name, email)")
      .in("status", ["open", "matched"])
      .order("created_at", { ascending: false })
      .limit(50),
  ]);
  const cat = new Map(categories.map((c) => [c.id, c]));
  const byReport = new Map<string, PendingMatch[]>();
  for (const m of (pending as unknown as PendingMatch[]) ?? []) {
    byReport.set(m.lost_report_id, [...(byReport.get(m.lost_report_id) ?? []), m]);
  }
  const allReports = (reports as unknown as OpenReport[]) ?? [];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Match review"
        subtitle="Suggestions are never sent to owners until staff confirm them."
        action={
          <form action={runMatchingForAll}>
            <SubmitButton pendingText="Checking reports…">Find matches for all open reports</SubmitButton>
          </form>
        }
      />
      {!aiConfigured() && (
        <Card className="border-sun-400 bg-sun-100/60 text-sm">
          The AI is not configured (no GEMINI_API_KEY), so suggestions come from the rule filter only.
        </Card>
      )}

      {allReports.length === 0 ? (
        <EmptyState title="No open lost reports." />
      ) : (
        <ul className="space-y-4">
          {allReports.map((r) => {
            const suggestions = byReport.get(r.id) ?? [];
            const c = cat.get(r.category_id);
            return (
              <li key={r.id}>
                <Card>
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="text-xs text-stone-500">
                        Lost report · {c?.name} · lost {formatDate(r.lost_on)} at {r.place_lost} ·{" "}
                        {r.profiles?.full_name ?? r.profiles?.email}
                      </p>
                      <p className="font-semibold">{r.description}</p>
                      {c?.sensitive && <Badge tone="red">Sensitive – rule filter only, no AI</Badge>}
                    </div>
                    <div className="flex items-center gap-2">
                      <ReportStatusBadge status={r.status} />
                      <form action={runMatching}>
                        <input type="hidden" name="report_id" value={r.id} />
                        <SubmitButton variant="secondary" pendingText="Matching…">Find matches</SubmitButton>
                      </form>
                    </div>
                  </div>

                  {suggestions.length > 0 && (
                    <ol className="mt-4 space-y-2">
                      {suggestions.map((m) => (
                        <li key={m.id} className="rounded-xl border border-sky-200 bg-sky-50/50 p-3">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="font-mono text-xs font-bold">#{m.rank}</span>
                            <Link href={`/staff/items/${m.found_items.id}`} className="font-mono text-sm font-semibold text-brand-700 underline">
                              {m.found_items.code}
                            </Link>
                            {m.source === "ai" ? <AiLabel /> : <Badge>Rule filter</Badge>}
                            {m.confidence && <Badge tone={confTone[m.confidence]}>{m.confidence} confidence</Badge>}
                          </div>
                          <p className="mt-1 text-sm">{m.found_items.description}</p>
                          <p className="text-xs text-stone-500">
                            Found {formatDate(m.found_items.found_at)} at {m.found_items.place_found}
                          </p>
                          {m.reason && <p className="mt-1 text-sm italic text-sky-900">“{m.reason}”</p>}
                          <div className="mt-2 flex gap-2">
                            <form action={confirmMatch}>
                              <input type="hidden" name="match_id" value={m.id} />
                              <SubmitButton pendingText="…">Confirm & notify owner</SubmitButton>
                            </form>
                            <form action={rejectMatch}>
                              <input type="hidden" name="match_id" value={m.id} />
                              <SubmitButton variant="secondary" pendingText="…">Reject</SubmitButton>
                            </form>
                          </div>
                        </li>
                      ))}
                    </ol>
                  )}
                </Card>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
