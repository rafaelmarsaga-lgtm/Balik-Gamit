"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { requireRole } from "@/lib/auth";
import { foundItemFromForm } from "@/lib/items";
import { field, withMessage } from "@/lib/utils";

export async function guardLogItem(formData: FormData) {
  const guard = await requireRole(["guard"]);
  const item = foundItemFromForm(formData);
  if (!item.category_id || !item.description || !item.place_found) {
    redirect(withMessage("/guard", "error", "Category, description and place are required."));
  }
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("found_items")
    .insert({ ...item, location: "guard_house", status: "held_at_guard", logged_by: guard.id })
    .select("code")
    .single();
  if (error) redirect(withMessage("/guard", "error", error.message));
  revalidatePath("/guard");
  redirect(withMessage("/guard", "ok", `Logged as ${data.code}. Write this code on the item tag.`));
}

export async function guardSendToSdsd(formData: FormData) {
  await requireRole(["guard"]);
  const id = field(formData, "id");
  const supabase = await createClient();
  const { error } = await supabase.from("found_items").update({ status: "sent_to_sdsd" }).eq("id", id!);
  if (error) redirect(withMessage("/guard", "error", error.message));
  revalidatePath("/guard");
  redirect(withMessage("/guard", "ok", "Marked as sent to SDSD."));
}
