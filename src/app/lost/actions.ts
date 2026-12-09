"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { requireRole } from "@/lib/auth";
import { field, withMessage } from "@/lib/utils";
import { suggestMatches, tagLostReport } from "@/lib/ai/actions-core";

const DAILY_LIMIT = 10;

function reportFromForm(form: FormData) {
  return {
    category_id: Number(field(form, "category_id")),
    color: field(form, "color"),
    brand: field(form, "brand"),
    description: field(form, "description") ?? "",
    place_lost: field(form, "place_lost") ?? "",
    lost_on: field(form, "lost_on") ?? new Date().toISOString().slice(0, 10),
  };
}

function validate(r: ReturnType<typeof reportFromForm>, back: string) {
  if (!r.category_id || !r.description || !r.place_lost) {
    redirect(withMessage(back, "error", "Category, place and description are required."));
  }
  if (r.lost_on > new Date(Date.now() + 86_400_000).toISOString().slice(0, 10)) {
    redirect(withMessage(back, "error", "The lost date cannot be in the future."));
  }
  if (r.description.length > 1000) redirect(withMessage(back, "error", "Description is too long (max 1000 characters)."));
}

export async function createLostReport(formData: FormData) {
  const user = await requireRole();
  const report = reportFromForm(formData);
  validate(report, "/lost/new");

  const supabase = await createClient();
  const since = new Date(Date.now() - 86_400_000).toISOString();
  const { count } = await supabase
    .from("lost_reports")
    .select("id", { count: "exact", head: true })
    .eq("owner_id", user.id)
    .gte("created_at", since);
  if ((count ?? 0) >= DAILY_LIMIT) {
    redirect(withMessage("/lost/new", "error", `You can file up to ${DAILY_LIMIT} reports a day.`));
  }

  const { data, error } = await supabase
    .from("lost_reports")
    .insert({ ...report, owner_id: user.id, photo_path: field(formData, "photo_path") })
    .select("id")
    .single();
  if (error) redirect(withMessage("/lost/new", "error", error.message));

  // Module 4: tag the report, then queue match suggestions for SDSD staff to review.
  await tagLostReport(data.id);
  if (user.role === "staff" || user.role === "admin") await suggestMatches(data.id);

  revalidatePath("/my-reports");
  redirect(withMessage("/my-reports", "ok", "Report filed. SDSD staff will check it against found items and notify you here."));
}

export async function updateLostReport(formData: FormData) {
  await requireRole();
  const id = field(formData, "id")!;
  const back = `/lost/${id}/edit`;
  const report = reportFromForm(formData);
  validate(report, back);
  const supabase = await createClient();
  const { error } = await supabase.from("lost_reports").update(report).eq("id", id);
  if (error) redirect(withMessage(back, "error", error.message));
  await tagLostReport(id);
  revalidatePath("/my-reports");
  redirect(withMessage("/my-reports", "ok", "Report updated."));
}

export async function closeLostReport(formData: FormData) {
  await requireRole();
  const id = field(formData, "id")!;
  const supabase = await createClient();
  const { error } = await supabase.from("lost_reports").update({ status: "closed" }).eq("id", id);
  if (error) redirect(withMessage("/my-reports", "error", error.message));
  revalidatePath("/my-reports");
  redirect(withMessage("/my-reports", "ok", "Report closed. Glad you found it!"));
}

export async function deleteLostReport(formData: FormData) {
  await requireRole();
  const id = field(formData, "id")!;
  const supabase = await createClient();
  const { data: r } = await supabase.from("lost_reports").select("photo_path").eq("id", id).single();
  const { error } = await supabase.from("lost_reports").delete().eq("id", id);
  if (error) redirect(withMessage("/my-reports", "error", error.message));
  if (r?.photo_path) await supabase.storage.from("item-photos").remove([r.photo_path]);
  revalidatePath("/my-reports");
  redirect(withMessage("/my-reports", "ok", "Report deleted."));
}

export async function markNotificationsRead() {
  await requireRole();
  const supabase = await createClient();
  await supabase.from("notifications").update({ read: true }).eq("read", false);
  revalidatePath("/", "layout");
  redirect("/my-reports");
}

export async function deleteNotification(formData: FormData) {
  await requireRole();
  const supabase = await createClient();
  await supabase.from("notifications").delete().eq("id", field(formData, "id")!);
  revalidatePath("/", "layout");
  redirect("/my-reports");
}
