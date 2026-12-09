"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { requireRole } from "@/lib/auth";
import { field, withMessage } from "@/lib/utils";

export async function updateProfile(formData: FormData) {
  const profile = await requireRole();
  const studentNumber = field(formData, "student_number");
  if (studentNumber && !/^[0-9A-Za-z-]{4,20}$/.test(studentNumber)) {
    redirect(withMessage("/profile", "error", "Student number can only have letters, numbers and dashes."));
  }
  const supabase = await createClient();
  const { error } = await supabase
    .from("profiles")
    .update({
      full_name: field(formData, "full_name"),
      student_number: studentNumber,
      department: field(formData, "department"),
    })
    .eq("id", profile.id);
  if (error) {
    const msg = error.code === "23505" ? "That student number is already linked to another account. Visit SDSD if this is yours." : error.message;
    redirect(withMessage("/profile", "error", msg));
  }
  revalidatePath("/", "layout");
  redirect(withMessage("/profile", "ok", "Profile saved."));
}
