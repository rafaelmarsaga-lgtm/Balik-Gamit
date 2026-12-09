"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { requireRole } from "@/lib/auth";
import { field, withMessage } from "@/lib/utils";

/**
 * Module 5 – record a verified release. Follows SDSD practice: the claimant
 * describes the item before seeing it; the system adds a verified account,
 * an ID check, the answers, date/time and the releasing staff member.
 * A release is refused unless every check is recorded.
 */
export async function releaseItem(formData: FormData) {
  const staff = await requireRole(["staff", "admin"]);
  const itemId = field(formData, "item_id")!;
  const back = `/staff/items/${itemId}`;
  const email = field(formData, "claimant_email")?.toLowerCase();
  const answers = field(formData, "verification_answers");
  const answersMatched = formData.get("answers_matched") === "on";
  const idChecked = formData.get("id_checked") === "on";

  if (!email || !answers) redirect(withMessage(back, "error", "Enter the claimant's account email and their description of the item."));
  if (!answersMatched) redirect(withMessage(back, "error", "Do not release: the claimant's description must match the hidden details."));
  if (!idChecked) redirect(withMessage(back, "error", "Check the claimant's school or valid ID before releasing."));

  const supabase = await createClient();
  const { data: claimant } = await supabase.from("profiles").select("id, full_name").eq("email", email!).maybeSingle();
  if (!claimant) {
    redirect(withMessage(back, "error", "No BalikGamit account uses that email. Ask the claimant to sign up first (verified account required)."));
  }
  const { data: item } = await supabase.from("found_items").select("code, status").eq("id", itemId).single();
  if (!item || item.status === "released" || item.status === "disposed") {
    redirect(withMessage(back, "error", "This item can no longer be released."));
  }

  const { error } = await supabase.from("claims").insert({
    found_item_id: itemId,
    claimant_id: claimant.id,
    verification_answers: answers,
    answers_matched: answersMatched,
    id_checked: idChecked,
    proof_notes: field(formData, "proof_notes"),
    released_by: staff.id,
  });
  if (error) redirect(withMessage(back, "error", error.code === "23505" ? "This item already has a release record." : error.message));

  await supabase.from("found_items").update({ status: "released" }).eq("id", itemId);

  // Resolve the claimant's lost reports that staff matched to this item.
  const { data: confirmed } = await supabase
    .from("matches")
    .select("lost_report_id, lost_reports!inner(owner_id)")
    .eq("found_item_id", itemId)
    .eq("decision", "confirmed")
    .eq("lost_reports.owner_id", claimant.id);
  const reportIds = (confirmed ?? []).map((m) => m.lost_report_id);
  if (reportIds.length) await supabase.from("lost_reports").update({ status: "resolved" }).in("id", reportIds);

  await supabase.from("notifications").insert({
    user_id: claimant.id,
    title: "Item released to you",
    body: `${item.code} was released to you by SDSD. Salamat! Please keep your belongings safe.`,
    link: "/my-reports",
  });

  revalidatePath(back);
  revalidatePath("/staff");
  revalidatePath("/reports");
  redirect(withMessage(back, "ok", `${item.code} released to ${claimant.full_name ?? email}. Release record saved.`));
}
