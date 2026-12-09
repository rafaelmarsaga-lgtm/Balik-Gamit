"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { requireRole } from "@/lib/auth";
import { field, withMessage } from "@/lib/utils";
import type { Role } from "@/lib/types";

const ROLES: Role[] = ["user", "guard", "staff", "admin"];
const back = (kind: "ok" | "error", msg: string) => redirect(withMessage("/admin", kind, msg));

export async function setRole(formData: FormData) {
  const admin = await requireRole(["admin"]);
  const userId = field(formData, "user_id");
  const role = field(formData, "role") as Role | null;
  if (!userId || !role || !ROLES.includes(role)) back("error", "Pick a valid role.");
  if (userId === admin.id && role !== "admin") back("error", "You cannot remove your own admin role.");
  const supabase = await createClient();
  const { error } = await supabase.from("profiles").update({ role }).eq("id", userId!);
  if (error) back("error", error.message);
  revalidatePath("/admin");
  back("ok", "Role updated.");
}

export async function saveCategory(formData: FormData) {
  await requireRole(["admin"]);
  const id = field(formData, "id");
  const name = field(formData, "name");
  if (!name) back("error", "Category name is required.");
  const row = {
    name: name!,
    sensitive: formData.get("sensitive") === "on",
    is_school_id: formData.get("is_school_id") === "on",
  };
  // School IDs are always sensitive (never sent to the AI).
  if (row.is_school_id) row.sensitive = true;
  const supabase = await createClient();
  const { error } = id
    ? await supabase.from("categories").update(row).eq("id", Number(id))
    : await supabase.from("categories").insert(row);
  if (error) back("error", error.code === "23505" ? "That category already exists." : error.message);
  revalidatePath("/admin");
  back("ok", id ? "Category updated." : "Category added.");
}

export async function deleteCategory(formData: FormData) {
  await requireRole(["admin"]);
  const id = Number(field(formData, "id"));
  const supabase = await createClient();
  const { error } = await supabase.from("categories").delete().eq("id", id);
  if (error) {
    back("error", error.code === "23503" ? "This category is used by items or reports, so it cannot be deleted." : error.message);
  }
  revalidatePath("/admin");
  back("ok", "Category deleted.");
}

export async function saveSettings(formData: FormData) {
  await requireRole(["admin"]);
  const days = Number(field(formData, "holding_days"));
  if (!Number.isInteger(days) || days < 7 || days > 730) back("error", "Holding period must be 7 to 730 days.");
  const supabase = await createClient();
  const { error } = await supabase
    .from("settings")
    .update({ holding_days: days, updated_at: new Date().toISOString() })
    .eq("id", 1);
  if (error) back("error", error.message);
  revalidatePath("/admin");
  back("ok", "Holding period saved.");
}
