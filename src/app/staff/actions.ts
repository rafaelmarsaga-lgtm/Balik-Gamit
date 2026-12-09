"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { requireRole } from "@/lib/auth";
import { foundItemFromForm, manilaTimestamp } from "@/lib/items";
import { field, withMessage } from "@/lib/utils";
import type { ItemStatus } from "@/lib/types";
import { tagFoundItem } from "@/lib/ai/actions-core";

const STAFF = ["staff", "admin"] as const;
const STATUSES: ItemStatus[] = ["held_at_guard", "sent_to_sdsd", "held_at_sdsd", "matched", "released", "disposed"];

export async function staffLogItem(formData: FormData) {
  const staff = await requireRole([...STAFF]);
  const item = foundItemFromForm(formData);
  if (!item.category_id || !item.description || !item.place_found) {
    redirect(withMessage("/staff/items/new", "error", "Category, description and place are required."));
  }
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("found_items")
    .insert({
      ...item,
      color: field(formData, "color"),
      brand: field(formData, "brand"),
      verification_details: field(formData, "verification_details"),
      location: "sdsd",
      status: "held_at_sdsd",
      logged_by: staff.id,
    })
    .select("id, code")
    .single();
  if (error) redirect(withMessage("/staff/items/new", "error", error.message));

  // Module 4: draft tags + a safe summary for non-sensitive items (staff approve later).
  const ai = await tagFoundItem(data.id);
  revalidatePath("/staff");
  redirect(
    withMessage(`/staff/items/${data.id}`, "ok", `Logged as ${data.code}. ${ai.message}`),
  );
}

export async function receiveFromGuard(formData: FormData) {
  await requireRole([...STAFF]);
  const id = field(formData, "id")!;
  const supabase = await createClient();
  const { error } = await supabase
    .from("found_items")
    .update({ status: "held_at_sdsd", location: "sdsd" })
    .eq("id", id);
  if (error) redirect(withMessage("/staff", "error", error.message));
  revalidatePath("/staff");
  redirect(withMessage("/staff", "ok", "Item received at the SDSD office."));
}

export async function updateFoundItem(formData: FormData) {
  await requireRole([...STAFF]);
  const id = field(formData, "id")!;
  const path = `/staff/items/${id}`;
  const status = field(formData, "status") as ItemStatus;
  if (!STATUSES.includes(status)) redirect(withMessage(path, "error", "Invalid status."));
  if (status === "released") redirect(withMessage(path, "error", "Use the Claim & release form to release an item."));

  const features = (field(formData, "features") ?? "")
    .split(",")
    .map((f) => f.trim())
    .filter(Boolean)
    .slice(0, 10);
  const approved = formData.get("summary_approved") === "on";
  const summary = field(formData, "public_summary");
  if (approved && !summary) redirect(withMessage(path, "error", "Write a public summary before approving it."));

  const supabase = await createClient();
  const { error } = await supabase
    .from("found_items")
    .update({
      category_id: Number(field(formData, "category_id")),
      description: field(formData, "description") ?? "",
      color: field(formData, "color"),
      brand: field(formData, "brand"),
      features,
      public_summary: summary,
      summary_approved: approved,
      verification_details: field(formData, "verification_details"),
      place_found: field(formData, "place_found") ?? "",
      found_at: manilaTimestamp(field(formData, "found_at")),
      student_number: field(formData, "student_number"),
      location: field(formData, "location") === "guard_house" ? "guard_house" : "sdsd",
      status,
    })
    .eq("id", id);
  if (error) redirect(withMessage(path, "error", error.message));
  revalidatePath(path);
  revalidatePath("/");
  redirect(withMessage(path, "ok", approved ? "Saved. The summary is now on the public board." : "Saved."));
}

export async function deleteFoundItem(formData: FormData) {
  await requireRole([...STAFF]);
  const id = field(formData, "id")!;
  const supabase = await createClient();
  const { data: item } = await supabase.from("found_items").select("photo_path, code").eq("id", id).single();
  const { error } = await supabase.from("found_items").delete().eq("id", id);
  if (error) redirect(withMessage(`/staff/items/${id}`, "error", error.message));
  if (item?.photo_path) await supabase.storage.from("item-photos").remove([item.photo_path]);
  revalidatePath("/staff");
  redirect(withMessage("/staff", "ok", `Deleted ${item?.code ?? "item"}.`));
}

export async function runAiTag(formData: FormData) {
  await requireRole([...STAFF]);
  const id = field(formData, "id")!;
  const result = await tagFoundItem(id);
  revalidatePath(`/staff/items/${id}`);
  redirect(withMessage(`/staff/items/${id}`, result.ok ? "ok" : "error", result.message));
}
