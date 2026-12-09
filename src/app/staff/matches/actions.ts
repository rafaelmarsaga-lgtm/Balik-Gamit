"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { requireRole } from "@/lib/auth";
import { field, withMessage } from "@/lib/utils";
import { suggestMatches } from "@/lib/ai/actions-core";

const PATH = "/staff/matches";

export async function runMatching(formData: FormData) {
  await requireRole(["staff", "admin"]);
  const result = await suggestMatches(field(formData, "report_id")!);
  revalidatePath(PATH);
  redirect(withMessage(PATH, result.ok ? "ok" : "error", result.message));
}

export async function runMatchingForAll() {
  await requireRole(["staff", "admin"]);
  const supabase = await createClient();
  const { data: open } = await supabase.from("lost_reports").select("id").eq("status", "open").limit(30);
  let suggested = 0;
  for (const r of open ?? []) {
    const res = await suggestMatches(r.id);
    if (res.ok && /^\d/.test(res.message)) suggested++;
  }
  revalidatePath(PATH);
  redirect(withMessage(PATH, "ok", `Checked ${open?.length ?? 0} open report(s); ${suggested} have new suggestions.`));
}

/** Staff confirm a suggestion → the owner is notified (the AI never notifies anyone). */
export async function confirmMatch(formData: FormData) {
  const staff = await requireRole(["staff", "admin"]);
  const id = field(formData, "match_id")!;
  const supabase = await createClient();
  const { data: m } = await supabase
    .from("matches")
    .select("id, lost_report_id, found_item_id, lost_reports(owner_id), found_items(code, status, location)")
    .eq("id", id)
    .single();
  if (!m) redirect(withMessage(PATH, "error", "Match not found."));

  const report = m.lost_reports as unknown as { owner_id: string };
  const item = m.found_items as unknown as { code: string; status: string; location: string };

  const updates = await Promise.all([
    supabase.from("matches").update({ decision: "confirmed", decided_by: staff.id, decided_at: new Date().toISOString() }).eq("id", id),
    supabase.from("lost_reports").update({ status: "matched" }).eq("id", m.lost_report_id),
    ["held_at_sdsd", "held_at_guard", "sent_to_sdsd"].includes(item.status)
      ? supabase.from("found_items").update({ status: "matched" }).eq("id", m.found_item_id)
      : Promise.resolve({ error: null }),
    supabase.from("notifications").insert({
      user_id: report.owner_id,
      title: "Possible match for your lost item",
      body: `SDSD staff found an item that may be yours (${item.code}). Visit the SDSD (OSDS) Office with your ID. You will be asked to describe it before you see it.`,
      link: "/my-reports",
    }),
  ]);
  const failed = updates.find((u) => u.error);
  if (failed?.error) redirect(withMessage(PATH, "error", failed.error.message));
  revalidatePath(PATH);
  redirect(withMessage(PATH, "ok", `Match confirmed and the owner was notified (${item.code}).`));
}

export async function rejectMatch(formData: FormData) {
  const staff = await requireRole(["staff", "admin"]);
  const supabase = await createClient();
  const { error } = await supabase
    .from("matches")
    .update({ decision: "rejected", decided_by: staff.id, decided_at: new Date().toISOString() })
    .eq("id", field(formData, "match_id")!);
  if (error) redirect(withMessage(PATH, "error", error.message));
  revalidatePath(PATH);
  redirect(withMessage(PATH, "ok", "Suggestion rejected."));
}
